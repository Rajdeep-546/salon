# MAISON STUDIO — Premium Salon Website & Smart Booking PWA

An installable **Progressive Web Application (PWA)** combining a modern luxury salon storefront with real-time virtual queue tracking, atomic appointment booking, customer member portal, and an owner administration console.

- **Live Deployment (Google Cloud Run):** https://maison-studio-7xmid2yvlq-as.a.run.app
- **Alternate Cloud Run URL:** https://maison-studio-553709884356.asia-southeast1.run.app
- **Region / Timezone / Currency:** `asia-southeast1` · `Asia/Kolkata` · `INR (₹)`

---

## Features

### Customer Experience
- **Editorial Luxury Design:** Warm Ivory (`#F8F6F1`), Soft Sand (`#E9E3D9`), Espresso Black (`#171613`), and Muted Bronze (`#A48A63`) palette paired with Bodoni Moda, Cormorant Garamond, Google Sans Flex, and Roboto typography.
- **Transparent Frosted-Glass Live Status Card:** Real-time open/closed/busy/closing-soon/holiday status computed in `Asia/Kolkata`, showing waiting count, walk-in wait estimate, available stylists, and next open appointment slot.
- **Responsive Mobile-First PWA:** Persistent mobile bottom navigation (`Home`, `Services`, `Book`, `Queue`, `Profile`), compact phone hero layout, smooth card image zoom, opacity-only route transitions, offline fallback page (`/offline`), Web App Manifest, and service worker (`public/sw.js`).
- **Services Catalogue & Detail Pages:** Category filtering with animated indicator, multi-service combo selection, automatic duration and INR price calculation, and eligible specialist matching.
- **Our Artists & Transformation Gallery:** Editorial stylist profiles with ratings/availability and an interactive drag/keyboard Before & After transformation comparison slider with lightbox previews.

### Smart Booking & Live Queue
- **6-Step Appointment Booking (`/book`):** Select multiple services → choose artist (or *Any Available*) → date calendar → dynamic morning/afternoon/evening slots (respecting stylist hours, breaks, leave, holidays, and cleanup buffers) → guest details & promo codes (`FIRST15`, `MIDWEEK10`) → review & confirm.
- **Atomic Overlap Prevention:** Firestore `runTransaction` prevents double-booking the same stylist for overlapping time slots. Includes idempotency key deduplication.
- **Digital Appointment Ticket (`/booking/confirmation/[id]`):** Generated QR code, `.ics` Add to Calendar download, Google Maps directions, and self-service cancellation.
- **Anonymous Virtual Queue (`/queue` & `/queue/track/[token]`):** Public queue board masks guest names and phone numbers. Personal tracker displays customers ahead, estimated wait range, estimated service time, recommended leave-by time, `"I'm Here"` check-in, and Leave Queue controls.
- **Real-Time Sync:** Server-Sent Events (`/api/events`) broadcast instant updates for queue changes, booking confirmations, status overrides, and CMS updates.

### Auth, Member Portal & Admin Console
- **Firebase Auth (Google Sign-In):** Client sign-in via `GoogleAuthProvider` + `signInWithPopup`; all protected API routes verify Firebase ID tokens server-side with `firebase-admin/auth` (`verifyIdToken`).
- **Customer Portal (`/account`):** Upcoming and past bookings, one-tap rebooking, loyalty points ledger (50 welcome points granted idempotently once via transaction), notifications, review submission, and profile preferences.
- **Admin Console (`/admin/login` → `/admin/dashboard`):** Owner-gated portal with 8 live KPIs, Recharts 7-day revenue & payment mix charts, manual salon status overrides, booking management & UPI/card/cash payment recording, live queue control desk (walk-ins, call, start, complete, +10m delay, skip, recall, pause/resume), staff/service CRUD, customer search, CMS/brand settings, holiday manager, CSV revenue export (`/api/admin/reports/csv`), and audit logs.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 16 (App Router, `output: "standalone"`), React 19, TypeScript |
| Styling & Motion | Tailwind CSS v4 (`@tailwindcss/turbopack`), Motion for React, GSAP |
| Icons & Charts | Lucide React, Recharts |
| Validation & QR | Zod 4, `qrcode` |
| Database | Cloud Firestore Enterprise (`maison-studio-db`) via `firebase-admin` |
| Auth | Firebase Authentication (Google Sign-In) + server-side `verifyIdToken` |
| Hosting | Google Cloud Run (`asia-southeast1`) |
| Optional Migration | PostgreSQL / Supabase schema included at `supabase/migrations/0001_initial_schema.sql` |

---

## Project Structure

