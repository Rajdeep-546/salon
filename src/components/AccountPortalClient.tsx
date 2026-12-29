"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Bell, Calendar, LogOut, Star, Ticket } from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, authFetch } from "@/lib/firebase-client";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { formatInr, formatPrettyDate, formatTime12h } from "@/lib/timezone";
import { SiteNav } from "@/components/SiteNav";

interface AccountData {
  profile: {
    id: string;
    email: string;
    full_name: string;
    phone: string;
    loyalty_points: number;
    notify_sms: number;
    notify_whatsapp: number;
    notify_email: number;
    notify_push: number;
  };
  bookings: Array<{
    id: string;
    booking_code: string;
    access_token: string;
    stylist_name: string;
    service_summary: string;
    first_service_id: string;
    appointment_date: string;
    start_time: string;
    total_price_inr: number;
    status: string;
    payment_status: string;
  }>;
  queueTickets: Array<{
    id: string;
    token_number: string;
    access_token: string;
    service_summary: string;
    status: string;
    queue_date: string;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    channel: string;
    is_read: number;
    created_at: string;
  }>;
  loyaltyHistory: Array<{
    id: string;
    points_delta: number;
    reason: string;
    created_at: string;
  }>;
}

export function AccountPortalClient({
  defaultTab = "overview",
}: {
  defaultTab?: "overview" | "bookings" | "profile" | "notifications";
}) {
  const router = useRouter();
  const [tab, setTab] = useState(defaultTab);
  const [data, setData] = useState<AccountData | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [unauth, setUnauth] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await authFetch("/api/account");
    if (res.status === 401) {
      setUnauth(true);
      return;
    }
    const json = (await res.json()) as AccountData;
    setUnauth(false);
    setData(json);
    setFullName(json.profile.full_name);
    setPhone(json.profile.phone || "");
    setNotifyWhatsapp(Boolean(json.profile.notify_whatsapp));
    setNotifyEmail(Boolean(json.profile.notify_email));
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthReady(true);
      if (!user) {
        setUnauth(true);
        setData(null);
      } else {
        void load();
      }
    });
    return () => unsub();
  }, [load]);

  const logout = async () => {
    await signOut(auth);
    router.push("/");
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await authFetch("/api/account", {
      method: "PATCH",
      body: JSON.stringify({
        action: "profile",
        fullName,
        phone,
        notifyWhatsapp,
        notifyEmail,
      }),
    });
    setSavedMsg("Profile preferences saved.");
    void load();
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    await authFetch("/api/account", {
      method: "PATCH",
      body: JSON.stringify({
        action: "review",
        rating: reviewRating,
        comment: reviewComment,
      }),
    });
    setReviewComment("");
    setReviewMsg("Thank you — your review is now published.");
  };

  if (!authReady) {
    return (
      <>
        <SiteNav />
        <main className="pt-32 pb-24 max-w-lg mx-auto px-5 text-center text-sm text-[#716E67]">
          Checking sign-in status…
        </main>
      </>
    );
  }

  if (unauth) {
    return (
      <>
        <SiteNav />
        <main className="pt-32 pb-24 max-w-md mx-auto px-5 text-center">
          <h1 className="font-display text-4xl text-[#191916]">Your Account</h1>
          <p className="text-sm text-[#716E67] mt-4 mb-8">
            Sign in with Google to view upcoming appointments, track loyalty points, rebook favorites, and manage notifications.
          </p>
          <GoogleSignInButton onSuccess={() => void load()} />
        </main>
      </>
    );
  }

  return (
    <>
      <SiteNav />
      <main className="pt-28 pb-24 max-w-6xl mx-auto px-5 md:px-10">
        {!data ? (
          <p className="text-sm text-[#716E67] py-16">Loading your sanctuary…</p>
        ) : (
          <>
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#191916]/12">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#A48A63] mb-2">
                  Member Portal
                </p>
                <h1 className="font-display text-4xl md:text-5xl text-[#191916]">
                  {data.profile.full_name}
                </h1>
              </div>
              <div className="flex items-center gap-5">
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#716E67]">
                    Loyalty Points
                  </p>
                  <p className="font-mono-num text-2xl text-[#A48A63] inline-flex items-center gap-1.5">
                    <Award className="w-4 h-4" /> {data.profile.loyalty_points}
                  </p>
                </div>
                <button
                  onClick={logout}
                  className="px-4 py-2 border border-[#191916]/20 text-[11px] uppercase tracking-[0.14em] inline-flex items-center gap-1.5 hover:border-[#A33D3D] hover:text-[#A33D3D]"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>
            </header>

            <nav className="flex gap-2 overflow-x-auto no-scrollbar py-5 border-b border-[#191916]/10 mb-8">
              {(["overview", "bookings", "notifications", "profile"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-4 py-2 text-[11px] uppercase tracking-[0.14em] transition-colors ${
                    tab === t ? "bg-[#171613] text-[#F8F6F1]" : "text-[#716E67] hover:text-[#191916]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </nav>

            {(tab === "overview" || tab === "bookings") && (
              <div className="space-y-10">
                {data.queueTickets.some((q) => ["waiting", "checked_in", "called", "in_service"].includes(q.status)) && (
                  <section className="bg-[#171613] text-[#F8F6F1] p-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <Ticket className="w-6 h-6 text-[#A48A63]" />
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.18em] text-[#A48A63]">
                          Active Live Queue Token
                        </p>
                        <p className="font-display text-2xl">
                          #{data.queueTickets[0].token_number} — {data.queueTickets[0].service_summary}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/queue/track/${encodeURIComponent(data.queueTickets[0].access_token)}`}
                      className="px-5 py-2.5 bg-[#A48A63] text-[#171613] text-xs uppercase tracking-[0.14em]"
                    >
                      Track Live Position
                    </Link>
                  </section>
                )}

                <section>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-editorial text-3xl flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-[#A48A63]" /> Appointments
                    </h2>
                    <Link href="/book" className="text-xs uppercase tracking-[0.14em] underline underline-offset-4">
                      New Booking
                    </Link>
                  </div>
                  <div className="divide-y divide-[#191916]/12 border-y border-[#191916]/12">
                    {data.bookings.length === 0 ? (
                      <p className="py-10 text-sm text-[#716E67]">No appointments yet.</p>
                    ) : (
                      data.bookings.map((b) => (
                        <div key={b.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <p className="font-mono-num text-[11px] text-[#A48A63]">
                              {b.booking_code} · <span className="uppercase">{b.status}</span>
                            </p>
                            <p className="font-editorial text-2xl text-[#191916]">{b.service_summary}</p>
                            <p className="text-xs text-[#716E67] font-mono-num mt-0.5">
                              {formatPrettyDate(b.appointment_date)} at {formatTime12h(b.start_time)} · {b.stylist_name}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono-num text-sm">{formatInr(b.total_price_inr)}</span>
                            <Link
                              href={`/booking/confirmation/${b.id}?token=${encodeURIComponent(b.access_token)}`}
                              className="px-3.5 py-2 border border-[#191916]/20 text-[10px] uppercase tracking-[0.14em] hover:border-[#171613]"
                            >
                              Ticket
                            </Link>
                            <Link
                              href={`/book?services=${b.first_service_id}`}
                              className="px-3.5 py-2 bg-[#171613] text-[#F8F6F1] text-[10px] uppercase tracking-[0.14em] hover:bg-[#A48A63] hover:text-[#171613]"
                            >
                              Rebook
                            </Link>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {tab === "overview" && (
                  <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                    <div className="border border-[#191916]/12 p-6 bg-[#E9E3D9]/40">
                      <h3 className="font-editorial text-2xl mb-4">Loyalty Ledger</h3>
                      <ul className="space-y-3 text-sm">
                        {data.loyaltyHistory.map((l) => (
                          <li key={l.id} className="flex justify-between">
                            <span className="text-[#716E67]">{l.reason}</span>
                            <span className="font-mono-num text-[#286044]">+{l.points_delta}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <form onSubmit={submitReview} className="border border-[#191916]/12 p-6 bg-[#F8F6F1] space-y-4">
                      <h3 className="font-editorial text-2xl">Share Feedback</h3>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setReviewRating(n)}
                            aria-label={`${n} stars`}
                          >
                            <Star
                              className={`w-5 h-5 ${
                                n <= reviewRating ? "fill-[#A48A63] text-[#A48A63]" : "text-[#716E67]/40"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="How was your visit?"
                        className="w-full p-3 border border-[#191916]/20 bg-[#F8F6F1] text-sm"
                      />
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-[#171613] text-[#F8F6F1] text-[11px] uppercase tracking-[0.14em]"
                      >
                        Post Review
                      </button>
                      {reviewMsg && <p className="text-xs text-[#286044]">{reviewMsg}</p>}
                    </form>
                  </section>
                )}
              </div>
            )}

            {tab === "notifications" && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-3xl flex items-center gap-2">
                    <Bell className="w-5 h-5 text-[#A48A63]" /> Notifications
                  </h2>
                  <button
                    onClick={async () => {
                      await authFetch("/api/account", {
                        method: "PATCH",
                        body: JSON.stringify({ action: "mark_notifications_read" }),
                      });
                      void load();
                    }}
                    className="text-xs uppercase tracking-[0.14em] underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-[#191916]/12 border-y border-[#191916]/12">
                  {data.notifications.map((n) => (
                    <div key={n.id} className="py-4">
                      <p className="text-sm font-medium flex items-center gap-2">
                        {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#A48A63]" />}
                        {n.title}
                      </p>
                      <p className="text-xs text-[#716E67] mt-1">{n.body}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {tab === "profile" && (
              <form onSubmit={saveProfile} className="max-w-lg space-y-5 border border-[#191916]/12 p-7 bg-[#F8F6F1]">
                <h2 className="font-editorial text-3xl">Profile & Preferences</h2>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#716E67] mb-1.5">
                    Full Name
                  </label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#191916]/20 bg-[#F8F6F1] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#716E67] mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#191916]/20 bg-[#F8F6F1] text-sm font-mono-num"
                  />
                </div>
                <div className="space-y-2.5 text-sm">
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={notifyWhatsapp}
                      onChange={(e) => setNotifyWhatsapp(e.target.checked)}
                    />
                    WhatsApp queue & reminder updates
                  </label>
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.checked)}
                    />
                    Email confirmations & digital receipts
                  </label>
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.16em]"
                >
                  Save Changes
                </button>
                {savedMsg && <p className="text-xs text-[#286044]">{savedMsg}</p>}
              </form>
            )}
          </>
        )}
      </main>
    </>
  );
}
