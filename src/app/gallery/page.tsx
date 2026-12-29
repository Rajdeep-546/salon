import Link from "next/link";
import { getGalleryItems, getSalonSettings } from "@/lib/salon-logic";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";

export const dynamic = "force-dynamic";
export const metadata = { title: "Transformation Gallery" };

export default async function GalleryPage() {
  const [settings, items] = await Promise.all([getSalonSettings(), getGalleryItems()]);
  const transformation = items.find((g) => g.beforeImageUrl);
  return (
    <>
      <SiteNav brandName={settings.brandName} />
      <main className="pt-28 pb-24 max-w-7xl mx-auto px-5 md:px-10">
        <header className="pb-12 border-b border-[#191916]/12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A48A63] mb-3">Visual Journal</p>
          <h1 className="font-display text-[clamp(2.5rem,6vw,4.8rem)] leading-[0.95]">The <span className="font-editorial italic font-light">Gallery</span></h1>
        </header>
        {transformation && transformation.beforeImageUrl && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center my-14 pb-14 border-b border-[#191916]/10">
            <div className="lg:col-span-8">
              <BeforeAfterSlider beforeSrc={transformation.beforeImageUrl} afterSrc={transformation.imageUrl} alt={transformation.title} />
            </div>
            <div className="lg:col-span-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A48A63]">Featured Transformation</p>
              <h2 className="font-editorial text-4xl mt-2">{transformation.title}</h2>
              <p className="text-sm text-[#716E67] leading-relaxed mt-4">{transformation.caption}</p>
              <Link href={`/book?services=${transformation.serviceId || ""}&stylist=${transformation.stylistId || "any"}`} className="mt-6 inline-flex px-6 py-3 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.16em]">Book This Look</Link>
            </div>
          </section>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {items.map((item) => (
            <article key={item.id} className="group border border-[#191916]/10 bg-[#F8F6F1]">
              <div className="aspect-[4/5] img-zoom-wrap bg-[#E9E3D9]"><img src={item.imageUrl} alt={item.title} className="img-zoom w-full h-full object-cover" /></div>
              <div className="p-5 flex items-center justify-between gap-4">
                <div><p className="text-[10px] uppercase tracking-[0.16em] text-[#A48A63]">{item.category}</p><h3 className="font-editorial text-2xl">{item.title}</h3></div>
                <Link href={item.serviceId ? `/book?services=${item.serviceId}&stylist=${item.stylistId || "any"}` : "/book"} className="px-3.5 py-2 border border-[#191916]/25 text-[10px] uppercase tracking-[0.14em] hover:bg-[#171613] hover:text-[#F8F6F1] shrink-0">Book Look</Link>
              </div>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
