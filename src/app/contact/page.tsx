import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { getLiveStatusSummary, getSalonConfigDoc } from "@/lib/salon-logic";
import { formatTime12h } from "@/lib/timezone";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contact & Studio Hours" };
const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function ContactPage() {
  const [cfg, status] = await Promise.all([getSalonConfigDoc(), getLiveStatusSummary()]);
  return (
    <>
      <SiteNav brandName={cfg.brandName} />
      <main className="pt-28 pb-24 max-w-7xl mx-auto px-5 md:px-10">
        <header className="pb-12 border-b border-[#191916]/12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A48A63] mb-3">Concierge & Location</p>
          <h1 className="font-display text-[clamp(2.5rem,6vw,4.8rem)] leading-[0.95]">Visit the <span className="font-editorial italic font-light">Studio</span></h1>
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mt-14">
          <div className="lg:col-span-6 space-y-8">
            <div className="border border-[#191916]/12 bg-[#E9E3D9]/50 p-7">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#A48A63] mb-2">Current Status</p>
              <p className="font-editorial text-3xl">{status.label}</p>
              <p className="text-sm text-[#716E67] mt-2">{status.message}</p>
            </div>
            <div className="space-y-4 text-sm">
              <p className="flex items-start gap-3"><MapPin className="w-4 h-4 text-[#A48A63] mt-1 shrink-0" /><span>{cfg.address}</span></p>
              <p className="flex items-center gap-3 font-mono-num"><Phone className="w-4 h-4 text-[#A48A63] shrink-0" /><span>{cfg.phone}</span></p>
              <p className="flex items-center gap-3"><Mail className="w-4 h-4 text-[#A48A63] shrink-0" /><span>{cfg.email}</span></p>
            </div>
            <a href={cfg.mapsUrl} target="_blank" rel="noreferrer" className="px-6 py-3 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2">
              Open Google Maps <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="lg:col-span-6 space-y-8">
            <div className="divide-y divide-[#191916]/10 border-y border-[#191916]/10">
              {cfg.businessHours.map((h) => (
                <div key={h.day_of_week} className="py-3.5 flex items-center justify-between text-sm">
                  <span className="uppercase tracking-[0.1em] text-xs text-[#716E67]">{dayNames[h.day_of_week]}</span>
                  <span className="font-mono-num">{h.is_open ? `${formatTime12h(h.open_time)} – ${formatTime12h(h.close_time)}` : "Closed"}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter settings={cfg} />
    </>
  );
}
