"use client";

import { useEffect, useState } from "react";
import { Download, WifiOff, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegister() {
  const [isOffline, setIsOffline] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => {
          // silently ignore registration failure in restricted environments
        });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="fixed top-0 inset-x-0 z-[100] bg-[#A33D3D] text-[#F8F6F1] text-xs tracking-wide px-4 py-2 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span>
            You are offline. Cached service info remains available; live availability and booking are paused until reconnection.
          </span>
        </div>
      )}
      {installPrompt && !dismissed && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-[80] max-w-xs bg-[#171613] text-[#F8F6F1] border border-[#A48A63]/40 p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#A48A63] mb-1">
                Install App
              </p>
              <p className="text-xs text-[#E9E3D9] leading-relaxed">
                Add MAISON STUDIO to your home screen for one-tap queue tracking and faster booking.
              </p>
            </div>
            <button
              onClick={() => setDismissed(true)}
              aria-label="Dismiss install prompt"
              className="text-[#716E67] hover:text-[#F8F6F1] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={async () => {
              await installPrompt.prompt();
              setInstallPrompt(null);
            }}
            className="mt-3 w-full py-2 px-3 bg-[#A48A63] text-[#171613] text-xs font-medium uppercase tracking-[0.14em] flex items-center justify-center gap-2 hover:bg-[#b79d76] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Install MAISON
          </button>
        </div>
      )}
    </>
  );
}
