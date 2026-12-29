import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MAISON STUDIO — Salon & Smart Booking",
    short_name: "MAISON",
    description:
      "Check live salon wait times, join the virtual queue, and book appointments with our artists.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F8F6F1",
    theme_color: "#171613",
    categories: ["lifestyle", "beauty", "health"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
