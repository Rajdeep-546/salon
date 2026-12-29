"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock, MapPin, Navigation } from "lucide-react";
import { useLiveEvents } from "@/hooks/useLiveEvents";
import { SiteNav } from "@/components/SiteNav";
import { formatInr } from "@/lib/timezone";

interface TrackResponse {
  ticket: {
    id: string;
    tokenNumber: string;
    accessToken: string;
    customerName: string;
    serviceSummary: string;
    assignedStylistName: string | null;
    preferredStylistName: string | null;
    estimatedDurationMin: number;
    quotedPriceInr: number;
    status: string;
    checkedIn: boolean;
    manualDelayMin: number;
    customersAhead: number;
    estimatedWaitMin: number;
    estimatedWaitMax: number;
    estimatedServiceTime: string;
    leaveByTime: string;
    progressPercent: number;
  };
  salon: {
    brandName: string;
    address: string;
    phone: string;
    mapsUrl: string;
  };
}

export default function QueueTrackPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [data, setData] = useState<TrackResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/queue/track/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Queue token not found");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while updating queue position.");
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const connected = useLiveEvents((ev) => {
    if (ev.type === "queue_updated" || ev.type === "status_updated") {
      void load();
    }
  });

  const act = async (action: "check_in" | "leave") => {
    if (action === "leave" && !confirm("Leave the virtual queue?")) return;
    setBusy(true);
    await fetch(`/api/queue/track/${encodeURIComponent(data?.ticket.accessToken || token)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(false);
    await load();
  };

  return (
    <>
      <SiteNav brandName={data?.salon.brandName || "MAISON STUDIO"} />
      <main className="pt-28 pb-24 max-w-xl mx-auto px-5">
        {error ? (
          <div className="border border-[#A33D3D]/40 p-8 text-center">
            <p className="font-editorial text-2xl text-[#A33D3D]">{error}</p>
            <Link href="/queue" className="mt-4 inline-block underline text-xs uppercase tracking-[0.14em]">
              View Live Queue
            </Link>
          </div>
        ) : !data ? (
          <p className="text-center text-sm text-[#716E67] py-16">Loading your token…</p>
        ) : (
          <article className="border border-[#191916]/18 bg-[#F8F6F1] shadow-xl">
            <div className="bg-[#171613] text-[#F8F6F1] p-8 text-center">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#A48A63]">
                Your Live Queue Token · {connected ? "Synced" : "Polling"}
              </p>
              <p className="font-display text-6xl tracking-[0.04em] mt-2">
                #{data.ticket.tokenNumber}
              </p>
              <p className="font-editorial italic text-xl text-[#E9E3D9] mt-2">
                {data.ticket.status === "called"
                  ? "Your chair is ready — please proceed inside."
                  : data.ticket.status === "in_service"
                  ? "Currently in service."
                  : data.ticket.status === "completed"
                  ? "Thank you for visiting."
                  : data.ticket.status === "left"
                  ? "You left the virtual queue."
                  : data.ticket.customersAhead === 0
                  ? "You are next in line."
                  : `${data.ticket.customersAhead} customer${data.ticket.customersAhead > 1 ? "s" : ""} ahead of you`}
              </p>
            </div>

            <div className="p-7 space-y-6">
              {/* Progress Bar */}
              <div>
                <div className="flex justify-between text-[10px] uppercase tracking-[0.14em] text-[#716E67] mb-2">
                  <span>Progress</span>
                  <span className="font-mono-num">{data.ticket.progressPercent}%</span>
                </div>
                <div className="h-2 bg-[#E9E3D9] w-full overflow-hidden">
                  <div
                    className="h-full bg-[#A48A63] transition-all duration-700"
                    style={{ width: `${data.ticket.progressPercent}%` }}
                  />
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-4 py-4 border-y border-[#191916]/12">
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#716E67]">
                    Estimated Wait
                  </dt>
                  <dd className="font-mono-num text-xl mt-1">
                    {data.ticket.estimatedWaitMin === 0
                      ? "Ready"
                      : `${data.ticket.estimatedWaitMin}–${data.ticket.estimatedWaitMax} min`}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#716E67]">
                    Est. Service Time
                  </dt>
                  <dd className="font-mono-num text-xl mt-1">
                    {data.ticket.estimatedServiceTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#716E67]">
                    Recommended Leave By
                  </dt>
                  <dd className="font-mono-num text-base text-[#286044] mt-1 inline-flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5" /> {data.ticket.leaveByTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#716E67]">
                    Service
                  </dt>
                  <dd className="text-sm mt-1">
                    {data.ticket.serviceSummary} ·{" "}
                    <span className="font-mono-num">{formatInr(data.ticket.quotedPriceInr)}</span>
                  </dd>
                </div>
              </dl>

              {data.ticket.manualDelayMin > 0 && (
                <p className="text-xs text-[#A65B19] border border-[#A65B19]/30 p-3 bg-[#A65B19]/5">
                  A minor studio delay of ~{data.ticket.manualDelayMin} min has been factored into your estimated time.
                </p>
              )}

              <p className="text-xs text-[#716E67] flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#A48A63] shrink-0 mt-0.5" />
                <span>Please arrive approximately 10 minutes before your turn. {data.salon.address}</span>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {["waiting", "called"].includes(data.ticket.status) && (
                  <button
                    disabled={busy}
                    onClick={() => act("check_in")}
                    className="py-3 bg-[#286044] text-[#F8F6F1] text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 hover:bg-[#1f4d36]"
                  >
                    <CheckCircle2 className="w-4 h-4" /> I’m Here
                  </button>
                )}
                <a
                  href={data.salon.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="py-3 border border-[#191916]/25 text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 hover:border-[#171613]"
                >
                  Directions <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              {["waiting", "checked_in", "called"].includes(data.ticket.status) && (
                <div className="text-center pt-2">
                  <button
                    disabled={busy}
                    onClick={() => act("leave")}
                    className="text-xs uppercase tracking-[0.14em] text-[#A33D3D] hover:underline"
                  >
                    Leave Queue
                  </button>
                </div>
              )}

              <p className="text-[11px] text-[#716E67] text-center flex items-center justify-center gap-1.5">
                <Clock className="w-3 h-3" /> Guest: {data.ticket.customerName}
              </p>
            </div>
          </article>
        )}
      </main>
    </>
  );
}
