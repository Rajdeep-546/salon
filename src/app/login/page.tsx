"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase-client";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { SiteNav } from "@/components/SiteNav";

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.push("/account");
      }
    });
    return () => unsub();
  }, [router]);

  return (
    <>
      <SiteNav />
      <main className="pt-32 pb-24 max-w-md mx-auto px-5">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#A48A63] mb-2">
          Guest Portal
        </p>
        <h1 className="font-display text-4xl text-[#191916] mb-3">Sign In</h1>
        <p className="text-sm text-[#716E67] mb-8 leading-relaxed">
          Continue with your Google account to manage appointments, track your live queue token, view receipts, and earn loyalty points.
        </p>

        <div className="border border-[#191916]/15 bg-[#F8F6F1] p-7">
          <GoogleSignInButton
            label="Sign in with Google"
            onSuccess={() => router.push("/account")}
          />
          <p className="text-[11px] text-[#716E67] mt-5 text-center leading-relaxed">
            New members automatically receive 50 welcome loyalty points on first sign-in.
          </p>
        </div>
      </main>
    </>
  );
}
