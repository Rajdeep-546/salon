"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { User } from "lucide-react";

interface SiteNavProps {
  brandName?: string;
  transparentOnTop?: boolean;
}

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/artists", label: "Artists" },
  { href: "/gallery", label: "Gallery" },
  { href: "/queue", label: "Live Queue" },
  { href: "/account/bookings", label: "My Bookings" },
  { href: "/contact", label: "Contact" },
];

export function SiteNav({
  brandName = "MAISON STUDIO",
  transparentOnTop = false,
}: SiteNavProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solid = !transparentOnTop || scrolled;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${
        solid
          ? "bg-[#F8F6F1] border-b border-[#191916]/12 py-2.5 sm:py-3 text-[#191916] shadow-xs"
          : "bg-gradient-to-b from-[#171613]/75 via-[#171613]/35 to-transparent py-3 sm:py-4 text-[#F8F6F1]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 md:px-10 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2 sm:gap-2.5 shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A48A63]"
        >
          <svg
            width="18"
            height="22"
            viewBox="0 0 22 26"
            fill="none"
            aria-hidden="true"
            className={`sm:w-[20px] sm:h-[24px] ${solid ? "text-[#191916]" : "text-[#F8F6F1]"}`}
          >
            <path
              d="M2 24V11C2 6.02944 6.02944 2 11 2C15.9706 2 20 6.02944 20 11V24H2Z"
              stroke="#A48A63"
              strokeWidth="1.25"
            />
            <path
              d="M6.5 19V11.5L11 16L15.5 11.5V19"
              stroke="currentColor"
              strokeWidth="1.25"
            />
          </svg>
          <span className="font-display tracking-[0.15em] sm:tracking-[0.18em] text-[13px] sm:text-sm md:text-base uppercase whitespace-nowrap">
            {brandName}
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-7 text-xs font-medium uppercase tracking-[0.12em]"
        >
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative transition-colors hover:text-[#A48A63] whitespace-nowrap ${
                  active
                    ? solid
                      ? "text-[#8F7249] font-semibold"
                      : "text-[#DEC49A] font-semibold"
                    : solid
                    ? "text-[#191916]"
                    : "text-[#F8F6F1]"
                }`}
              >
                {link.label}
                {active && (
                  <span className="absolute -bottom-1.5 inset-x-0 h-[1.5px] bg-[#A48A63]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <Link
            href="/account"
            className={`hidden md:inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] px-2 py-1.5 transition-colors hover:text-[#A48A63] ${
              solid ? "text-[#191916]" : "text-[#F8F6F1]"
            }`}
            aria-label="Customer account"
          >
            <User className="w-3.5 h-3.5" />
            Account
          </Link>
          <Link
            href="/book"
            className={`inline-flex items-center justify-center px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 text-[10.5px] sm:text-xs font-semibold uppercase tracking-[0.1em] sm:tracking-[0.12em] transition-colors whitespace-nowrap ${
              solid
                ? "bg-[#171613] text-[#F8F6F1] hover:bg-[#A48A63] hover:text-[#171613]"
                : "bg-[#F8F6F1] text-[#171613] hover:bg-[#DEC49A] hover:text-[#171613]"
            }`}
          >
            Book Now
          </Link>
        </div>
      </div>
    </header>
  );
}
