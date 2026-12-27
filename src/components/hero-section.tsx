"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDownToLine, ArrowUpRight } from "lucide-react";
import { FlipWords } from "@/components/ui/flip-words";
import { NoiseBackground } from "@/components/ui/noise-background";
import { MagicCard } from "@/components/ui/magic-card";
import type { MuzecReleaseData, PlatformKey } from "@/lib/releases";

// Dynamically load ReactBits Heatwave WebGL2 background client-side for instant FCP
const Heatwave = dynamic(() => import("@/components/Heatwave"), {
  ssr: false,
});

const HERO_WORDS = ["faster.", "cleaner.", "everywhere.", "uninterrupted."];
const HEATWAVE_COLORS = ["#4a3a9c", "#8eb2ea", "#6e8c3c", "#d6f2ef", "#f2d48c"];
const STOCK_NOISE_RAINBOW = [
  "rgb(255, 100, 150)",
  "rgb(100, 150, 255)",
  "rgb(255, 200, 100)",
];

function detectVisitorPlatform(): PlatformKey {
  if (typeof navigator === "undefined") return "windows";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("android")) return "android";
  if (ua.includes("mac os") || ua.includes("macintosh")) return "macos";
  if (ua.includes("linux") && !ua.includes("android")) return "linux";
  return "windows";
}

function PlatformGlyph({ platform }: { platform: PlatformKey }) {
  switch (platform) {
    case "windows":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M3 4.5L10.8 3.4V11.2H3V4.5ZM11.8 3.25L21 2V11.2H11.8V3.25ZM3 12.2H10.8V20.05L3 18.95V12.2ZM11.8 12.2H21V21.4L11.8 20.15V12.2Z" />
        </svg>
      );
    case "macos":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M16.52 12.76c-.03-2.46 2.01-3.65 2.1-3.71-1.15-1.68-2.93-1.91-3.56-1.93-1.5-.15-2.95.89-3.71.89-.78 0-1.95-.87-3.22-.84-1.65.02-3.18.96-4.03 2.45-1.73 3-.44 7.42 1.23 9.85.82 1.18 1.8 2.51 3.09 2.46 1.24-.05 1.71-.8 3.21-.8 1.5 0 1.92.8 3.23.77 1.34-.02 2.18-1.2 2.99-2.39.95-1.38 1.34-2.72 1.36-2.79-.03-.01-2.66-1.02-2.69-3.96ZM14.07 5.51c.68-.83 1.14-1.98 1.01-3.13-.98.04-2.18.65-2.88 1.48-.63.72-1.18 1.9-1.03 3.02 1.1.08 2.22-.55 2.9-1.37Z" />
        </svg>
      );
    case "linux":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 fill-none stroke-current"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="5 7 10 12 5 17" />
          <line x1="12" y1="17" x2="19" y2="17" />
        </svg>
      );
    case "android":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M17.6 9.48l1.84-3.18a.49.49 0 0 0-.18-.67.49.49 0 0 0-.67.18l-1.87 3.24a11.4 11.4 0 0 0-9.44 0L5.41 5.81a.49.49 0 0 0-.67-.18.49.49 0 0 0-.18.67l1.84 3.18C3.52 11.06 1.65 13.86 1.5 17.1h21c-.15-3.24-2.02-6.04-4.9-7.62ZM7.5 14.2a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm9 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
        </svg>
      );
  }
}

