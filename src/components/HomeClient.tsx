"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Clock,
  Plus,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import type {
  GalleryItem,
  LiveStatusSummary,
  SalonService,
  SalonSettings,
  ServiceCategory,
  Stylist,
} from "@/lib/types";
import { formatInr } from "@/lib/timezone";
import { useLiveEvents } from "@/hooks/useLiveEvents";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { ScrollReveal } from "./MotionPrimitives";

interface ReviewItem {
  id: string;
  customer_name: string;
  rating: number;
  comment: string;
  stylist_name?: string | null;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface HomeClientProps {
  initialStatus: LiveStatusSummary;
  settings: SalonSettings;
  categories: ServiceCategory[];
  services: SalonService[];
  stylists: Stylist[];
  gallery: GalleryItem[];
  reviews: ReviewItem[];
  faqs: FaqItem[];
}

export function HomeClient({
  initialStatus,
  settings,
  categories,
  services,
  stylists,
  gallery,
  reviews,
  faqs,
}: HomeClientProps) {
  const [live, setLive] = useState<LiveStatusSummary>(initialStatus);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [galleryCategory, setGalleryCategory] = useState<string>("All");
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(faqs[0]?.id ?? null);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.status) setLive(data.status);
    } catch {
      // ignore offline
    }
  }, []);

  const sseConnected = useLiveEvents((ev) => {
    if (
      ev.type === "status_updated" ||
      ev.type === "queue_updated" ||
      ev.type === "appointment_updated"
    ) {
      void refreshStatus();
    }
  });

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedServices = services.filter((s) => selectedServiceIds.includes(s.id));
  const selectedTotal = selectedServices.reduce((sum, s) => sum + s.priceInr, 0);
  const selectedDuration = selectedServices.reduce((sum, s) => sum + s.durationMin, 0);

  const filteredServices =
    activeCategory === "all"
      ? services.slice(0, 6)
      : services.filter((s) => s.categorySlug === activeCategory);

  const galleryCategories = ["All", ...Array.from(new Set(gallery.map((g) => g.category)))];
  const filteredGallery =
    galleryCategory === "All"
      ? gallery
      : gallery.filter((g) => g.category === galleryCategory);

  const transformation = gallery.find((g) => g.beforeImageUrl);

  const statusColor =
    live.tone === "available"
      ? "#4ADE80"
      : live.tone === "busy"
      ? "#F59E0B"
      : "#F87171";

  return (
    <div className="overflow-x-hidden">
      {/* CINEMATIC HERO — Minimal & airy on phone, refined editorial frosted-glass card on desktop */}
      <section className="relative min-h-[calc(100svh-62px)] lg:min-h-[100svh] flex flex-col justify-end bg-[#171613] text-[#F8F6F1] overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={settings.heroImageUrl}
            alt="MAISON STUDIO architectural salon interior"
            className="w-full h-full object-cover object-center opacity-92"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#171613]/92 via-[#171613]/38 to-[#171613]/20 lg:from-[#171613]/88 lg:via-[#171613]/36 lg:to-[#171613]/26" />
        </div>

        <div className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-6 md:px-10 pt-24 pb-8 sm:pb-11 lg:pt-28 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end">
            {/* Editorial Headline & Primary Actions */}
            <div className="lg:col-span-7">
              <h1 className="font-display text-[clamp(2.55rem,11vw,3.6rem)] lg:text-[clamp(4.2rem,7.2vw,6.8rem)] leading-[0.96] lg:leading-[0.94] tracking-[-0.02em] text-[#F8F6F1] drop-shadow-[0_4px_24px_rgba(0,0,0,0.42)]">
                <span className="block">{settings.heroTitlePrimary}</span>
                <span className="block font-editorial italic font-light text-[#F3EAD8] mt-1">
                  {settings.heroTitleItalic}
                </span>
              </h1>

              <p className="text-[14px] sm:text-base lg:text-lg text-[#F8F6F1]/88 max-w-sm sm:max-w-md lg:max-w-xl leading-relaxed mt-3.5 lg:mt-5 font-normal drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                {settings.heroSubtitle}
              </p>

              {/* Single clean CTA row */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 sm:gap-4 mt-6 lg:mt-7">
                <Link
                  href="/book"
                  style={{ backgroundColor: "#F8F6F1", color: "#171613" }}
                  className="px-4 sm:px-7 py-3.5 lg:py-4 text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-[#DEC49A] transition-colors shadow-lg whitespace-nowrap"
                >
                  Book Slot <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/queue"
                  className="lg:hidden glass-chip px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F8F6F1] inline-flex items-center justify-center gap-2 hover:border-[#DEC49A] hover:text-[#DEC49A] transition-colors whitespace-nowrap"
                >
                  Join Queue
                </Link>
                <Link
                  href="/services"
                  className="hidden lg:inline-flex glass-chip px-7 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#F8F6F1] items-center justify-center gap-2 hover:border-[#DEC49A] hover:text-[#DEC49A] transition-colors whitespace-nowrap"
                >
                  Explore Services
                </Link>
              </div>

              {/* Minimal Mobile-Only Live Status Line (no boxy card) */}
              <Link
                href="/queue"
                aria-label="View live salon queue and status"
                className="lg:hidden mt-6 pt-3.5 border-t border-[#F8F6F1]/22 flex items-center justify-between gap-3 text-[#F8F6F1]/92 active:opacity-75 transition-opacity"
              >
                <span className="inline-flex items-center gap-2 text-[12px] font-medium tracking-[0.02em] min-w-0">
                  <span
                    className="relative w-2 h-2 rounded-full inline-block shrink-0 status-pulse"
                    style={{ backgroundColor: statusColor, color: statusColor }}
                  />
                  <span className="truncate">{live.label}</span>
                  <span className="text-[#F8F6F1]/40">·</span>
                  <span className="font-mono-num text-[#F3EAD8] whitespace-nowrap">
                    {live.estimatedWaitMin === 0
                      ? "No wait"
                      : `${live.estimatedWaitMin}–${live.estimatedWaitMax}m wait`}
                  </span>
                </span>
                <span className="font-mono-num text-[11px] text-[#DEC49A] whitespace-nowrap shrink-0">
                  {live.nextAppointmentSlot
                    ? `Next ${live.nextAppointmentSlot}`
                    : live.opensAt
                    ? `Opens ${live.opensAt}`
                    : "Queue"}
                </span>
              </Link>
            </div>

            {/* Desktop-Only Refined Frosted-Glass Live Status Card */}
            <aside
              aria-label="Live salon status"
              className="hidden lg:block lg:col-span-5 glass-panel p-7 text-[#F8F6F1]"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#F8F6F1]/18">
                <div className="flex items-center gap-2.5">
                  <span
                    className="relative w-2 h-2 rounded-full inline-block status-pulse"
                    style={{ backgroundColor: statusColor, color: statusColor }}
                  />
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#F8F6F1]">
                    {live.label}
                  </span>
                </div>
                <span className="font-mono-num text-xs text-[#F3EAD8]">
                  {live.closesAt
                    ? `Until ${live.closesAt}`
                    : live.opensAt
                    ? `Opens ${live.opensAt}`
                    : "Holiday"}
                </span>
              </div>

              <dl className="grid grid-cols-2 border-b border-[#F8F6F1]/18">
                <div className="py-4 pr-4 border-b border-r border-[#F8F6F1]/12">
                  <dt className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#DEC49A]">
                    Waiting
                  </dt>
                  <dd className="font-mono-num text-2xl font-medium text-[#F8F6F1] mt-1 leading-tight">
                    {String(live.waitingCount).padStart(2, "0")}
                  </dd>
                </div>
                <div className="py-4 pl-5 border-b border-[#F8F6F1]/12">
                  <dt className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#DEC49A]">
                    Walk-In Wait
                  </dt>
                  <dd className="font-mono-num text-2xl font-medium text-[#F8F6F1] mt-1 leading-tight">
                    {live.estimatedWaitMin === 0
                      ? "Now"
                      : `${live.estimatedWaitMin}–${live.estimatedWaitMax}m`}
                  </dd>
                </div>
                <div className="py-4 pr-4 border-r border-[#F8F6F1]/12">
                  <dt className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#DEC49A]">
                    Stylists Free
                  </dt>
                  <dd className="font-mono-num text-xl font-medium text-[#F8F6F1] mt-1 leading-tight">
                    {String(live.availableStylists).padStart(2, "0")}
                    <span className="text-xs font-normal text-[#F3EAD8]/75">
                      {" "}/ {live.totalActiveStylists}
                    </span>
                  </dd>
                </div>
                <div className="py-4 pl-5">
                  <dt className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#DEC49A]">
                    Next Slot
                  </dt>
                  <dd className="font-mono-num text-lg font-medium text-[#F8F6F1] mt-1 leading-tight">
                    {live.nextAppointmentSlot || "Tomorrow"}
                  </dd>
                </div>
              </dl>

              <Link
                href="/queue"
                className="mt-5 w-full py-3.5 px-4 border border-[#F8F6F1]/35 bg-[#F8F6F1]/10 text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-[#F8F6F1]/20 hover:border-[#DEC49A] hover:text-[#DEC49A] transition-colors"
              >
                Join Live Queue <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <div className="mt-4 flex items-center justify-between text-[10.5px] font-medium tracking-[0.08em] uppercase text-[#F8F6F1]/75">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: sseConnected ? "#4ADE80" : "#DEC49A" }}
                  />
                  {sseConnected ? "Live Sync" : "Auto Refresh"}
                </span>
                {live.demoMode && <span className="text-[#DEC49A]">Demo Data</span>}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* EDITORIAL PHILOSOPHY BAND */}
      <section
        id="experience"
        className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-16 md:py-24 border-b border-[#191916]/10"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <p className="md:col-span-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#8F7249]">
            01 — The Experience
          </p>
          <div className="md:col-span-9">
            <h2 className="font-editorial text-[clamp(1.9rem,4.5vw,3.4rem)] leading-[1.14] text-[#191916]">
              Designed like an architectural sanctuary, run with the quiet precision of{" "}
              <span className="italic text-[#8F7249]">real-time scheduling.</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-10 pt-8 border-t border-[#191916]/12">
              {[
                {
                  code: "01 / WAIT LESS",
                  text: "See live chair activity before stepping outside. Join the virtual queue and arrive ten minutes before your turn.",
                },
                {
                  code: "02 / EXACT PRICING",
                  text: "Transparent durations and INR pricing calculated automatically as you pair haircuts, colour, or rituals.",
                },
                {
                  code: "03 / PROTECTED SLOTS",
                  text: "Atomic booking validation ensures zero double-bookings and keeps confirmed appointments strictly on time.",
                },
              ].map((item) => (
                <div key={item.code} className="p-5 border border-[#191916]/10 bg-[#F8F6F1]">
                  <p className="font-mono-num text-xs font-semibold text-[#8F7249] mb-2">
                    {item.code}
                  </p>
                  <p className="text-sm text-[#4E4B45] leading-relaxed">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE SERVICES & CATEGORY CARDS (SMOOTH IMAGE ZOOM) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-16 md:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F7249] mb-2.5">
              02 — Service Menu
            </p>
            <h2 className="font-display text-[clamp(2.1rem,5vw,3.8rem)] leading-[0.98] text-[#191916]">
              Crafted <span className="font-editorial italic font-light">Rituals</span>
            </h2>
          </div>
          <Link
            href="/services"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[#191916] border-b border-[#191916] pb-1 hover:text-[#8F7249] hover:border-[#8F7249] transition-colors inline-flex items-center gap-2 self-start md:self-auto"
          >
            View All {services.length} Services <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Category Filter Strip with smooth animated pill */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-4 mb-8 border-b border-[#191916]/12">
          {[{ slug: "all", name: "Featured" }, ...categories].map((cat) => {
            const active = activeCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                onClick={() => setActiveCategory(cat.slug)}
                className={`relative px-4 py-2 text-xs font-medium uppercase tracking-[0.1em] whitespace-nowrap transition-colors touch-manipulation ${
                  active ? "text-[#F8F6F1]" : "text-[#4E4B45] hover:text-[#191916]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="service-cat-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 34 }}
                    className="absolute inset-0 bg-[#171613]"
                  />
                )}
                <span className="relative z-10">{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Smooth crossfade on category change + smooth image zoom inside cards */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-9"
          >
            {filteredServices.map((srv) => {
              const chosen = selectedServiceIds.includes(srv.id);
              return (
                <article
                  key={srv.id}
                  className="group flex flex-col bg-[#F8F6F1] border border-[#191916]/12"
                >
                  <Link
                    href={`/services/${srv.slug}`}
                    className="block img-zoom-wrap bg-[#E9E3D9] aspect-[4/3]"
                  >
                    <img
                      src={srv.imageUrl}
                      alt={srv.name}
                      className="img-zoom w-full h-full object-cover"
                    />
                  </Link>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8F7249]">
                          {srv.categoryName}
                        </p>
                        <Link href={`/services/${srv.slug}`}>
                          <h3 className="font-editorial text-2xl font-medium text-[#191916] mt-0.5 group-hover:text-[#8F7249] transition-colors">
                            {srv.name}
                          </h3>
                        </Link>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono-num text-base font-semibold text-[#191916]">
                          {srv.isStartingPrice ? "From " : ""}
                          {formatInr(srv.priceInr)}
                        </p>
                        <p className="font-mono-num text-xs font-medium text-[#4E4B45] flex items-center justify-end gap-1 mt-0.5">
                          <Clock className="w-3.5 h-3.5 text-[#8F7249]" /> {srv.durationMin} min
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-[#4E4B45] leading-relaxed mt-3 flex-1">
                      {srv.description}
                    </p>
                    <div className="flex items-center gap-3 mt-5 pt-4 border-t border-[#191916]/10">
                      <button
                        onClick={() => toggleService(srv.id)}
                        className={`flex-1 py-2.5 px-3 text-xs font-semibold uppercase tracking-[0.1em] border transition-colors inline-flex items-center justify-center gap-1.5 touch-manipulation ${
                          chosen
                            ? "bg-[#286044] text-[#F8F6F1] border-[#286044]"
                            : "border-[#191916]/25 text-[#191916] hover:border-[#171613]"
                        }`}
                      >
                        {chosen ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Added
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" /> Select
                          </>
                        )}
                      </button>
                      <Link
                        href={`/book?services=${srv.id}`}
                        className="py-2.5 px-5 bg-[#171613] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#A48A63] hover:text-[#171613] transition-colors"
                      >
                        Book
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Sticky Selection Summary (sits cleanly above persistent mobile bar) */}
        <AnimatePresence>
          {selectedServices.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed bottom-[76px] lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-2xl glass-panel px-4 sm:px-5 py-3.5 text-[#F8F6F1] flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#DEC49A]">
                  {selectedServices.length} Service{selectedServices.length > 1 ? "s" : ""} Selected
                </p>
                <p className="font-mono-num text-sm font-medium mt-0.5">
                  {formatInr(selectedTotal)} · {selectedDuration} min
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={() => setSelectedServiceIds([])}
                  className="text-xs font-medium text-[#F8F6F1]/80 hover:text-[#F8F6F1] underline underline-offset-4"
                >
                  Clear
                </button>
                <Link
                  href={`/book?services=${selectedServiceIds.join(",")}`}
                  className="px-4 sm:px-5 py-2.5 bg-[#F8F6F1] text-[#171613] text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#DEC49A] transition-colors whitespace-nowrap"
                >
                  Book Now
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* MEET THE ARTISTS — HORIZONTAL EDITORIAL STRIP (SMOOTH IMAGE ZOOM) */}
      <section className="bg-[#E9E3D9] py-16 md:py-24 border-y border-[#191916]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F7249] mb-2.5">
                03 — Our Artists
              </p>
              <h2 className="font-display text-[clamp(2.1rem,5vw,3.8rem)] leading-[0.98] text-[#191916]">
                Meet the <span className="font-editorial italic font-light">Hands</span>
              </h2>
            </div>
            <Link
              href="/artists"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-[#191916] border-b border-[#191916] pb-1 hover:text-[#8F7249] hover:border-[#8F7249] transition-colors inline-flex items-center gap-2 self-start md:self-auto"
            >
              All Artists <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-4">
            {stylists.map((artist) => (
              <article
                key={artist.id}
                className="snap-start shrink-0 w-[80vw] max-w-[310px] sm:w-[300px] lg:w-[290px] flex flex-col bg-[#F8F6F1] border border-[#191916]/12 group"
              >
                <Link
                  href={`/artists/${artist.slug}`}
                  className="relative aspect-[3/4] img-zoom-wrap bg-[#171613]"
                >
                  <img
                    src={artist.portraitUrl}
                    alt={`${artist.name}, ${artist.designation}`}
                    className="img-zoom w-full h-full object-cover object-top"
                  />
                  <span
                    className={`absolute top-3.5 left-3.5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#F8F6F1] backdrop-blur-md ${
                      artist.isAvailableNow ? "bg-[#286044]/90" : "bg-[#171613]/78"
                    }`}
                  >
                    {artist.isAvailableNow ? "Available Today" : "By Appointment"}
                  </span>
                </Link>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-editorial text-2xl font-medium text-[#191916] leading-tight">
                        {artist.name}
                      </h3>
                      <p className="text-xs font-medium text-[#4E4B45] mt-1">
                        {artist.designation}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[#191916] inline-flex items-center gap-1 shrink-0">
                      <Star className="w-3.5 h-3.5 fill-[#A48A63] text-[#A48A63]" />
                      {artist.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#4E4B45] mt-3 font-mono-num">
                    {artist.experienceYears} yrs exp · Next: {artist.nextAvailableSlot || "Tomorrow"}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-3 mb-5">
                    {artist.specializations.slice(0, 2).map((sp) => (
                      <span
                        key={sp}
                        className="text-[11px] font-medium border border-[#191916]/20 px-2.5 py-0.5 text-[#4E4B45]"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                  <Link
                    href={`/book?stylist=${artist.id}`}
                    className="mt-auto py-3 px-4 bg-[#171613] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] text-center hover:bg-[#A48A63] hover:text-[#171613] transition-colors"
                  >
                    Book With {artist.name.split(" ")[0]}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* TRANSFORMATION GALLERY (SMOOTH IMAGE ZOOM) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-14">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F7249] mb-2.5">
              04 — Transformation Gallery
            </p>
            <h2 className="font-display text-[clamp(2.1rem,5vw,3.6rem)] leading-[0.98] text-[#191916]">
              Quiet <span className="font-editorial italic font-light">Shifts</span>
            </h2>
            <p className="text-sm text-[#4E4B45] leading-relaxed mt-4">
              Drag the comparison divider to see how thoughtful layering, gloss toning, and botanical hydration reshape movement without harsh processing.
            </p>
            {transformation && (
              <div className="mt-6 pt-5 border-t border-[#191916]/12">
                <p className="font-editorial text-2xl font-medium text-[#191916]">
                  {transformation.title}
                </p>
                <p className="text-xs font-medium text-[#4E4B45] mt-1.5 leading-relaxed">
                  Styled by {transformation.stylistName || "MAISON Team"} · {transformation.caption}
                </p>
                <Link
                  href={
                    transformation.serviceId
                      ? `/book?services=${transformation.serviceId}&stylist=${transformation.stylistId || "any"}`
                      : "/book"
                  }
                  className="mt-5 inline-flex items-center gap-2 px-6 py-3 bg-[#171613] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#A48A63] hover:text-[#171613] transition-colors"
                >
                  Book This Look <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
          <div className="lg:col-span-7">
            {transformation && transformation.beforeImageUrl && (
              <BeforeAfterSlider
                beforeSrc={transformation.beforeImageUrl}
                afterSrc={transformation.imageUrl}
                alt={transformation.title}
              />
            )}
          </div>
        </div>

        {/* Gallery category tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-3 mb-7 border-b border-[#191916]/12">
          {galleryCategories.map((c) => {
            const active = galleryCategory === c;
            return (
              <button
                key={c}
                onClick={() => setGalleryCategory(c)}
                className={`relative px-4 py-2 text-xs font-medium uppercase tracking-[0.1em] whitespace-nowrap transition-colors touch-manipulation ${
                  active ? "text-[#F8F6F1]" : "text-[#4E4B45] hover:text-[#191916]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="gallery-cat-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 34 }}
                    className="absolute inset-0 bg-[#171613]"
                  />
                )}
                <span className="relative z-10">{c}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={galleryCategory}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4"
          >
            {filteredGallery.slice(0, 8).map((item) => (
              <button
                key={item.id}
                onClick={() => setLightboxItem(item)}
                className="group relative aspect-[4/5] img-zoom-wrap bg-[#E9E3D9] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A48A63]"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="img-zoom w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#171613]/85 via-[#171613]/15 to-transparent opacity-90 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3.5 sm:p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#DEC49A]">
                    {item.category}
                  </p>
                  <p className="font-editorial text-base sm:text-lg font-medium text-[#F8F6F1]">
                    {item.title}
                  </p>
                </div>
              </button>
            ))}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* DARK LIVE QUEUE CALLOUT */}
      <section className="bg-[#171613] text-[#F8F6F1] py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#DEC49A] mb-3.5 inline-flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" /> Real-Time Virtual Queue
            </p>
            <h2 className="font-display text-[clamp(2.1rem,5vw,4rem)] leading-[0.98]">
              Skip the lobby.{" "}
              <span className="font-editorial italic font-light text-[#DEC49A]">
                Keep your day.
              </span>
            </h2>
            <p className="text-sm md:text-base text-[#F3EAD8]/88 max-w-xl leading-relaxed mt-5">
              Take your queue token from home and watch your live position update automatically as chairs clear. Confirmed appointments remain protected while giving walk-ins a realistic arrival window.
            </p>
            <div className="flex flex-wrap gap-3 sm:gap-4 mt-7">
              <Link
                href="/queue"
                className="px-6 py-3.5 bg-[#DEC49A] text-[#171613] text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#F8F6F1] transition-colors"
              >
                Open Live Queue Board
              </Link>
              <Link
                href="/queue/track/qt-demo-024"
                className="px-6 py-3.5 border border-[#F8F6F1]/40 text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] hover:border-[#DEC49A] hover:text-[#DEC49A] transition-colors"
              >
                Demo Token #A-024
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 glass-panel p-6 sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#DEC49A] mb-3">
              Live Snapshot
            </p>
            <div className="flex items-baseline justify-between border-b border-[#F8F6F1]/18 pb-4">
              <span className="font-editorial text-2xl text-[#F8F6F1]">Currently Serving</span>
              <span className="font-mono-num text-3xl font-semibold text-[#DEC49A]">
                {String(live.currentlyServing).padStart(2, "0")}
              </span>
            </div>
            <div className="flex items-baseline justify-between border-b border-[#F8F6F1]/18 py-4">
              <span className="font-editorial text-2xl text-[#F8F6F1]">Waiting Guests</span>
              <span className="font-mono-num text-3xl font-semibold text-[#F8F6F1]">
                {String(live.waitingCount).padStart(2, "0")}
              </span>
            </div>
            <div className="flex items-baseline justify-between pt-4">
              <span className="font-editorial text-2xl text-[#F8F6F1]">Est. Walk-In Wait</span>
              <span className="font-mono-num text-lg sm:text-xl font-semibold text-[#171613] bg-[#F8F6F1] px-3 py-1">
                {live.estimatedWaitMin === 0
                  ? "Immediate"
                  : `${live.estimatedWaitMin}–${live.estimatedWaitMax}m`}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* REVIEWS & FAQS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-6">
            <ScrollReveal>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F7249] mb-2.5">
                05 — Client Voices
              </p>
              <h2 className="font-display text-3xl md:text-4xl text-[#191916] mb-8">
                Notes from the <span className="font-editorial italic font-light">Chair</span>
              </h2>
            </ScrollReveal>
            <div className="space-y-7">
              {reviews.slice(0, 3).map((r) => (
                <blockquote key={r.id} className="border-t border-[#191916]/14 pt-5">
                  <div className="flex items-center gap-1 mb-2.5">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-[#A48A63] text-[#A48A63]" />
                    ))}
                  </div>
                  <p className="font-editorial text-xl md:text-2xl text-[#191916] leading-snug">
                    “{r.comment}”
                  </p>
                  <footer className="mt-2.5 text-xs font-medium uppercase tracking-[0.1em] text-[#4E4B45]">
                    {r.customer_name} {r.stylist_name ? `· with ${r.stylist_name}` : ""}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <ScrollReveal>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F7249] mb-2.5">
                06 — Questions
              </p>
              <h2 className="font-display text-3xl md:text-4xl text-[#191916] mb-8">
                Good to <span className="font-editorial italic font-light">Know</span>
              </h2>
            </ScrollReveal>
            <div className="divide-y divide-[#191916]/12 border-y border-[#191916]/12">
              {faqs.map((f) => {
                const open = openFaq === f.id;
                return (
                  <div key={f.id}>
                    <button
                      onClick={() => setOpenFaq(open ? null : f.id)}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left touch-manipulation"
                      aria-expanded={open}
                    >
                      <span className="font-editorial text-xl font-medium text-[#191916]">
                        {f.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#8F7249] shrink-0 transition-transform duration-300 ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <p className="pb-5 text-sm text-[#4E4B45] leading-relaxed">
                            {f.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Lightbox */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-[#171613]/92 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLightboxItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl w-full max-h-[90vh] overflow-y-auto bg-[#F8F6F1] grid grid-cols-1 md:grid-cols-12 relative shadow-2xl"
            >
              <button
                onClick={() => setLightboxItem(null)}
                aria-label="Close lightbox"
                className="absolute top-3 right-3 z-10 w-9 h-9 bg-[#171613] text-[#F8F6F1] flex items-center justify-center hover:bg-[#A48A63]"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="md:col-span-7 aspect-[4/5] bg-[#171613]">
                <img
                  src={lightboxItem.imageUrl}
                  alt={lightboxItem.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="md:col-span-5 p-6 flex flex-col justify-center">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8F7249]">
                  {lightboxItem.category}
                </p>
                <h3 className="font-editorial text-3xl font-medium text-[#191916] mt-2">
                  {lightboxItem.title}
                </h3>
                <p className="text-sm text-[#4E4B45] leading-relaxed mt-3">
                  {lightboxItem.caption}
                </p>
                {lightboxItem.stylistName && (
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#191916] mt-4 pt-4 border-t border-[#191916]/12">
                    Artist: {lightboxItem.stylistName}
                  </p>
                )}
                <Link
                  href={
                    lightboxItem.serviceId
                      ? `/book?services=${lightboxItem.serviceId}&stylist=${lightboxItem.stylistId || "any"}`
                      : "/book"
                  }
                  className="mt-5 py-3 px-5 bg-[#171613] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] text-center hover:bg-[#A48A63] hover:text-[#171613] transition-colors"
                >
                  Book This Look
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
