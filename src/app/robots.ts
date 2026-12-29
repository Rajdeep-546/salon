import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/services", "/artists", "/gallery", "/queue", "/contact", "/book"],
        disallow: ["/admin", "/account", "/api", "/booking/confirmation", "/queue/track"],
      },
    ],
    sitemap: "https://maisonstudio.in/sitemap.xml",
  };
}
