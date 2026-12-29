import { Suspense } from "react";
import { getSalonSettings, getServices, getStylists } from "@/lib/salon-logic";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { BookingWizard } from "@/components/BookingWizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book Appointment" };

export default async function BookPage() {
  const [settings, services, stylists] = await Promise.all([
    getSalonSettings(),
    getServices(),
    getStylists(),
  ]);
  return (
    <>
      <SiteNav brandName={settings.brandName} />
      <main className="pt-28 pb-24 max-w-7xl mx-auto px-5 md:px-10">
        <header className="pb-10 mb-10 border-b border-[#191916]/12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A48A63] mb-3">Smart Scheduling</p>
          <h1 className="font-display text-[clamp(2.4rem,5.5vw,4.4rem)] leading-[0.95]">Book Your <span className="font-editorial italic font-light">Chair</span></h1>
        </header>
        <Suspense fallback={<p className="text-sm text-[#716E67] py-12">Loading booking flow…</p>}>
          <BookingWizard services={services} stylists={stylists} settings={settings} initialUser={null} />
        </Suspense>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
