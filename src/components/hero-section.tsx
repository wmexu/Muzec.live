"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDownToLine, ArrowUpRight } from "lucide-react";
import { FlipWords } from "@/components/ui/flip-words";
import { NoiseBackground } from "@/components/ui/noise-background";
import type { MuzecReleaseData, PlatformKey } from "@/lib/releases";

// Dynamically load ReactBits LineSpiral WebGL2 canvas client-side for instant FCP
const LineSpiral = dynamic(() => import("@/components/LineSpiral"), {
  ssr: false,
});

const HERO_WORDS = ["faster.", "cleaner.", "everywhere.", "uninterrupted."];
const SPIRAL_COLORS = ["#FFFFFF", "#9A9A9A", "#3A3A3A"];
const NOISE_BUTTON_COLORS = ["#3D3D3D", "#888888", "#E5A96D"];

function detectVisitorPlatform(): PlatformKey {
  if (typeof navigator === "undefined") return "windows";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("android")) return "android";
  if (ua.includes("mac os") || ua.includes("macintosh")) return "macos";
  if (ua.includes("linux") && !ua.includes("android")) return "linux";
  return "windows";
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
    <section className="relative isolate flex min-h-[88vh] w-full flex-col justify-between overflow-hidden bg-black pt-16 pb-20 md:min-h-[92vh] md:pt-24 md:pb-24">
      {/* Upper Page Background: @react-bits/LineSpiral-JS-CSS (zero glow, zero blur, pure monochrome) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <LineSpiral
          colors={SPIRAL_COLORS}
          colorSpread={0.8}
          colorSpeed={0.04}
          lines={6}
          layers={3}
          twist={0.85}
          speed={0.42}
          spin={0.06}
          thickness={0.75}
          warp={0.35}
          streaks={0.45}
          depth={1.05}
          blur={0}
          glow={0}
          brightness={0.62}
          grain={0}
          fade={0.95}
          opacity={0.34}
          intro
          mouseInteraction
          mouseStrength={0.55}
          clickBurst={false}
          dpr={1.5}
          className="h-full w-full"
        />
        {/* Seamless pure-black dissolve into the canvas below */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/30 to-black" />
      </div>

      {/* Main Centered Editorial Statement */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col items-start justify-center px-5 md:px-8">
        <div className="mb-7 inline-flex items-center gap-2.5 rounded-full bg-[#0D0D0D] px-4 py-1.5 text-xs font-medium text-[#A1A1A1] tracking-[-0.01em]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E5A96D]" />
          <span className="tabular-nums text-white">v{release.version}</span>
          <span className="text-[#666666]">·</span>
          <span>Windows · macOS · Linux · Android</span>
        </div>

        <h1 className="max-w-5xl text-[clamp(3rem,7.2vw,6.25rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-white">
          <span className="block">Music, played</span>
          <span className="mt-1 block text-white">
            <FlipWords
              words={HERO_WORDS}
              duration={2600}
              className="text-white tracking-[-0.045em]"
            />
          </span>
        </h1>

        <p className="mt-7 max-w-2xl text-base leading-[1.55] text-[#A1A1A1] tracking-[-0.015em] md:text-xl">
          A pure black, 120Hz native music and 4K video player. Syllable-synced
          lyrics across 10 engines, one-link playlist import from 6 services,
          offline listening, and zero subscriptions.
        </p>

        {/* Primary CTA Row: NoiseBackground (#1 of 2 total -> well under 30% button budget) */}
        <div className="mt-10 flex flex-wrap items-center gap-3.5">
          <NoiseBackground
            containerClassName="rounded-full p-[3px]"
            gradientColors={NOISE_BUTTON_COLORS}
            noiseIntensity={0.32}
            speed={0.07}
          >
            <a
              href={primaryHref}
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-black px-7 text-sm font-semibold text-white tracking-[-0.015em] transition-colors duration-150 hover:bg-[#0D0D0D] active:scale-[0.99]"
            >
              <ArrowDownToLine className="h-4 w-4 text-[#E5A96D]" />
              <span>{primaryLabel}</span>
            </a>
          </NoiseBackground>

          <a
            href="#downloads"
            className="inline-flex h-[54px] items-center gap-2 rounded-full bg-[#161616] px-7 text-sm font-medium text-white tracking-[-0.015em] transition-colors duration-150 hover:bg-[#222222]"
          >
            <span>All platforms</span>
            <ArrowUpRight className="h-4 w-4 text-[#A1A1A1]" />
          </a>
        </div>
      </div>

      {/* Bottom Quiet Platform Strip */}
      <div className="relative z-10 mx-auto mt-16 w-full max-w-7xl px-5 md:mt-20 md:px-8">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:gap-3">
          {platformOrder.map((key) => {
            const p = release.platforms[key];
            return (
              <a
                key={p.key}
                href={p.url}
                className="group flex items-center justify-between rounded-2xl bg-[#0D0D0D] px-4 py-3.5 transition-colors duration-150 hover:bg-[#161616]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white tracking-[-0.02em]">
                    {p.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#666666] tracking-[-0.01em] tabular-nums sm:text-xs">
                    {p.format.replace(/^\./, "")} · {p.sizeLabel}
                  </p>
                </div>
                <ArrowDownToLine className="h-4 w-4 shrink-0 text-[#666666] transition-colors duration-150 group-hover:text-white" />
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
