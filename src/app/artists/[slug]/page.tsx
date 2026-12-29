import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";
import { getGalleryItems, getSalonSettings, getServices, getStylists } from "@/lib/salon-logic";
import { formatInr } from "@/lib/timezone";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export default async function ArtistDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, allStylists, allServices, allGallery] = await Promise.all([
    getSalonSettings(),
    getStylists(),
    getServices(),
    getGalleryItems(),
  ]);
  const artist = allStylists.find((s) => s.slug === slug);
  if (!artist) notFound();
  const services = allServices.filter((s) => artist.serviceIds.includes(s.id));
  const portfolio = allGallery.filter((g) => g.stylistId === artist.id);

  return (
    <>
      <SiteNav brandName={settings.brandName} />
      <main className="pt-28 pb-24 max-w-7xl mx-auto px-5 md:px-10">
        <Link href="/artists" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#716E67] hover:text-[#191916] mb-8">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Artists
        </Link>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 aspect-[3/4] bg-[#171613] overflow-hidden">
            <img src={artist.portraitUrl} alt={artist.name} className="w-full h-full object-cover object-top" />
          </div>
          <div className="lg:col-span-7">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A48A63]">{artist.designation}</p>
            <h1 className="font-display text-4xl md:text-6xl mt-2">{artist.name}</h1>
            <div className="flex flex-wrap gap-6 mt-5 pb-6 border-b border-[#191916]/12 text-xs uppercase tracking-[0.14em]">
              <span className="font-mono-num inline-flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-[#A48A63] text-[#A48A63]" /> {artist.rating}</span>
              <span className="font-mono-num text-[#716E67]">{artist.experienceYears} years exp</span>
            </div>
            <p className="text-base text-[#716E67] leading-relaxed mt-6">{artist.bio}</p>
            <Link href={`/book?stylist=${artist.id}`} className="mt-7 inline-flex px-8 py-4 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.16em] hover:bg-[#A48A63] hover:text-[#171613]">
              Book With {artist.name}
            </Link>
            <div className="mt-12 divide-y divide-[#191916]/10 border-y border-[#191916]/10">
              {services.map((s) => (
                <div key={s.id} className="py-4 flex items-center justify-between gap-4">
                  <div><p className="font-editorial text-xl">{s.name}</p><p className="text-xs font-mono-num text-[#716E67]">{s.durationMin} min</p></div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono-num text-sm">{formatInr(s.priceInr)}</span>
                    <Link href={`/book?services=${s.id}&stylist=${artist.id}`} className="px-3 py-1.5 bg-[#171613] text-[#F8F6F1] text-[10px] uppercase tracking-[0.14em]">Book</Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {portfolio.length > 0 && (
          <section className="mt-20">
            <h2 className="font-editorial text-3xl mb-8">Selected Work</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {portfolio.map((item) => (
                <div key={item.id} className="space-y-2">
                  <div className="aspect-[4/5] bg-[#E9E3D9] overflow-hidden"><img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" /></div>
                  <p className="font-editorial text-lg">{item.title}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
