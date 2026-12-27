"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { PlayableTrack } from "@/data/tracks";
import type { SyncedLyricLine, YouLyPlusResult } from "@/lib/youlyplus";
import { useAudioPlayer } from "@/components/audio-player-context";

const CLIENT_LYRICS_CACHE = new Map<string, YouLyPlusResult>();

function findActiveLineIndex(lines: SyncedLyricLine[], timeMs: number): number {
  if (!lines.length || timeMs <= 0) return -1;
  let lo = 0;
  let hi = lines.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].startMs <= timeMs + 140) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

/**
 * Real live YouLyPlus synced lyrics player:
 * - Connects directly to `/api/lyrics` (LyricsPlus v2 + lrc.red TTML + LrcLib)
 * - 120fps syllable/word sweep updated directly on word DOM spans (zero per-frame React re-renders)
 * - Auto-centers active line and supports click-any-line to seek & play immediately
 */
export function SyncedLyricsView({ track }: { track: PlayableTrack }) {
  const { currentTrack, isPlaying, subscribeProgress, playTrackAtSec } =
    useAudioPlayer();
  const isCurrent = currentTrack?.id === track.id;

  const [result, setResult] = useState<YouLyPlusResult | null>(
    () => CLIENT_LYRICS_CACHE.get(track.id) ?? null
  );
  const [loading, setLoading] = useState<boolean>(
    () => !CLIENT_LYRICS_CACHE.has(track.id)
  );
  const [activeIdx, setActiveIdx] = useState<number>(-1);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const wordRefs = useRef<Map<string, HTMLSpanElement>>(new Map());
  const activeIdxRef = useRef<number>(-1);

  useEffect(() => {
    let cancelled = false;
    const cached = CLIENT_LYRICS_CACHE.get(track.id);
    if (cached) {
      setResult(cached);
      setLoading(false);
      return;
    }

    setLoading(true);
    setResult(null);
    setActiveIdx(-1);
    activeIdxRef.current = -1;

    const params = new URLSearchParams({
      title: track.title,
      artist: track.artist,
      duration: String(track.durationSec || 0),
    });

    fetch(`/api/lyrics?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: YouLyPlusResult | null) => {
        if (cancelled) return;
        if (data) {
          CLIENT_LYRICS_CACHE.set(track.id, data);
          setResult(data);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [track.id, track.title, track.artist, track.durationSec]);

  // 120fps syllable fill + active line tracking
  useEffect(() => {
    const lines = result?.lines ?? [];
    if (!lines.length || !isCurrent) {
      setActiveIdx(-1);
      activeIdxRef.current = -1;
      return;
    }

    return subscribeProgress((_ratio, curSec) => {
      const timeMs = curSec * 1000;
      const nextIdx = findActiveLineIndex(lines, timeMs);

      if (nextIdx !== activeIdxRef.current) {
        activeIdxRef.current = nextIdx;
        setActiveIdx(nextIdx);

        if (nextIdx >= 0) {
          const lineEl = lineRefs.current[nextIdx];
          const container = scrollerRef.current;
          if (lineEl && container) {
            const targetTop =
              lineEl.offsetTop -
              container.clientHeight * 0.36 +
              lineEl.clientHeight * 0.5;
            container.scrollTo({
              top: Math.max(0, targetTop),
              behavior: "smooth",
            });
          }
        }
      }

      // Update syllable/word fill progress on active line directly via DOM (zero React re-renders)
      if (nextIdx >= 0) {
        const activeLine = lines[nextIdx];
        if (activeLine.words.length > 0) {
          for (let wi = 0; wi < activeLine.words.length; wi++) {
            const w = activeLine.words[wi];
            const el = wordRefs.current.get(`${nextIdx}-${wi}`);
            if (!el) continue;
            const span = Math.max(1, w.endMs - w.startMs);
            const pct = Math.max(
              0,
              Math.min(100, ((timeMs - w.startMs) / span) * 100)
            );
            el.style.backgroundImage = `linear-gradient(90deg, #FFFFFF ${pct}%, rgba(255,255,255,0.34) ${pct}%)`;
          }
        }
      }
    });
  }, [result, isCurrent, subscribeProgress]);

  const lines = result?.lines ?? [];

  return (
    <div className="rounded-2xl bg-[#121212] p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-white tracking-[-0.01em]">
            {result?.provider || "YouLyPlus"}
          </span>
          {result && result.lines.length > 0 ? (
            <span className="rounded-full bg-[#1E1E1E] px-2.5 py-0.5 text-[11px] font-medium text-[#A1A1A1] tracking-[-0.01em]">
              {result.syncType === "syllable" ? "Syllable sync" : "Line sync"}
            </span>
          ) : null}
        </div>
        <span className="text-[11px] text-[#777777] tabular-nums tracking-[-0.01em]">
          {loading
            ? "Connecting..."
            : result && result.lines.length > 0
              ? isCurrent && isPlaying
                ? "Live · tap line to seek"
                : `${result.lines.length} lines · tap to jump`
              : "Synced lyrics"}
        </span>
      </div>

      {loading ? (
        <div className="flex h-52 items-center justify-center gap-2.5 text-sm text-[#888888]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Fetching YouLyPlus synced lyrics...</span>
        </div>
      ) : lines.length === 0 ? (
        <div className="flex h-36 items-center justify-center text-sm text-[#777777]">
          No timed lyrics available for this version yet.
        </div>
      ) : (
        <div
          ref={scrollerRef}
          className="no-scrollbar relative h-56 space-y-2.5 overflow-y-auto pr-1"
        >
          {lines.map((line, idx) => {
            const isActive = isCurrent && idx === activeIdx;
            const isPast = isCurrent && activeIdx >= 0 && idx < activeIdx;

            return (
              <button
                key={`${idx}-${line.startMs}`}
                ref={(el) => {
                  lineRefs.current[idx] = el;
                }}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playTrackAtSec(track, line.startMs / 1000);
                }}
                className={`block w-full cursor-pointer rounded-xl px-2.5 py-1.5 text-left transition-all duration-200 hover:bg-white/[0.04] ${
                  isActive
                    ? "bg-white/[0.05] text-[17px] font-semibold leading-snug text-white tracking-[-0.025em]"
                    : isPast
                      ? "text-[14.5px] font-medium leading-snug text-white/35 tracking-[-0.015em]"
                      : "text-[14.5px] font-medium leading-snug text-white/55 tracking-[-0.015em]"
                }`}
              >
                {isActive && line.words.length > 0 ? (
                  <span className="inline">
                    {line.words.map((w, wi) => (
                      <span
                        key={`${idx}-${wi}`}
                        ref={(el) => {
                          const key = `${idx}-${wi}`;
                          if (el) wordRefs.current.set(key, el);
                          else wordRefs.current.delete(key);
                        }}
                        style={{
                          backgroundImage:
                            "linear-gradient(90deg, #FFFFFF 0%, rgba(255,255,255,0.34) 0%)",
                          WebkitBackgroundClip: "text",
                          backgroundClip: "text",
                          color: "transparent",
                        }}
                      >
                        {w.text}
                      </span>
                    ))}
                  </span>
                ) : (
                  line.text
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
