"use client";

import React from "react";
import { CardSpotlight } from "@/components/ui/card-spotlight";
import { MagicCard } from "@/components/ui/magic-card";

const SERVICES = [
  { name: "Spotify", icon: "/icons/services/spotify.webp" },
  { name: "Apple Music", icon: "/icons/services/apple.webp" },
  { name: "YouTube", icon: "/icons/services/youtube.webp" },
  { name: "Deezer", icon: "/icons/services/deezer.jpg" },
  { name: "Yandex", icon: "/icons/services/yandex.webp" },
  { name: "SoundCloud", icon: "/icons/services/soundcloud.jpg" },
];

export function ArchitectureCardsSection() {
  return (
    <section
      id="architecture"
      className="cv-auto scroll-mt-24 w-full bg-black py-14 md:py-20"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <p className="text-sm font-medium text-[#666666] tracking-[-0.01em]">
          Architecture
        </p>
        <h2 className="mt-2 max-w-3xl text-[clamp(2rem,4.2vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-white">
          Built for listening
        </h2>
        <p className="mt-4 max-w-xl text-base text-[#A1A1A1] tracking-[-0.01em]">
          Fast, native, and built without ads or paywalls
        </p>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Card 1 */}
          <MagicCard className="h-full rounded-3xl" gradientColor="#262626">
            <CardSpotlight className="h-full min-h-[290px] bg-transparent">
              <div>
                <p className="text-xs font-medium text-[#666666] tabular-nums tracking-[-0.01em]">
                  01 · Lyrics &amp; Sync
                </p>
                <h3 className="mt-3 text-2xl font-semibold text-white tracking-[-0.03em]">
                  10-Engine Lyrics &amp; Colourful AI
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A1A1] tracking-[-0.01em] md:text-base">
                  Parallel queries across YouLyPlus, Apple TTML, lrc.red,
                  Unison, LrcLib, NetEase, KuGou, SimpMusic, and YouTube
                  Captions — backed by Colourful 3.0 offline vocal-isolated
                  syllable alignment.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-2">
                {[
                  "Syllable Sync",
                  "Smart Sync 4.0",
                  "Side-by-Side Translation",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#161616] px-3.5 py-1.5 text-xs font-medium text-[#A1A1A1] tracking-[-0.01em]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </CardSpotlight>
          </MagicCard>

          {/* Card 2 */}
          <MagicCard className="h-full rounded-3xl" gradientColor="#262626">
            <CardSpotlight className="h-full min-h-[290px] bg-transparent">
              <div>
                <p className="text-xs font-medium text-[#666666] tabular-nums tracking-[-0.01em]">
                  02 · Library Migration
                </p>
                <h3 className="mt-3 text-2xl font-semibold text-white tracking-[-0.03em]">
                  One-Link 6-Service Import
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A1A1] tracking-[-0.01em] md:text-base">
                  Paste any public playlist link and migrate 500+ tracks with
                  exact live-vs-studio matching, high-res cover restoration, and
                  zero third-party OAuth lock-in.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-2.5">
                {SERVICES.map((svc) => (
                  <div
                    key={svc.name}
                    className="inline-flex items-center gap-2 rounded-full bg-[#161616] py-1.5 pr-3 pl-1.5"
                  >
                    <img
                      src={svc.icon}
                      alt={svc.name}
                      width={22}
                      height={22}
                      loading="lazy"
                      decoding="async"
                      className="h-5 w-5 rounded-full object-cover"
                    />
                    <span className="text-xs font-medium text-[#A1A1A1] tracking-[-0.01em]">
                      {svc.name}
                    </span>
                  </div>
                ))}
              </div>
            </CardSpotlight>
          </MagicCard>

          {/* Card 3 */}
          <MagicCard className="h-full rounded-3xl" gradientColor="#262626">
            <CardSpotlight className="h-full min-h-[290px] bg-transparent">
              <div>
                <p className="text-xs font-medium text-[#666666] tabular-nums tracking-[-0.01em]">
                  03 · Video &amp; PiP
                </p>
                <h3 className="mt-3 text-2xl font-semibold text-white tracking-[-0.03em]">
                  4K 60fps Video &amp; Game Overlay PiP
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A1A1] tracking-[-0.01em] md:text-base">
                  Native InnerTube video playback up to 4K 60fps with zero
                  YouTube overlay clutter, vertical Shorts, clickable chapter
                  &amp; comment timestamps, and an always-on-top Mini Video
                  window that restores cleanly after Alt+Tab.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-2">
                {[
                  "4K 60fps",
                  "Always-On-Top PiP",
                  "Offline Video + Replies",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#161616] px-3.5 py-1.5 text-xs font-medium text-[#A1A1A1] tracking-[-0.01em]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </CardSpotlight>
          </MagicCard>

          {/* Card 4 */}
          <MagicCard className="h-full rounded-3xl" gradientColor="#262626">
            <CardSpotlight className="h-full min-h-[290px] bg-transparent">
              <div>
                <p className="text-xs font-medium text-[#666666] tabular-nums tracking-[-0.01em]">
                  04 · Native Speed
                </p>
                <h3 className="mt-3 text-2xl font-semibold text-white tracking-[-0.03em]">
                  120Hz Native Everywhere
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A1A1] tracking-[-0.01em] md:text-base">
                  Rust + Tauri on desktop (~12 MB installer) and native Android
                  with hardware 120Hz support, official Discord Social SDK Rich
                  Presence, and instant crash-proof playback checkpoints.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-2">
                {["Rust + Tauri", "120Hz Mobile", "Discord Social SDK"].map(
                  (tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[#161616] px-3.5 py-1.5 text-xs font-medium text-[#A1A1A1] tracking-[-0.01em]"
                    >
                      {tag}
                    </span>
                  )
                )}
              </div>
            </CardSpotlight>
          </MagicCard>
        </div>
      </div>
    </section>
  );
}
