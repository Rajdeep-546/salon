"use client";

import { useEffect, useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { ExternalLink } from "lucide-react";
import { auth, googleProvider } from "@/lib/firebase-client";

export function GoogleSignInButton({
  label = "Sign in with Google",
  onSuccess,
  dark = false,
}: {
  label?: string;
  onSuccess?: () => void;
  dark?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOpenInBrowser, setShowOpenInBrowser] = useState(false);
  const [standaloneUrl, setStandaloneUrl] = useState("");

  useEffect(() => {
    const u = new URL(window.location.href);
    if (u.hostname === "127.0.0.1") {
      u.hostname = "localhost";
      window.location.replace(u.toString());
      return;
    }
    setStandaloneUrl(u.toString());
    if (window.self !== window.top) {
      setShowOpenInBrowser(true);
    }
  }, []);

  const handleClick = async () => {
    const u = new URL(window.location.href);
    if (u.hostname === "127.0.0.1") {
      u.hostname = "localhost";
      window.location.replace(u.toString());
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess?.();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/unauthorized-domain"
      ) {
        setShowOpenInBrowser(true);
        setError("Popup sign-in was blocked or cancelled. Open in a new browser tab to sign in.");
      } else {
        setError(err instanceof Error ? err.message : "Google Sign-In failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={busy}
        onClick={handleClick}
        className={`w-full py-3.5 px-5 text-xs font-medium uppercase tracking-[0.16em] flex items-center justify-center gap-3 transition-colors border disabled:opacity-50 ${
          dark
            ? "bg-[#F8F6F1] text-[#171613] border-[#F8F6F1] hover:bg-[#A48A63] hover:border-[#A48A63]"
            : "bg-[#171613] text-[#F8F6F1] border-[#171613] hover:bg-[#A48A63] hover:text-[#171613] hover:border-[#A48A63]"
        }`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.1A12 12 0 0 0 12 24Z" />
          <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1Z" />
          <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1C6.23 6.87 8.88 4.76 12 4.76Z" />
        </svg>
        {busy ? "Connecting…" : label}
      </button>

      {error && (
        <p role="alert" className="text-xs text-[#A33D3D] leading-relaxed">
          {error}
        </p>
      )}

      {showOpenInBrowser && standaloneUrl && (
        <a
          href={standaloneUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`w-full py-2.5 px-4 border text-[11px] uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors ${
            dark
              ? "border-[#A48A63]/50 text-[#A48A63] hover:bg-[#A48A63]/10"
              : "border-[#191916]/25 text-[#191916] hover:border-[#A48A63]"
          }`}
        >
          Open in Browser to Sign In <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
}
