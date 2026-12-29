import { getAdminDb } from "./firebase-admin";
import { addDaysToDate, getNowInTimezone } from "./timezone";

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeedIfEmpty().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

async function runSeedIfEmpty() {
  const db = getAdminDb();
  const cfgRef = db.collection("salon_config").doc("primary");
  const snap = await cfgRef.get();
  if (snap.exists) return;

  const nowInfo = getNowInTimezone("Asia/Kolkata");
  const today = nowInfo.dateStr;
  const nowIso = nowInfo.isoNow;

  const batch = db.batch();

  batch.set(cfgRef, {
    id: "settings-primary",
    brandName: "MAISON STUDIO",
    tagline: "Modern Grooming & Hair Architecture",
    address: "12th Main Road, Indiranagar, Bengaluru 560038",
    city: "Bengaluru",
    phone: "+91 80 4123 8890",
    email: "concierge@maisonstudio.in",
    whatsapp: "+919845012345",
    mapsUrl: "https://maps.google.com/?q=12th+Main+Road+Indiranagar+Bengaluru",
    timezone: "Asia/Kolkata",
    currency: "INR",
    advanceBookingDays: 30,
    slotIntervalMin: 15,
    reservationTtlMin: 10,
    cancellationHours: 2,
    queuePaused: false,
    queuePauseReason: null,
    maxQueueCapacity: 18,
    accentColor: "#A48A63",
    demoMode: true,
    heroTitlePrimary: "Good hair.",
    heroTitleItalic: "Better days.",
    heroSubtitle: "Thoughtful cuts, personal care and a little time for yourself.",
    heroImageUrl: "/images/hero-salon.jpg",
    announcementText:
      "Complimentary botanical scalp ritual with every Signature Haircut & Colour booking this week.",
    announcementActive: true,
    instagramUrl: "https://instagram.com",
    bookingPolicy:
      "Please arrive 10 minutes before your appointment. Free cancellation or rescheduling up to 2 hours prior.",
    businessHours: [0, 1, 2, 3, 4, 5, 6].map((d) => ({
      day_of_week: d,
      is_open: 1,
      open_time: d === 0 ? "10:00" : "09:30",
      close_time: d === 0 ? "21:00" : "21:30",
    })),
    holidays: [
      { id: "hol-1", holiday_date: addDaysToDate(today, 12), label: "Studio Maintenance Day" },
    ],
    activeOverride: null,
    faqs: [
      {
        id: "faq-1",
        question: "How does the live queue work?",
        answer:
          "Join the virtual queue before leaving home. We calculate wait times from active chair durations, stylist availability, and confirmed appointments—so you only arrive 10 minutes before your turn.",
      },
      {
        id: "faq-2",
        question: "Do I need to pay online to book?",
        answer:
          "No. Payment at the studio (UPI, card, or cash) is our default option.",
      },
      {
        id: "faq-3",
        question: "Can I reschedule or cancel my appointment?",
        answer:
          "Yes, up to 2 hours prior to your slot directly from your booking ticket link or your account portal.",
      },
      {
        id: "faq-4",
        question: "Can walk-ins delay confirmed appointments?",
        answer:
          "Never. Confirmed appointments are protected in our scheduling engine and take priority over walk-in queue assignments.",
      },
    ],
    updatedAt: nowIso,
  });

  const categories = [
    { id: "cat-haircuts", name: "Haircuts", slug: "haircuts", description: "Architectural tailoring for every hair texture.", sortOrder: 1 },
    { id: "cat-styling", name: "Hair Styling", slug: "hair-styling", description: "Effortless movement, blowouts, and event finishes.", sortOrder: 2 },
    { id: "cat-beard", name: "Beard Grooming", slug: "beard-grooming", description: "Sculpted lines and warm towel rituals.", sortOrder: 3 },
    { id: "cat-color", name: "Hair Colour", slug: "hair-colour", description: "Dimensional colour formulated for luminosity.", sortOrder: 4 },
    { id: "cat-treatments", name: "Hair Treatments", slug: "hair-treatments", description: "Bond repair and deep restorative chemistry.", sortOrder: 5 },
    { id: "cat-facial", name: "Facial & Skin Care", slug: "facial-skin-care", description: "Botanical cleansing and luminous skin rituals.", sortOrder: 6 },
    { id: "cat-spa", name: "Hair Spa", slug: "hair-spa", description: "Slow scalp massage and herbal infusions.", sortOrder: 7 },
    { id: "cat-bridal", name: "Bridal Packages", slug: "bridal-packages", description: "Bespoke wedding artistry and private trials.", sortOrder: 8 },
    { id: "cat-combos", name: "Premium Combos", slug: "premium-combos", description: "Curated grooming pairings at preferential value.", sortOrder: 9 },
  ];
  for (const c of categories) {
    batch.set(db.collection("categories").doc(c.id), c);
  }

  const stylists = [
    {
      id: "staff-arjun",
      slug: "arjun-mehta",
      name: "Arjun Mehta",
      designation: "Creative Hair Director",
      bio: "Trained in London and Mumbai, Arjun specializes in architectural silhouettes, natural texture movement, and precision scissor-over-comb tailoring.",
      experienceYears: 11,
      specializations: ["Precision Cuts", "Textured Layers", "Editorial Styling"],
      portraitUrl: "/images/artist-arjun.jpg",
      rating: 4.96,
      reviewCount: 184,
      isAvailableNow: true,
      isActive: true,
      workStart: "09:30",
      workEnd: "21:00",
      breakStart: "13:30",
      breakEnd: "14:15",
      commissionPercent: 28,
      sortOrder: 1,
      leaveDates: [],
    },
    {
      id: "staff-meera",
      slug: "meera-kapoor",
      name: "Meera Kapoor",
      designation: "Master Colourist",
      bio: "Renowned for lived-in balayage, espresso gloss toning, and low-damage botanical colouring formulated specifically for Indian hair undertones.",
      experienceYears: 9,
      specializations: ["Balayage", "Global Colour", "Hair Spa Rituals"],
      portraitUrl: "/images/artist-meera.jpg",
      rating: 4.94,
      reviewCount: 142,
      isAvailableNow: true,
      isActive: true,
      workStart: "09:30",
      workEnd: "21:00",
      breakStart: "14:00",
      breakEnd: "14:45",
      commissionPercent: 25,
      sortOrder: 2,
      leaveDates: [],
    },
    {
      id: "staff-kabir",
      slug: "kabir-nair",
      name: "Kabir Nair",
      designation: "Master Grooming Specialist",
      bio: "Combines heritage hot-towel barbering with razor-sharp contemporary fades and bespoke beard architecture.",
      experienceYears: 8,
      specializations: ["Beard Sculpting", "Classic Barbering", "Men's Cuts"],
      portraitUrl: "/images/artist-kabir.jpg",
      rating: 4.92,
      reviewCount: 168,
      isAvailableNow: true,
      isActive: true,
      workStart: "09:30",
      workEnd: "21:30",
      breakStart: "13:00",
      breakEnd: "13:45",
      commissionPercent: 22,
      sortOrder: 3,
      leaveDates: [],
    },
    {
      id: "staff-ananya",
      slug: "ananya-rao",
      name: "Ananya Rao",
      designation: "Bridal & Skin Director",
      bio: "Crafts timeless bridal silhouettes, luminous botanical facials, and calm restorative rituals tailored to each guest's skin profile.",
      experienceYears: 10,
      specializations: ["Bridal Styling", "Botanical Facials", "Scalp Therapy"],
      portraitUrl: "/images/artist-ananya.jpg",
      rating: 4.98,
      reviewCount: 119,
      isAvailableNow: false,
      isActive: true,
      workStart: "10:00",
      workEnd: "21:00",
      breakStart: "14:30",
      breakEnd: "15:15",
      commissionPercent: 26,
      sortOrder: 4,
      leaveDates: [],
    },
  ];
  for (const st of stylists) {
    batch.set(db.collection("stylists").doc(st.id), st);
  }

  const services = [
    {
      id: "srv-sig-cut", categoryId: "cat-haircuts", categoryName: "Haircuts", categorySlug: "haircuts",
      name: "Signature Haircut", slug: "signature-haircut",
      description: "Consultation, botanical cleanse, precision cut, and tailored finish.",
      details: "Begins with a five-minute facial geometry and texture consultation, followed by a warm herbal scalp cleanse, bespoke scissor-or-razor cut, and effortless finish.",
      priceInr: 299, isStartingPrice: false, durationMin: 30, cleanupBufferMin: 10,
      imageUrl: "/images/service-haircut.jpg", isFeatured: true, isActive: true, sortOrder: 1, discountPercent: 0,
      eligibleStaffIds: ["staff-arjun", "staff-kabir", "staff-meera"],
    },
    {
      id: "srv-beard-sculpt", categoryId: "cat-beard", categoryName: "Beard Grooming", categorySlug: "beard-grooming",
      name: "Beard Sculpting", slug: "beard-sculpting",
      description: "Precision line-up, eucalyptus hot towel, and cold-pressed beard oil.",
      details: "Tailored cheek and jawline geometry using single-blade detailing, layered with steamed eucalyptus linen towels and cedarwood oil.",
      priceInr: 149, isStartingPrice: false, durationMin: 20, cleanupBufferMin: 5,
      imageUrl: "/images/service-beard.jpg", isFeatured: true, isActive: true, sortOrder: 2, discountPercent: 0,
      eligibleStaffIds: ["staff-kabir", "staff-arjun"],
    },
    {
      id: "srv-cut-beard", categoryId: "cat-combos", categoryName: "Premium Combos", categorySlug: "premium-combos",
      name: "Haircut + Beard", slug: "haircut-beard-combo",
      description: "Our signature haircut paired with full beard sculpting & towel ritual.",
      details: "A complete 45-minute reset designed for clean proportions, refreshed skin, and effortless daily styling.",
      priceInr: 399, isStartingPrice: false, durationMin: 45, cleanupBufferMin: 10,
      imageUrl: "/images/service-beard.jpg", isFeatured: true, isActive: true, sortOrder: 3, discountPercent: 10,
      eligibleStaffIds: ["staff-kabir", "staff-arjun"],
    },
    {
      id: "srv-hair-spa", categoryId: "cat-spa", categoryName: "Hair Spa", categorySlug: "hair-spa",
      name: "Premium Hair Spa", slug: "premium-hair-spa",
      description: "Warm botanical oil infusion, steam therapy, and slow scalp massage.",
      details: "Restores lipid barrier and deep hydration using small-batch herbal infusions and micro-mist steam.",
      priceInr: 799, isStartingPrice: false, durationMin: 60, cleanupBufferMin: 10,
      imageUrl: "/images/service-spa.jpg", isFeatured: true, isActive: true, sortOrder: 4, discountPercent: 0,
      eligibleStaffIds: ["staff-meera", "staff-ananya"],
    },
    {
      id: "srv-hair-colour", categoryId: "cat-color", categoryName: "Hair Colour", categorySlug: "hair-colour",
      name: "Hair Colour", slug: "hair-colour",
      description: "Ammonia-free dimensional tint, gloss seal, and nourishing finish.",
      details: "Custom-blended salon colour tailored to your undertone, finished with a pH-balancing gloss mask.",
      priceInr: 1499, isStartingPrice: true, durationMin: 90, cleanupBufferMin: 15,
      imageUrl: "/images/service-color.jpg", isFeatured: true, isActive: true, sortOrder: 5, discountPercent: 0,
      eligibleStaffIds: ["staff-meera", "staff-arjun"],
    },
    {
      id: "srv-facial", categoryId: "cat-facial", categoryName: "Facial & Skin Care", categorySlug: "facial-skin-care",
      name: "Deep Cleansing Facial", slug: "deep-cleansing-facial",
      description: "Enzyme exfoliation, gentle extraction, lymphatic massage, and mask.",
      details: "A serene 45-minute botanical ritual that decongests pores and leaves skin balanced and luminous.",
      priceInr: 699, isStartingPrice: false, durationMin: 45, cleanupBufferMin: 10,
      imageUrl: "/images/service-facial.jpg", isFeatured: true, isActive: true, sortOrder: 6, discountPercent: 0,
      eligibleStaffIds: ["staff-ananya"],
    },
    {
      id: "srv-blowout", categoryId: "cat-styling", categoryName: "Hair Styling", categorySlug: "hair-styling",
      name: "Editorial Blowout", slug: "editorial-blowout",
      description: "Voluminous smooth brush finish or soft modern waves for any occasion.",
      details: "Includes thermal protection mist, bespoke round-brush shaping, and humidity-resistant shine veil.",
      priceInr: 599, isStartingPrice: false, durationMin: 40, cleanupBufferMin: 10,
      imageUrl: "/images/transform-after.jpg", isFeatured: false, isActive: true, sortOrder: 7, discountPercent: 0,
      eligibleStaffIds: ["staff-arjun", "staff-meera", "staff-ananya"],
    },
    {
      id: "srv-balayage", categoryId: "cat-color", categoryName: "Hair Colour", categorySlug: "hair-colour",
      name: "Lived-In Balayage", slug: "lived-in-balayage",
      description: "Hand-painted sun-kissed dimension with bond-building protection.",
      details: "Seamlessly blended root melt and hand-painted ribbons engineered to grow out gracefully.",
      priceInr: 3499, isStartingPrice: true, durationMin: 120, cleanupBufferMin: 15,
      imageUrl: "/images/service-color.jpg", isFeatured: false, isActive: true, sortOrder: 8, discountPercent: 0,
      eligibleStaffIds: ["staff-meera"],
    },
    {
      id: "srv-bond-repair", categoryId: "cat-treatments", categoryName: "Hair Treatments", categorySlug: "hair-treatments",
      name: "Keratin Bond Therapy", slug: "keratin-bond-therapy",
      description: "Molecular peptide repair for frizz control and mirror-like resilience.",
      details: "Formaldehyde-free amino smoothing system that rebuilds internal keratin bonds.",
      priceInr: 2299, isStartingPrice: true, durationMin: 90, cleanupBufferMin: 15,
      imageUrl: "/images/service-spa.jpg", isFeatured: false, isActive: true, sortOrder: 9, discountPercent: 0,
      eligibleStaffIds: ["staff-meera", "staff-arjun"],
    },
    {
      id: "srv-bridal-pkg", categoryId: "cat-bridal", categoryName: "Bridal Packages", categorySlug: "bridal-packages",
      name: "Bridal Hair & Ritual Suite", slug: "bridal-hair-ritual-suite",
      description: "Private consultation, floral chignon styling, and pre-event glow facial.",
      details: "Dedicated studio suite experience including trial session and ceremony preparation.",
      priceInr: 6999, isStartingPrice: true, durationMin: 150, cleanupBufferMin: 15,
      imageUrl: "/images/service-bridal.jpg", isFeatured: true, isActive: true, sortOrder: 10, discountPercent: 0,
      eligibleStaffIds: ["staff-ananya", "staff-meera"],
    },
    {
      id: "srv-executive-combo", categoryId: "cat-combos", categoryName: "Premium Combos", categorySlug: "premium-combos",
      name: "Executive Reset Ritual", slug: "executive-reset-ritual",
      description: "Haircut, beard sculpting, and express botanical facial in one visit.",
      details: "Full grooming refinement combined with skin revival in 75 restorative minutes.",
      priceInr: 999, isStartingPrice: false, durationMin: 75, cleanupBufferMin: 10,
      imageUrl: "/images/service-facial.jpg", isFeatured: false, isActive: true, sortOrder: 11, discountPercent: 12,
      eligibleStaffIds: ["staff-kabir", "staff-arjun"],
    },
    {
      id: "srv-couture-cut", categoryId: "cat-haircuts", categoryName: "Haircuts", categorySlug: "haircuts",
      name: "Creative Director Cut", slug: "creative-director-cut",
      description: "Extended transformative restyle crafted by Arjun Mehta.",
      details: "45-minute architectural reshaping ideal for major length changes or curly textures.",
      priceInr: 649, isStartingPrice: false, durationMin: 45, cleanupBufferMin: 10,
      imageUrl: "/images/service-haircut.jpg", isFeatured: false, isActive: true, sortOrder: 12, discountPercent: 0,
      eligibleStaffIds: ["staff-arjun"],
    },
  ];
  for (const s of services) {
    batch.set(db.collection("services").doc(s.id), s);
  }

  const gallery = [
    { id: "gal-1", title: "Silk Espresso Layering", category: "Transformations", imageUrl: "/images/transform-after.jpg", beforeImageUrl: "/images/transform-before.jpg", stylistId: "staff-meera", stylistName: "Meera Kapoor", serviceId: "srv-balayage", caption: "Dry, uneven ends transformed into weightless espresso waves with luminous gloss.", consentGranted: true, isFeatured: true, sortOrder: 1 },
    { id: "gal-2", title: "Natural Curl Architecture", category: "Haircuts", imageUrl: "/images/service-haircut.jpg", beforeImageUrl: null, stylistId: "staff-arjun", stylistName: "Arjun Mehta", serviceId: "srv-sig-cut", caption: "Dry-sculpted silhouette celebrating natural coil definition and balance.", consentGranted: true, isFeatured: true, sortOrder: 2 },
    { id: "gal-3", title: "Indiranagar Ivory Sanctuary", category: "Studio", imageUrl: "/images/hero-salon.jpg", beforeImageUrl: null, stylistId: null, stylistName: null, serviceId: null, caption: "Limewash plaster, honed travertine, and afternoon light on 12th Main.", consentGranted: true, isFeatured: true, sortOrder: 3 },
    { id: "gal-4", title: "Heritage Beard Sculpting", category: "Beard", imageUrl: "/images/service-beard.jpg", beforeImageUrl: null, stylistId: "staff-kabir", stylistName: "Kabir Nair", serviceId: "srv-beard-sculpt", caption: "Crisp contours finished with steamed eucalyptus linen towels.", consentGranted: true, isFeatured: true, sortOrder: 4 },
    { id: "gal-5", title: "Sunlit Honey Dimension", category: "Colour", imageUrl: "/images/service-color.jpg", beforeImageUrl: null, stylistId: "staff-meera", stylistName: "Meera Kapoor", serviceId: "srv-hair-colour", caption: "Ammonia-free dimensional brunette crafted for seamless regrowth.", consentGranted: true, isFeatured: true, sortOrder: 5 },
    { id: "gal-6", title: "Jasmine Low Chignon", category: "Bridal", imageUrl: "/images/service-bridal.jpg", beforeImageUrl: null, stylistId: "staff-ananya", stylistName: "Ananya Rao", serviceId: "srv-bridal-pkg", caption: "Minimalist bridal finish adorned with fresh morning mogra blossoms.", consentGranted: true, isFeatured: true, sortOrder: 6 },
    { id: "gal-7", title: "Botanical Oil Ritual", category: "Spa", imageUrl: "/images/service-spa.jpg", beforeImageUrl: null, stylistId: "staff-ananya", stylistName: "Ananya Rao", serviceId: "srv-hair-spa", caption: "Small-batch herbal infusions prepared fresh before every scalp ritual.", consentGranted: true, isFeatured: false, sortOrder: 7 },
    { id: "gal-8", title: "Luminous Skin Studio", category: "Skin", imageUrl: "/images/service-facial.jpg", beforeImageUrl: null, stylistId: "staff-ananya", stylistName: "Ananya Rao", serviceId: "srv-facial", caption: "Calm, restorative facial therapy with botanical serums.", consentGranted: true, isFeatured: false, sortOrder: 8 },
  ];
  for (const g of gallery) {
    batch.set(db.collection("gallery").doc(g.id), g);
  }

  const reviews = [
    { id: "rev-1", customerName: "Priya Sharma", stylistId: "staff-meera", stylistName: "Meera Kapoor", rating: 5, comment: "Quiet, architectural space and the most natural balayage I have ever worn. The live queue saved me forty minutes of waiting.", isPublished: true, createdAt: nowIso },
    { id: "rev-2", customerName: "Vikram Patel", stylistId: "staff-kabir", stylistName: "Kabir Nair", rating: 5, comment: "Kabir takes real precision with beard geometry. Checking wait times before leaving home feels effortless.", isPublished: true, createdAt: nowIso },
    { id: "rev-3", customerName: "Divya Krishnan", stylistId: "staff-ananya", stylistName: "Ananya Rao", rating: 5, comment: "The botanical facial and warm linen ritual felt like stepping into a boutique hotel in Jaipur.", isPublished: true, createdAt: nowIso },
  ];
  for (const r of reviews) {
    batch.set(db.collection("reviews").doc(r.id), r);
  }

  const promotions = [
    { id: "promo-1", code: "FIRST15", title: "First Visit Privilege", description: "15% off your inaugural appointment on services above ₹500.", discountPercent: 15, minSpendInr: 500, isActive: true, validUntil: addDaysToDate(today, 45) },
    { id: "promo-2", code: "MIDWEEK10", title: "Calm Mornings", description: "10% off Tuesday to Thursday appointments before 1:00 PM.", discountPercent: 10, minSpendInr: 299, isActive: true, validUntil: addDaysToDate(today, 30) },
  ];
  for (const pr of promotions) {
    batch.set(db.collection("promotions").doc(pr.id), pr);
  }

  // Sample appointments & payments
  const apts = [
    {
      id: "apt-1", bookingCode: "MS-924A1B", accessToken: "tok-demo-priya-1", customerUserId: null,
      customerName: "Priya Sharma", customerPhone: "+91 98801 44210", customerEmail: "priya@example.com",
      stylistId: "staff-meera", stylistName: "Meera Kapoor", appointmentDate: today,
      startTime: "10:00", endTime: "11:30", startMin: 600, endMin: 690,
      totalDurationMin: 90, totalPriceInr: 1499, status: "completed", source: "web",
      paymentStatus: "paid", paymentMethod: "upi",
      services: [{ serviceId: "srv-hair-colour", name: "Hair Colour", priceInr: 1499, durationMin: 90 }],
      serviceSummary: "Hair Colour", createdAt: nowIso, updatedAt: nowIso,
    },
    {
      id: "apt-2", bookingCode: "MS-731K8D", accessToken: "tok-demo-vikram-1", customerUserId: null,
      customerName: "Vikram Patel", customerPhone: "+91 98801 55391", customerEmail: "vikram@example.com",
      stylistId: "staff-kabir", stylistName: "Kabir Nair", appointmentDate: today,
      startTime: "10:30", endTime: "11:15", startMin: 630, endMin: 675,
      totalDurationMin: 45, totalPriceInr: 399, status: "completed", source: "web",
      paymentStatus: "paid", paymentMethod: "card",
      services: [{ serviceId: "srv-cut-beard", name: "Haircut + Beard", priceInr: 399, durationMin: 45 }],
      serviceSummary: "Haircut + Beard", createdAt: nowIso, updatedAt: nowIso,
    },
    {
      id: "apt-3", bookingCode: "MS-408M2P", accessToken: "tok-demo-divya-1", customerUserId: null,
      customerName: "Divya Krishnan", customerPhone: "+91 98801 77420", customerEmail: "divya@example.com",
      stylistId: "staff-ananya", stylistName: "Ananya Rao", appointmentDate: today,
      startTime: "11:00", endTime: "12:00", startMin: 660, endMin: 720,
      totalDurationMin: 60, totalPriceInr: 799, status: "completed", source: "web",
      paymentStatus: "paid", paymentMethod: "upi",
      services: [{ serviceId: "srv-hair-spa", name: "Premium Hair Spa", priceInr: 799, durationMin: 60 }],
      serviceSummary: "Premium Hair Spa", createdAt: nowIso, updatedAt: nowIso,
    },
    {
      id: "apt-4", bookingCode: "MS-512N7R", accessToken: "tok-demo-sid-1", customerUserId: null,
      customerName: "Siddharth Verma", customerPhone: "+91 98451 22019", customerEmail: "sid@example.com",
      stylistId: "staff-arjun", stylistName: "Arjun Mehta", appointmentDate: today,
      startTime: "16:30", endTime: "17:00", startMin: 990, endMin: 1020,
      totalDurationMin: 30, totalPriceInr: 299, status: "confirmed", source: "web",
      paymentStatus: "unpaid", paymentMethod: "salon",
      services: [{ serviceId: "srv-sig-cut", name: "Signature Haircut", priceInr: 299, durationMin: 30 }],
      serviceSummary: "Signature Haircut", createdAt: nowIso, updatedAt: nowIso,
    },
  ];
  for (const a of apts) {
    batch.set(db.collection("appointments").doc(a.id), a);
    if (a.paymentStatus === "paid") {
      batch.set(db.collection("payments").doc(`pay-${a.id}`), {
        appointmentId: a.id,
        customerName: a.customerName,
        amountInr: a.totalPriceInr,
        method: a.paymentMethod,
        status: "paid",
        reference: `REF-${a.bookingCode}`,
        paidAt: nowIso,
      });
    }
  }

  const histAmounts = [4850, 6200, 5400, 7850, 9120, 10340];
  const histMethods = ["upi", "card", "cash", "upi", "upi", "card"];
  for (let i = 1; i <= 6; i++) {
    const dt = addDaysToDate(today, -i);
    batch.set(db.collection("payments").doc(`pay-hist-${i}`), {
      appointmentId: null,
      customerName: `Daily Settled Summary (${dt})`,
      amountInr: histAmounts[i - 1],
      method: histMethods[i - 1],
      status: "paid",
      reference: `HIST-${dt}`,
      paidAt: `${dt}T19:30:00.000Z`,
    });
  }

  // Live queue entries
  const qRows = [
    {
      id: "q-1", queueDate: today, tokenNumber: "A-021", tokenSeq: 21, accessToken: "qt-demo-021",
      customerName: "Karan Malhotra", customerPhone: "+91 98450 31001", serviceIds: ["srv-sig-cut"],
      serviceSummary: "Signature Haircut", preferredStylistId: "staff-arjun", assignedStylistId: "staff-arjun",
      assignedStylistName: "Arjun Mehta", estimatedDurationMin: 30, quotedPriceInr: 299,
      status: "in_service", checkedInAt: nowIso, startedAt: new Date(Date.now() - 12 * 60000).toISOString(),
      manualDelayMin: 0, createdAt: nowIso, updatedAt: nowIso,
    },
    {
      id: "q-2", queueDate: today, tokenNumber: "A-022", tokenSeq: 22, accessToken: "qt-demo-022",
      customerName: "Riya Sengupta", customerPhone: "+91 98450 31002", serviceIds: ["srv-hair-spa"],
      serviceSummary: "Premium Hair Spa", preferredStylistId: "staff-meera", assignedStylistId: "staff-meera",
      assignedStylistName: "Meera Kapoor", estimatedDurationMin: 60, quotedPriceInr: 799,
      status: "in_service", checkedInAt: nowIso, startedAt: new Date(Date.now() - 25 * 60000).toISOString(),
      manualDelayMin: 0, createdAt: nowIso, updatedAt: nowIso,
    },
    {
      id: "q-3", queueDate: today, tokenNumber: "A-023", tokenSeq: 23, accessToken: "qt-demo-023",
      customerName: "Aditya Rao", customerPhone: "+91 98450 31003", serviceIds: ["srv-beard-sculpt"],
      serviceSummary: "Beard Sculpting", preferredStylistId: "staff-kabir", assignedStylistId: null,
      assignedStylistName: null, estimatedDurationMin: 20, quotedPriceInr: 149,
      status: "checked_in", checkedInAt: nowIso, startedAt: null,
      manualDelayMin: 0, createdAt: nowIso, updatedAt: nowIso,
    },
    {
      id: "q-4", queueDate: today, tokenNumber: "A-024", tokenSeq: 24, accessToken: "qt-demo-024",
      customerName: "Priya Sharma", customerPhone: "+91 98801 44210", serviceIds: ["srv-blowout"],
      serviceSummary: "Editorial Blowout", preferredStylistId: null, assignedStylistId: null,
      assignedStylistName: null, estimatedDurationMin: 40, quotedPriceInr: 599,
      status: "waiting", checkedInAt: null, startedAt: null,
      manualDelayMin: 0, createdAt: nowIso, updatedAt: nowIso,
    },
    {
      id: "q-5", queueDate: today, tokenNumber: "A-025", tokenSeq: 25, accessToken: "qt-demo-025",
      customerName: "Devika Nair", customerPhone: "+91 98450 31005", serviceIds: ["srv-sig-cut"],
      serviceSummary: "Signature Haircut", preferredStylistId: "staff-arjun", assignedStylistId: null,
      assignedStylistName: null, estimatedDurationMin: 30, quotedPriceInr: 299,
      status: "waiting", checkedInAt: null, startedAt: null,
      manualDelayMin: 0, createdAt: nowIso, updatedAt: nowIso,
    },
  ];
  for (const q of qRows) {
    batch.set(db.collection("queue_entries").doc(q.id), q);
  }

  batch.set(db.collection("audit_logs").doc("audit-seed"), {
    actorId: null,
    actorEmail: "system",
    actorRole: "system",
    action: "firestore.seeded",
    entityType: "salon",
    entityId: "primary",
    details: { demoMode: true },
    createdAt: nowIso,
  });

  await batch.commit();
}
