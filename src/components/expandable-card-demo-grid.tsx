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
import { SyncedLyricsView } from "@/components/synced-lyrics-view";
import { MagicCard } from "@/components/ui/magic-card";

/**
 * Adapted @aceternity/expandable-card-demo-grid:
 * - Playable full-length YouTube Music album grid with real YTM artwork
 * - Real YouLyPlus live syllable/line synced lyrics inside the expanded modal
 */
export default function ExpandableCardGrid({
  tracks = SHOWCASE_TRACKS,
}: {
  tracks?: PlayableTrack[];
}) {
  const [active, setActive] = useState<PlayableTrack | null>(null);
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const { currentTrack, isPlaying, isLoading, errorMessage, toggleTrack } =
    useAudioPlayer();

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
                    className="fixed inset-0 z-[100] h-full w-full bg-black/82 backdrop-blur-sm"
                  />
                ) : null}
              </AnimatePresence>

              <AnimatePresence>
                {active ? (
                  <div className="fixed inset-0 z-[110] grid place-items-center p-4">
                    <motion.div
                      layoutId={`grid-card-${active.id}-${id}`}
                      ref={ref}
                      className="relative flex max-h-[90vh] w-full max-w-[560px] flex-col overflow-hidden rounded-3xl bg-[#0D0D0D]"
                    >
                      <button
                        type="button"
                        aria-label="Close track detail"
                        onClick={() => setActive(null)}
                        className="absolute top-4 right-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md transition-colors duration-150 hover:bg-black"
                      >
                        <X className="h-4 w-4" />
                      </button>

                      <div className="flex flex-col gap-5 overflow-y-auto p-6 no-scrollbar">
                        <div className="flex items-center gap-4 pr-10">
                          <motion.div
                            layoutId={`grid-image-${active.id}-${id}`}
                            className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#161616]"
                          >
                            <img
                              src={active.cover}
                              alt={active.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </motion.div>
                          <div className="min-w-0 flex-1">
                            <motion.h3
                              layoutId={`grid-title-${active.id}-${id}`}
                              className="line-clamp-2 text-xl font-semibold text-white tracking-[-0.03em] sm:text-2xl"
                            >
                              {active.title}
                            </motion.h3>
                            <motion.p
                              layoutId={`grid-artist-${active.id}-${id}`}
                              className="mt-1 truncate text-sm text-[#A1A1A1] tracking-[-0.01em]"
                            >
                              {active.artist} · {active.album}
                            </motion.p>
                            <div className="mt-3 flex items-center gap-2.5">
                              {(() => {
                                const activePlaying =
                                  currentTrack?.id === active.id && isPlaying;
                                const activeLoading =
                                  currentTrack?.id === active.id && isLoading;
                                return (
                                  <motion.button
                                    type="button"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={() => toggleTrack(active)}
                                    className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-black tracking-[-0.01em] transition-transform duration-150 hover:bg-[#E5E5E5] active:scale-95"
                                  >
                                    {activeLoading ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : activePlaying ? (
                                      <Pause className="h-4 w-4 fill-current" />
                                    ) : (
                                      <Play className="h-4 w-4 fill-current" />
                                    )}
                                    {activePlaying ? "Pause" : "Play full song"}
                                  </motion.button>
                                );
                              })()}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <TrackProgressHairline trackId={active.id} interactive />
                          <div className="flex items-center justify-between text-xs text-[#777777] tracking-[-0.01em]">
                            <span>{active.codecTag}</span>
                            {currentTrack?.id === active.id ? (
                              <TrackTimeReadout
                                trackId={active.id}
                                fallbackDuration={active.duration}
                              />
                            ) : (
                              <span className="tabular-nums">
                                0:00 / {active.duration}
                              </span>
                            )}
                          </div>
                          {currentTrack?.id === active.id && errorMessage ? (
                            <p className="text-xs text-white/70">{errorMessage}</p>
                          ) : null}
                        </div>

                        <SyncedLyricsView track={active} />
                      </div>
                    </motion.div>
                  </div>
                ) : null}
              </AnimatePresence>
            </>,
            document.body
          )
        : null}

      <ul className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tracks.map((track) => {
          const isCurrent = currentTrack?.id === track.id;
          const trackPlaying = isCurrent && isPlaying;
          const trackLoading = isCurrent && isLoading;

          return (
            <motion.li
              layoutId={`grid-card-${track.id}-${id}`}
              key={`grid-card-${track.id}-${id}`}
              onClick={() => setActive(track)}
              className="group relative cursor-pointer list-none rounded-3xl"
            >
              <MagicCard className="h-full w-full rounded-3xl" gradientColor="#262626">
                <div className="flex h-full flex-col p-4">
                  <motion.div
                    layoutId={`grid-image-${track.id}-${id}`}
                    className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#161616]"
                  >
                    <img
                      src={track.cover}
                      alt={track.title}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                    <button
                      type="button"
                      aria-label={
                        trackPlaying ? `Pause ${track.title}` : `Play ${track.title}`
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTrack(track);
                      }}
                      className={`absolute right-3 bottom-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white text-black transition-all duration-200 ${
                        trackPlaying
                          ? "translate-y-0 opacity-100"
                          : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"
                      }`}
                    >
                      {trackLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : trackPlaying ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                      )}
                    </button>
                  </motion.div>

                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <motion.h3
                        layoutId={`grid-title-${track.id}-${id}`}
                        className="truncate text-base font-semibold text-white tracking-[-0.02em]"
                      >
                        {track.title}
                      </motion.h3>
                      <motion.p
                        layoutId={`grid-artist-${track.id}-${id}`}
                        className="mt-0.5 truncate text-sm text-[#A1A1A1] tracking-[-0.01em]"
                      >
                        {track.artist}
                      </motion.p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-[#777777] tabular-nums">
                      {track.duration}
                    </span>
                  </div>

                  {isCurrent ? (
                    <div className="mt-3">
                      <TrackProgressHairline trackId={track.id} />
                    </div>
                  ) : null}
                </div>
              </MagicCard>
            </motion.li>
          );
        })}
      </ul>
    </>
  );
}
