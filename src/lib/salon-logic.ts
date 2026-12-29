import { getAdminDb } from "./firebase-admin";
import { ensureSeeded } from "./firestore-seed";
import type {
  GalleryItem,
  LiveStatusSummary,
  SalonLiveStatusCode,
  SalonService,
  SalonSettings,
  ServiceCategory,
  Stylist,
  TimeSlotOption,
} from "./types";
import {
  addDaysToDate,
  formatTime12h,
  getDayOfWeekForDate,
  getNowInTimezone,
  minutesToTime,
  timeToMinutes,
} from "./timezone";

export interface SalonConfigDoc extends SalonSettings {
  businessHours: Array<{
    day_of_week: number;
    is_open: number;
    open_time: string;
    close_time: string;
  }>;
  holidays: Array<{ id: string; holiday_date: string; label: string }>;
  activeOverride: {
    overrideCode: SalonLiveStatusCode;
    reason: string | null;
    expiresAt: string | null;
  } | null;
  faqs: Array<{ id: string; question: string; answer: string }>;
}

export async function getSalonConfigDoc(): Promise<SalonConfigDoc> {
  await ensureSeeded();
  const snap = await getAdminDb().collection("salon_config").doc("primary").get();
  const d = (snap.data() || {}) as Record<string, unknown>;
  return {
    id: String(d.id || "settings-primary"),
    brandName: String(d.brandName || "MAISON STUDIO"),
    tagline: String(d.tagline || ""),
    address: String(d.address || ""),
    city: String(d.city || "Bengaluru"),
    phone: String(d.phone || ""),
    email: String(d.email || ""),
    whatsapp: String(d.whatsapp || ""),
    mapsUrl: String(d.mapsUrl || ""),
    timezone: String(d.timezone || "Asia/Kolkata"),
    currency: String(d.currency || "INR"),
    advanceBookingDays: Number(d.advanceBookingDays ?? 30),
    slotIntervalMin: Number(d.slotIntervalMin ?? 15),
    reservationTtlMin: Number(d.reservationTtlMin ?? 10),
    cancellationHours: Number(d.cancellationHours ?? 2),
    queuePaused: Boolean(d.queuePaused),
    queuePauseReason: d.queuePauseReason ? String(d.queuePauseReason) : null,
    maxQueueCapacity: Number(d.maxQueueCapacity ?? 18),
    accentColor: String(d.accentColor || "#A48A63"),
    demoMode: Boolean(d.demoMode),
    heroTitlePrimary: String(d.heroTitlePrimary || "Good hair."),
    heroTitleItalic: String(d.heroTitleItalic || "Better days."),
    heroSubtitle: String(d.heroSubtitle || ""),
    heroImageUrl: String(d.heroImageUrl || "/images/hero-salon.jpg"),
    announcementText: String(d.announcementText || ""),
    announcementActive: Boolean(d.announcementActive),
    instagramUrl: String(d.instagramUrl || ""),
    bookingPolicy: String(d.bookingPolicy || ""),
    businessHours: Array.isArray(d.businessHours) ? d.businessHours : [],
    holidays: Array.isArray(d.holidays) ? d.holidays : [],
    activeOverride: (d.activeOverride as SalonConfigDoc["activeOverride"]) || null,
    faqs: Array.isArray(d.faqs) ? d.faqs : [],
  };
}

