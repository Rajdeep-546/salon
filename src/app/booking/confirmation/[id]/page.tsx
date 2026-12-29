"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MapPin,
  XCircle,
} from "lucide-react";
import { formatInr, formatPrettyDate, formatTime12h } from "@/lib/timezone";
import { SiteNav } from "@/components/SiteNav";

interface TicketData {
  booking: {
    id: string;
    bookingCode: string;
    accessToken: string;
    customerName: string;
    customerPhone: string;
    stylistName: string;
    stylistDesignation: string;
    appointmentDate: string;
    startTime: string;
    endTime: string;
    totalDurationMin: number;
    totalPriceInr: number;
    status: string;
    paymentMethod: string;
    services: Array<{ name: string; priceInr: number; durationMin: number }>;
  };
  salon: {
    brandName: string;
    address: string;
    phone: string;
    mapsUrl: string;
    bookingPolicy: string;
  };
  qrDataUrl: string;
}

export default function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const sp = useSearchParams();
  const token = sp.get("token") || "";

  const [data, setData] = useState<TicketData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const qs = token ? `?token=${encodeURIComponent(token)}` : "";
      const res = await fetch(`/api/bookings/${encodeURIComponent(id)}${qs}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Booking ticket could not be loaded.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading your ticket.");
    }
  }, [id, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCancel = async () => {
    if (!data || !confirm("Are you sure you want to cancel this appointment?")) return;
    setBusy(true);
    const res = await fetch(`/api/bookings/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "cancel",
        token: data.booking.accessToken,
      }),
    });
    setBusy(false);
    if (res.ok) await load();
  };

  return (
    <>
      <SiteNav brandName={data?.salon.brandName || "MAISON STUDIO"} />
      <main className="pt-28 pb-24 max-w-2xl mx-auto px-5">
        {error ? (
          <div className="border border-[#A33D3D]/40 p-8 text-center">
            <p className="font-editorial text-2xl text-[#A33D3D]">{error}</p>
            <Link href="/book" className="mt-5 inline-block underline text-xs uppercase tracking-[0.14em]">
              Return to Booking
            </Link>
          </div>
        ) : !data ? (
          <p className="text-center text-sm text-[#716E67] py-16">Preparing your digital ticket…</p>
        ) : (
          <article className="border border-[#191916]/18 bg-[#F8F6F1] shadow-xl">
            {/* Header */}
            <div className="bg-[#171613] text-[#F8F6F1] p-7 text-center border-b border-[#A48A63]/40">
              {data.booking.status === "cancelled" ? (
                <XCircle className="w-8 h-8 text-[#A33D3D] mx-auto mb-3" />
              ) : (
                <CheckCircle2 className="w-8 h-8 text-[#A48A63] mx-auto mb-3" />
              )}
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#A48A63]">
                {data.booking.status === "cancelled" ? "Appointment Cancelled" : "Digital Appointment Ticket"}
              </p>
              <h1 className="font-display text-3xl mt-1 tracking-[0.06em]">
                {data.booking.bookingCode}
              </h1>
              <p className="text-xs text-[#E9E3D9]/75 mt-1">
                {data.salon.brandName} · Status:{" "}
                <span className="uppercase">{data.booking.status}</span>
              </p>
            </div>

            <div className="p-7 md:p-9 space-y-6">
              <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-[#191916]/12">
                <img
                  src={data.qrDataUrl}
                  alt={`QR Code for booking ${data.booking.bookingCode}`}
                  className="w-32 h-32 border border-[#191916]/15 p-1.5 bg-[#F8F6F1]"
                />
                <div className="text-center sm:text-left">
                  <p className="font-editorial text-2xl text-[#191916]">
                    {data.booking.customerName}
                  </p>
                  <p className="font-mono-num text-sm text-[#191916] mt-1">
                    {formatPrettyDate(data.booking.appointmentDate)}
                  </p>
                  <p className="font-mono-num text-sm text-[#A48A63] inline-flex items-center gap-1.5 mt-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatTime12h(data.booking.startTime)} – {formatTime12h(data.booking.endTime)}
                  </p>
                  <p className="text-xs text-[#716E67] mt-2">
                    Artist: <strong>{data.booking.stylistName}</strong> ({data.booking.stylistDesignation})
                  </p>
                </div>
              </div>

              <div className="space-y-2 pb-5 border-b border-[#191916]/12">
                {data.booking.services.map((s, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span>
                      {s.name}{" "}
                      <span className="text-[#716E67] font-mono-num text-xs">
                        ({s.durationMin}m)
                      </span>
                    </span>
                    <span className="font-mono-num">{formatInr(s.priceInr)}</span>
                  </div>
                ))}
                <div className="flex justify-between items-baseline pt-3 text-base font-medium">
                  <span>Total (Pay at Studio)</span>
                  <span className="font-mono-num text-xl">
                    {formatInr(data.booking.totalPriceInr)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#716E67] flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#A48A63] shrink-0 mt-0.5" />
                <span>{data.salon.address}</span>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <a
                  href={`/api/bookings/${encodeURIComponent(id)}?format=ics&token=${encodeURIComponent(data.booking.accessToken)}`}
                  className="py-3 px-4 bg-[#171613] text-[#F8F6F1] text-[11px] uppercase tracking-[0.14em] flex items-center justify-center gap-2 hover:bg-[#A48A63] hover:text-[#171613] transition-colors"
                >
                  <CalendarPlus className="w-3.5 h-3.5" /> Add to Calendar
                </a>
                <a
                  href={data.salon.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="py-3 px-4 border border-[#191916]/25 text-[11px] uppercase tracking-[0.14em] flex items-center justify-center gap-2 hover:border-[#171613]"
                >
                  Directions <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              {data.booking.status !== "cancelled" && data.booking.status !== "completed" && (
                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#191916]/10 text-xs">
                  <Link
                    href={`/book?services=${data.booking.services.map(() => "").join("")}`}
                    className="uppercase tracking-[0.14em] text-[#716E67] hover:text-[#191916] underline underline-offset-4"
                  >
                    Book Another Slot
                  </Link>
                  <button
                    disabled={busy}
                    onClick={handleCancel}
                    className="uppercase tracking-[0.14em] text-[#A33D3D] hover:underline"
                  >
                    {busy ? "Cancelling…" : "Cancel Appointment"}
                  </button>
                </div>
              )}
            </div>
          </article>
        )}
      </main>
    </>
  );
}
