export type UserRole =
  | "super_admin"
  | "manager"
  | "receptionist"
  | "stylist"
  | "customer";

export type SalonLiveStatusCode =
  | "open"
  | "busy"
  | "closing_soon"
  | "closed"
  | "temporarily_closed"
  | "staff_break"
  | "fully_booked"
  | "appointments_only"
  | "holiday";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "arrived"
  | "in_service"
  | "completed"
  | "cancelled"
  | "no_show";

export type QueueStatus =
  | "waiting"
  | "checked_in"
  | "called"
  | "in_service"
  | "completed"
  | "skipped"
  | "left"
  | "removed";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  staffId: string | null;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface SalonService {
  id: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  name: string;
  slug: string;
  description: string;
  details: string;
  priceInr: number;
  isStartingPrice: boolean;
  durationMin: number;
  cleanupBufferMin: number;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  discountPercent: number;
  eligibleStaffIds: string[];
}

export interface Stylist {
  id: string;
  name: string;
  slug: string;
  designation: string;
  bio: string;
  experienceYears: number;
  specializations: string[];
  portraitUrl: string;
  rating: number;
  reviewCount: number;
  isAvailableNow: boolean;
  isActive: boolean;
  workStart: string;
  workEnd: string;
  breakStart: string | null;
  breakEnd: string | null;
  commissionPercent: number;
  serviceIds: string[];
  nextAvailableSlot?: string | null;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  beforeImageUrl: string | null;
  stylistId: string | null;
  stylistName?: string;
  serviceId: string | null;
  serviceName?: string;
  caption: string;
  consentGranted: boolean;
  isFeatured: boolean;
  sortOrder: number;
}

export interface LiveStatusSummary {
  code: SalonLiveStatusCode;
  label: string;
  message: string;
  tone: "available" | "busy" | "closed";
  opensAt: string | null;
  closesAt: string | null;
  isQueuePaused: boolean;
  queuePauseReason: string | null;
  maxQueueCapacity: number;
  currentlyServing: number;
  waitingCount: number;
  availableStylists: number;
  totalActiveStylists: number;
  estimatedWaitMin: number;
  estimatedWaitMax: number;
  nextAppointmentSlot: string | null;
  timezone: string;
  updatedAt: string;
  overrideActive: boolean;
  overrideReason: string | null;
  demoMode: boolean;
}

export interface TimeSlotOption {
  time: string; // HH:mm
  label: string; // 10:00 AM
  period: "morning" | "afternoon" | "evening";
  status: "available" | "booked" | "break" | "past" | "buffer";
  stylistIds: string[];
}

export interface SalonSettings {
  id: string;
  brandName: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  whatsapp: string;
  mapsUrl: string;
  timezone: string;
  currency: string;
  advanceBookingDays: number;
  slotIntervalMin: number;
  reservationTtlMin: number;
  cancellationHours: number;
  queuePaused: boolean;
  queuePauseReason: string | null;
  maxQueueCapacity: number;
  accentColor: string;
  demoMode: boolean;
  heroTitlePrimary: string;
  heroTitleItalic: string;
  heroSubtitle: string;
  heroImageUrl: string;
  announcementText: string;
  announcementActive: boolean;
  instagramUrl: string;
  bookingPolicy: string;
}