export async function getSalonSettings(): Promise<SalonSettings> {
  const doc = await getSalonConfigDoc();
  return {
    id: doc.id,
    brandName: doc.brandName,
    tagline: doc.tagline,
    address: doc.address,
    city: doc.city,
    phone: doc.phone,
    email: doc.email,
    whatsapp: doc.whatsapp,
    mapsUrl: doc.mapsUrl,
    timezone: doc.timezone,
    currency: doc.currency,
    advanceBookingDays: doc.advanceBookingDays,
    slotIntervalMin: doc.slotIntervalMin,
    reservationTtlMin: doc.reservationTtlMin,
    cancellationHours: doc.cancellationHours,
    queuePaused: doc.queuePaused,
    queuePauseReason: doc.queuePauseReason,
    maxQueueCapacity: doc.maxQueueCapacity,
    accentColor: doc.accentColor,
    demoMode: doc.demoMode,
    heroTitlePrimary: doc.heroTitlePrimary,
    heroTitleItalic: doc.heroTitleItalic,
    heroSubtitle: doc.heroSubtitle,
    heroImageUrl: doc.heroImageUrl,
    announcementText: doc.announcementText,
    announcementActive: doc.announcementActive,
    instagramUrl: doc.instagramUrl,
    bookingPolicy: doc.bookingPolicy,
  };
}

export async function getCategories(): Promise<ServiceCategory[]> {
  await ensureSeeded();
  const snap = await getAdminDb()
    .collection("categories")
    .orderBy("sortOrder", "asc")
    .get();
  return snap.docs.map((doc) => {
    const r = doc.data();
    return {
      id: doc.id,
      name: String(r.name),
      slug: String(r.slug),
      description: String(r.description || ""),
      sortOrder: Number(r.sortOrder || 0),
    };
  });
}

export async function getServices(includeInactive = false): Promise<SalonService[]> {
  await ensureSeeded();
  const snap = await getAdminDb()
    .collection("services")
    .orderBy("sortOrder", "asc")
    .get();
  return snap.docs
    .map((doc) => {
      const r = doc.data();
      return {
        id: doc.id,
        categoryId: String(r.categoryId),
        categoryName: String(r.categoryName || ""),
        categorySlug: String(r.categorySlug || ""),
        name: String(r.name),
        slug: String(r.slug),
        description: String(r.description || ""),
        details: String(r.details || ""),
        priceInr: Number(r.priceInr || 0),
        isStartingPrice: Boolean(r.isStartingPrice),
        durationMin: Number(r.durationMin || 30),
        cleanupBufferMin: Number(r.cleanupBufferMin ?? 10),
        imageUrl: String(r.imageUrl || "/images/service-haircut.jpg"),
        isFeatured: Boolean(r.isFeatured),
        isActive: r.isActive !== false,
        sortOrder: Number(r.sortOrder || 0),
        discountPercent: Number(r.discountPercent || 0),
        eligibleStaffIds: Array.isArray(r.eligibleStaffIds) ? r.eligibleStaffIds.map(String) : [],
      };
    })
    .filter((s) => includeInactive || s.isActive);
}

export async function getGalleryItems(): Promise<GalleryItem[]> {
  await ensureSeeded();
  const snap = await getAdminDb()
    .collection("gallery")
    .orderBy("sortOrder", "asc")
    .get();
  return snap.docs
    .map((doc) => {
      const r = doc.data();
      return {
        id: doc.id,
        title: String(r.title),
        category: String(r.category),
        imageUrl: String(r.imageUrl),
        beforeImageUrl: r.beforeImageUrl ? String(r.beforeImageUrl) : null,
        stylistId: r.stylistId ? String(r.stylistId) : null,
        stylistName: r.stylistName ? String(r.stylistName) : undefined,
        serviceId: r.serviceId ? String(r.serviceId) : null,
        serviceName: r.serviceName ? String(r.serviceName) : undefined,
        caption: String(r.caption || ""),
        consentGranted: r.consentGranted !== false,
        isFeatured: Boolean(r.isFeatured),
        sortOrder: Number(r.sortOrder || 0),
      };
    })
    .filter((g) => g.consentGranted);
}

