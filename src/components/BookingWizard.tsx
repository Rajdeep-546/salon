"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Sparkles,
  UserCheck,
  WifiOff,
} from "lucide-react";
import type { SalonService, SalonSettings, Stylist, TimeSlotOption } from "@/lib/types";
import { formatInr, formatPrettyDate } from "@/lib/timezone";

interface CalendarDay {
  date: string;
  status: "available" | "closed" | "holiday" | "full";
  holidayLabel: string | null;
  openSlots: number;
}

const STEPS = [
  "Services",
  "Artist",
  "Date",
  "Time",
  "Details",
  "Review",
];

export function BookingWizard({
  services,
  stylists,
  settings,
  initialUser,
}: {
  services: SalonService[];
  stylists: Stylist[];
  settings: SalonSettings;
  initialUser: { fullName: string; phone: string | null; email: string } | null;
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const [step, setStep] = useState(0);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() => {
    const raw = sp.get("services");
    if (!raw) return [];
    return raw.split(",").filter((id) => services.some((s) => s.id === id));
  });
  const [stylistId, setStylistId] = useState<string>(() => sp.get("stylist") || "any");
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [slots, setSlots] = useState<TimeSlotOption[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string>("");

  const [customerName, setCustomerName] = useState(initialUser?.fullName || "");
  const [customerPhone, setCustomerPhone] = useState(initialUser?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(initialUser?.email || "");
  const [specialRequests, setSpecialRequests] = useState("");
  const [promoCode, setPromoCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [idempotencyKey] = useState(() => `bk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const off = () => setIsOffline(true);
    const on = () => setIsOffline(false);
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => {
      window.removeEventListener("offline", off);
      window.removeEventListener("online", on);
    };
  }, []);

  useEffect(() => {
    fetch("/api/availability?mode=calendar")
      .then((r) => r.json())
      .then((data) => {
        const days = (data.days || []) as CalendarDay[];
        setCalendarDays(days);
        const firstOpen = days.find((d) => d.status === "available");
        if (firstOpen) setSelectedDate(firstOpen.date);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedDate || selectedServiceIds.length === 0) return;
    setSlotsLoading(true);
    setSelectedTime("");
    const qs = new URLSearchParams({
      date: selectedDate,
      stylistId,
      serviceIds: selectedServiceIds.join(","),
    });
    fetch(`/api/availability?${qs.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setSlots(data.slots || []))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [selectedDate, stylistId, selectedServiceIds]);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const totalDuration = selectedServices.reduce((sum, s) => sum + s.durationMin, 0);
  const subtotal = selectedServices.reduce((sum, s) => {
    const eff = s.discountPercent > 0 ? Math.round(s.priceInr * (1 - s.discountPercent / 100)) : s.priceInr;
    return sum + eff;
  }, 0);

  const eligibleStylists = useMemo(() => {
    if (selectedServices.length === 0) return stylists;
    return stylists.filter((st) =>
      selectedServices.every((srv) => srv.eligibleStaffIds.includes(st.id))
    );
  }, [stylists, selectedServices]);

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const canProceed = () => {
    if (step === 0) return selectedServiceIds.length > 0;
    if (step === 1) return Boolean(stylistId);
    if (step === 2) return Boolean(selectedDate);
    if (step === 3) return Boolean(selectedTime);
    if (step === 4) return customerName.trim().length >= 2 && customerPhone.trim().length >= 8;
    return true;
  };

  const handleConfirm = async () => {
    if (isOffline) {
      setError("You are offline. Reconnect to confirm your appointment.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { authFetch } = await import("@/lib/firebase-client");
      const res = await authFetch("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          serviceIds: selectedServiceIds,
          stylistId,
          appointmentDate: selectedDate,
          startTime: selectedTime,
          customerName,
          customerPhone,
          customerEmail,
          specialRequests,
          promoCode,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to confirm appointment.");
        setSubmitting(false);
        return;
      }
      router.push(`/booking/confirmation/${data.id}?token=${encodeURIComponent(data.accessToken)}`);
    } catch {
      setError("Network error while confirming. Please retry.");
      setSubmitting(false);
    }
  };

  const chosenStylist = stylists.find((s) => s.id === stylistId);
  const grouped = {
    morning: slots.filter((s) => s.period === "morning"),
    afternoon: slots.filter((s) => s.period === "afternoon"),
    evening: slots.filter((s) => s.period === "evening"),
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {/* Main Stepper Panel */}
      <div className="lg:col-span-8">
        {/* Progress Indicator */}
        <ol className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-5 mb-8 border-b border-[#191916]/12">
          {STEPS.map((label, idx) => {
            const active = idx === step;
            const done = idx < step;
            return (
              <li key={label} className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => idx <= step && setStep(idx)}
                  disabled={idx > step}
                  className={`flex items-center gap-2 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] transition-colors ${
                    active
                      ? "bg-[#171613] text-[#F8F6F1]"
                      : done
                      ? "text-[#286044]"
                      : "text-[#716E67]/70"
                  }`}
                >
                  <span className="font-mono-num">
                    {done ? "✓" : `0${idx + 1}`}
                  </span>
                  {label}
                </button>
              </li>
            );
          })}
        </ol>

        {isOffline && (
          <div className="mb-6 p-4 border border-[#A33D3D]/40 bg-[#A33D3D]/10 text-[#A33D3D] text-xs flex items-center gap-2">
            <WifiOff className="w-4 h-4" />
            Live booking confirmation is paused while you are offline.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 border border-[#A33D3D] bg-[#A33D3D]/8 text-[#A33D3D] text-sm"
          >
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.25 }}
            className="min-h-[360px]"
          >
            {/* STEP 1 — SERVICES */}
            {step === 0 && (
              <div>
                <h2 className="font-editorial text-3xl text-[#191916] mb-2">
                  Select one or more rituals
                </h2>
                <p className="text-sm text-[#716E67] mb-6">
                  Combine services freely — total duration and pricing update automatically.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {services.map((srv) => {
                    const checked = selectedServiceIds.includes(srv.id);
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => toggleService(srv.id)}
                        className={`text-left p-4 border transition-all flex gap-4 items-center ${
                          checked
                            ? "border-[#171613] bg-[#E9E3D9]"
                            : "border-[#191916]/12 bg-[#F8F6F1] hover:border-[#A48A63]"
                        }`}
                      >
                        <img
                          src={srv.imageUrl}
                          alt={srv.name}
                          className="w-16 h-16 object-cover shrink-0 bg-[#E9E3D9]"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-editorial text-xl leading-tight text-[#191916] truncate">
                            {srv.name}
                          </p>
                          <p className="font-mono-num text-xs text-[#716E67] mt-1">
                            {srv.durationMin} min · {srv.isStartingPrice ? "From " : ""}
                            {formatInr(srv.priceInr)}
                          </p>
                        </div>
                        <span
                          className={`w-6 h-6 shrink-0 border flex items-center justify-center ${
                            checked
                              ? "bg-[#171613] border-[#171613] text-[#F8F6F1]"
                              : "border-[#191916]/25"
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2 — STYLIST */}
            {step === 1 && (
              <div>
                <h2 className="font-editorial text-3xl text-[#191916] mb-2">
                  Choose your artist
                </h2>
                <p className="text-sm text-[#716E67] mb-6">
                  Select a preferred specialist or choose Any Available for the earliest slot.
                </p>
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setStylistId("any")}
                    className={`w-full text-left p-5 border flex items-center justify-between transition-colors ${
                      stylistId === "any"
                        ? "border-[#171613] bg-[#E9E3D9]"
                        : "border-[#191916]/12 bg-[#F8F6F1] hover:border-[#A48A63]"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="w-14 h-14 bg-[#171613] text-[#A48A63] flex items-center justify-center">
                        <Sparkles className="w-5 h-5" />
                      </span>
                      <div>
                        <p className="font-editorial text-2xl">Any Available Artist</p>
                        <p className="text-xs text-[#716E67]">
                          Recommended for the fastest available appointment time
                        </p>
                      </div>
                    </div>
                    {stylistId === "any" && <UserCheck className="w-5 h-5 text-[#286044]" />}
                  </button>

                  {(eligibleStylists.length > 0 ? eligibleStylists : stylists).map((st) => {
                    const active = stylistId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStylistId(st.id)}
                        className={`w-full text-left p-4 border flex items-center justify-between gap-4 transition-colors ${
                          active
                            ? "border-[#171613] bg-[#E9E3D9]"
                            : "border-[#191916]/12 bg-[#F8F6F1] hover:border-[#A48A63]"
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={st.portraitUrl}
                            alt={st.name}
                            className="w-14 h-14 object-cover object-top"
                          />
                          <div>
                            <p className="font-editorial text-2xl leading-tight">{st.name}</p>
                            <p className="text-xs text-[#716E67]">
                              {st.designation} · {st.experienceYears} yrs
                            </p>
                            <p className="font-mono-num text-[11px] text-[#286044] mt-0.5">
                              Next open: {st.nextAvailableSlot || "Tomorrow"}
                            </p>
                          </div>
                        </div>
                        {active && <UserCheck className="w-5 h-5 text-[#286044] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 3 — DATE */}
            {step === 2 && (
              <div>
                <h2 className="font-editorial text-3xl text-[#191916] mb-2">
                  Pick a date
                </h2>
                <p className="text-sm text-[#716E67] mb-6">
                  Showing availability up to {settings.advanceBookingDays} days ahead ({settings.timezone}).
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {calendarDays.map((d) => {
                    const active = selectedDate === d.date;
                    const disabled = d.status !== "available";
                    const pretty = formatPrettyDate(d.date).split(",");
                    return (
                      <button
                        key={d.date}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedDate(d.date)}
                        className={`p-3.5 border text-left transition-colors ${
                          disabled
                            ? "border-[#191916]/8 bg-[#E9E3D9]/40 text-[#716E67]/50 cursor-not-allowed"
                            : active
                            ? "bg-[#171613] text-[#F8F6F1] border-[#171613]"
                            : "border-[#191916]/15 bg-[#F8F6F1] hover:border-[#A48A63]"
                        }`}
                      >
                        <p className="text-[10px] uppercase tracking-[0.12em] opacity-75">
                          {pretty[0]}
                        </p>
                        <p className="font-mono-num text-sm font-medium mt-1">
                          {pretty[1]?.trim() || d.date.slice(5)}
                        </p>
                        <p
                          className={`text-[10px] uppercase tracking-[0.08em] mt-2 ${
                            d.status === "holiday"
                              ? "text-[#A33D3D]"
                              : d.status === "available"
                              ? active
                                ? "text-[#A48A63]"
                                : "text-[#286044]"
                              : "text-[#716E67]"
                          }`}
                        >
                          {d.status === "holiday"
                            ? "Holiday"
                            : d.status === "closed"
                            ? "Closed"
                            : d.status === "full"
                            ? "Full"
                            : `${d.openSlots} slots`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 4 — TIME */}
            {step === 3 && (
              <div>
                <h2 className="font-editorial text-3xl text-[#191916] mb-2">
                  Select a time slot
                </h2>
                <p className="text-sm text-[#716E67] mb-6">
                  {selectedDate ? formatPrettyDate(selectedDate) : ""} · Calculated for{" "}
                  <span className="font-mono-num">{totalDuration} min</span> service window plus cleanup buffer.
                </p>

                {slotsLoading ? (
                  <p className="text-sm text-[#716E67] py-12 text-center">Checking live stylist schedules…</p>
                ) : (
                  <div className="space-y-8">
                    {(["morning", "afternoon", "evening"] as const).map((period) => {
                      const list = grouped[period];
                      if (list.length === 0) return null;
                      return (
                        <div key={period}>
                          <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#A48A63] mb-3">
                            {period}
                          </h3>
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                            {list.map((sl) => {
                              const active = selectedTime === sl.time;
                              const disabled = sl.status !== "available";
                              return (
                                <button
                                  key={sl.time}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => setSelectedTime(sl.time)}
                                  className={`py-3 px-2 border text-center transition-colors ${
                                    disabled
                                      ? "border-[#191916]/8 bg-[#E9E3D9]/35 text-[#716E67]/50 cursor-not-allowed line-through"
                                      : active
                                      ? "bg-[#171613] text-[#F8F6F1] border-[#171613]"
                                      : "border-[#191916]/15 bg-[#F8F6F1] hover:border-[#A48A63]"
                                  }`}
                                >
                                  <span className="font-mono-num text-xs block">{sl.label}</span>
                                  {sl.status === "booked" && (
                                    <span className="text-[9px] uppercase tracking-wider no-underline block mt-0.5">
                                      Booked
                                    </span>
                                  )}
                                  {sl.status === "break" && (
                                    <span className="text-[9px] uppercase tracking-wider no-underline block mt-0.5">
                                      Break
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                    {slots.every((s) => s.status !== "available") && (
                      <p className="text-sm text-[#A65B19] border border-[#A65B19]/30 p-4 bg-[#A65B19]/5">
                        No remaining open slots on this date for the selected stylist. Try choosing another date or Any Available Artist.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* STEP 5 — CUSTOMER DETAILS */}
            {step === 4 && (
              <div className="space-y-5 max-w-xl">
                <h2 className="font-editorial text-3xl text-[#191916] mb-1">
                  Guest information
                </h2>
                <p className="text-sm text-[#716E67] mb-6">
                  We only collect what is needed for your appointment ticket and reminders.
                </p>

                <div>
                  <label htmlFor="bk-name" className="block text-[11px] uppercase tracking-[0.14em] text-[#716E67] mb-2">
                    Full Name *
                  </label>
                  <input
                    id="bk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Aarav Nair"
                    className="w-full px-4 py-3 bg-[#F8F6F1] border border-[#191916]/20 focus:border-[#A48A63] focus:outline-none text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="bk-phone" className="block text-[11px] uppercase tracking-[0.14em] text-[#716E67] mb-2">
                    Mobile Number *
                  </label>
                  <input
                    id="bk-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98450 12345"
                    className="w-full px-4 py-3 bg-[#F8F6F1] border border-[#191916]/20 focus:border-[#A48A63] focus:outline-none text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label htmlFor="bk-email" className="block text-[11px] uppercase tracking-[0.14em] text-[#716E67] mb-2">
                    Email (Optional)
                  </label>
                  <input
                    id="bk-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 bg-[#F8F6F1] border border-[#191916]/20 focus:border-[#A48A63] focus:outline-none text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="bk-promo" className="block text-[11px] uppercase tracking-[0.14em] text-[#716E67] mb-2">
                    Promo Code (Optional — try FIRST15)
                  </label>
                  <input
                    id="bk-promo"
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="FIRST15"
                    className="w-full px-4 py-3 bg-[#F8F6F1] border border-[#191916]/20 focus:border-[#A48A63] focus:outline-none text-sm font-mono-num uppercase"
                  />
                </div>

                <div>
                  <label htmlFor="bk-notes" className="block text-[11px] uppercase tracking-[0.14em] text-[#716E67] mb-2">
                    Special Requests (Optional)
                  </label>
                  <textarea
                    id="bk-notes"
                    rows={3}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Allergies, preferred finish, quiet chair request..."
                    className="w-full px-4 py-3 bg-[#F8F6F1] border border-[#191916]/20 focus:border-[#A48A63] focus:outline-none text-sm"
                  />
                </div>
              </div>
            )}

            {/* STEP 6 — REVIEW */}
            {step === 5 && (
              <div className="space-y-6">
                <h2 className="font-editorial text-3xl text-[#191916]">
                  Review your appointment
                </h2>
                <div className="border border-[#191916]/15 bg-[#E9E3D9]/45 p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-[#191916]/10">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#716E67]">Guest</p>
                      <p className="text-base font-medium mt-0.5">{customerName}</p>
                      <p className="font-mono-num text-xs text-[#716E67]">{customerPhone}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#716E67]">Date & Time</p>
                      <p className="text-base font-medium mt-0.5 inline-flex items-center gap-1.5">
                        <CalendarDays className="w-4 h-4 text-[#A48A63]" />
                        {selectedDate ? formatPrettyDate(selectedDate) : ""}
                      </p>
                      <p className="font-mono-num text-xs text-[#716E67]">{selectedTime} IST · {totalDuration} min</p>
                    </div>
                  </div>
                  <div className="space-y-2 pb-5 border-b border-[#191916]/10">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#716E67]">
                      Artist: {chosenStylist ? chosenStylist.name : "Any Available Artist"}
                    </p>
                    {selectedServices.map((s) => (
                      <div key={s.id} className="flex justify-between text-sm">
                        <span>{s.name}</span>
                        <span className="font-mono-num">{formatInr(s.priceInr)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.14em] text-[#286044]">
                        Pay at Studio (Default)
                      </p>
                      <p className="text-[11px] text-[#716E67] mt-0.5">
                        {settings.bookingPolicy}
                      </p>
                    </div>
                    <p className="font-mono-num text-2xl font-medium">
                      {formatInr(subtotal)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Stepper Footer Navigation */}
        <div className="flex items-center justify-between gap-4 mt-10 pt-6 border-t border-[#191916]/12">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="px-5 py-3 border border-[#191916]/20 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 disabled:opacity-40 hover:border-[#171613]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              disabled={!canProceed()}
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="px-7 py-3 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 disabled:opacity-40 hover:bg-[#A48A63] hover:text-[#171613] transition-colors"
            >
              Continue <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting || isOffline}
              onClick={handleConfirm}
              className="px-8 py-3.5 bg-[#286044] text-[#F8F6F1] text-xs font-medium uppercase tracking-[0.16em] inline-flex items-center gap-2 disabled:opacity-50 hover:bg-[#1f4d36] transition-colors"
            >
              {submitting ? "Confirming…" : "Confirm Appointment"}
              <Check className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Persistent Summary Sidebar */}
      <aside className="lg:col-span-4 border border-[#191916]/15 bg-[#E9E3D9]/55 p-6 lg:sticky lg:top-24">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#A48A63] pb-3 border-b border-[#191916]/10">
          Appointment Summary
        </p>

        {selectedServices.length === 0 ? (
          <p className="text-sm text-[#716E67] py-6">
            Select services to calculate duration and pricing.
          </p>
        ) : (
          <ul className="divide-y divide-[#191916]/10 my-3">
            {selectedServices.map((s) => (
              <li key={s.id} className="py-3 flex justify-between gap-2 text-sm">
                <div>
                  <p className="text-[#191916]">{s.name}</p>
                  <p className="font-mono-num text-[11px] text-[#716E67]">{s.durationMin} min</p>
                </div>
                <span className="font-mono-num">{formatInr(s.priceInr)}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-4 border-t border-[#191916]/15 space-y-2 text-xs">
          <div className="flex justify-between text-[#716E67]">
            <span>Artist</span>
            <span className="text-[#191916]">
              {chosenStylist ? chosenStylist.name : "Any Available"}
            </span>
          </div>
          {selectedDate && (
            <div className="flex justify-between text-[#716E67]">
              <span>Date</span>
              <span className="font-mono-num text-[#191916]">{selectedDate}</span>
            </div>
          )}
          {selectedTime && (
            <div className="flex justify-between text-[#716E67]">
              <span>Time</span>
              <span className="font-mono-num text-[#191916]">{selectedTime} IST</span>
            </div>
          )}
          <div className="flex justify-between text-[#716E67]">
            <span>Total Duration</span>
            <span className="font-mono-num text-[#191916] inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> {totalDuration} min
            </span>
          </div>
          <div className="flex justify-between items-baseline pt-3 border-t border-[#191916]/12">
            <span className="uppercase tracking-[0.14em] font-medium">Estimated Total</span>
            <span className="font-mono-num text-xl font-medium text-[#191916]">
              {formatInr(subtotal)}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
