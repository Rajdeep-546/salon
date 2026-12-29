import Link from "next/link";
import { Clock } from "lucide-react";
import { getCategories, getSalonSettings, getServices } from "@/lib/salon-logic";
import { formatInr } from "@/lib/timezone";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export const metadata = { title: "Services & Pricing" };

export default async function ServicesPage() {
  const [settings, categories, services] = await Promise.all([
    getSalonSettings(),
    getCategories(),
    getServices(),
  ]);

  return (
    <>
      <SiteNav brandName={settings.brandName} />
      <main className="pt-28 pb-24 max-w-7xl mx-auto px-5 md:px-10">
        <header className="pb-12 border-b border-[#191916]/12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A48A63] mb-3">
            Service Menu · INR (₹)
          </p>
          <h1 className="font-display text-[clamp(2.5rem,6vw,4.8rem)] leading-[0.95] text-[#191916]">
            Thoughtful <span className="font-editorial italic font-light">Services</span>
          </h1>
        </header>

        <div className="space-y-20 mt-14">
          {categories.map((cat) => {
            const items = services.filter((s) => s.categoryId === cat.id);
            if (items.length === 0) return null;
            return (
              <section key={cat.id} id={cat.slug}>
                <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-2 pb-6 border-b border-[#191916]/10 mb-8">
                  <h2 className="font-editorial text-3xl md:text-4xl">{cat.name}</h2>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#716E67]">{cat.description}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
                  {items.map((srv) => (
                    <article key={srv.id} className="flex flex-col border border-[#191916]/10 bg-[#F8F6F1] group">
                      <Link href={`/services/${srv.slug}`} className="aspect-[4/3] img-zoom-wrap bg-[#E9E3D9] block">
                        <img src={srv.imageUrl} alt={srv.name} className="img-zoom w-full h-full object-cover" />
                      </Link>
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="flex items-start justify-between gap-4">
                          <Link href={`/services/${srv.slug}`}>
                            <h3 className="font-editorial text-2xl group-hover:text-[#A48A63] transition-colors">{srv.name}</h3>
                          </Link>
                          <p className="font-mono-num text-base font-medium shrink-0">
                            {srv.isStartingPrice ? "From " : ""}{formatInr(srv.priceInr)}
                          </p>
                        </div>
                        <p className="text-xs font-mono-num text-[#716E67] flex items-center gap-1.5 mt-1">
                          <Clock className="w-3 h-3 text-[#A48A63]" /> {srv.durationMin} minutes
                        </p>
                        <p className="text-sm text-[#716E67] leading-relaxed mt-3 flex-1">{srv.description}</p>
                        <div className="flex items-center gap-3 mt-5 pt-4 border-t border-[#191916]/10">
                          <Link href={`/services/${srv.slug}`} className="flex-1 py-2.5 text-center border border-[#191916]/20 text-[11px] uppercase tracking-[0.14em]">
                            Details
                          </Link>
                          <Link href={`/book?services=${srv.id}`} className="flex-1 py-2.5 text-center bg-[#171613] text-[#F8F6F1] text-[11px] uppercase tracking-[0.14em] hover:bg-[#A48A63] hover:text-[#171613]">
                            Book Now
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