export function getBusinessHoursFromConfig(
  cfg: SalonConfigDoc,
  dateStr: string
): {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  holidayLabel: string | null;
} {
  const hol = cfg.holidays.find((h) => h.holiday_date === dateStr);
  if (hol) {
    return { isOpen: false, openTime: "10:00", closeTime: "20:00", holidayLabel: hol.label };
  }
  const dow = getDayOfWeekForDate(dateStr);
  const bh = cfg.businessHours.find((h) => h.day_of_week === dow);
  if (!bh || !bh.is_open) {
    return { isOpen: false, openTime: "10:00", closeTime: "20:00", holidayLabel: null };
  }
  return { isOpen: true, openTime: bh.open_time, closeTime: bh.close_time, holidayLabel: null };
}

export function computeSlotsPure(params: {
  cfg: SalonConfigDoc;
  staffList: Array<{
    id: string;
    workStart: string;
    workEnd: string;
    breakStart: string | null;
    breakEnd: string | null;
    leaveDates?: string[];
  }>;
  activeAppointments: Array<{ stylistId: string; startMin: number; endMin: number }>;
  dateStr: string;
  totalDurationMin: number;
  bufferMin?: number;
  stylistId?: string | null;
  eligibleStaffIds?: string[];
}): TimeSlotOption[] {
  const nowInfo = getNowInTimezone(params.cfg.timezone);
  const hours = getBusinessHoursFromConfig(params.cfg, params.dateStr);
  if (!hours.isOpen) return [];

  const duration = Math.max(15, params.totalDurationMin);
  const buffer = params.bufferMin ?? 10;
  const interval = Math.max(15, params.cfg.slotIntervalMin);
  const openMin = timeToMinutes(hours.openTime);
  const closeMin = timeToMinutes(hours.closeTime);

  let staff = params.staffList.filter(
    (s) => !(s.leaveDates || []).includes(params.dateStr)
  );
  if (params.stylistId && params.stylistId !== "any") {
    staff = staff.filter((s) => s.id === params.stylistId);
  } else if (params.eligibleStaffIds && params.eligibleStaffIds.length > 0) {
    const allowed = new Set(params.eligibleStaffIds);
    staff = staff.filter((s) => allowed.has(s.id));
  }
  if (staff.length === 0) return [];

  const busyByStaff = new Map<string, Array<[number, number]>>();
  for (const a of params.activeAppointments) {
    const list = busyByStaff.get(a.stylistId) ?? [];
    list.push([a.startMin, a.endMin + buffer]);
    busyByStaff.set(a.stylistId, list);
  }

  const isToday = params.dateStr === nowInfo.dateStr;
  const slots: TimeSlotOption[] = [];

  for (let start = openMin; start + duration <= closeMin; start += interval) {
    const end = start + duration;
    const period: TimeSlotOption["period"] =
      start < 12 * 60 ? "morning" : start < 17 * 60 ? "afternoon" : "evening";

    if (isToday && start < nowInfo.minutesNow + 10) {
      slots.push({
        time: minutesToTime(start),
        label: formatTime12h(minutesToTime(start)),
        period,
        status: "past",
        stylistIds: [],
      });
      continue;
    }

    const freeStaff: string[] = [];
    let allOnBreak = true;
    let sawEligibleWorking = false;

    for (const s of staff) {
      const ws = timeToMinutes(s.workStart);
      const we = timeToMinutes(s.workEnd);
      if (start < ws || end > we) continue;
      sawEligibleWorking = true;

      const bs = s.breakStart ? timeToMinutes(s.breakStart) : -1;
      const be = s.breakEnd ? timeToMinutes(s.breakEnd) : -1;
      if (bs >= 0 && be > bs && start < be && end > bs) continue;
      allOnBreak = false;

      const intervals = busyByStaff.get(s.id) ?? [];
      if (!intervals.some(([a, b]) => start < b && end > a)) {
        freeStaff.push(s.id);
      }
    }

    if (!sawEligibleWorking) continue;
    slots.push({
      time: minutesToTime(start),
      label: formatTime12h(minutesToTime(start)),
      period,
      status: freeStaff.length > 0 ? "available" : allOnBreak ? "break" : "booked",
      stylistIds: freeStaff,
    });
  }

  return slots;
}

