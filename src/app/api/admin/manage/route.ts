import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_ROLES, logAudit, requireRole, STAFF_ROLES } from "@/lib/auth";
import { broadcastEvent } from "@/lib/events";
import { getAdminDb } from "@/lib/firebase-admin";

export async function POST(req: NextRequest) {
  let user;
  try {
    user = await requireRole(req, STAFF_ROLES);
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: code === 403 ? "Forbidden" : "Unauthorized" }, { status: code });
  }

  let body: { action: string; payload?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const p = body.payload ?? {};
  const db = getAdminDb();
  const nowIso = new Date().toISOString();

  const mustAdmin = () => {
    if (!ADMIN_ROLES.includes(user.role)) throw new Error("FORBIDDEN");
  };

  try {
    switch (body.action) {
      case "appointment.status": {
        const id = String(p.id || "");
        const status = String(p.status || "");
        await db.collection("appointments").doc(id).update({ status, updatedAt: nowIso });
        broadcastEvent("appointment_updated", { appointmentId: id });
        broadcastEvent("status_updated");
        break;
      }

      case "appointment.record_payment": {
        const id = String(p.id || "");
        const ref = db.collection("appointments").doc(id);
        const snap = await ref.get();
        if (!snap.exists) throw new Error("NOT_FOUND");
        const apt = snap.data() || {};
        const amount = Number(p.amountInr ?? apt.totalPriceInr ?? 0);
        const method = String(p.method || "upi");
        await ref.update({ paymentStatus: "paid", paymentMethod: method, status: "completed", updatedAt: nowIso });
        await db.collection("payments").doc(crypto.randomUUID()).set({
          appointmentId: id,
          customerName: String(apt.customerName || "Guest"),
          amountInr: amount,
          method,
          status: "paid",
          reference: `TXN-${Date.now().toString().slice(-6)}`,
          paidAt: nowIso,
        });
        broadcastEvent("appointment_updated", { appointmentId: id });
        break;
      }

      case "queue.action": {
        const id = String(p.id || "");
        const op = String(p.op || "");
        const ref = db.collection("queue_entries").doc(id);
        const snap = await ref.get();
        if (!snap.exists) throw new Error("NOT_FOUND");
        const row = snap.data() || {};
        if (op === "call") await ref.update({ status: "called", calledAt: nowIso, updatedAt: nowIso });
        else if (op === "start") await ref.update({ status: "in_service", startedAt: nowIso, updatedAt: nowIso });
        else if (op === "complete") {
          await ref.update({ status: "completed", completedAt: nowIso, updatedAt: nowIso });
          if (p.recordPayment) {
            await db.collection("payments").doc(crypto.randomUUID()).set({
              queueEntryId: id,
              customerName: String(row.customerName || "Walk-In"),
              amountInr: Number(row.quotedPriceInr || 0),
              method: String(p.method || "upi"),
              status: "paid",
              reference: `Q-${String(row.tokenNumber || "")}`,
              paidAt: nowIso,
            });
          }
        } else if (op === "delay") {
          await ref.update({
            manualDelayMin: Math.max(0, Number(row.manualDelayMin || 0) + Number(p.delayMin ?? 10)),
            updatedAt: nowIso,
          });
        } else if (op === "skip") await ref.update({ status: "skipped", updatedAt: nowIso });
        else if (op === "recall") await ref.update({ status: "called", calledAt: nowIso, updatedAt: nowIso });
        else if (op === "remove") await ref.update({ status: "removed", updatedAt: nowIso });
        broadcastEvent("queue_updated", { queueId: id });
        broadcastEvent("status_updated");
        break;
      }

      case "queue.toggle_pause": {
        await db.collection("salon_config").doc("primary").update({
          queuePaused: Boolean(p.paused),
          queuePauseReason: p.reason ? String(p.reason) : null,
          updatedAt: nowIso,
        });
        broadcastEvent("status_updated");
        broadcastEvent("queue_updated");
        break;
      }

      case "status.override": {
        mustAdmin();
        const code = String(p.overrideCode || "auto");
        const activeOverride =
          code === "auto"
            ? null
            : {
                overrideCode: code,
                reason: p.reason ? String(p.reason) : null,
                expiresAt: p.durationHours
                  ? new Date(Date.now() + Number(p.durationHours) * 3600_000).toISOString()
                  : null,
              };
        await db.collection("salon_config").doc("primary").update({ activeOverride, updatedAt: nowIso });
        broadcastEvent("status_updated");
        break;
      }

      case "staff.toggle_availability": {
        await db.collection("stylists").doc(String(p.id || "")).update({
          isAvailableNow: Boolean(p.isAvailableNow),
        });
        broadcastEvent("status_updated");
        break;
      }

      case "staff.upsert": {
        mustAdmin();
        const name = String(p.name || "").trim();
        if (!name) throw new Error("NAME_REQUIRED");
        const id = p.id ? String(p.id) : `staff-${crypto.randomUUID().slice(0, 8)}`;
        const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-3)}`;
        await db.collection("stylists").doc(id).set(
          {
            slug,
            name,
            designation: String(p.designation || "Senior Stylist"),
            bio: String(p.bio || "Bespoke hair & grooming artist."),
            experienceYears: Number(p.experienceYears ?? 4),
            specializations: ["Haircuts", "Styling"],
            portraitUrl: "/images/artist-arjun.jpg",
            rating: 4.9,
            reviewCount: 1,
            isAvailableNow: true,
            isActive: true,
            workStart: "09:30",
            workEnd: "21:00",
            breakStart: "13:30",
            breakEnd: "14:15",
            commissionPercent: 20,
            sortOrder: 99,
            leaveDates: [],
          },
          { merge: true }
        );
        broadcastEvent("content_updated");
        break;
      }

      case "service.upsert": {
        mustAdmin();
        const name = String(p.name || "").trim();
        if (!name) throw new Error("NAME_REQUIRED");
        const id = p.id ? String(p.id) : `srv-${crypto.randomUUID().slice(0, 8)}`;
        const ref = db.collection("services").doc(id);
        const snap = await ref.get();
        if (snap.exists) {
          await ref.update({
            name,
            priceInr: Number(p.priceInr ?? 299),
            durationMin: Number(p.durationMin ?? 30),
            description: String(p.description || snap.data()?.description || ""),
            isActive: p.isActive !== false,
          });
        } else {
          const stSnap = await db.collection("stylists").get();
          const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-3)}`;
          await ref.set({
            categoryId: String(p.categoryId || "cat-haircuts"),
            categoryName: "Services",
            categorySlug: "haircuts",
            name,
            slug,
            description: String(p.description || "Signature studio service."),
            details: String(p.description || ""),
            priceInr: Number(p.priceInr ?? 499),
            isStartingPrice: false,
            durationMin: Number(p.durationMin ?? 45),
            cleanupBufferMin: 10,
            imageUrl: "/images/service-haircut.jpg",
            isFeatured: false,
            isActive: true,
            sortOrder: 99,
            discountPercent: 0,
            eligibleStaffIds: stSnap.docs.map((d) => d.id),
          });
        }
        broadcastEvent("content_updated");
        break;
      }

      case "settings.update": {
        mustAdmin();
        await db.collection("salon_config").doc("primary").update({
          brandName: String(p.brandName || "MAISON STUDIO"),
          tagline: String(p.tagline || ""),
          address: String(p.address || ""),
          phone: String(p.phone || ""),
          email: String(p.email || ""),
          heroTitlePrimary: String(p.heroTitlePrimary || "Good hair."),
          heroTitleItalic: String(p.heroTitleItalic || "Better days."),
          heroSubtitle: String(p.heroSubtitle || ""),
          announcementText: String(p.announcementText || ""),
          announcementActive: Boolean(p.announcementActive),
          bookingPolicy: String(p.bookingPolicy || ""),
          updatedAt: nowIso,
        });
        broadcastEvent("content_updated");
        broadcastEvent("status_updated");
        break;
      }

      case "holiday.add": {
        mustAdmin();
        const cfgRef = db.collection("salon_config").doc("primary");
        const cfgSnap = await cfgRef.get();
        const list = Array.isArray(cfgSnap.data()?.holidays) ? [...cfgSnap.data()!.holidays] : [];
        list.push({ id: crypto.randomUUID(), holiday_date: String(p.date), label: String(p.label || "Holiday") });
        await cfgRef.update({ holidays: list, updatedAt: nowIso });
        broadcastEvent("status_updated");
        break;
      }

      case "holiday.remove": {
        mustAdmin();
        const cfgRef = db.collection("salon_config").doc("primary");
        const cfgSnap = await cfgRef.get();
        const list = (Array.isArray(cfgSnap.data()?.holidays) ? cfgSnap.data()!.holidays : []).filter(
          (h: Record<string, unknown>) => String(h.id) !== String(p.id)
        );
        await cfgRef.update({ holidays: list, updatedAt: nowIso });
        broadcastEvent("status_updated");
        break;
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${body.action}` }, { status: 400 });
    }

    await logAudit({
      user,
      action: body.action,
      entityType: body.action.split(".")[0],
      entityId: p.id ? String(p.id) : null,
      details: p,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "FAILED";
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "NOT_FOUND") return NextResponse.json({ error: "Not found" }, { status: 404 });
    console.error("Admin manage error:", err);
    return NextResponse.json({ error: "Operation failed" }, { status: 400 });
  }
}
