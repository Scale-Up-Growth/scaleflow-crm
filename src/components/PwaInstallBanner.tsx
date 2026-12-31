"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "scaleflow_pwa_dismissed";

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [iosModalOpen, setIosModalOpen] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // Register Service Worker quietly
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    // Check if already installed in standalone app mode
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // ignore
    }

    setDismissed(false);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    // Detect iOS Safari (no beforeinstallprompt event)
    const ua = window.navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    if (isIos && isSafari) {
      setShowIosHint(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  const dismiss = () => {
    setDismissed(true);
    setIosModalOpen(false);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  if (dismissed || (!deferredPrompt && !showIosHint)) return null;

  return (
    <>
      <div className="no-print fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-2xl border border-indigo-200 bg-slate-950/95 px-3.5 py-2.5 text-white shadow-2xl backdrop-blur-md">
        {deferredPrompt ? (
          <button
            onClick={async () => {
              await deferredPrompt.prompt();
              const choice = await deferredPrompt.userChoice;
              if (choice.outcome === "accepted") {
                setDeferredPrompt(null);
                setDismissed(true);
              }
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            Install App
          </button>
        ) : (
          <button
            onClick={() => setIosModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white"
          >
            <Share className="h-4 w-4 text-emerald-400" />
            Add to Home Screen
          </button>
        )}
        <button
          onClick={dismiss}
          aria-label="Dismiss install banner"
          className="rounded-lg p-1 text-slate-400 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {iosModalOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Install on iPhone / iPad</h3>
              <button
                onClick={() => setIosModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-3 space-y-2 text-xs text-slate-700">
              <li>1. Tap the <strong>Share</strong> icon in Safari toolbar.</li>
              <li>2. Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.</li>
              <li>3. Tap <strong>Add</strong> — full-screen app icon ready!</li>
            </ol>
            <button
              onClick={dismiss}
              className="brand-bg mt-4 w-full rounded-xl py-2.5 text-xs font-bold text-white"
            >
              Got It!
            </button>
          </div>
        </div>
      )}
    </>
  );
}
