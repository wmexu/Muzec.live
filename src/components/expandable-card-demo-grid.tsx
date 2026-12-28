"use client";

import React from "react";
import { Loader2, Pause, Play } from "lucide-react";
import { SHOWCASE_TRACKS, type PlayableTrack } from "@/data/tracks";
import {
  TrackProgressHairline,
  useAudioPlayer,
} from "@/components/audio-player-context";
import { MagicCard } from "@/components/ui/magic-card";

/**
 * Adapted @aceternity/expandable-card-demo-grid:
 * - Full-width MagicCard album grid with real outline & flashlight hover
 * - Click any card to open the unified expanded player modal with draggable scrubber & YouLyPlus lyrics
 */
export default function ExpandableCardGrid({
  tracks = SHOWCASE_TRACKS,
}: {
  tracks?: PlayableTrack[];
}) {
  const { currentTrack, isPlaying, isLoading, toggleTrack, openExpandedTrack } =
    useAudioPlayer();

  return (
    <ul className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tracks.map((track) => {
        const isCurrent = currentTrack?.id === track.id;
        const trackPlaying = isCurrent && isPlaying;
        const trackLoading = isCurrent && isLoading;

        return (
          <li
            key={`grid-card-${track.id}`}
            onClick={() => openExpandedTrack(track)}
            className="group relative cursor-pointer list-none rounded-3xl"
          >
            <MagicCard
              className="h-full w-full rounded-3xl"
              gradientColor="#262626"
            >
              <div className="flex h-full flex-col p-4">
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#161616]">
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
                      trackPlaying
                        ? `Pause ${track.title}`
                        : `Play ${track.title}`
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
                </div>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-white tracking-[-0.02em]">
                      {track.title}
                    </h3>
                    <p className="mt-0.5 truncate text-sm text-[#A1A1A1] tracking-[-0.01em]">
                      {track.artist}
                    </p>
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
          </li>
        );
      })}
    </ul>
  );
}
