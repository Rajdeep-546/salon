"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Clock, Home, Scissors, User } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();

  // Hide customer bottom bar inside admin console
  if (pathname.startsWith("/admin")) return null;

  return (
    <nav
      aria-label="Mobile Navigation"
      style={{
        transform: "translate3d(0,0,0)",
        WebkitTransform: "translate3d(0,0,0)",
      }}
      className="lg:hidden fixed bottom-0 inset-x-0 z-[70] bg-[#F8F6F1] border-t border-[#191916]/15 shadow-[0_-6px_24px_rgba(23,22,19,0.08)] pb-safe select-none"
    >
      <div className="grid grid-cols-5 items-center max-w-md mx-auto px-1 h-[62px]">
        <MobileTab
          href="/"
          label="Home"
          active={pathname === "/"}
          icon={Home}
        />
        <MobileTab
          href="/services"
          label="Services"
          active={pathname.startsWith("/services")}
          icon={Scissors}
        />
        <Link
          href="/book"
          prefetch
          className="flex flex-col items-center justify-center h-full touch-manipulation active:opacity-80"
        >
          <span
            className={`w-11 h-11 flex items-center justify-center border transition-colors ${
              pathname.startsWith("/book")
                ? "bg-[#A48A63] border-[#A48A63] text-[#171613]"
                : "bg-[#171613] border-[#A48A63]/70 text-[#DEC49A]"
            }`}
          >
            <Calendar className="w-5 h-5" strokeWidth={1.8} />
          </span>
          <span className="text-[11px] font-semibold tracking-[0.04em] mt-0.5 leading-none text-[#191916]">
            Book
          </span>
        </Link>
        <MobileTab
          href="/queue"
          label="Queue"
          active={pathname.startsWith("/queue")}
          icon={Clock}
        />
        <MobileTab
          href="/account"
          label="Profile"
          active={
            pathname.startsWith("/account") ||
            pathname.startsWith("/login") ||
            pathname.startsWith("/register")
          }
          icon={User}
        />
      </div>
    </nav>
  );
}

function MobileTab({
  href,
  label,
  active,
  icon: Icon,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: typeof Home;
}) {
  return (
    <Link
      href={href}
      prefetch
      className={`flex flex-col items-center justify-center h-full min-h-[48px] touch-manipulation active:bg-[#E9E3D9]/60 transition-colors ${
        active ? "text-[#8F7249] font-semibold" : "text-[#4E4B45]"
      }`}
    >
      <Icon className="w-5 h-5 mb-0.5" strokeWidth={active ? 2 : 1.65} />
      <span className="text-[11px] tracking-[0.02em] leading-none">{label}</span>
    </Link>
  );
}
