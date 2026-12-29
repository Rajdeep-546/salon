import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-5 bg-[#F8F6F1] text-[#191916]">
      <div className="max-w-md text-center border border-[#191916]/15 p-10">
        <WifiOff className="w-8 h-8 text-[#A48A63] mx-auto mb-4" />
        <h1 className="font-display text-3xl mb-3">You’re Offline</h1>
        <p className="text-sm text-[#716E67] leading-relaxed">
          Cached service details remain available, but live salon wait times, queue updates, and new booking confirmations require an internet connection.
        </p>
        <Link
          href="/"
          className="mt-7 inline-block px-6 py-3 bg-[#171613] text-[#F8F6F1] text-xs uppercase tracking-[0.16em]"
        >
          Retry Home
        </Link>
      </div>
    </main>
  );
}
