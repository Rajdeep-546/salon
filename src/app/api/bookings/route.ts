import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import QRCode from "qrcode";
import { checkRateLimit, logAudit, verifyRequestUser } from "@/lib/auth";
import { broadcastEvent } from "@/lib/events";
import { getAdminDb } from "@/lib/firebase-admin";
import { generateBookingCode, generateOpaqueToken } from "@/lib/password";
import {
  computeSlotsPure,
  getBusinessHoursFromConfig,
  getSalonConfigDoc,
  getServices,
} from "@/lib/salon-logic";
import { getNowInTimezone, minutesToTime, timeToMinutes } from "@/lib/timezone";

export const dynamic = "force-dynamic";

const createBookingSchema = z.object({
  serviceIds: z.array(z.string().min(1)).min(1, "Select at least one service"),
  stylistId: z.string().min(1).default("any"),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Invalid time format"),
  customerName: z.string().trim().min(2, "Please enter your full name").max(80),
  customerPhone: z.string().trim().min(8, "Please enter a valid mobile number").max(20),
  customerEmail: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  specialRequests: z.string().trim().max(400).optional().or(z.literal("")),
  promoCode: z.string().trim().max(30).optional().or(z.literal("")),
  idempotencyKey: z.string().trim().max(120).optional(),
  source: z.enum(["web", "admin", "phone"]).optional(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`book:${ip}`, 25, 60_000)) {
    return NextResponse.json({ error: "Too many booking requests. Please wait." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const session = await verifyRequestUser(req);
  const cfg = await getSalonConfigDoc();
  const nowInfo = getNowInTimezone(cfg.timezone);
  const allServices = await getServices();
  const selected = allServices.filter((s) => input.serviceIds.includes(s.id));
  if (selected.length === 0) {
    return NextResponse.json({ error: "Selected service could not be found." }, { status: 400 });
  }

  const totalDurationMin = selected.reduce((sum, s) => sum + s.durationMin, 0);
  const maxBuffer = selected.reduce((m, s) => Math.max(m, s.cleanupBufferMin), 5);
  let totalPriceInr = selected.reduce((sum, s) => {
    const eff = s.discountPercent > 0 ? Math.round(s.priceInr * (1 - s.discountPercent / 100)) : s.priceInr;
    return sum + eff;
  }, 0);

  const db = getAdminDb();

  if (input.promoCode) {
    const promoSnap = await db.collection("promotions").get();
    const promo = promoSnap.docs
      .map((d) => d.data())
      .find(
        (p) =>
          p.isActive !== false &&
          String(p.code).toUpperCase() === input.promoCode?.toUpperCase() &&
          (!p.validUntil || String(p.validUntil) >= nowInfo.dateStr)
      );
    if (promo && totalPriceInr >= Number(promo.minSpendInr || 0)) {
      totalPriceInr = Math.max(
        0,
        Math.round(totalPriceInr * (1 - Number(promo.discountPercent || 0) / 100))
      );
    }
  }

  const hours = getBusinessHoursFromConfig(cfg, input.appointmentDate);
  if (!hours.isOpen) {
    return NextResponse.json(
      { error: hours.holidayLabel ? `Closed for ${hours.holidayLabel}.` : "Studio is closed on this date." },
      { status: 409 }
    );
  }

  const startMin = timeToMinutes(input.startTime);
  const endMin = startMin + totalDurationMin;

  try {
    const created = await db.runTransaction(async (tx) => {
      if (input.idempotencyKey) {
        const dupSnap = await tx.get(
          db.collection("appointments").where("idempotencyKey", "==", input.idempotencyKey).limit(1)
        );
        if (!dupSnap.empty) {
          const d = dupSnap.docs[0];
          return {
            duplicate: true,
            id: d.id,
            bookingCode: String(d.data().bookingCode),
            accessToken: String(d.data().accessToken),
          };
        }
      }

      const [staffSnap, aptSnap] = await Promise.all([
        tx.get(db.collection("stylists")),
        tx.get(db.collection("appointments").where("appointmentDate", "==", input.appointmentDate)),
      ]);

      const staffList = staffSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((s: Record<string, unknown>) => s.isActive !== false)
        .map((s: Record<string, unknown>) => ({
          id: String(s.id),
          name: String(s.name),
          workStart: String(s.workStart || "09:30"),
          workEnd: String(s.workEnd || "21:00"),
          breakStart: s.breakStart ? String(s.breakStart) : null,
          breakEnd: s.breakEnd ? String(s.breakEnd) : null,
          leaveDates: Array.isArray(s.leaveDates) ? s.leaveDates.map(String) : [],
        }));

      const activeApts = aptSnap.docs
        .map((d) => d.data())
        .filter((a) => !["cancelled", "no_show", "completed"].includes(String(a.status)))
        .map((a) => ({
          stylistId: String(a.stylistId),
          startMin: Number(a.startMin),
          endMin: Number(a.endMin),
        }));

      let chosenStylistId = input.stylistId;
      if (chosenStylistId === "any") {
        const sets = selected.map((s) => new Set(s.eligibleStaffIds));
        const intersection = [...sets[0]].filter((id) => sets.every((st) => st.has(id)));
        const eligibleStaffIds =
          intersection.length > 0
            ? intersection
            : [...new Set(selected.flatMap((s) => s.eligibleStaffIds))];
        const slots = computeSlotsPure({
          cfg,
          staffList,
          activeAppointments: activeApts,
          dateStr: input.appointmentDate,
          totalDurationMin,
          bufferMin: maxBuffer,
          stylistId: "any",
          eligibleStaffIds,
        });
        const match = slots.find((sl) => sl.time === input.startTime && sl.status === "available");
        if (!match || match.stylistIds.length === 0) throw new Error("SLOT_UNAVAILABLE");
        chosenStylistId = match.stylistIds[0];
      } else {
        const conflict = activeApts.some(
          (a) =>
            a.stylistId === chosenStylistId &&
            a.startMin < endMin + maxBuffer &&
            a.endMin + maxBuffer > startMin
        );
        if (conflict) throw new Error("SLOT_CONFLICT");
      }

      const stylistObj = staffList.find((s) => s.id === chosenStylistId);
      if (!stylistObj) throw new Error("STYLIST_UNAVAILABLE");

      const id = crypto.randomUUID();
      const bookingCode = generateBookingCode();
      const accessToken = generateOpaqueToken(16);

      tx.set(db.collection("appointments").doc(id), {
        bookingCode,
        accessToken,
        customerUserId: session?.id || null,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail || null,
        specialRequests: input.specialRequests || null,
        stylistId: chosenStylistId,
        stylistName: stylistObj.name,
        appointmentDate: input.appointmentDate,
        startTime: input.startTime,
        endTime: minutesToTime(endMin),
        startMin,
        endMin,
        totalDurationMin,
        totalPriceInr,
        status: "confirmed",
        source: input.source || "web",
        paymentStatus: "unpaid",
        paymentMethod: "salon",
        idempotencyKey: input.idempotencyKey || null,
        services: selected.map((s) => ({
          serviceId: s.id,
          name: s.name,
          priceInr:
            s.discountPercent > 0
              ? Math.round(s.priceInr * (1 - s.discountPercent / 100))
              : s.priceInr,
          durationMin: s.durationMin,
        })),
        serviceSummary: selected.map((s) => s.name).join(" + "),
        createdAt: nowInfo.isoNow,
        updatedAt: nowInfo.isoNow,
      });

      return { duplicate: false, id, bookingCode, accessToken };
    });

    const qrDataUrl = await QRCode.toDataURL(
      `MAISON:${created.bookingCode}:${created.accessToken}`,
      { margin: 1, width: 240, color: { dark: "#191916", light: "#F8F6F1" } }
    );

    if (!created.duplicate) {
      await logAudit({
        user: session,
        action: "appointment.created",
        entityType: "appointment",
        entityId: created.id,
        details: { bookingCode: created.bookingCode, date: input.appointmentDate, startTime: input.startTime },
      });
      broadcastEvent("appointment_updated", { appointmentId: created.id });
      broadcastEvent("status_updated");
    }

    return NextResponse.json(
      { id: created.id, bookingCode: created.bookingCode, accessToken: created.accessToken, qrDataUrl, duplicate: created.duplicate },
      { status: created.duplicate ? 200 : 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "FAILED";
    if (msg === "SLOT_CONFLICT" || msg === "SLOT_UNAVAILABLE") {
      return NextResponse.json(
        { error: "Another guest just reserved this stylist for an overlapping time. Please choose another slot." },
        { status: 409 }
      );
    }
    console.error("Firestore booking error:", err);
    return NextResponse.json({ error: "Unable to confirm appointment." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await verifyRequestUser(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const snap = await getAdminDb()
    .collection("appointments")
    .where("customerUserId", "==", session.id)
    .get();
  const bookings = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a: Record<string, unknown>, b: Record<string, unknown>) =>
      String(b.appointmentDate).localeCompare(String(a.appointmentDate))
    );
  return NextResponse.json({ bookings });
}
