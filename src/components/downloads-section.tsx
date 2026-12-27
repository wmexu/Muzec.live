"use client";

import React from "react";
import { ArrowDownToLine, ArrowUpRight } from "lucide-react";
import { NoiseBackground } from "@/components/ui/noise-background";
import type { MuzecReleaseData, PlatformKey } from "@/lib/releases";

const NOISE_COLORS = ["#3D3D3D", "#888888", "#E5A96D"];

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
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

export function DownloadsSection({ release }: { release: MuzecReleaseData }) {
  const order: PlatformKey[] = ["windows", "macos", "linux", "android"];

  return (
    <section
      id="downloads"
      className="cv-auto scroll-mt-20 w-full bg-black py-24 md:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium text-[#666666] tracking-[-0.01em] tabular-nums">
              Release v{release.version}
            </p>
            <h2 className="mt-2 max-w-3xl text-[clamp(2rem,4.2vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-white">
              Available on every screen you use.
            </h2>
            <p className="mt-4 max-w-xl text-base text-[#A1A1A1] tracking-[-0.01em]">
              Signed native builds for Windows, macOS, Linux, and Android.
              Automatic OTA updates keep your installation current.
            </p>
          </div>

          {/* Primary Final CTA (#2 of 2 NoiseBackground buttons -> ~7% of total buttons, strictly <= 30%) */}
          <NoiseBackground
            containerClassName="w-fit rounded-full p-[3px]"
            gradientColors={NOISE_COLORS}
            noiseIntensity={0.32}
            speed={0.07}
          >
            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-black px-6 text-sm font-semibold text-white tracking-[-0.015em] transition-colors duration-150 hover:bg-[#0D0D0D]"
            >
              <span>Release Notes v{release.version}</span>
              <ArrowUpRight className="h-4 w-4 text-[#E5A96D]" />
            </a>
          </NoiseBackground>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {order.map((key) => {
            const p = release.platforms[key];
            return (
              <div
                key={p.key}
                className="flex flex-col justify-between rounded-3xl bg-[#0D0D0D] p-7"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#161616] text-white">
                      <PlatformGlyph platform={p.key} />
                    </div>
                    <span className="rounded-full bg-[#161616] px-3 py-1 text-xs font-medium text-[#A1A1A1] tabular-nums tracking-[-0.01em]">
                      {p.sizeLabel}
                    </span>
                  </div>

                  <h3 className="mt-6 text-2xl font-semibold text-white tracking-[-0.03em]">
                    {p.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#A1A1A1] tracking-[-0.01em]">
                    {p.arch}
                  </p>
                  <p className="mt-2 text-xs text-[#666666] tracking-[-0.01em]">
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

                <div className="mt-8">
                  <a
                    href={p.url}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-black tracking-[-0.015em] transition-colors duration-150 hover:bg-[#E5E5E5]"
                  >
                    <ArrowDownToLine className="h-4 w-4" />
                    <span>Download {p.format}</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
