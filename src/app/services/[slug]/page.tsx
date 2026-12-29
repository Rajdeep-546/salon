import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Star } from "lucide-react";
import { getSalonSettings, getServices, getStylists } from "@/lib/salon-logic";
import { formatInr } from "@/lib/timezone";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, allServices, allStylists] = await Promise.all([
    getSalonSettings(),
    getServices(),
    getStylists(),
  ]);
  const service = allServices.find((s) => s.slug === slug);
  if (!service) notFound();
  const stylists = allStylists.filter((st) => service.eligibleStaffIds.includes(st.id));

  return (
    <>
      <SiteNav brandName={settings.brandName} />
      <main className="pt-28 pb-24 max-w-7xl mx-auto px-5 md:px-10">
        <Link href="/services" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#716E67] hover:text-[#191916] mb-8">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Services
        </Link>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 aspect-[4/3] bg-[#E9E3D9] overflow-hidden">
            <img src={service.imageUrl} alt={service.name} className="w-full h-full object-cover" />
          </div>
          <div className="lg:col-span-6">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A48A63]">{service.categoryName}</p>
            <h1 className="font-display text-4xl md:text-5xl mt-2">{service.name}</h1>
            <div className="flex flex-wrap items-center gap-6 mt-5 pb-6 border-b border-[#191916]/12">
              <p className="font-mono-num text-2xl font-medium">{service.isStartingPrice ? "From " : ""}{formatInr(service.priceInr)}</p>
              <p className="font-mono-num text-sm text-[#716E67] flex items-center gap-1.5"><Clock className="w-4 h-4 text-[#A48A63]" /> {service.durationMin} min</p>
            </div>
            <p className="text-base leading-relaxed mt-6">{service.description}</p>
            <p className="text-sm text-[#716E67] leading-relaxed mt-4">{service.details}</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href={`/book?services=${service.id}`} className="px-7 py-4 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 hover:bg-[#A48A63] hover:text-[#171613]">
                Book This Service <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/queue" className="px-7 py-4 border border-[#191916]/25 text-xs uppercase tracking-[0.16em]">Join Live Queue</Link>
            </div>
            {stylists.length > 0 && (
              <div className="mt-12 pt-8 border-t border-[#191916]/10 space-y-4">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#A48A63]">Specialists</p>
                {stylists.map((st) => (
                  <div key={st.id} className="flex items-center justify-between gap-4 border border-[#191916]/10 p-3 bg-[#E9E3D9]/40">
                    <div className="flex items-center gap-3.5">
                      <img src={st.portraitUrl} alt={st.name} className="w-14 h-14 object-cover object-top" />
                      <div>
                        <Link href={`/artists/${st.slug}`} className="font-editorial text-xl hover:text-[#A48A63]">{st.name}</Link>
                        <p className="text-[11px] uppercase tracking-[0.1em] text-[#716E67]">
                          {st.designation} · <span className="font-mono-num inline-flex items-center gap-0.5"><Star className="w-3 h-3 fill-[#A48A63] text-[#A48A63]" /> {st.rating}</span>
                        </p>
                      </div>
                    </div>
                    <Link href={`/book?services=${service.id}&stylist=${st.id}`} className="px-3.5 py-2 bg-[#171613] text-[#F8F6F1] text-[10px] uppercase tracking-[0.14em]">Select</Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
