"use client";

import React from "react";
import { TextHoverEffect } from "@/components/ui/text-hover-effect";

export function BrandFooter({
  version,
  releaseUrl,
}: {
  version: string;
  releaseUrl: string;
}) {
  return (
    <footer className="cv-auto w-full bg-black pt-10 pb-12">
      {/* Monumental Interactive Background Wordmark: @aceternity/text-hover-effect */}
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="h-[11rem] w-full sm:h-[16rem] md:h-[22rem] lg:h-[26rem]">
          <TextHoverEffect text="muzec" duration={0.22} />
        </div>
      </div>

      {/* Ultra-minimal 1-row architectural footer (zero border, pure spacing) */}
      <div className="mx-auto mt-6 flex max-w-7xl flex-col items-start justify-between gap-4 px-5 text-xs text-[#666666] tracking-[-0.01em] sm:flex-row sm:items-center md:px-8">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo-nobg.png"
            alt="muzec"
            width={24}
            height={14}
            className="h-3.5 w-auto opacity-80"
          />
          <span className="font-medium text-[#A1A1A1]">muzec</span>
          <span>·</span>
          <span className="tabular-nums">v{version}</span>
        </div>

        <p>Windows · macOS · Linux · Android</p>

        <div className="flex items-center gap-5">
          <a
            href="#showcase"
            className="transition-colors duration-150 hover:text-white"
          >
            Showcase
          </a>
          <a
            href="#listen"
            className="transition-colors duration-150 hover:text-white"
          >
            Listen
          </a>
          <a
            href={releaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-150 hover:text-white"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