export async function getActiveAppointmentsForDate(dateStr: string) {
  await ensureSeeded();
  const snap = await getAdminDb()
    .collection("appointments")
    .where("appointmentDate", "==", dateStr)
    .get();
  return snap.docs
    .map((d) => d.data())
    .filter((a) => !["cancelled", "no_show", "completed"].includes(String(a.status)))
    .map((a) => ({
      stylistId: String(a.stylistId),
      startMin: Number(a.startMin),
      endMin: Number(a.endMin),
    }));
}

export async function getStylists(includeInactive = false): Promise<Stylist[]> {
  await ensureSeeded();
  const db = getAdminDb();
  const [cfg, staffSnap, servicesSnap] = await Promise.all([
    getSalonConfigDoc(),
    db.collection("stylists").orderBy("sortOrder", "asc").get(),
    db.collection("services").get(),
  ]);
  const nowInfo = getNowInTimezone(cfg.timezone);
  const activeApts = await getActiveAppointmentsForDate(nowInfo.dateStr);

  const servicesByStaff = new Map<string, string[]>();
  for (const sdoc of servicesSnap.docs) {
    const s = sdoc.data();
    const list = Array.isArray(s.eligibleStaffIds) ? s.eligibleStaffIds.map(String) : [];
    for (const sid of list) {
      const arr = servicesByStaff.get(sid) ?? [];
      arr.push(sdoc.id);
      servicesByStaff.set(sid, arr);
    }
  }

  const allStaff = staffSnap.docs.map((doc) => {
    const r = doc.data();
    return {
      id: doc.id,
      slug: String(r.slug),
      name: String(r.name),
      designation: String(r.designation || ""),
      bio: String(r.bio || ""),
      experienceYears: Number(r.experienceYears || 3),
      specializations: Array.isArray(r.specializations) ? r.specializations.map(String) : [],
      portraitUrl: String(r.portraitUrl || "/images/artist-arjun.jpg"),
      rating: Number(r.rating || 4.9),
      reviewCount: Number(r.reviewCount || 0),
      isAvailableNow: Boolean(r.isAvailableNow),
      isActive: r.isActive !== false,
      workStart: String(r.workStart || "09:30"),
      workEnd: String(r.workEnd || "21:00"),
      breakStart: r.breakStart ? String(r.breakStart) : null,
      breakEnd: r.breakEnd ? String(r.breakEnd) : null,
      commissionPercent: Number(r.commissionPercent || 20),
      leaveDates: Array.isArray(r.leaveDates) ? r.leaveDates.map(String) : [],
      serviceIds: servicesByStaff.get(doc.id) ?? [],
    };
  });

  return allStaff
    .filter((s) => includeInactive || s.isActive)
    .map((s) => {
      const slots = computeSlotsPure({
        cfg,
        staffList: [s],
        activeAppointments: activeApts,
        dateStr: nowInfo.dateStr,
        totalDurationMin: 30,
        bufferMin: 5,
        stylistId: s.id,
      });
      const firstOpen = slots.find((sl) => sl.status === "available");
      return {
        id: s.id,
        name: s.name,
        slug: s.slug,
        designation: s.designation,
        bio: s.bio,
        experienceYears: s.experienceYears,
        specializations: s.specializations,
        portraitUrl: s.portraitUrl,
        rating: s.rating,
        reviewCount: s.reviewCount,
        isAvailableNow: s.isAvailableNow,
        isActive: s.isActive,
        workStart: s.workStart,
        workEnd: s.workEnd,
        breakStart: s.breakStart,
        breakEnd: s.breakEnd,
        commissionPercent: s.commissionPercent,
        serviceIds: s.serviceIds,
        nextAvailableSlot: firstOpen ? firstOpen.label : null,
      };
    });
}

