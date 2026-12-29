import type { Metadata, Viewport } from "next";
import { MotionConfig } from "motion/react";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";
import { MobileBottomNav } from "@/components/MobileBottomNav";

export const metadata: Metadata = {
  title: {
    default: "MAISON STUDIO — Modern Grooming & Smart Booking Salon",
    template: "%s | MAISON STUDIO",
  },
  description:
    "Thoughtful cuts, personal care and real-time virtual queue booking. Check live wait times, browse our editorial service menu, and reserve your preferred artist.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "MAISON STUDIO",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "MAISON STUDIO — Good hair. Better days.",
    description:
      "Modern luxury grooming studio with live availability, smart appointment booking, and real-time queue tracking.",
    type: "website",
    locale: "en_IN",
    siteName: "MAISON STUDIO",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#171613",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..500&family=Cormorant+Garamond:ital,wght@0,400..600;1,400..500&family=Google+Sans+Flex:opsz,wght@6..144,400..700&family=IBM+Plex+Mono:wght@400;500;600&family=Roboto:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F8F6F1] text-[#191916] antialiased min-h-screen overflow-x-hidden">
        <MotionConfig reducedMotion="user">
          <PwaRegister />
          {children}
          <MobileBottomNav />
        </MotionConfig>
      </body>
    </html>
  );
}
