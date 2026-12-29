import { getPublicQueueBoard, getSalonSettings, getServices, getStylists } from "@/lib/salon-logic";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { QueueBoardClient } from "@/components/QueueBoardClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Live Virtual Queue" };

export default async function QueuePage() {
  const [settings, board, services, stylists] = await Promise.all([
    getSalonSettings(),
    getPublicQueueBoard(),
    getServices(),
    getStylists(),
  ]);
  return (
    <>
      <SiteNav brandName={settings.brandName} />
      <main className="pt-28 pb-24 max-w-7xl mx-auto px-5 md:px-10">
        <header className="pb-10 mb-10 border-b border-[#191916]/12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A48A63] mb-3">Real-Time Floor Activity</p>
          <h1 className="font-display text-[clamp(2.4rem,5.5vw,4.4rem)] leading-[0.95]">Live <span className="font-editorial italic font-light">Queue</span></h1>
        </header>
        <QueueBoardClient initialStatus={board.status} initialEntries={board.entries} services={services} stylists={stylists} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
