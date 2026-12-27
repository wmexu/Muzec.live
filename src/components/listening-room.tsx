"use client";

import React, { useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import ExpandableCardStandard from "@/components/expandable-card-demo-standard";
import ExpandableCardGrid from "@/components/expandable-card-demo-grid";

export function ListeningRoomSection() {
  const [view, setView] = useState<"standard" | "grid">("standard");

  return (
    <section
      id="listen"
      className="cv-auto scroll-mt-20 w-full bg-black py-24 md:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium text-[#666666] tracking-[-0.01em]">
              Interactive preview
            </p>
            <h2 className="mt-2 max-w-2xl text-[clamp(2rem,4.2vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-white">
              Expand any track. Press play.
            </h2>
            <p className="mt-4 max-w-xl text-base text-[#A1A1A1] tracking-[-0.01em]">
              Audition real audio directly on the page. Click any card to inspect
              synced lyric lines, metadata, and perceptual playback fades.
            </p>
          </div>

          {/* Clean matte view switcher toggling between @aceternity/expandable-card-demo-standard & grid */}
          <div
            role="tablist"
            aria-label="Track view layout"
            className="inline-flex w-fit items-center gap-1 rounded-full bg-[#0D0D0D] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === "standard"}
              onClick={() => setView("standard")}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-[-0.01em] transition-colors duration-150 ${
                view === "standard"
                  ? "bg-white text-black"
                  : "text-[#A1A1A1] hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "grid"}
              onClick={() => setView("grid")}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-[-0.01em] transition-colors duration-150 ${
                view === "grid"
                  ? "bg-white text-black"
                  : "text-[#A1A1A1] hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grid</span>
            </button>
          </div>
        </div>

        {view === "standard" ? (
          <ExpandableCardStandard />
        ) : (
          <ExpandableCardGrid />
        )}
      </div>
    </section>
  );
}
