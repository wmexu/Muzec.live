"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, Pause, Play, X } from "lucide-react";
import { useOutsideClick } from "@/hooks/use-outside-click";
import { SHOWCASE_TRACKS, type PlayableTrack } from "@/data/tracks";
import {
  TrackProgressHairline,
  TrackTimeReadout,
  useAudioPlayer,
} from "@/components/audio-player-context";

/**
 * Adapted @aceternity/expandable-card-demo-standard:
 * - Playable Muzec music list cards with instant expand + real audio playback
 * - Pure #0D0D0D / #161616 matte surfaces, zero borders, zero shadows, zero green buttons
 * - Uses shared 120fps AudioPlayerContext with isolated progress bar
 */
export default function ExpandableCardStandard({
  tracks = SHOWCASE_TRACKS,
}: {
  tracks?: PlayableTrack[];
}) {
  const [active, setActive] = useState<PlayableTrack | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const { currentTrack, isPlaying, isLoading, toggleTrack } = useAudioPlayer();

  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active]);

  useOutsideClick(ref, () => setActive(null));

  return (
    <>
      {typeof document !== "undefined"
        ? createPortal(
            <>
              <AnimatePresence>
                {active ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="fixed inset-0 z-[100] h-full w-full bg-black/88"
                  />
                ) : null}
              </AnimatePresence>

              <AnimatePresence>
                {active ? (
                  <div className="fixed inset-0 z-[110] grid place-items-center p-4">
                    <motion.div
                      layoutId={`std-card-${active.id}-${id}`}
                      ref={ref}
                      className="relative flex max-h-[90vh] w-full max-w-[520px] flex-col overflow-hidden rounded-3xl bg-[#0D0D0D]"
                    >
                      <button
                        type="button"
                        aria-label="Close track detail"
                        onClick={() => setActive(null)}
                        className="absolute top-4 right-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/75 text-white transition-colors duration-150 hover:bg-black"
                      >
                        <X className="h-4 w-4" />
                      </button>

                      <motion.div
                        layoutId={`std-image-${active.id}-${id}`}
                        className="relative h-72 w-full shrink-0 overflow-hidden bg-[#161616]"
                      >
                        <img
                          src={active.cover}
                          alt={active.title}
                          className="h-full w-full object-cover"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0D] via-transparent to-black/30"
                        />
                      </motion.div>

                      <div className="flex flex-col gap-5 overflow-y-auto p-6 no-scrollbar">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <motion.h3
                              layoutId={`std-title-${active.id}-${id}`}
                              className="text-2xl font-semibold text-white tracking-[-0.03em]"
                            >
                              {active.title}
                            </motion.h3>
                            <motion.p
                              layoutId={`std-artist-${active.id}-${id}`}
                              className="mt-1 text-sm text-[#A1A1A1] tracking-[-0.01em]"
                            >
                              {active.artist} · {active.album} ({active.year})
                            </motion.p>
                          </div>

                          {(() => {
                            const activePlaying =
                              currentTrack?.id === active.id && isPlaying;
                            const activeLoading =
                              currentTrack?.id === active.id && isLoading;
                            return (
                              <motion.button
                                type="button"
                                layoutId={`std-button-${active.id}-${id}`}
                                onClick={() => toggleTrack(active)}
                                className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black tracking-[-0.01em] transition-transform duration-150 hover:bg-[#E5E5E5] active:scale-95"
                              >
                                {activeLoading ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : activePlaying ? (
                                  <Pause className="h-4 w-4 fill-current" />
                                ) : (
                                  <Play className="h-4 w-4 fill-current" />
                                )}
                                {activePlaying ? "Pause" : "Play"}
                              </motion.button>
                            );
                          })()}
                        </div>

                        {/* Live 120fps scrubber bar */}
                        <div className="space-y-2">
                          <TrackProgressHairline trackId={active.id} interactive />
                          <div className="flex items-center justify-between text-xs text-[#666666] tracking-[-0.01em]">
                            <span>{active.lyricsProvider}</span>
                            {currentTrack?.id === active.id ? (
                              <TrackTimeReadout trackId={active.id} />
                            ) : (
                              <span className="tabular-nums">{active.duration}</span>
                            )}
                          </div>
                        </div>

                        {/* Synced Lyrics Excerpt Preview */}
                        <div className="rounded-2xl bg-[#161616] p-5">
                          <p className="mb-3 text-xs font-medium text-[#666666] tracking-[-0.01em]">
                            Synced lyrics preview
                          </p>
                          <div className="space-y-2">
                            {active.lyricLines.map((line, i) => (
                              <p
                                key={line}
                                className={
                                  i === 1
                                    ? "text-base font-semibold leading-snug text-white tracking-[-0.025em]"
                                    : "text-sm font-medium leading-snug text-[#666666] tracking-[-0.02em]"
                                }
                              >
                                {line}
                              </p>
                            ))}
                          </div>
                        </div>

                        <p className="text-sm leading-relaxed text-[#A1A1A1] tracking-[-0.01em]">
                          {active.notes}
                        </p>
                      </div>
                    </motion.div>
                  </div>
                ) : null}
              </AnimatePresence>
            </>,
            document.body
          )
        : null}

      <ul className="mx-auto flex w-full max-w-4xl flex-col gap-2">
        {tracks.map((track, idx) => {
          const isCurrent = currentTrack?.id === track.id;
          const trackPlaying = isCurrent && isPlaying;
          const trackLoading = isCurrent && isLoading;

          return (
            <motion.li
              layoutId={`std-card-${track.id}-${id}`}
              key={`std-card-${track.id}-${id}`}
              onClick={() => setActive(track)}
              className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl bg-[#0D0D0D] transition-colors duration-150 hover:bg-[#161616]"
            >
              <div className="flex items-center justify-between gap-4 p-3.5 md:px-5 md:py-4">
                <div className="flex min-w-0 items-center gap-4">
                  <span className="hidden w-5 text-right text-xs font-medium text-[#666666] tabular-nums md:inline-block">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <motion.div
                    layoutId={`std-image-${track.id}-${id}`}
                    className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#161616]"
                  >
                    <img
                      width={56}
                      height={56}
                      src={track.cover}
                      alt={track.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </motion.div>
                  <div className="min-w-0">
                    <motion.h3
                      layoutId={`std-title-${track.id}-${id}`}
                      className="truncate text-base font-semibold text-white tracking-[-0.02em]"
                    >
                      {track.title}
                    </motion.h3>
                    <motion.p
                      layoutId={`std-artist-${track.id}-${id}`}
                      className="mt-0.5 truncate text-sm text-[#A1A1A1] tracking-[-0.01em]"
                    >
                      {track.artist}
                      <span className="hidden text-[#666666] sm:inline">
                        {" "}
                        · {track.album}
                      </span>
                    </motion.p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <span className="hidden text-xs font-medium text-[#666666] tracking-[-0.01em] md:inline-block">
                    {track.lyricsProvider}
                  </span>
                  <span className="hidden text-xs font-medium text-[#A1A1A1] tabular-nums sm:inline-block">
                    {track.duration}
                  </span>
                  <motion.button
                    type="button"
                    layoutId={`std-button-${track.id}-${id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleTrack(track);
                    }}
                    className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold tracking-[-0.01em] transition-colors duration-150 ${
                      trackPlaying
                        ? "bg-white text-black"
                        : "bg-[#161616] text-white group-hover:bg-white group-hover:text-black"
                    }`}
                  >
                    {trackLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : trackPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                    <span>{trackPlaying ? "Pause" : "Play"}</span>
                  </motion.button>
                </div>
              </div>

              {isCurrent ? (
                <TrackProgressHairline trackId={track.id} />
              ) : null}
            </motion.li>
          );
        })}
      </ul>
    </>
  );
}