export async function calculateTimeSlots(params: {
  dateStr: string;
  totalDurationMin: number;
  bufferMin?: number;
  stylistId?: string | null;
  eligibleStaffIds?: string[];
}): Promise<TimeSlotOption[]> {
  await ensureSeeded();
  const db = getAdminDb();
  const [cfg, staffSnap, activeApts] = await Promise.all([
    getSalonConfigDoc(),
    db.collection("stylists").get(),
    getActiveAppointmentsForDate(params.dateStr),
  ]);
  const staffList = staffSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((s: Record<string, unknown>) => s.isActive !== false)
    .map((s: Record<string, unknown>) => ({
      id: String(s.id),
      workStart: String(s.workStart || "09:30"),
      workEnd: String(s.workEnd || "21:00"),
      breakStart: s.breakStart ? String(s.breakStart) : null,
      breakEnd: s.breakEnd ? String(s.breakEnd) : null,
      leaveDates: Array.isArray(s.leaveDates) ? s.leaveDates.map(String) : [],
    }));
  return computeSlotsPure({
    cfg,
    staffList,
    activeAppointments: activeApts,
    dateStr: params.dateStr,
    totalDurationMin: params.totalDurationMin,
    bufferMin: params.bufferMin,
    stylistId: params.stylistId,
    eligibleStaffIds: params.eligibleStaffIds,
  });
}

