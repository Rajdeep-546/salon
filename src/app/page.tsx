import {
  getCategories,
  getGalleryItems,
  getLiveStatusSummary,
  getPublishedReviews,
  getSalonConfigDoc,
  getServices,
  getStylists,
} from "@/lib/salon-logic";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [status, cfg, categories, services, stylists, gallery, reviews] =
    await Promise.all([
      getLiveStatusSummary(),
      getSalonConfigDoc(),
      getCategories(),
      getServices(),
      getStylists(),
      getGalleryItems(),
      getPublishedReviews(),
    ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    name: cfg.brandName,
    description: cfg.heroSubtitle,
    telephone: cfg.phone,
    email: cfg.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: cfg.address,
      addressLocality: cfg.city,
      addressCountry: "IN",
    },
    priceRange: "₹₹",
    currenciesAccepted: "INR",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteNav brandName={cfg.brandName} transparentOnTop />
      <main>
        <HomeClient
          initialStatus={status}
          settings={cfg}
          categories={categories}
          services={services}
          stylists={stylists}
          gallery={gallery}
          reviews={reviews}
          faqs={cfg.faqs}
        />
      </main>
      <SiteFooter settings={cfg} />
    </>
  );
}
