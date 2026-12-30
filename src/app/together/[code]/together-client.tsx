"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDownToLine, Check, Copy, ExternalLink } from "lucide-react";
import { MagicCard } from "@/components/ui/magic-card";
import { CardSpotlight } from "@/components/ui/card-spotlight";

const Heatwave = dynamic(() => import("@/components/Heatwave"), {
  ssr: false,
});

const HEATWAVE_COLORS = ["#4a3a9c", "#8eb2ea", "#6e8c3c", "#d6f2ef", "#f2d48c"];

declare global {
  interface Window {
    __muzecTogetherLaunched?: string;
  }
}

interface TogetherRoomClientProps {
  code: string;
  version: string;
}

export function TogetherRoomClient({ code, version }: TogetherRoomClientProps) {
  const [copied, setCopied] = useState(false);
  const [notOpenedHint, setNotOpenedHint] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  const deepLink = `muzec://together/${code}`;
  const shareUrl = `https://muzec.live/together/${code}`;

  // Immediate 0ms deep-link launch fallback for client-side navigations (inline script handles direct page loads at 0ms)
  useEffect(() => {
    if (window.__muzecTogetherLaunched === code) return;
    window.__muzecTogetherLaunched = code;
    window.location.href = deepLink;
  }, [code, deepLink]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

  const handleOpenClick = () => {
    setNotOpenedHint(false);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);

    let appFocused = false;
    const markFocused = () => {
      appFocused = true;
    };
    const onVisibility = () => {
      if (document.hidden) appFocused = true;
    };

    window.addEventListener("blur", markFocused, { once: true });
    document.addEventListener("visibilitychange", onVisibility);

    hintTimerRef.current = window.setTimeout(() => {
      window.removeEventListener("blur", markFocused);
      document.removeEventListener("visibilitychange", onVisibility);
      if (!appFocused && document.visibilityState === "visible") {
        setNotOpenedHint(true);
      }
    }, 1600);
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Clipboard blocked by browser policy
    }
  };

  return (
    <main className="relative isolate flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-black px-5 py-12 font-[family-name:var(--font-inter),Inter,sans-serif] text-white">
      {/* Same Heatwave WebGL2 background as homepage fading into pure OLED #000000 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-hidden"
      >
        <Heatwave
          colors={HEATWAVE_COLORS}
          source="bottom"
          spacing={1}
          spread={1}
          heat={1}
          speed={1}
          mouseInteraction={true}
          clickWave={true}
          dpr={1.5}
          className="h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/25 to-black" />
      </div>

      {/* Center card (~110% scale) using exact MagicCard + CardSpotlight stack as Architecture cards */}
      <div className="relative z-10 w-full max-w-[468px]">
        <MagicCard className="w-full rounded-3xl" gradientColor="#262626">
          <CardSpotlight className="h-full bg-transparent p-8 sm:p-10">
            <div>
              <div className="flex items-center justify-between">
                <Link
                  href="/"
                  className="text-[1.15rem] font-semibold tracking-[-0.04em] text-white transition-opacity duration-150 hover:opacity-80"
                >
                  muzec
                </Link>
                <span className="rounded-full bg-[#161616] px-3.5 py-1.5 text-[13px] font-medium text-[#A1A1A1] tabular-nums tracking-[-0.01em]">
                  v{version}
                </span>
              </div>

              <h1 className="mt-8 text-[2.15rem] font-semibold leading-tight tracking-[-0.035em] text-white sm:text-[2.35rem]">
                Together!
              </h1>
              <p className="mt-2.5 text-[15.5px] leading-relaxed text-[#A1A1A1] tracking-[-0.01em]">
                Opening Muzec to join this listening session automatically.
              </p>

              {/* Room Code Block */}
              <div className="mt-7 flex items-center justify-between rounded-2xl bg-[#141414] px-6 py-4.5">
                <span className="text-[13px] font-medium text-[#666666] tracking-[-0.01em]">
                  Room
                </span>
                <span className="text-[1.45rem] font-semibold text-white tabular-nums tracking-normal">
                  {code}
                </span>
              </div>

              {/* Actions */}
              <div className="mt-7 flex flex-col gap-3">
                <a
                  href={deepLink}
                  onClick={handleOpenClick}
                  className="inline-flex h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-white px-7 text-[15.5px] font-semibold text-black tracking-[-0.015em] transition-colors duration-150 hover:bg-[#E5E5E5] active:scale-[0.99]"
                >
                  <ExternalLink className="h-[18px] w-[18px]" />
                  <span>Open in Muzec</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#181818] px-7 text-[15.5px] font-medium text-white tracking-[-0.015em] transition-colors duration-150 hover:bg-[#242424] active:scale-[0.99]"
                >
                  {copied ? (
                    <>
                      <Check className="h-[18px] w-[18px] text-white" />
                      <span>Copied room link</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-[18px] w-[18px] text-[#A1A1A1]" />
                      <span>Copy room link</span>
                    </>
                  )}
                </button>
              </div>

              {notOpenedHint ? (
                <p className="mt-4 text-[13px] leading-relaxed text-[#A1A1A1] tracking-[-0.01em]">
                  No prompt appeared? Install the latest Muzec release to register
                  the <code className="text-white">muzec://</code> link handler.
                </p>
              ) : null}
            </div>

            {/* Download Fallback */}
            <div className="mt-8 flex items-center justify-between gap-3 pt-1 text-[13.5px] text-[#666666] tracking-[-0.01em]">
              <span>Don&apos;t have Muzec installed?</span>
              <Link
                href="/download"
                className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[#D4D4D4] transition-colors duration-150 hover:text-white"
              >
                <ArrowDownToLine className="h-4 w-4" />
                <span>Download Muzec</span>
              </Link>
            </div>
          </CardSpotlight>
        </MagicCard>
      </div>
    </main>
  );
}
