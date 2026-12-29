"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase-client";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";

export default function AdminLoginPage() {
  const router = useRouter();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) router.push("/admin/dashboard");
    });
    return () => unsub();
  }, [router]);

  return (
    <main className="min-h-screen bg-[#171613] text-[#F8F6F1] flex items-center justify-center px-5 py-12">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <ShieldCheck className="w-8 h-8 text-[#A48A63] mx-auto mb-3" />
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#A48A63]">
            Studio Management
          </p>
          <h1 className="font-display text-4xl mt-1">MAISON ADMIN</h1>
        </div>

        <div className="border border-[#A48A63]/30 bg-[#191916] p-8 space-y-5">
          <p className="text-xs text-[#E9E3D9]/75 leading-relaxed text-center">
            Sign in with the studio owner Google account to manage appointments, live queue tokens, staff, services, and revenue analytics.
          </p>
          <GoogleSignInButton
            label="Sign in with Google"
            dark
            onSuccess={() => router.push("/admin/dashboard")}
          />
          <Link
            href="/"
            className="block pt-2 text-center text-[11px] underline text-[#E9E3D9]/60 hover:text-[#F8F6F1]"
          >
            ← Return to Customer Site
          </Link>
        </div>
      </div>
    </main>
  );
}
