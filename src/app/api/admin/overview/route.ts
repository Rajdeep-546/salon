import { NextRequest, NextResponse } from "next/server";
import { requireRole, STAFF_ROLES } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase-admin";
import {
  getActivePromotions,
  getCategories,
  getGalleryItems,
  getLiveStatusSummary,
  getSalonConfigDoc,
  getServices,
  getStylists,
} from "@/lib/salon-logic";
import { addDaysToDate, getNowInTimezone } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let user;
  try {
    user = await requireRole(req, STAFF_ROLES);
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: code === 403 ? "Forbidden" : "Unauthorized" }, { status: code });
  }

  const db = getAdminDb();
  const [cfg, liveStatus, stylists, categories, services, gallery, promotions, aptSnap, qSnap, paySnap, usrSnap, auditSnap] =
    await Promise.all([
      getSalonConfigDoc(),
      getLiveStatusSummary(),
      getStylists(true),
      getCategories(),
      getServices(true),
      getGalleryItems(),
      getActivePromotions(),
      db.collection("appointments").get(),
      db.collection("queue_entries").get(),
      db.collection("payments").get(),
      db.collection("users").get(),
      db.collection("audit_logs").get(),
    ]);

  const nowInfo = getNowInTimezone(cfg.timezone);
  const today = nowInfo.dateStr;

  const appointments = aptSnap.docs.map((d) => {
    const a = d.data();
    return {
      id: d.id,
      booking_code: String(a.bookingCode),
      customer_name: String(a.customerName),
      customer_phone: String(a.customerPhone),
      service_summary: String(a.serviceSummary || ""),
      stylist_name: String(a.stylistName || ""),
      appointment_date: String(a.appointmentDate),
      start_time: String(a.startTime),
      total_price_inr: Number(a.totalPriceInr || 0),
      status: String(a.status),
      payment_status: String(a.paymentStatus || "unpaid"),
    };
  }).sort((a, b) => b.appointment_date.localeCompare(a.appointment_date));

  const todayApts = appointments.filter((a) => a.appointment_date === today);

  const queueEntries = qSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((q: Record<string, unknown>) => String(q.queueDate) === today)
    .map((q: Record<string, unknown>) => ({
      id: String(q.id),
      token_number: String(q.tokenNumber),
      token_seq: Number(q.tokenSeq || 0),
      customer_name: String(q.customerName),
      customer_phone: String(q.customerPhone),
      service_summary: String(q.serviceSummary || ""),
      estimated_duration_min: Number(q.estimatedDurationMin || 30),
      status: String(q.status),
    }))
    .sort((a, b) => a.token_seq - b.token_seq);

  const payments = paySnap.docs.map((d) => {
    const p = d.data();
    return {
      id: d.id,
      customer_name: String(p.customerName || "Guest"),
      amount_inr: Number(p.amountInr || 0),
      method: String(p.method || "upi"),
      status: String(p.status || "paid"),
      reference: String(p.reference || ""),
      paid_at: String(p.paidAt || ""),
    };
  }).sort((a, b) => b.paid_at.localeCompare(a.paid_at));

  const todayRevenue = payments
    .filter((p) => p.paid_at.startsWith(today) && p.status === "paid")
    .reduce((sum, p) => sum + p.amount_inr, 0);

  const revenueSeries: Array<{ date: string; label: string; revenue: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDaysToDate(today, -i);
    const total = payments
      .filter((p) => p.paid_at.startsWith(d) && p.status === "paid")
      .reduce((sum, p) => sum + p.amount_inr, 0);
    revenueSeries.push({ date: d, label: d.slice(5), revenue: total });
  }

  const methodBreakdown = payments.reduce<Record<string, number>>((acc, p) => {
    if (p.status === "paid") {
      const m = p.method.toUpperCase();
      acc[m] = (acc[m] ?? 0) + p.amount_inr;
    }
    return acc;
  }, {});

  const customers = usrSnap.docs.map((d) => {
    const u = d.data();
    return {
      id: d.id,
      email: String(u.email || ""),
      full_name: String(u.displayName || "Guest"),
      phone: String(u.phone || ""),
      loyalty_points: Number(u.loyaltyPoints || 0),
      booking_count: appointments.filter((a) => a.customer_name === String(u.displayName || "")).length,
    };
  });

  const auditLogs = auditSnap.docs.map((d) => {
    const l = d.data();
    return {
      id: d.id,
      action: String(l.action || ""),
      actor_email: String(l.actorEmail || ""),
      actor_role: String(l.actorRole || ""),
      created_at: String(l.createdAt || ""),
    };
  }).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50);

  return NextResponse.json({
    user,
    today,
    liveStatus,
    kpis: {
      todayAppointments: todayApts.length,
      waitingCount: liveStatus.waitingCount,
      activeServices: liveStatus.currentlyServing,
      completedToday: todayApts.filter((a) => a.status === "completed").length,
      todayRevenueInr: todayRevenue,
      availableStaff: liveStatus.availableStylists,
      totalStaff: liveStatus.totalActiveStylists,
      cancellationsToday: todayApts.filter((a) => a.status === "cancelled").length,
      avgWaitMin: liveStatus.estimatedWaitMin || 18,
    },
    revenueSeries,
    methodBreakdown: Object.entries(methodBreakdown).map(([method, amount]) => ({ method, amount })),
    appointments,
    queueEntries,
    stylists,
    categories,
    services,
    gallery,
    customers,
    payments,
    promotions,
    hours: cfg.businessHours,
    holidays: cfg.holidays,
    settings: cfg,
    auditLogs,
  });
}
