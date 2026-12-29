"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Calendar,
  Clock,
  CreditCard,
  Download,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Pause,
  Play,
  Plus,
  Scissors,
  Settings,
  Shield,
  Tag,
  Users,
} from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, authFetch } from "@/lib/firebase-client";
import { useLiveEvents } from "@/hooks/useLiveEvents";
import { formatInr, formatTime12h } from "@/lib/timezone";
import type {
  GalleryItem,
  LiveStatusSummary,
  SalonService,
  SalonSettings,
  ServiceCategory,
  SessionUser,
  Stylist,
} from "@/lib/types";

export type AdminSection =
  | "dashboard"
  | "bookings"
  | "calendar"
  | "queue"
  | "staff"
  | "services"
  | "customers"
  | "payments"
  | "gallery"
  | "content"
  | "promotions"
  | "reports"
  | "settings"
  | "audit-logs";

interface AdminOverviewData {
  user: SessionUser;
  today: string;
  liveStatus: LiveStatusSummary;
  kpis: {
    todayAppointments: number;
    waitingCount: number;
    activeServices: number;
    completedToday: number;
    todayRevenueInr: number;
    availableStaff: number;
    totalStaff: number;
    cancellationsToday: number;
    avgWaitMin: number;
  };
  revenueSeries: Array<{ date: string; label: string; revenue: number }>;
  methodBreakdown: Array<{ method: string; amount: number }>;
  appointments: Array<Record<string, unknown>>;
  queueEntries: Array<Record<string, unknown>>;
  stylists: Stylist[];
  categories: ServiceCategory[];
  services: SalonService[];
  gallery: GalleryItem[];
  customers: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  promotions: Array<Record<string, unknown>>;
  holidays: Array<{ id: string; holiday_date: string; label: string }>;
  settings: SalonSettings;
  auditLogs: Array<Record<string, unknown>>;
}

const navItems: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "bookings", label: "Bookings", icon: Calendar },
  { id: "queue", label: "Live Queue", icon: Clock },
  { id: "staff", label: "Staff", icon: Users },
  { id: "services", label: "Services", icon: Scissors },
  { id: "customers", label: "Customers", icon: Users },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "gallery", label: "Gallery", icon: ImageIcon },
  { id: "promotions", label: "Promotions", icon: Tag },
  { id: "content", label: "Content & CMS", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "audit-logs", label: "Audit Logs", icon: Shield },
];

