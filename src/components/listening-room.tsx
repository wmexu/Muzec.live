"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { LayoutGrid, List, Loader2, Search, X } from "lucide-react";
import { SHOWCASE_TRACKS, type PlayableTrack } from "@/data/tracks";
import ExpandableCardStandard from "@/components/expandable-card-demo-standard";
import ExpandableCardGrid from "@/components/expandable-card-demo-grid";

export function ListeningRoomSection() {
  const [view, setView] = useState<"standard" | "grid">("standard");
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<PlayableTrack[]>(SHOWCASE_TRACKS);
  const [searching, setSearching] = useState(false);
  const [activeQuery, setActiveQuery] = useState<string | null>(null);

  const debounceRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastSubmittedRef = useRef<string>("");

  const runSearch = useCallback(async (raw: string) => {
    const q = raw.trim();
    if (!q) {
      abortRef.current?.abort();
      lastSubmittedRef.current = "";
      setTracks(SHOWCASE_TRACKS);
      setActiveQuery(null);
      setSearching(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    lastSubmittedRef.current = q;

    setSearching(true);
    try {
      const res = await fetch(`/api/ytm/search?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      if (res.ok) {
        const data = (await res.json()) as { tracks?: PlayableTrack[] };
        if (Array.isArray(data.tracks) && data.tracks.length > 0) {
          setTracks(data.tracks);
          setActiveQuery(q);
        }
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
    } finally {
      if (abortRef.current === controller) {
        setSearching(false);
      }
    }
  }, []);

  // Auto-search 2 seconds after typing stops (or reset immediately when cleared)
  useEffect(() => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    const q = query.trim();
    if (!q) {
      if (lastSubmittedRef.current !== "") {
        abortRef.current?.abort();
        lastSubmittedRef.current = "";
        setTracks(SHOWCASE_TRACKS);
        setActiveQuery(null);
        setSearching(false);
      }
      return;
    }

    if (q === lastSubmittedRef.current) return;

    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      void runSearch(q);
    }, 2000);

    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [query, runSearch]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    void runSearch(query);
  };

  const resetSearch = () => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    abortRef.current?.abort();
    lastSubmittedRef.current = "";
    setQuery("");
    setActiveQuery(null);
    setTracks(SHOWCASE_TRACKS);
    setSearching(false);
  };

  return (
    <section
      id="listen"
      className="cv-auto scroll-mt-24 w-full bg-black pt-10 pb-12 md:pt-14 md:pb-16"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-medium text-[#666666] tracking-[-0.01em]">
              Live YouTube Music + YouLyPlus
            </p>
            <h2 className="mt-2 max-w-2xl text-[clamp(2rem,4.2vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-white">
              Expand any track. Play full songs.
            </h2>
            <p className="mt-4 max-w-xl text-base text-[#A1A1A1] tracking-[-0.01em]">
              Stream full-length YouTube Music tracks with official album
              artwork and live syllable-synced YouLyPlus lyrics — or search any
              song below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Live YouTube Music Search (auto-searches 2s after typing stops or immediately on Enter) */}
            <form
              onSubmit={handleSubmit}
              className="relative flex h-11 w-full items-center rounded-full bg-[#121212] px-4 sm:w-72"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#888888]" />
              ) : (
                <Search className="h-4 w-4 shrink-0 text-[#777777]" />
              )}
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search YouTube Music..."
                aria-label="Search YouTube Music"
                className="w-full bg-transparent px-2.5 text-sm text-white placeholder-[#666666] tracking-[-0.01em] focus:outline-none"
              />
              {query || activeQuery ? (
                <button
                  type="button"
                  onClick={resetSearch}
                  aria-label="Clear search"
                  className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#222222] text-[#A1A1A1] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </form>

            {/* Clean matte view switcher toggling between List & Grid */}
            <div
              role="tablist"
              aria-label="Track view layout"
              className="inline-flex h-11 w-fit items-center gap-1 rounded-full bg-[#121212] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={view === "standard"}
                onClick={() => setView("standard")}
                className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-xs font-semibold tracking-[-0.01em] transition-colors duration-150 ${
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
                className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-xs font-semibold tracking-[-0.01em] transition-colors duration-150 ${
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
        </div>

        {activeQuery ? (
          <div className="mb-4 flex w-full items-center justify-between text-xs text-[#888888]">
            <span>Showing YouTube Music results for &ldquo;{activeQuery}&rdquo;</span>
            <button
              type="button"
              onClick={resetSearch}
              className="cursor-pointer font-medium text-white hover:underline"
            >
              Reset to featured
            </button>
          </div>
        ) : null}

        {view === "standard" ? (
          <ExpandableCardStandard tracks={tracks} />
        ) : (
          <ExpandableCardGrid tracks={tracks} />
        )}
      </div>
    </section>
  );
}