export async function getLiveStatusSummary(): Promise<LiveStatusSummary> {
  await ensureSeeded();
  const db = getAdminDb();
  const cfg = await getSalonConfigDoc();
  const nowInfo = getNowInTimezone(cfg.timezone);
  const hours = getBusinessHoursFromConfig(cfg, nowInfo.dateStr);

  const [qSnap, staffSnap, todayApts] = await Promise.all([
    db.collection("queue_entries").where("queueDate", "==", nowInfo.dateStr).get(),
    db.collection("stylists").get(),
    getActiveAppointmentsForDate(nowInfo.dateStr),
  ]);

  let currentlyServing = 0;
  let waitingCount = 0;
  let waitingDur = 0;
  let activeRemainingSum = 0;

  for (const doc of qSnap.docs) {
    const q = doc.data();
    const st = String(q.status);
    const dur = Number(q.estimatedDurationMin || 30) + Number(q.manualDelayMin || 0);
    if (st === "in_service") {
      currentlyServing += 1;
      const elapsed = q.startedAt
        ? Math.max(0, (Date.now() - new Date(String(q.startedAt)).getTime()) / 60000)
        : dur * 0.4;
      activeRemainingSum += Math.max(5, dur - elapsed);
    } else if (["waiting", "checked_in", "called"].includes(st)) {
      waitingCount += 1;
      waitingDur += dur;
    }
  }

  const activeStaff = staffSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((s: Record<string, unknown>) => s.isActive !== false);
  const availOnFloor = activeStaff.filter((s: Record<string, unknown>) => Boolean(s.isAvailableNow)).length;
  const totalActiveStylists = activeStaff.length;
  const availableStylists = Math.max(0, availOnFloor - currentlyServing);
  const effectiveCapacity = Math.max(1, availOnFloor);

  const rawWait =
    waitingCount === 0 && availableStylists > 0
      ? 0
      : Math.round((activeRemainingSum + waitingDur) / effectiveCapacity);
  const estimatedWaitMin = rawWait === 0 ? 0 : Math.max(10, Math.round(rawWait / 5) * 5);
  const estimatedWaitMax = rawWait === 0 ? 10 : estimatedWaitMin + 10;

  const staffForSlots = activeStaff.map((s: Record<string, unknown>) => ({
    id: String(s.id),
    workStart: String(s.workStart || "09:30"),
    workEnd: String(s.workEnd || "21:00"),
    breakStart: s.breakStart ? String(s.breakStart) : null,
    breakEnd: s.breakEnd ? String(s.breakEnd) : null,
    leaveDates: Array.isArray(s.leaveDates) ? s.leaveDates.map(String) : [],
  }));

  const todaySlots = computeSlotsPure({
    cfg,
    staffList: staffForSlots,
    activeAppointments: todayApts,
    dateStr: nowInfo.dateStr,
    totalDurationMin: 30,
  });
  let nextSlotObj = todaySlots.find((s) => s.status === "available");
  let nextSlotLabel: string | null = nextSlotObj ? nextSlotObj.label : null;
  if (!nextSlotLabel) {
    const tomDate = addDaysToDate(nowInfo.dateStr, 1);
    const tomApts = await getActiveAppointmentsForDate(tomDate);
    const tomSlots = computeSlotsPure({
      cfg,
      staffList: staffForSlots,
      activeAppointments: tomApts,
      dateStr: tomDate,
      totalDurationMin: 30,
    });
    nextSlotObj = tomSlots.find((s) => s.status === "available");
    nextSlotLabel = nextSlotObj ? `Tomorrow ${nextSlotObj.label}` : null;
  }

  const openMin = timeToMinutes(hours.openTime);
  const closeMin = timeToMinutes(hours.closeTime);
  let code: SalonLiveStatusCode = "open";
  let label = "Open Now";
  let message = `Closes at ${formatTime12h(hours.closeTime)}. Walk-ins & bookings welcome.`;
  let tone: LiveStatusSummary["tone"] = "available";

  const ov = cfg.activeOverride;
  const ovActive = ov && (!ov.expiresAt || ov.expiresAt > nowInfo.isoNow);

  if (ovActive && ov) {
    code = ov.overrideCode;
    const statusLabels: Record<SalonLiveStatusCode, { label: string; tone: LiveStatusSummary["tone"] }> = {
      open: { label: "Open Now", tone: "available" },
      busy: { label: "Busy", tone: "busy" },
      closing_soon: { label: "Closing Soon", tone: "busy" },
      closed: { label: "Closed", tone: "closed" },
      temporarily_closed: { label: "Temporarily Closed", tone: "closed" },
      staff_break: { label: "Staff Break", tone: "busy" },
      fully_booked: { label: "Fully Booked", tone: "closed" },
      appointments_only: { label: "Appointments Only", tone: "busy" },
      holiday: { label: "Holiday", tone: "closed" },
    };
    const meta = statusLabels[code] ?? { label: "Open Now", tone: "available" };
    label = meta.label;
    tone = meta.tone;
    message = ov.reason || `Status set manually to ${label}.`;
  } else if (hours.holidayLabel) {
    code = "holiday";
    label = "Holiday";
    tone = "closed";
    message = `Closed today for ${hours.holidayLabel}. We reopen tomorrow.`;
  } else if (!hours.isOpen || nowInfo.minutesNow < openMin || nowInfo.minutesNow >= closeMin) {
    code = "closed";
    label = "Closed";
    tone = "closed";
    if (hours.isOpen && nowInfo.minutesNow < openMin) {
      message = `Opens today at ${formatTime12h(hours.openTime)}. Pre-book your preferred slot anytime.`;
    } else {
      const tom = getBusinessHoursFromConfig(cfg, addDaysToDate(nowInfo.dateStr, 1));
      message = `Closed for today. We reopen tomorrow at ${formatTime12h(tom.openTime)}.`;
    }
  } else if (closeMin - nowInfo.minutesNow <= 45) {
    code = "closing_soon";
    label = "Closing Soon";
    tone = "busy";
    message = `Closing at ${formatTime12h(hours.closeTime)}. Remaining queue capacity is limited.`;
  } else if (waitingCount >= 4 || (availableStylists === 0 && currentlyServing > 0)) {
    code = "busy";
    label = "Busy";
    tone = "busy";
    message = nextSlotLabel
      ? `Currently busy. Earliest available appointment is ${nextSlotLabel}.`
      : `High demand right now. Estimated walk-in wait is ${estimatedWaitMin}–${estimatedWaitMax} min.`;
  } else if (!todaySlots.some((s) => s.status === "available")) {
    code = "fully_booked";
    label = "Fully Booked";
    tone = "closed";
    message = nextSlotLabel ? `Today is fully booked. Next slot: ${nextSlotLabel}.` : "Today is fully booked.";
  }

  let isQueuePaused = cfg.queuePaused;
  let queuePauseReason = cfg.queuePauseReason;
  if (["closed", "holiday", "temporarily_closed", "appointments_only"].includes(code)) {
    isQueuePaused = true;
    queuePauseReason = queuePauseReason || message;
  } else if (waitingCount >= cfg.maxQueueCapacity) {
    isQueuePaused = true;
    queuePauseReason = "Queue is temporarily at maximum capacity.";
  }

  return {
    code,
    label,
    message,
    tone,
    opensAt: hours.isOpen ? formatTime12h(hours.openTime) : null,
    closesAt: hours.isOpen ? formatTime12h(hours.closeTime) : null,
    isQueuePaused,
    queuePauseReason,
    maxQueueCapacity: cfg.maxQueueCapacity,
    currentlyServing,
    waitingCount,
    availableStylists,
    totalActiveStylists,
    estimatedWaitMin,
    estimatedWaitMax,
    nextAppointmentSlot: nextSlotLabel,
    timezone: cfg.timezone,
    updatedAt: nowInfo.isoNow,
    overrideActive: Boolean(ovActive),
    overrideReason: ovActive ? ov?.reason ?? null : null,
    demoMode: cfg.demoMode,
  };
}

