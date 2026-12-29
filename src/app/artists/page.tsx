import Link from "next/link";
import { Star } from "lucide-react";
import { getSalonSettings, getStylists } from "@/lib/salon-logic";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";
export const metadata = { title: "Our Artists" };

export default async function ArtistsPage() {
  const [settings, stylists] = await Promise.all([getSalonSettings(), getStylists()]);
  return (
    <>
      <SiteNav brandName={settings.brandName} />
      <main className="pt-28 pb-24 max-w-7xl mx-auto px-5 md:px-10">
        <header className="pb-12 border-b border-[#191916]/12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A48A63] mb-3">The Team</p>
          <h1 className="font-display text-[clamp(2.5rem,6vw,4.8rem)] leading-[0.95]">Our <span className="font-editorial italic font-light">Artists</span></h1>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mt-14">
          {stylists.map((a) => (
            <article key={a.id} className="grid grid-cols-1 sm:grid-cols-12 border border-[#191916]/10 bg-[#F8F6F1] group">
              <Link href={`/artists/${a.slug}`} className="sm:col-span-5 relative aspect-[3/4] sm:aspect-auto img-zoom-wrap bg-[#171613] block">
                <img src={a.portraitUrl} alt={a.name} className="img-zoom w-full h-full object-cover object-top" />
              </Link>
              <div className="sm:col-span-7 p-6 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link href={`/artists/${a.slug}`}><h2 className="font-editorial text-3xl group-hover:text-[#A48A63]">{a.name}</h2></Link>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#A48A63] mt-1">{a.designation}</p>
                  </div>
                  <span className="font-mono-num text-xs inline-flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-[#A48A63] text-[#A48A63]" /> {a.rating}</span>
                </div>
                <p className="text-sm text-[#716E67] leading-relaxed mt-4 flex-1">{a.bio}</p>
                <div className="flex gap-3 mt-5">
                  <Link href={`/artists/${a.slug}`} className="flex-1 py-2.5 text-center border border-[#191916]/20 text-[11px] uppercase tracking-[0.14em]">Portfolio</Link>
                  <Link href={`/book?stylist=${a.id}`} className="flex-1 py-2.5 text-center bg-[#171613] text-[#F8F6F1] text-[11px] uppercase tracking-[0.14em]">Book</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
