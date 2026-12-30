"use client";

import React from "react";
import Link from "next/link";
import { TextHoverEffect } from "@/components/ui/text-hover-effect";

export function BrandFooter({
  version,
  releaseUrl,
}: {
  version: string;
  releaseUrl: string;
}) {
  return (
    <footer className="cv-auto w-full bg-black pt-2 pb-10">
      {/* Full-width monumental interactive wordmark with tight aspect-matched box (zero empty hole) */}
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="aspect-[300/74] w-full">
          <TextHoverEffect text="muzec" duration={0.22} />
        </div>
      </div>

      {/* Compact 1-row architectural footer */}
      <div className="mx-auto mt-4 flex max-w-7xl flex-col items-start justify-between gap-4 px-5 text-xs text-[#666666] tracking-[-0.01em] sm:flex-row sm:items-center md:px-8">
        <div className="flex items-center gap-2.5">
          <span className="font-medium text-[#A1A1A1]">muzec</span>
          <span>·</span>
          <span className="tabular-nums">v{version}</span>
        </div>

        <p>Windows · macOS · Linux · Android</p>

        <div className="flex items-center gap-5">
          <Link
            href="/download"
            className="transition-colors duration-150 hover:text-white"
          >
            Downloads
          </Link>
          <Link
            href="/#architecture"
            className="transition-colors duration-150 hover:text-white"
          >
            Architecture
          </Link>
          <Link
            href="/#listen"
            className="transition-colors duration-150 hover:text-white"
          >
            Listen
          </Link>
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