export async function getPublicQueueBoard() {
  await ensureSeeded();
  const cfg = await getSalonConfigDoc();
  const nowInfo = getNowInTimezone(cfg.timezone);
  const status = await getLiveStatusSummary();
  const snap = await getAdminDb()
    .collection("queue_entries")
    .where("queueDate", "==", nowInfo.dateStr)
    .get();

  const orderRank: Record<string, number> = {
    in_service: 1,
    called: 2,
    checked_in: 3,
    waiting: 4,
  };

  const entries = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((e: Record<string, unknown>) =>
      ["in_service", "called", "checked_in", "waiting"].includes(String(e.status))
    )
    .sort((a: Record<string, unknown>, b: Record<string, unknown>) => {
      const ra = orderRank[String(a.status)] ?? 9;
      const rb = orderRank[String(b.status)] ?? 9;
      if (ra !== rb) return ra - rb;
      return Number(a.tokenSeq || 0) - Number(b.tokenSeq || 0);
    })
    .map((e: Record<string, unknown>, idx) => ({
      id: String(e.id),
      tokenNumber: String(e.tokenNumber),
      status: String(e.status),
      serviceSummary: String(e.serviceSummary || ""),
      stylistName: e.assignedStylistName ? String(e.assignedStylistName) : null,
      estimatedDurationMin: Number(e.estimatedDurationMin || 30),
      position: idx + 1,
      isAnonymous: true,
    }));

  return { status, dateStr: nowInfo.dateStr, entries };
}

export async function getPublishedReviews() {
  await ensureSeeded();
  const snap = await getAdminDb().collection("reviews").get();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((r: Record<string, unknown>) => r.isPublished !== false)
    .slice(0, 12)
    .map((r: Record<string, unknown>) => ({
      id: String(r.id),
      customer_name: String(r.customerName || "Guest"),
      rating: Number(r.rating || 5),
      comment: String(r.comment || ""),
      stylist_name: r.stylistName ? String(r.stylistName) : null,
    }));
}

export async function getActivePromotions() {
  await ensureSeeded();
  const snap = await getAdminDb().collection("promotions").get();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((p: Record<string, unknown>) => p.isActive !== false)
    .map((p: Record<string, unknown>) => ({
      id: String(p.id),
      code: String(p.code),
      title: String(p.title),
      description: String(p.description || ""),
      discount_percent: Number(p.discountPercent || 0),
      min_spend_inr: Number(p.minSpendInr || 0),
      valid_until: p.validUntil ? String(p.validUntil) : null,
    }));
}
