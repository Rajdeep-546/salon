import Link from "next/link";
import { ArrowUpRight, MapPin, Phone } from "lucide-react";
import type { SalonSettings } from "@/lib/types";

export function SiteFooter({ settings }: { settings: SalonSettings }) {
  return (
    <footer className="bg-[#171613] text-[#E9E3D9] pt-20 pb-28 lg:pb-12 border-t border-[#A48A63]/20">
      <div className="max-w-7xl mx-auto px-5 md:px-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-16 border-b border-[#E9E3D9]/12">
          <div className="md:col-span-5">
            <p className="font-display text-3xl md:text-4xl tracking-[0.14em] text-[#F8F6F1] uppercase">
              {settings.brandName}
            </p>
            <p className="font-editorial italic text-xl text-[#A48A63] mt-2">
              {settings.tagline}
            </p>
            <p className="text-sm text-[#E9E3D9]/70 leading-relaxed max-w-sm mt-5">
              {settings.heroSubtitle} Designed around calm craft, predictable wait times, and unhurried personal care.
            </p>
            {settings.demoMode && (
              <p className="mt-5 inline-block text-[11px] uppercase tracking-[0.14em] text-[#A48A63] border border-[#A48A63]/40 px-3 py-1">
                Demo Mode · Illustrative Studio Data
              </p>
            )}
          </div>

          <div className="md:col-span-2 space-y-3 text-xs uppercase tracking-[0.14em]">
            <p className="text-[#A48A63] mb-4">Explore</p>
            <ul className="space-y-2.5 text-[#E9E3D9]/80">
              <li><Link href="/services" className="hover:text-[#F8F6F1] transition-colors">Services</Link></li>
              <li><Link href="/artists" className="hover:text-[#F8F6F1] transition-colors">Our Artists</Link></li>
              <li><Link href="/gallery" className="hover:text-[#F8F6F1] transition-colors">Gallery</Link></li>
              <li><Link href="/queue" className="hover:text-[#F8F6F1] transition-colors">Live Queue</Link></li>
              <li><Link href="/book" className="hover:text-[#F8F6F1] transition-colors">Book Now</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3 text-xs uppercase tracking-[0.14em]">
            <p className="text-[#A48A63] mb-4">Studio</p>
            <ul className="space-y-2.5 text-[#E9E3D9]/80">
              <li><Link href="/account" className="hover:text-[#F8F6F1] transition-colors">Customer Portal</Link></li>
              <li><Link href="/contact" className="hover:text-[#F8F6F1] transition-colors">Contact & Hours</Link></li>
              <li><Link href="/login" className="hover:text-[#F8F6F1] transition-colors">Sign In</Link></li>
              <li><Link href="/admin/login" className="hover:text-[#A48A63] transition-colors">Admin Portal</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-4 text-sm text-[#E9E3D9]/80">
            <p className="text-xs uppercase tracking-[0.14em] text-[#A48A63]">Visit</p>
            <p className="flex items-start gap-2.5 leading-relaxed">
              <MapPin className="w-4 h-4 text-[#A48A63] shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-2.5 font-mono-num text-xs">
              <Phone className="w-4 h-4 text-[#A48A63] shrink-0" />
              <span>{settings.phone}</span>
            </p>
            <a
              href={settings.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#F8F6F1] border-b border-[#A48A63] pb-1 hover:text-[#A48A63] transition-colors"
            >
              Get Directions <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] uppercase tracking-[0.14em] text-[#E9E3D9]/50">
          <p>© {new Date().getFullYear()} {settings.brandName}. All rights reserved.</p>
          <p className="font-mono-num">Timezone: {settings.timezone} · Currency: {settings.currency} (₹)</p>
        </div>
      </div>
    </footer>
  );
}