```text
├── public/
│   ├── icons/                      # PWA app & maskable icons
│   ├── images/                     # Bespoke studio, service, artist & before/after images
│   └── sw.js                       # Service worker (bypasses admin/account/API caches)
├── src/
│   ├── app/
│   │   ├── api/                    # Route handlers (status, catalog, availability, bookings, queue, events, account, admin)
│   │   ├── account/                # Customer portal routes
│   │   ├── admin/                  # Admin console routes (/dashboard, /bookings, /queue, /staff, /services, /content, etc.)
│   │   ├── artists/                # Artist directory & profile pages
│   │   ├── book/                   # 6-step booking wizard
│   │   ├── booking/confirmation/   # Digital ticket + QR + ICS export
│   │   ├── contact/                # Hours, closures, directions & concierge
│   │   ├── gallery/                # Transformation gallery & before/after slider
│   │   ├── queue/                  # Anonymous live queue board & personal tracker
│   │   ├── services/               # Service menu & detail pages
│   │   ├── layout.tsx              # Root layout, fonts, MotionConfig & persistent MobileBottomNav
│   │   ├── manifest.ts             # Web App Manifest
│   │   ├── robots.ts               # Search indexing rules (excludes /admin, /account, /api)
│   │   ├── sitemap.ts              # Dynamic XML sitemap
│   │   └── template.tsx            # Opacity-only page transition wrapper
│   ├── components/                 # Reusable UI & client feature modules
│   ├── hooks/                      # SSE real-time hook (useLiveEvents)
│   └── lib/                        # Firebase Admin/Client, auth RBAC, salon scheduling engine, seed data, ICS & timezone utils
├── supabase/migrations/            # Reference PostgreSQL/Supabase migration with GiST overlap constraint & RLS
├── firebase-applet-config.json     # Public Firebase Web SDK config & Firestore database ID
├── firebase-blueprint.json         # Firestore entity & collection schema blueprint
├── firestore.rules                 # Audited Firestore Security Rules (5/5 score)
└── next.config.ts                  # Standalone output, Tailwind Turbopack loader & security headers
```

---

## Main Routes

| Area | Routes |
| :--- | :--- |
| Public Storefront | `/`, `/services`, `/services/[slug]`, `/artists`, `/artists/[slug]`, `/gallery`, `/contact` |
| Booking & Queue | `/book`, `/booking/confirmation/[id]?token=...`, `/queue`, `/queue/track/[token]` |
| Auth & Account | `/login`, `/register`, `/account`, `/account/bookings`, `/account/profile`, `/account/notifications` |
| Admin Console | `/admin/login`, `/admin/dashboard`, `/admin/bookings`, `/admin/calendar`, `/admin/queue`, `/admin/staff`, `/admin/services`, `/admin/customers`, `/admin/payments`, `/admin/reports`, `/admin/gallery`, `/admin/promotions`, `/admin/content`, `/admin/settings`, `/admin/audit-logs` |
| Utility / PWA | `/offline`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml` |

Demo queue ticket preview: `/queue/track/qt-demo-024`

---

## Firestore Security Rules

[firestore.rules](./firestore.rules) enforces least-privilege access:
- **Public catalog** (`salon_config`, `categories`, `services`, `stylists`, `gallery`, `reviews`, `promotions`): client read-only; writes blocked (Admin SDK only).
- **Private / operational data** (`appointments`, `queue_entries`, `payments`, `audit_logs`, `notifications`, `loyalty_transactions`): client read and write denied; accessed exclusively through verified server API routes so PII never leaks.
- **User profiles** (`users/{userId}`): owner/admin `get`, admin-only `list` and `delete`, verified email match on create, and immutable `uid`, `createdAt`, `role`, `loyaltyPoints`, and `email` on non-admin updates.

> Review and harden rules further before opening to broad production traffic. Notice `ADMIN_EMAIL` in `src/lib/firebase-admin.ts` and `firestore.rules` controls owner access—update both if transferring ownership.

---

## Local Development

Prerequisites: Node.js 22+ and Application Default Credentials (`gcloud auth application-default login`) or a Firebase service account with access to the configured Firestore database.

```bash
npm install
cp .env.example .env.local
npm run dev
```

For a production build:

```bash
npm run build
npm run start
```

> **Note:** On first request to an empty Firestore database, `src/lib/firestore-seed.ts` automatically seeds illustrative studio data (categories, services, stylists, gallery items, promotions, FAQs, and sample queue/bookings).

---

## Deploying to Google Cloud Run (Standalone)

```bash
npm run build
rm -rf /tmp/maison-deploy
mkdir -p /tmp/maison-deploy/.next
cp -r .next/standalone/. /tmp/maison-deploy/
cp -r .next/static /tmp/maison-deploy/.next/static
cp -r public /tmp/maison-deploy/public
cp firebase-applet-config.json /tmp/maison-deploy/firebase-applet-config.json
node -e 'const fs=require("fs"); const p="/tmp/maison-deploy/package.json"; const j=JSON.parse(fs.readFileSync(p,"utf8")); j.scripts={start:"HOSTNAME=0.0.0.0 node server.js"}; fs.writeFileSync(p, JSON.stringify(j,null,2));'

gcloud alpha run deploy maison-studio \
  --project=<PROJECT_ID> \
  --source /tmp/maison-deploy \
  --no-build \
  --base-image=nodejs22 \
  --run-upload \
  --region=asia-southeast1 \
  --allow-unauthenticated \
  --set-env-vars=HOSTNAME=0.0.0.0
```

Release Firestore Security Rules:

```bash
gcloud alpha firebase security-rules release cloud.firestore/maison-studio-db \
  --source=firestore.rules \
  --project=<PROJECT_ID>
```

Remember to authorize any deployed Cloud Run URL or custom domain in **Firebase Auth → Authorized Domains**.

---

## Optional External Integrations

Payment at the studio is enabled by default. Environment placeholders for optional integrations are listed in [`.env.example`](./.env.example):
- **Razorpay / UPI** (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`)
- **WhatsApp Business Cloud API** (`WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`)
- **SMS / Email (Resend)** (`SMS_PROVIDER_API_KEY`, `RESEND_API_KEY`)
- **Web Push (VAPID)** (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`)
- **Google Maps** (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`)
- **Supabase PostgreSQL alternative:** Apply `supabase/migrations/0001_initial_schema.sql` if migrating away from Firestore.
