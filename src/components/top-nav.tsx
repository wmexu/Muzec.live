"use client";

import React from "react";
import { ArrowDownToLine } from "lucide-react";

export function TopNav({
  version,
  releaseUrl,
}: {
  version: string;
  releaseUrl: string;
}) {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#000000]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
        <a
          href="#"
          className="inline-flex items-center gap-2.5 text-white transition-opacity duration-150 hover:opacity-85"
        >
          <img
            src="/logo-nobg.png"
            alt="muzec"
            width={34}
            height={20}
            className="h-5 w-auto object-contain"
          />
          <span className="text-[1.0625rem] font-semibold tracking-[-0.04em] text-white">
            muzec
          </span>
        </a>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-sm font-medium text-[#A1A1A1] tracking-[-0.01em] md:flex"
        >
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
            href="#architecture"
            className="transition-colors duration-150 hover:text-white"
          >
            Architecture
          </a>
          <a
            href="#downloads"
            className="transition-colors duration-150 hover:text-white"
          >
            Downloads
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={releaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-9 items-center rounded-full bg-[#161616] px-4 text-xs font-medium text-[#A1A1A1] tracking-[-0.01em] transition-colors duration-150 hover:bg-[#222222] hover:text-white sm:inline-flex"
          >
            GitHub
          </a>
          <a
            href="#downloads"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-black tracking-[-0.01em] transition-colors duration-150 hover:bg-[#E5E5E5]"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" />
            <span className="tabular-nums">v{version}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
