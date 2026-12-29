"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, RefreshCw, Users, WifiOff } from "lucide-react";
import type { LiveStatusSummary, SalonService, Stylist } from "@/lib/types";
import { formatInr } from "@/lib/timezone";
import { useLiveEvents } from "@/hooks/useLiveEvents";

interface PublicQueueEntry {
  id: string;
  tokenNumber: string;
  status: string;
  serviceSummary: string;
  stylistName: string | null;
  estimatedDurationMin: number;
  position: number;
}

export function QueueBoardClient({
  initialStatus,
  initialEntries,
  services,
  stylists,
}: {
  initialStatus: LiveStatusSummary;
  initialEntries: PublicQueueEntry[];
  services: SalonService[];
  stylists: Stylist[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [entries, setEntries] = useState(initialEntries);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceId, setServiceId] = useState(services[0]?.id || "");
  const [stylistId, setStylistId] = useState("any");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/queue", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setStatus(data.status);
      setEntries(data.entries || []);
    } catch {
      // ignore offline
    }
  }, []);

  const connected = useLiveEvents((ev) => {
    if (ev.type === "queue_updated" || ev.type === "status_updated") {
      void refresh();
    }
  });

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!navigator.onLine) {
      setError("You are offline. Reconnect to join the live queue.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone,
          serviceIds: [serviceId],
          preferredStylistId: stylistId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not join queue.");
        setSubmitting(false);
        return;
      }
      router.push(`/queue/track/${encodeURIComponent(json.accessToken)}`);
    } catch {
      setError("Network error while joining queue.");
      setSubmitting(false);
    }
  };

  const toneColor =
    status.tone === "available"
      ? "#286044"
      : status.tone === "busy"
      ? "#A65B19"
      : "#A33D3D";

  return (
    <div className="space-y-12">
      {/* Live KPI strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 border border-[#191916]/15 divide-y md:divide-y-0 md:divide-x divide-[#191916]/12 bg-[#F8F6F1]">
        <div className="p-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#716E67]">Salon Status</p>
          <p className="mt-2 font-editorial text-2xl flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: toneColor }} />
            {status.label}
          </p>
          <p className="text-[11px] text-[#716E67] mt-1 font-mono-num">
            {connected ? "Live sync on" : "Reconnecting…"}
          </p>
        </div>
        <div className="p-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#716E67]">Currently Serving</p>
          <p className="font-mono-num text-3xl mt-2">{String(status.currentlyServing).padStart(2, "0")}</p>
          <p className="text-[11px] text-[#716E67] mt-1">In chairs now</p>
        </div>
        <div className="p-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#716E67]">Waiting Guests</p>
          <p className="font-mono-num text-3xl mt-2">{String(status.waitingCount).padStart(2, "0")}</p>
          <p className="text-[11px] text-[#716E67] mt-1">
            {status.availableStylists} of {status.totalActiveStylists} stylists free
          </p>
        </div>
        <div className="p-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#716E67]">Est. Walk-In Wait</p>
          <p className="font-mono-num text-3xl mt-2">
            {status.estimatedWaitMin === 0
              ? "Now"
              : `${status.estimatedWaitMin}–${status.estimatedWaitMax}m`}
          </p>
          <p className="text-[11px] text-[#716E67] mt-1">
            Next slot: {status.nextAppointmentSlot || "Tomorrow"}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Anonymous Live Board */}
        <section className="lg:col-span-7">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-editorial text-3xl text-[#191916] flex items-center gap-2.5">
              <Users className="w-5 h-5 text-[#A48A63]" /> Anonymous Live Board
            </h2>
            <button
              onClick={refresh}
              className="text-xs uppercase tracking-[0.14em] text-[#716E67] hover:text-[#191916] inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          <div className="divide-y divide-[#191916]/12 border-y border-[#191916]/12 bg-[#F8F6F1]">
            {entries.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#716E67]">
                No guests waiting right now. Walk right in!
              </p>
            ) : (
              entries.map((entry) => (
                <div
                  key={entry.id}
                  className="py-4 px-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono-num text-lg font-medium w-20 text-[#191916]">
                      #{entry.tokenNumber}
                    </span>
                    <div>
                      <p className="text-sm text-[#191916]">{entry.serviceSummary}</p>
                      <p className="text-[11px] text-[#716E67] font-mono-num">
                        ~{entry.estimatedDurationMin} min
                        {entry.stylistName ? ` · ${entry.stylistName}` : ""}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] ${
                      entry.status === "in_service"
                        ? "bg-[#286044] text-[#F8F6F1]"
                        : entry.status === "called"
                        ? "bg-[#A48A63] text-[#171613]"
                        : entry.status === "checked_in"
                        ? "bg-[#171613] text-[#F8F6F1]"
                        : "border border-[#191916]/20 text-[#716E67]"
                    }`}
                  >
                    {entry.status.replace("_", " ")}
                  </span>
                </div>
              ))
            )}
          </div>

          <p className="text-[11px] text-[#716E67] mt-4">
            Customer names and contact details are always hidden on the public board. Confirmed appointments remain protected when walk-in chairs are assigned.
          </p>
        </section>

        {/* Join Virtual Queue Form */}
        <section className="lg:col-span-5 bg-[#171613] text-[#F8F6F1] p-7 border border-[#A48A63]/35 h-fit">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#A48A63] mb-2">
            Virtual Queue
          </p>
          <h2 className="font-editorial text-3xl">Take a token</h2>
          <p className="text-xs text-[#E9E3D9]/75 mt-2 leading-relaxed">
            Reserve your place in line before leaving home. Arrive about 10 minutes prior to your estimated chair time.
          </p>

          {status.isQueuePaused ? (
            <div className="mt-6 p-4 border border-[#A33D3D]/60 bg-[#A33D3D]/15 text-sm space-y-3">
              <p className="flex items-center gap-2 font-medium">
                <WifiOff className="w-4 h-4" /> Queue Temporarily Paused
              </p>
              <p className="text-xs text-[#E9E3D9]/80">{status.queuePauseReason}</p>
              <Link
                href="/book"
                className="inline-block px-4 py-2 bg-[#A48A63] text-[#171613] text-[11px] uppercase tracking-[0.14em]"
              >
                Book Scheduled Slot
              </Link>
            </div>
          ) : (
            <form onSubmit={handleJoin} className="space-y-4 mt-6">
              {error && (
                <p role="alert" className="text-xs text-[#f5b7b1] border border-[#A33D3D] p-3">
                  {error}
                </p>
              )}
              <div>
                <label htmlFor="q-name" className="block text-[10px] uppercase tracking-[0.16em] text-[#A48A63] mb-1.5">
                  Your Name *
                </label>
                <input
                  id="q-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2.5 bg-[#191916] border border-[#E9E3D9]/20 text-sm focus:border-[#A48A63] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="q-phone" className="block text-[10px] uppercase tracking-[0.16em] text-[#A48A63] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  id="q-phone"
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 12345"
                  className="w-full px-3.5 py-2.5 bg-[#191916] border border-[#E9E3D9]/20 text-sm font-mono-num focus:border-[#A48A63] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="q-service" className="block text-[10px] uppercase tracking-[0.16em] text-[#A48A63] mb-1.5">
                  Service
                </label>
                <select
                  id="q-service"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#191916] border border-[#E9E3D9]/20 text-sm focus:border-[#A48A63] focus:outline-none"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {formatInr(s.priceInr)} ({s.durationMin}m)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="q-stylist" className="block text-[10px] uppercase tracking-[0.16em] text-[#A48A63] mb-1.5">
                  Preferred Artist
                </label>
                <select
                  id="q-stylist"
                  value={stylistId}
                  onChange={(e) => setStylistId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#191916] border border-[#E9E3D9]/20 text-sm focus:border-[#A48A63] focus:outline-none"
                >
                  <option value="any">Any Available Artist (Fastest)</option>
                  {stylists.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} — {st.designation}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-[#A48A63] text-[#171613] text-xs font-medium uppercase tracking-[0.16em] hover:bg-[#F8F6F1] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Clock className="w-3.5 h-3.5" />
                {submitting ? "Issuing Token…" : "Join Live Queue"}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
