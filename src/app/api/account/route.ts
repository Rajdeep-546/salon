import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyRequestUser } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await verifyRequestUser(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getAdminDb();
  const [profileSnap, bookingsSnap, qSnap, ntfSnap, loySnap] = await Promise.all([
    db.collection("users").doc(session.id).get(),
    db.collection("appointments").where("customerUserId", "==", session.id).get(),
    db.collection("queue_entries").where("customerUserId", "==", session.id).get(),
    db.collection("notifications").where("userId", "==", session.id).get(),
    db.collection("loyalty_transactions").where("userId", "==", session.id).get(),
  ]);

  const p = profileSnap.data() || {};
  return NextResponse.json({
    profile: {
      id: session.id,
      email: String(p.email || session.email),
      full_name: String(p.displayName || session.fullName),
      phone: String(p.phone || ""),
      loyalty_points: Number(p.loyaltyPoints || 0),
      notify_sms: 1,
      notify_whatsapp: p.notifyWhatsapp !== false ? 1 : 0,
      notify_email: p.notifyEmail !== false ? 1 : 0,
      notify_push: 0,
    },
    bookings: bookingsSnap.docs.map((d) => {
      const b = d.data();
      const svs = Array.isArray(b.services) ? b.services : [];
      return {
        id: d.id,
        booking_code: String(b.bookingCode),
        access_token: String(b.accessToken),
        stylist_name: String(b.stylistName),
        service_summary: String(b.serviceSummary),
        first_service_id: String((svs[0] as Record<string, unknown>)?.serviceId || ""),
        appointment_date: String(b.appointmentDate),
        start_time: String(b.startTime),
        total_price_inr: Number(b.totalPriceInr || 0),
        status: String(b.status),
        payment_status: String(b.paymentStatus || "unpaid"),
      };
    }),
    queueTickets: qSnap.docs.map((d) => {
      const q = d.data();
      return {
        id: d.id,
        token_number: String(q.tokenNumber),
        access_token: String(q.accessToken),
        service_summary: String(q.serviceSummary),
        status: String(q.status),
        queue_date: String(q.queueDate),
      };
    }),
    notifications: ntfSnap.docs.map((d) => {
      const n = d.data();
      return {
        id: d.id,
        title: String(n.title),
        body: String(n.body),
        channel: String(n.channel || "in_app"),
        is_read: n.isRead ? 1 : 0,
        created_at: String(n.createdAt),
      };
    }),
    loyaltyHistory: loySnap.docs.map((d) => {
      const l = d.data();
      return {
        id: d.id,
        points_delta: Number(l.pointsDelta || 0),
        reason: String(l.reason),
        created_at: String(l.createdAt),
      };
    }),
  });
}

const updateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("profile"),
    fullName: z.string().trim().min(2).max(80),
    phone: z.string().trim().max(24),
    notifyWhatsapp: z.boolean().optional(),
    notifyEmail: z.boolean().optional(),
  }),
  z.object({ action: z.literal("mark_notifications_read") }),
  z.object({
    action: z.literal("review"),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(5).max(500),
  }),
]);

export async function PATCH(req: NextRequest) {
  const session = await verifyRequestUser(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = updateSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const db = getAdminDb();
  const data = parsed.data;
  if (data.action === "profile") {
    await db.collection("users").doc(session.id).update({
      displayName: data.fullName,
      phone: data.phone,
      notifyWhatsapp: Boolean(data.notifyWhatsapp),
      notifyEmail: Boolean(data.notifyEmail),
      updatedAt: new Date().toISOString(),
    });
  } else if (data.action === "mark_notifications_read") {
    const snap = await db.collection("notifications").where("userId", "==", session.id).get();
    const batch = db.batch();
    for (const d of snap.docs) batch.update(d.ref, { isRead: true });
    await batch.commit();
  } else if (data.action === "review") {
    await db.collection("reviews").doc(crypto.randomUUID()).set({
      customerUserId: session.id,
      customerName: session.fullName,
      rating: data.rating,
      comment: data.comment,
      isPublished: true,
      createdAt: new Date().toISOString(),
    });
  }
  return NextResponse.json({ ok: true });
}