export function AdminPortal({
  initialSection = "dashboard",
}: {
  initialSection?: AdminSection;
}) {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>(initialSection);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [customerSearch, setCustomerSearch] = useState("");

  // Quick forms
  const [walkinName, setWalkinName] = useState("");
  const [walkinPhone, setWalkinPhone] = useState("");
  const [walkinService, setWalkinService] = useState("");
  const [overrideCode, setOverrideCode] = useState("auto");
  const [overrideReason, setOverrideReason] = useState("");

  const [newServiceName, setNewServiceName] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("499");
  const [newServiceDur, setNewServiceDur] = useState("45");
  const [newServiceCat, setNewServiceCat] = useState("cat-haircuts");

  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffRole, setNewStaffRole] = useState("Senior Stylist");

  const [newHolidayDate, setNewHolidayDate] = useState("");
  const [newHolidayLabel, setNewHolidayLabel] = useState("");

  const [cmsDraft, setCmsDraft] = useState<Partial<SalonSettings>>({});

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const load = useCallback(async () => {
    const res = await authFetch("/api/admin/overview");
    if (res.status === 401 || res.status === 403) {
      setAuthError("Please sign in with the studio owner Google account to access the administration portal.");
      return;
    }
    const json = (await res.json()) as AdminOverviewData;
    setAuthError(null);
    setData(json);
    setCmsDraft(json.settings);
    if (!walkinService && json.services[0]) {
      setWalkinService(json.services[0].id);
    }
  }, [walkinService]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setAuthError("Please sign in with the studio owner Google account to access the administration portal.");
        setData(null);
      } else {
        void load();
      }
    });
    return () => unsub();
  }, [load]);

  useLiveEvents((ev) => {
    if (
      auth.currentUser &&
      (ev.type === "queue_updated" ||
        ev.type === "appointment_updated" ||
        ev.type === "status_updated" ||
        ev.type === "content_updated")
    ) {
      void load();
    }
  });

  const adminCall = async (action: string, payload?: Record<string, unknown>, okMsg?: string) => {
    const res = await authFetch("/api/admin/manage", {
      method: "POST",
      body: JSON.stringify({ action, payload }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Action failed");
      return false;
    }
    if (okMsg) notify(okMsg);
    await load();
    return true;
  };

  const addWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/queue", {
      method: "POST",
      body: JSON.stringify({
        customerName: walkinName,
        customerPhone: walkinPhone,
        serviceIds: [walkinService],
        source: "walkin",
      }),
    });
    if (res.ok) {
      setWalkinName("");
      setWalkinPhone("");
      notify("Walk-in guest added to live queue.");
      await load();
    }
  };

  const logout = async () => {
    await signOut(auth);
    router.push("/admin/login");
  };

  if (authError) {
    return (
      <main className="min-h-screen bg-[#171613] text-[#F8F6F1] flex items-center justify-center p-6">
        <div className="max-w-md border border-[#A48A63]/35 p-8 text-center">
          <Shield className="w-8 h-8 text-[#A48A63] mx-auto mb-3" />
          <h1 className="font-display text-3xl mb-3">Restricted Portal</h1>
          <p className="text-sm text-[#E9E3D9]/75 mb-6">{authError}</p>
          <Link
            href="/admin/login"
            className="inline-block px-6 py-3 bg-[#A48A63] text-[#171613] text-xs uppercase tracking-[0.16em]"
          >
            Go to Staff Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-[#F8F6F1] flex items-center justify-center text-sm text-[#716E67]">
        Loading MAISON STUDIO Console…
      </main>
    );
  }

  const filteredCustomers = data.customers.filter((c) => {
    const q = customerSearch.toLowerCase();
    return (
      !q ||
      String(c.full_name).toLowerCase().includes(q) ||
      String(c.email).toLowerCase().includes(q) ||
      String(c.phone || "").includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#F8F6F1] text-[#191916] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#171613] text-[#E9E3D9] shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#A48A63]/20">
        <div>
          <div className="p-6 border-b border-[#E9E3D9]/10">
            <Link href="/" className="font-display text-xl tracking-[0.18em] text-[#F8F6F1] block">
              {data.settings.brandName}
            </Link>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#A48A63] mt-1">
              {data.user.role.replace("_", " ")} · {data.user.fullName}
            </p>
          </div>
          <nav className="flex lg:flex-col overflow-x-auto no-scrollbar p-2 lg:p-3 gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id || (section === "calendar" && item.id === "bookings");
              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 text-xs uppercase tracking-[0.12em] whitespace-nowrap transition-colors text-left ${
                    active
                      ? "bg-[#A48A63] text-[#171613] font-medium"
                      : "text-[#E9E3D9]/75 hover:bg-[#191916] hover:text-[#F8F6F1]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2 p-4 border-t border-[#E9E3D9]/10 text-xs">
          <Link href="/" className="text-[#E9E3D9]/70 hover:text-[#F8F6F1] py-1">
            ← Customer Site
          </Link>
          <button
            onClick={logout}
            className="flex items-center gap-2 text-[#A48A63] hover:text-[#F8F6F1] py-1 text-left"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 md:p-8 lg:p-10 max-w-6xl w-full mx-auto">
        {toast && (
          <div
            role="status"
            className="fixed top-5 right-5 z-50 bg-[#171613] text-[#F8F6F1] border border-[#A48A63] px-5 py-3 text-xs tracking-wide shadow-xl"
          >
            {toast}
          </div>
        )}

        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#191916]/12">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#A48A63]">
              Console · {data.today} ({data.settings.timezone})
            </p>
            <h1 className="font-display text-3xl md:text-4xl capitalize mt-1">
              {section.replace("-", " ")}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-[#F8F6F1] ${
                data.liveStatus.tone === "available"
                  ? "bg-[#286044]"
                  : data.liveStatus.tone === "busy"
                  ? "bg-[#A65B19]"
                  : "bg-[#A33D3D]"
              }`}
            >
              {data.liveStatus.label}
            </span>
            <a
              href="/api/admin/reports/csv"
              className="px-3.5 py-2 border border-[#191916]/20 text-[10px] uppercase tracking-[0.14em] inline-flex items-center gap-1.5 hover:border-[#171613]"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </a>
          </div>
        </header>

        {/* DASHBOARD */}
        {section === "dashboard" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Today's Appointments", value: data.kpis.todayAppointments },
                { label: "Currently Waiting", value: data.kpis.waitingCount },
                { label: "Active Services", value: data.kpis.activeServices },
                { label: "Completed Today", value: data.kpis.completedToday },
                { label: "Today's Revenue", value: formatInr(data.kpis.todayRevenueInr) },
                { label: "Available Staff", value: `${data.kpis.availableStaff}/${data.kpis.totalStaff}` },
                { label: "Cancellations", value: data.kpis.cancellationsToday },
                { label: "Avg Wait Time", value: `${data.kpis.avgWaitMin} min` },
              ].map((kpi) => (
                <div key={kpi.label} className="border border-[#191916]/12 bg-[#F8F6F1] p-5">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#716E67]">{kpi.label}</p>
                  <p className="font-mono-num text-2xl md:text-3xl font-medium mt-2">{kpi.value}</p>
                </div>
              ))}
            </div>

            {/* Revenue & Method Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 border border-[#191916]/12 bg-[#F8F6F1] p-6">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#A48A63] mb-4">
                  7-Day Settled Revenue (₹)
                </p>
                <div className="h-64 w-full min-w-0" style={{ height: 256, width: "100%" }}>
                  <ResponsiveContainer width="100%" height={256}>
                    <AreaChart data={data.revenueSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D9" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#716E67" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#716E67" }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#A48A63"
                        fill="#E9E3D9"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-4 border border-[#191916]/12 bg-[#F8F6F1] p-6">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#A48A63] mb-4">
                  Payment Mix (₹)
                </p>
                <div className="h-64 w-full min-w-0" style={{ height: 256, width: "100%" }}>
                  <ResponsiveContainer width="100%" height={256}>
                    <BarChart data={data.methodBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D9" />
                      <XAxis dataKey="method" tick={{ fontSize: 11, fill: "#716E67" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#716E67" }} />
                      <Tooltip />
                      <Bar dataKey="amount" fill="#171613" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Quick Status Override Control */}
            <section className="border border-[#191916]/12 bg-[#E9E3D9]/50 p-6">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#A48A63] mb-3">
                Manual Salon Status Override
              </p>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-4">
                  <label className="text-[10px] uppercase tracking-wider text-[#716E67] block mb-1">Mode</label>
                  <select
                    value={overrideCode}
                    onChange={(e) => setOverrideCode(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F6F1] border border-[#191916]/20 text-sm"
                  >
                    <option value="auto">Automatic (Business Hours)</option>
                    <option value="open">Open Now</option>
                    <option value="busy">Busy</option>
                    <option value="closing_soon">Closing Soon</option>
                    <option value="temporarily_closed">Temporarily Closed</option>
                    <option value="staff_break">Staff Break</option>
                    <option value="fully_booked">Fully Booked</option>
                    <option value="appointments_only">Appointments Only</option>
                    <option value="holiday">Holiday</option>
                  </select>
                </div>
                <div className="md:col-span-5">
                  <label className="text-[10px] uppercase tracking-wider text-[#716E67] block mb-1">Optional Customer Message</label>
                  <input
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="e.g. Closed for lunch. Back at 2:00 PM."
                    className="w-full px-3 py-2.5 bg-[#F8F6F1] border border-[#191916]/20 text-sm"
                  />
                </div>
                <div className="md:col-span-3">
                  <button
                    onClick={() =>
                      adminCall(
                        "status.override",
                        { overrideCode, reason: overrideReason, durationHours: 4 },
                        "Studio status updated globally."
                      )
                    }
                    className="w-full py-2.5 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.14em]"
                  >
                    Apply Status
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* BOOKINGS */}
        {(section === "bookings" || section === "calendar") && (
          <div className="space-y-6">
            <div className="overflow-x-auto border border-[#191916]/12 bg-[#F8F6F1]">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#E9E3D9] text-[10px] uppercase tracking-[0.14em] text-[#716E67]">
                  <tr>
                    <th className="p-3.5">Code</th>
                    <th className="p-3.5">Guest</th>
                    <th className="p-3.5">Service</th>
                    <th className="p-3.5">Artist</th>
                    <th className="p-3.5">Date & Time</th>
                    <th className="p-3.5">Total</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#191916]/10">
                  {data.appointments.map((a) => (
                    <tr key={String(a.id)} className="hover:bg-[#E9E3D9]/25">
                      <td className="p-3.5 font-mono-num text-xs">{String(a.booking_code)}</td>
                      <td className="p-3.5">
                        <p className="font-medium">{String(a.customer_name)}</p>
                        <p className="font-mono-num text-[11px] text-[#716E67]">{String(a.customer_phone)}</p>
                      </td>
                      <td className="p-3.5 text-xs">{String(a.service_summary)}</td>
                      <td className="p-3.5 text-xs">{String(a.stylist_name)}</td>
                      <td className="p-3.5 font-mono-num text-xs whitespace-nowrap">
                        {String(a.appointment_date)} · {formatTime12h(String(a.start_time))}
                      </td>
                      <td className="p-3.5 font-mono-num text-xs">
                        {formatInr(Number(a.total_price_inr))}
                        <span className="block text-[10px] text-[#716E67] uppercase">{String(a.payment_status)}</span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider border border-[#191916]/20">
                          {String(a.status)}
                        </span>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                        {a.status === "confirmed" && (
                          <button
                            onClick={() => adminCall("appointment.status", { id: a.id, status: "arrived" }, "Marked arrived")}
                            className="px-2 py-1 border border-[#191916]/20 text-[10px] uppercase"
                          >
                            Arrive
                          </button>
                        )}
                        {["confirmed", "arrived"].includes(String(a.status)) && (
                          <button
                            onClick={() => adminCall("appointment.status", { id: a.id, status: "in_service" }, "Started service")}
                            className="px-2 py-1 bg-[#171613] text-[#F8F6F1] text-[10px] uppercase"
                          >
                            Start
                          </button>
                        )}
                        {a.payment_status !== "paid" && a.status !== "cancelled" && (
                          <button
                            onClick={() =>
                              adminCall("appointment.record_payment", { id: a.id, method: "upi" }, "Payment recorded (UPI)")
                            }
                            className="px-2 py-1 bg-[#286044] text-[#F8F6F1] text-[10px] uppercase"
                          >
                            Pay UPI
                          </button>
                        )}
                        {!["completed", "cancelled"].includes(String(a.status)) && (
                          <button
                            onClick={() => adminCall("appointment.status", { id: a.id, status: "cancelled" }, "Cancelled")}
                            className="px-2 py-1 text-[#A33D3D] text-[10px] uppercase"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* LIVE QUEUE CONTROL DESK */}
        {section === "queue" && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border border-[#191916]/15 bg-[#E9E3D9]/55 p-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#716E67]">Queue Intake</p>
                <p className="font-editorial text-2xl">
                  {data.settings.queuePaused ? "Paused for new online joins" : "Open & accepting virtual tokens"}
                </p>
              </div>
              <button
                onClick={() =>
                  adminCall(
                    "queue.toggle_pause",
                    {
                      paused: !data.settings.queuePaused,
                      reason: !data.settings.queuePaused ? "Temporarily paused by front desk." : null,
                    },
                    !data.settings.queuePaused ? "Queue intake paused." : "Queue intake resumed."
                  )
                }
                className="px-5 py-2.5 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2"
              >
                {data.settings.queuePaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {data.settings.queuePaused ? "Resume Queue" : "Pause Queue"}
              </button>
            </div>

            <form onSubmit={addWalkin} className="grid grid-cols-1 md:grid-cols-4 gap-3 border border-[#191916]/12 bg-[#F8F6F1] p-5 items-end">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#716E67] block mb-1">Walk-In Name</label>
                <input
                  required
                  value={walkinName}
                  onChange={(e) => setWalkinName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#191916]/20 text-sm"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#716E67] block mb-1">Mobile</label>
                <input
                  required
                  value={walkinPhone}
                  onChange={(e) => setWalkinPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-[#191916]/20 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#716E67] block mb-1">Service</label>
                <select
                  value={walkinService}
                  onChange={(e) => setWalkinService(e.target.value)}
                  className="w-full px-3 py-2 border border-[#191916]/20 text-sm"
                >
                  {data.services.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="py-2.5 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Add Walk-In
              </button>
            </form>

            <div className="divide-y divide-[#191916]/12 border border-[#191916]/12 bg-[#F8F6F1]">
              {data.queueEntries.map((q) => (
                <div key={String(q.id)} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span className="font-mono-num text-xl font-medium w-20">#{String(q.token_number)}</span>
                    <div>
                      <p className="font-medium text-sm">
                        {String(q.customer_name)}{" "}
                        <span className="font-mono-num text-xs text-[#716E67]">{String(q.customer_phone)}</span>
                      </p>
                      <p className="text-xs text-[#716E67]">
                        {String(q.service_summary)} · {String(q.estimated_duration_min)}m · Status:{" "}
                        <strong className="uppercase">{String(q.status)}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {["waiting", "checked_in"].includes(String(q.status)) && (
                      <button
                        onClick={() => adminCall("queue.action", { id: q.id, op: "call" }, `Called #${q.token_number}`)}
                        className="px-3 py-1.5 bg-[#A48A63] text-[#171613] text-[10px] uppercase tracking-wider"
                      >
                        Call
                      </button>
                    )}
                    {["waiting", "checked_in", "called"].includes(String(q.status)) && (
                      <button
                        onClick={() => adminCall("queue.action", { id: q.id, op: "start", stylistId: data.stylists[0]?.id }, "Started chair service")}
                        className="px-3 py-1.5 bg-[#171613] text-[#F8F6F1] text-[10px] uppercase tracking-wider"
                      >
                        Start
                      </button>
                    )}
                    {q.status === "in_service" && (
                      <button
                        onClick={() => adminCall("queue.action", { id: q.id, op: "complete", recordPayment: true, method: "upi" }, "Completed & recorded UPI payment")}
                        className="px-3 py-1.5 bg-[#286044] text-[#F8F6F1] text-[10px] uppercase tracking-wider"
                      >
                        Complete + Pay
                      </button>
                    )}
                    {!["completed", "removed", "left"].includes(String(q.status)) && (
                      <>
                        <button
                          onClick={() => adminCall("queue.action", { id: q.id, op: "delay", delayMin: 10 }, "Added +10m delay")}
                          className="px-2.5 py-1.5 border border-[#191916]/20 text-[10px] uppercase"
                        >
                          +10m
                        </button>
                        <button
                          onClick={() => adminCall("queue.action", { id: q.id, op: "skip" }, "Token skipped")}
                          className="px-2.5 py-1.5 border border-[#191916]/20 text-[10px] uppercase"
                        >
                          Skip
                        </button>
                        <button
                          onClick={() => adminCall("queue.action", { id: q.id, op: "remove" }, "Removed from queue")}
                          className="px-2.5 py-1.5 text-[#A33D3D] text-[10px] uppercase"
                        >
                          Remove
                        </button>
                      </>
                    )}
                    {q.status === "skipped" && (
                      <button
                        onClick={() => adminCall("queue.action", { id: q.id, op: "recall" }, "Token recalled")}
                        className="px-3 py-1.5 bg-[#A48A63] text-[#171613] text-[10px] uppercase"
                      >
                        Recall
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STAFF */}
        {section === "staff" && (
          <div className="space-y-8">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await adminCall("staff.upsert", { name: newStaffName, designation: newStaffRole }, "Staff member added");
                setNewStaffName("");
              }}
              className="flex flex-wrap gap-3 border border-[#191916]/12 bg-[#F8F6F1] p-5"
            >
              <input
                required
                placeholder="Stylist full name"
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                className="flex-1 min-w-[200px] px-3 py-2 border border-[#191916]/20 text-sm"
              />
              <input
                placeholder="Designation"
                value={newStaffRole}
                onChange={(e) => setNewStaffRole(e.target.value)}
                className="flex-1 min-w-[180px] px-3 py-2 border border-[#191916]/20 text-sm"
              />
              <button type="submit" className="px-5 py-2 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.14em]">
                Add Artist
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.stylists.map((s) => (
                <div key={s.id} className="border border-[#191916]/12 bg-[#F8F6F1] p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img src={s.portraitUrl} alt={s.name} className="w-16 h-16 object-cover object-top" />
                    <div>
                      <p className="font-editorial text-2xl">{s.name}</p>
                      <p className="text-xs text-[#716E67]">{s.designation}</p>
                      <p className="font-mono-num text-[11px] text-[#716E67] mt-1">
                        {s.workStart}–{s.workEnd} · Commission {s.commissionPercent}%
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      adminCall("staff.toggle_availability", { id: s.id, isAvailableNow: !s.isAvailableNow }, "Availability toggled")
                    }
                    className={`px-3 py-1.5 text-[10px] uppercase tracking-wider text-[#F8F6F1] ${
                      s.isAvailableNow ? "bg-[#286044]" : "bg-[#716E67]"
                    }`}
                  >
                    {s.isAvailableNow ? "Available" : "Off Floor"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SERVICES */}
        {section === "services" && (
          <div className="space-y-8">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await adminCall(
                  "service.upsert",
                  {
                    name: newServiceName,
                    priceInr: Number(newServicePrice),
                    durationMin: Number(newServiceDur),
                    categoryId: newServiceCat,
                  },
                  "Service created"
                );
                setNewServiceName("");
              }}
              className="grid grid-cols-1 md:grid-cols-5 gap-3 border border-[#191916]/12 bg-[#F8F6F1] p-5 items-end"
            >
              <input
                required
                placeholder="Service name"
                value={newServiceName}
                onChange={(e) => setNewServiceName(e.target.value)}
                className="md:col-span-2 px-3 py-2 border border-[#191916]/20 text-sm"
              />
              <select value={newServiceCat} onChange={(e) => setNewServiceCat(e.target.value)} className="px-3 py-2 border border-[#191916]/20 text-sm">
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={newServicePrice}
                  onChange={(e) => setNewServicePrice(e.target.value)}
                  placeholder="₹"
                  className="w-1/2 px-2 py-2 border border-[#191916]/20 text-sm font-mono-num"
                />
                <input
                  type="number"
                  value={newServiceDur}
                  onChange={(e) => setNewServiceDur(e.target.value)}
                  placeholder="min"
                  className="w-1/2 px-2 py-2 border border-[#191916]/20 text-sm font-mono-num"
                />
              </div>
              <button type="submit" className="py-2 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.14em]">
                Add Service
              </button>
            </form>

            <div className="divide-y divide-[#191916]/10 border border-[#191916]/12 bg-[#F8F6F1]">
              {data.services.map((srv) => (
                <div key={srv.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-editorial text-xl">{srv.name}</p>
                    <p className="text-xs text-[#716E67] font-mono-num">
                      {srv.categoryName} · {srv.durationMin} min · {formatInr(srv.priceInr)}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      adminCall("service.upsert", {
                        id: srv.id,
                        name: srv.name,
                        priceInr: srv.priceInr,
                        durationMin: srv.durationMin,
                        description: srv.description,
                        isActive: !srv.isActive,
                      })
                    }
                    className={`px-3 py-1 text-[10px] uppercase tracking-wider border ${
                      srv.isActive ? "border-[#286044] text-[#286044]" : "border-[#A33D3D] text-[#A33D3D]"
                    }`}
                  >
                    {srv.isActive ? "Active" : "Archived"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CUSTOMERS */}
        {section === "customers" && (
          <div className="space-y-5">
            <input
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Search customers by name, email, or phone…"
              className="w-full max-w-md px-4 py-2.5 border border-[#191916]/20 bg-[#F8F6F1] text-sm"
            />
            <div className="divide-y divide-[#191916]/10 border border-[#191916]/12 bg-[#F8F6F1]">
              {filteredCustomers.map((c) => (
                <div key={String(c.id)} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{String(c.full_name)}</p>
                    <p className="text-xs text-[#716E67] font-mono-num">
                      {String(c.email)} · {String(c.phone || "—")}
                    </p>
                  </div>
                  <div className="flex items-center gap-6 text-xs font-mono-num">
                    <span>{Number(c.booking_count)} bookings</span>
                    <span className="text-[#A48A63]">{Number(c.loyalty_points)} pts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PAYMENTS / REPORTS */}
        {(section === "payments" || section === "reports") && (
          <div className="space-y-6">
            <div className="overflow-x-auto border border-[#191916]/12 bg-[#F8F6F1]">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#E9E3D9] text-[10px] uppercase tracking-[0.14em] text-[#716E67]">
                  <tr>
                    <th className="p-3.5">Date</th>
                    <th className="p-3.5">Guest / Summary</th>
                    <th className="p-3.5">Method</th>
                    <th className="p-3.5">Reference</th>
                    <th className="p-3.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#191916]/10">
                  {data.payments.map((p) => (
                    <tr key={String(p.id)}>
                      <td className="p-3.5 font-mono-num text-xs">{String(p.paid_at).slice(0, 10)}</td>
                      <td className="p-3.5 text-xs">{String(p.customer_name)}</td>
                      <td className="p-3.5 text-xs uppercase">{String(p.method)}</td>
                      <td className="p-3.5 font-mono-num text-xs text-[#716E67]">{String(p.reference)}</td>
                      <td className="p-3.5 font-mono-num text-right">{formatInr(Number(p.amount_inr))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* GALLERY */}
        {section === "gallery" && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {data.gallery.map((g) => (
              <div key={g.id} className="border border-[#191916]/12 bg-[#F8F6F1]">
                <img src={g.imageUrl} alt={g.title} className="w-full aspect-[4/5] object-cover" />
                <div className="p-3">
                  <p className="font-editorial text-lg">{g.title}</p>
                  <p className="text-[10px] uppercase tracking-wider text-[#A48A63]">{g.category}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PROMOTIONS */}
        {section === "promotions" && (
          <div className="divide-y divide-[#191916]/12 border border-[#191916]/12 bg-[#F8F6F1]">
            {data.promotions.map((pr) => (
              <div key={String(pr.id)} className="p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono-num text-sm font-medium text-[#A48A63]">{String(pr.code)}</p>
                  <p className="font-editorial text-2xl">{String(pr.title)}</p>
                  <p className="text-xs text-[#716E67]">{String(pr.description)}</p>
                </div>
                <span className="font-mono-num text-lg">{Number(pr.discount_percent)}% OFF</span>
              </div>
            ))}
          </div>
        )}

        {/* CONTENT CMS & SETTINGS */}
        {(section === "content" || section === "settings") && (
          <div className="space-y-8 max-w-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void adminCall("settings.update", cmsDraft, "Site branding & settings saved.");
              }}
              className="space-y-4 border border-[#191916]/12 bg-[#F8F6F1] p-6"
            >
              <h2 className="font-editorial text-2xl mb-2">Brand & Website CMS</h2>
              {(
                [
                  ["brandName", "Brand Name"],
                  ["tagline", "Tagline"],
                  ["heroTitlePrimary", "Hero Headline (Line 1)"],
                  ["heroTitleItalic", "Hero Headline (Italic Line 2)"],
                  ["heroSubtitle", "Hero Subtitle"],
                  ["announcementText", "Top Announcement Banner"],
                  ["address", "Studio Address"],
                  ["phone", "Phone Number"],
                  ["email", "Contact Email"],
                  ["bookingPolicy", "Booking Policy"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#716E67] mb-1">
                    {label}
                  </label>
                  <input
                    value={String(cmsDraft[key] ?? "")}
                    onChange={(e) => setCmsDraft((d) => ({ ...d, [key]: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#191916]/20 text-sm bg-[#F8F6F1]"
                  />
                </div>
              ))}
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(cmsDraft.announcementActive)}
                  onChange={(e) => setCmsDraft((d) => ({ ...d, announcementActive: e.target.checked }))}
                />
                Show top announcement banner
              </label>
              <button type="submit" className="px-6 py-3 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.16em]">
                Publish Changes
              </button>
            </form>

            <section className="border border-[#191916]/12 bg-[#F8F6F1] p-6 space-y-4">
              <h2 className="font-editorial text-2xl">Holidays & Closures</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminCall("holiday.add", { date: newHolidayDate, label: newHolidayLabel }, "Holiday added");
                  setNewHolidayDate("");
                  setNewHolidayLabel("");
                }}
                className="flex flex-wrap gap-2"
              >
                <input
                  type="date"
                  required
                  value={newHolidayDate}
                  onChange={(e) => setNewHolidayDate(e.target.value)}
                  className="px-3 py-2 border border-[#191916]/20 text-sm font-mono-num"
                />
                <input
                  required
                  placeholder="Closure reason"
                  value={newHolidayLabel}
                  onChange={(e) => setNewHolidayLabel(e.target.value)}
                  className="flex-1 px-3 py-2 border border-[#191916]/20 text-sm"
                />
                <button type="submit" className="px-4 py-2 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-wider">
                  Add
                </button>
              </form>
              <ul className="divide-y divide-[#191916]/10 text-sm">
                {data.holidays.map((h) => (
                  <li key={h.id} className="py-2 flex items-center justify-between">
                    <span>
                      <strong className="font-mono-num">{h.holiday_date}</strong> — {h.label}
                    </span>
                    <button
                      onClick={() => adminCall("holiday.remove", { id: h.id }, "Holiday removed")}
                      className="text-xs text-[#A33D3D]"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {/* AUDIT LOGS */}
        {section === "audit-logs" && (
          <div className="divide-y divide-[#191916]/10 border border-[#191916]/12 bg-[#F8F6F1]">
            {data.auditLogs.length === 0 ? (
              <p className="p-8 text-sm text-[#716E67]">Audit logs require Manager or Super Admin access.</p>
            ) : (
              data.auditLogs.map((log) => (
                <div key={String(log.id)} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono-num text-[#A48A63] uppercase">{String(log.action)}</span>
                    <span className="text-[#716E67] ml-2">by {String(log.actor_email)} ({String(log.actor_role)})</span>
                  </div>
                  <span className="font-mono-num text-[#716E67]">
                    {String(log.created_at).slice(0, 19).replace("T", " ")}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
