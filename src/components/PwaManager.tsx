"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone, Share, MoreVertical, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua));

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!mounted || isStandalone) return null;

  const handleClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      if (res.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <button
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
      >
        {deferredPrompt ? (
          <>
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </>
        ) : (
          <>
            <Smartphone className="w-3.5 h-3.5" />
            <span>Add to Home</span>
          </>
        )}
      </button>

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-sm brutal-card modal-enter p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] mono-label font-bold">
                <Smartphone className="w-3.5 h-3.5" />
                ADD TO HOME SCREEN
              </span>
              <button onClick={() => setGuideOpen(false)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3 className="font-extrabold text-lg tracking-tight">Install AtoZ Kit</h3>

            {isIos ? (
              <ol className="space-y-3 text-xs text-[var(--ink-muted)]">
                <li className="flex items-start gap-2.5">
                  <span className="mono-label px-1.5 py-0.5 rounded bg-[var(--paper-3)] text-[var(--ink)] font-bold">1</span>
                  <span>
                    Tap the <strong className="text-[var(--ink)] inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline" /></strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mono-label px-1.5 py-0.5 rounded bg-[var(--paper-3)] text-[var(--ink)] font-bold">2</span>
                  <span>
                    Scroll down and tap <strong className="text-[var(--ink)]">&ldquo;Add to Home Screen&rdquo;</strong>, then tap <strong className="text-[var(--ink)]">Add</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-xs text-[var(--ink-muted)]">
                <li className="flex items-start gap-2.5">
                  <span className="mono-label px-1.5 py-0.5 rounded bg-[var(--paper-3)] text-[var(--ink)] font-bold">1</span>
                  <span>
                    Tap your browser&apos;s <strong className="text-[var(--ink)] inline-flex items-center gap-0.5">menu <MoreVertical className="w-3.5 h-3.5 inline" /></strong> (or Share icon on iOS).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mono-label px-1.5 py-0.5 rounded bg-[var(--paper-3)] text-[var(--ink)] font-bold">2</span>
                  <span>
                    Select <strong className="text-[var(--ink)]">&ldquo;Install app&rdquo;</strong> or <strong className="text-[var(--ink)]">&ldquo;Add to Home screen&rdquo;</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              onClick={() => setGuideOpen(false)}
              className="w-full py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
