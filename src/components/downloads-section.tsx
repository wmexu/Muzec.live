"use client";

import React from "react";
import { ArrowDownToLine, ArrowUpRight } from "lucide-react";
import { NoiseBackground } from "@/components/ui/noise-background";
import { MagicCard } from "@/components/ui/magic-card";
import type { MuzecReleaseData, PlatformKey } from "@/lib/releases";

const STOCK_NOISE_RAINBOW = [
  "rgb(255, 100, 150)",
  "rgb(100, 150, 255)",
  "rgb(255, 200, 100)",
];

/**
 * Compact bottom quick-download strip with MagicCard borders and centered Release Notes CTA underneath.
 */
export function DownloadsSection({ release }: { release: MuzecReleaseData }) {
  const order: PlatformKey[] = ["windows", "macos", "linux", "android"];

  return (
    <section className="cv-auto w-full bg-black pt-6 pb-8 md:pt-8 md:pb-10">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div>
          <p className="text-xs font-medium text-[#666666] tracking-[-0.01em] tabular-nums">
            Release v{release.version}
          </p>
          <h2 className="mt-1 text-2xl font-semibold leading-tight tracking-[-0.03em] text-white md:text-3xl">
            Quick downloads for every device.
          </h2>
        </div>

        {/* Compact 4-chip download bar using MagicCard border sweep */}
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:gap-3">
          {order.map((key) => {
            const p = release.platforms[key];
            return (
              <MagicCard
                key={p.key}
                className="rounded-2xl"
                gradientColor="#262626"
              >
                <a
                  href={p.url}
                  className="group flex h-full items-center justify-between px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white tracking-[-0.02em]">
                      {p.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#777777] tracking-[-0.01em] tabular-nums sm:text-xs">
                      {p.format.replace(/^\./, "")} · {p.sizeLabel}
                    </p>
                  </div>
                  <ArrowDownToLine className="h-4 w-4 shrink-0 text-[#777777] transition-colors duration-150 group-hover:text-white" />
                </a>
              </MagicCard>
            );
          })}
        </div>

        {/* Centered Release Notes CTA directly underneath the 4 download cards (#2 of 2 NoiseBackground buttons) */}
        <div className="mt-7 flex justify-center">
          <NoiseBackground
            containerClassName="w-fit p-2 rounded-full"
            gradientColors={STOCK_NOISE_RAINBOW}
          >
            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-black px-6 text-sm font-semibold text-white tracking-[-0.015em] transition-colors duration-150 hover:bg-[#0D0D0D]"
            >
              <span>Release Notes v{release.version}</span>
              <ArrowUpRight className="h-4 w-4 text-white/80" />
            </a>
          </NoiseBackground>
        </div>
      </div>
    </section>
  );
}
