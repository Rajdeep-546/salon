import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import QRCode from "qrcode";
import { logAudit, STAFF_ROLES, verifyRequestUser } from "@/lib/auth";
import { broadcastEvent } from "@/lib/events";
import { getAdminDb } from "@/lib/firebase-admin";
import { buildAppointmentIcs } from "@/lib/ics";
import { getSalonSettings } from "@/lib/salon-logic";

export const dynamic = "force-dynamic";

async function loadAuthorized(id: string, token: string | null, req: NextRequest) {
  const db = getAdminDb();
  const snap = await db.collection("appointments").doc(id).get();
  if (!snap.exists) return { error: 404 as const };
  const data = snap.data() || {};
  const session = await verifyRequestUser(req);
  const isStaff = session && STAFF_ROLES.includes(session.role);
  const isOwner = session && data.customerUserId && data.customerUserId === session.id;
  const hasToken = token && token === String(data.accessToken);
  if (!isStaff && !isOwner && !hasToken) return { error: 403 as const };
  return { id: snap.id, data, session };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = req.nextUrl.searchParams.get("token");
  const format = req.nextUrl.searchParams.get("format");
  const loaded = await loadAuthorized(id, token, req);
  if ("error" in loaded) {
    return NextResponse.json(
      { error: loaded.error === 404 ? "Booking not found" : "Access denied" },
      { status: loaded.error }
    );
  }

  const d = loaded.data;
  const settings = await getSalonSettings();
  const services = Array.isArray(d.services) ? d.services : [];

  if (format === "ics") {
    const ics = buildAppointmentIcs({
      bookingCode: String(d.bookingCode),
      title: `${settings.brandName} — ${services.map((s: Record<string, unknown>) => s.name).join(" + ")}`,
      description: `Booking ${d.bookingCode} with ${d.stylistName}. ${settings.bookingPolicy}`,
      location: settings.address,
      dateStr: String(d.appointmentDate),
      startTime: String(d.startTime),
      endTime: String(d.endTime),
    });
    return new NextResponse(ics, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="maison-${d.bookingCode}.ics"`,
      },
    });
  }

  const qrDataUrl = await QRCode.toDataURL(`MAISON:${d.bookingCode}:${d.accessToken}`, {
    margin: 1,
    width: 240,
    color: { dark: "#191916", light: "#F8F6F1" },
  });

  return NextResponse.json({
    booking: {
      id: loaded.id,
      bookingCode: String(d.bookingCode),
      accessToken: String(d.accessToken),
      customerName: String(d.customerName),
      customerPhone: String(d.customerPhone),
      stylistId: String(d.stylistId),
      stylistName: String(d.stylistName),
      stylistDesignation: "Studio Artist",
      appointmentDate: String(d.appointmentDate),
      startTime: String(d.startTime),
      endTime: String(d.endTime),
      totalDurationMin: Number(d.totalDurationMin),
      totalPriceInr: Number(d.totalPriceInr),
      status: String(d.status),
      paymentMethod: String(d.paymentMethod || "salon"),
      services,
    },
    salon: {
      brandName: settings.brandName,
      address: settings.address,
      phone: settings.phone,
      mapsUrl: settings.mapsUrl,
      bookingPolicy: settings.bookingPolicy,
    },
    qrDataUrl,
  });
}

const patchSchema = z.object({
  token: z.string().optional(),
  action: z.enum(["cancel"]),
  reason: z.string().max(240).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const loaded = await loadAuthorized(id, parsed.data.token ?? null, req);
  if ("error" in loaded) return NextResponse.json({ error: "Not authorized" }, { status: loaded.error });

  await getAdminDb().collection("appointments").doc(loaded.id).update({
    status: "cancelled",
    updatedAt: new Date().toISOString(),
  });
  await logAudit({
    user: loaded.session,
    action: "appointment.cancelled",
    entityType: "appointment",
    entityId: loaded.id,
  });
  broadcastEvent("appointment_updated", { appointmentId: loaded.id });
  broadcastEvent("status_updated");
  return NextResponse.json({ ok: true });
}
