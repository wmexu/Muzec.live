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
 * Adapted @aceternity/expandable-card-demo-standard:
 * - Full-width MagicCard rows with real outline & flashlight hover
 * - Click any card to open the unified expanded player modal with draggable scrubber & YouLyPlus lyrics
 */
export default function ExpandableCardStandard({
  tracks = SHOWCASE_TRACKS,
}: {
  tracks?: PlayableTrack[];
}) {
  const { currentTrack, isPlaying, isLoading, toggleTrack, openExpandedTrack } =
    useAudioPlayer();

  return (
    <ul className="flex w-full flex-col gap-2">
      {tracks.map((track, idx) => {
        const isCurrent = currentTrack?.id === track.id;
        const trackPlaying = isCurrent && isPlaying;
        const trackLoading = isCurrent && isLoading;

        return (
          <li
            key={`std-card-${track.id}`}
            onClick={() => openExpandedTrack(track)}
            className="group relative cursor-pointer list-none rounded-2xl"
          >
            <MagicCard className="w-full rounded-2xl" gradientColor="#262626">
              <div className="flex items-center justify-between gap-4 p-3.5 md:px-5 md:py-4">
                <div className="flex min-w-0 items-center gap-4">
                  <span className="hidden w-5 text-right text-xs font-medium text-[#666666] tabular-nums md:inline-block">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#161616]">
                    <img
                      width={56}
                      height={56}
                      src={track.cover}
                      alt={track.title}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-white tracking-[-0.02em]">
                      {track.title}
                    </h3>
                    <p className="mt-0.5 truncate text-sm text-[#A1A1A1] tracking-[-0.01em]">
                      {track.artist}
                      <span className="hidden text-[#666666] sm:inline">
                        {" "}
                        · {track.album}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <span className="hidden text-xs font-medium text-[#777777] tracking-[-0.01em] md:inline-block">
                    {track.lyricsProvider}
                  </span>
                  <span className="hidden text-xs font-medium text-[#A1A1A1] tabular-nums sm:inline-block">
                    {track.duration}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleTrack(track);
                    }}
                    className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold tracking-[-0.01em] transition-colors duration-150 ${
                      trackPlaying
                        ? "bg-white text-black"
                        : "bg-[#1A1A1A] text-white group-hover:bg-white group-hover:text-black"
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
                  </button>
                </div>
              </div>

              {isCurrent ? <TrackProgressHairline trackId={track.id} /> : null}
            </MagicCard>
          </li>
        );
      })}
    </ul>
  );
}
