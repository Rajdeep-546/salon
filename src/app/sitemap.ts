import type { MetadataRoute } from "next";
import { getServices, getStylists } from "@/lib/salon-logic";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://maisonstudio.in";
  const [services, stylists] = await Promise.all([getServices(), getStylists()]);
  return [
    ...["", "/services", "/artists", "/gallery", "/queue", "/book", "/contact"].map((p) => ({
      url: `${base}${p}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: p === "" ? 1 : 0.8,
    })),
    ...services.map((s) => ({
      url: `${base}/services/${s.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...stylists.map((a) => ({
      url: `${base}/artists/${a.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