export function HeroSection({ release }: { release: MuzecReleaseData }) {
  const [detected, setDetected] = useState<PlatformKey | null>(null);

  useEffect(() => {
    setDetected(detectVisitorPlatform());
  }, []);

  const primaryPlatform = detected ? release.platforms[detected] : null;
  const primaryHref = primaryPlatform ? primaryPlatform.url : "#downloads";
  const primaryLabel = primaryPlatform
    ? `Download for ${primaryPlatform.name}`
    : `Download muzec v${release.version}`;

  const platformOrder: PlatformKey[] = ["windows", "macos", "linux", "android"];

  return (
    <section className="relative isolate w-full overflow-hidden bg-black pt-14 pb-12 md:pt-20 md:pb-16">
      {/* Upper Page Background: @react-bits/Heatwave-JS-CSS fading cleanly into pure OLED #000000 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[620px] w-full overflow-hidden md:h-[680px]"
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

      {/* Main Editorial Statement */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-start px-5 md:px-8">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-4 py-1.5 text-xs font-medium text-white/80 tracking-[-0.01em] backdrop-blur-md">
          <span className="tabular-nums font-semibold text-white">
            v{release.version}
          </span>
          <span className="text-white/40">·</span>
          <span>Windows · macOS · Linux · Android</span>
        </div>

        <h1 className="max-w-5xl text-[clamp(3rem,7vw,6rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-white">
          <span className="block">Music, played</span>
          <span className="mt-1 block text-white">
            <FlipWords
              words={HERO_WORDS}
              duration={2600}
              className="text-white tracking-[-0.045em]"
            />
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-[1.55] text-[#A1A1A1] tracking-[-0.015em] md:text-xl">
          Stream music and 4K video with real-time synced lyrics, instant
          playlist imports, and offline playback — completely free, no
          subscriptions.
        </p>

        {/* Primary CTA Row: Stock @aceternity/noise-background with full rainbow outline (#1 of 2 total) */}
        <div className="mt-9 flex flex-wrap items-center gap-3.5">
          <NoiseBackground
            containerClassName="w-fit p-2 rounded-full"
            gradientColors={STOCK_NOISE_RAINBOW}
          >
            <a
              href={primaryHref}
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-black px-7 text-sm font-semibold text-white tracking-[-0.015em] transition-colors duration-150 hover:bg-[#0D0D0D] active:scale-[0.99]"
            >
              <ArrowDownToLine className="h-4 w-4 text-white" />
              <span>{primaryLabel}</span>
            </a>
          </NoiseBackground>

          <a
            href="#listen"
            className="inline-flex h-[60px] items-center gap-2 rounded-full bg-white/[0.08] px-7 text-sm font-medium text-white tracking-[-0.015em] backdrop-blur-md transition-colors duration-150 hover:bg-white/[0.14]"
          >
            <span>Try live player</span>
            <ArrowUpRight className="h-4 w-4 text-white/75" />
          </a>
        </div>
      </div>

      {/* Top 4 FULL Platform Downloader Cards powered by Stock @magicui/magic-card (full outline + gradient border) */}
      <div
        id="downloads"
        className="scroll-mt-24 relative z-10 mx-auto mt-14 w-full max-w-7xl px-5 md:mt-16 md:px-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {platformOrder.map((key) => {
            const p = release.platforms[key];
            return (
              <MagicCard
                key={p.key}
                className="rounded-3xl"
                gradientColor="#262626"
              >
                <div className="flex h-full flex-col justify-between p-7">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#141414] text-white">
                        <PlatformGlyph platform={p.key} />
                      </div>
                      <span className="rounded-full bg-[#141414] px-3 py-1 text-xs font-medium text-[#A1A1A1] tabular-nums tracking-[-0.01em]">
                        {p.sizeLabel}
                      </span>
                    </div>

                    <h2 className="mt-6 text-2xl font-semibold text-white tracking-[-0.03em]">
                      {p.name}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-[#B5B5B5] tracking-[-0.01em]">
                      {p.arch}
                    </p>
                    <p className="mt-1.5 text-xs text-[#666666] tracking-[-0.01em]">
                      {p.requirement}
                    </p>

                    {p.secondaryUrl && p.secondaryArch ? (
                      <a
                        href={p.secondaryUrl}
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1A1] tracking-[-0.01em] transition-colors duration-150 hover:text-white"
                      >
                        <span>Also for {p.secondaryArch}</span>
                        {p.secondarySizeLabel ? (
                          <span className="text-[#666666] tabular-nums">
                            ({p.secondarySizeLabel})
                          </span>
                        ) : null}
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#666666]" />
                      </a>
                    ) : null}
                  </div>

                  <div className="mt-7">
                    <a
                      href={p.url}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-black tracking-[-0.015em] transition-colors duration-150 hover:bg-[#E5E5E5]"
                    >
                      <ArrowDownToLine className="h-4 w-4" />
                      <span>Download {p.format}</span>
                    </a>
                  </div>
                </div>
              </MagicCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
