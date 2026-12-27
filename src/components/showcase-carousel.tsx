"use client";

import React from "react";
import {
  Carousel,
  Card,
  type AppleCarouselCardData,
} from "@/components/ui/apple-cards-carousel";

function ShowcaseModalBody({
  screenshot,
  screenshotAlt,
  lead,
  specs,
}: {
  screenshot?: string;
  screenshotAlt?: string;
  lead: string;
  specs: Array<{ label: string; value: string }>;
}) {
  return (
    <div className="space-y-8">
      <p className="max-w-2xl text-base leading-relaxed text-[#A1A1A1] tracking-[-0.01em] md:text-lg">
        {lead}
      </p>

      {screenshot ? (
        <div className="overflow-hidden rounded-2xl bg-black">
          <img
            src={screenshot}
            alt={screenshotAlt || "muzec interface"}
            loading="lazy"
            decoding="async"
            className="w-full object-cover"
          />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {specs.map((spec) => (
          <div key={spec.label} className="rounded-2xl bg-[#161616] p-5">
            <p className="text-xs font-medium text-[#666666] tracking-[-0.01em]">
              {spec.label}
            </p>
            <p className="mt-1.5 text-lg font-semibold text-white tracking-[-0.025em] tabular-nums">
              {spec.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

const SHOWCASE_CARDS: AppleCarouselCardData[] = [
  {
    category: "Lyrics Engine",
    title: "Synced syllable by syllable.",
    src: "/editorial/lyrics.jpg",
    content: (
      <ShowcaseModalBody
        screenshot="/stills/lyrics.png"
        screenshotAlt="muzec syllable-by-syllable lyrics view"
        lead="YouLyPlus, Apple Music TTML, lrc.red, Unison, LrcLib, NetEase, KuGou, and Colourful 3.0 offline vocal-isolated alignment work in parallel — delivering sub-200ms syllable timing across the entire catalog."
        specs={[
          { label: "Live Providers", value: "10 Engines" },
          { label: "Offline AI Engine", value: "Colourful 3.0" },
          { label: "Render Refresh", value: "120 / 185 Hz" },
        ]}
      />
    ),
  },
  {
    category: "Translation",
    title: "Every verse, translated side by side.",
    src: "/editorial/translation.jpg",
    content: (
      <ShowcaseModalBody
        screenshot="/stills/translation.png"
        screenshotAlt="muzec side-by-side lyrics translation"
        lead="Read original lyrics alongside automatic translation locked directly to your active language. Persists across tracks seamlessly without losing syllable highlight alignment."
        specs={[
          { label: "Supported UI", value: "EN · RU · FR · ES · DE" },
          { label: "Sync Drift", value: "0 ms" },
          { label: "Layout Mode", value: "Split & Inline" },
        ]}
      />
    ),
  },
  {
    category: "Playlist Migration",
    title: "Paste a link. Bring your library.",
    src: "/editorial/import.jpg",
    content: (
      <ShowcaseModalBody
        screenshot="/stills/import.png"
        screenshotAlt="muzec one-link playlist importer"
        lead="Import up to 500-track playlists in seconds from Spotify, Apple Music, YouTube Music, Deezer, Yandex Music, and SoundCloud. Strict live-vs-studio version scoring ensures originals stay originals."
        specs={[
          { label: "Services", value: "6 Platforms" },
          { label: "Pagination Cap", value: "500+ Tracks" },
          { label: "Live Parity", value: "Master-Exact" },
        ]}
      />
    ),
  },
  {
    category: "Video & PiP",
    title: "4K 60fps video, zero chrome overlap.",
    src: "/editorial/video.jpg",
    content: (
      <ShowcaseModalBody
        screenshot="/stills/flying.png"
        screenshotAlt="muzec floating overlay player"
        lead="Switch instantly between studio audio and 4K 60fps video on the same timeline. Includes vertical Shorts with 3-slot lookahead pre-buffering, timestamped comments, chapters, and an always-on-top Mini Video window over games."
        specs={[
          { label: "Max Video", value: "4K · 60 FPS" },
          { label: "Shorts Preload", value: "+2 Ahead" },
          { label: "PiP Engine", value: "Zero-Flash" },
        ]}
      />
    ),
  },
  {
    category: "Android Native",
    title: "Built in Kotlin & Compose for 120Hz.",
    src: "/editorial/android.jpg",
    content: (
      <ShowcaseModalBody
        screenshot="/stills/themes.png"
        screenshotAlt="muzec native personalization"
        lead="Not a WebView wrapper. Muzec for Android is written 100% natively in Kotlin, Jetpack Compose, and AndroidX Media3 with hardware refresh-rate unlock, screen-off playback, offline packs, and official Discord Social SDK."
        specs={[
          { label: "APK Footprint", value: "20.7 MB" },
          { label: "Audio Service", value: "Media3 1.6.1" },
          { label: "Offline Cache", value: "Audio + Video + Lyrics" },
        ]}
      />
    ),
  },
  {
    category: "Desktop Craft",
    title: "Rust core. Twelve megabytes.",
    src: "/editorial/engine.jpg",
    content: (
      <ShowcaseModalBody
        screenshot="/stills/themes.png"
        screenshotAlt="muzec desktop workspace"
        lead="Powered by a Rust + Tauri backend with perceptual play/pause volume curves, custom wallpapers with automatic text contrast, Discord Rich Presence, and silent OTA auto-updates across Windows, macOS, and Linux."
        specs={[
          { label: "Win / Mac Size", value: "~12 MB" },
          { label: "Fade Curve", value: "220ms / 180ms" },
          { label: "Updates", value: "Signed OTA" },
        ]}
      />
    ),
  },
];

export function ShowcaseCarouselSection() {
  const cards = SHOWCASE_CARDS.map((card, index) => (
    <Card key={card.title} card={card} index={index} />
  ));

  return (
    <section
      id="showcase"
      className="cv-auto scroll-mt-20 w-full bg-black py-24 md:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <p className="text-sm font-medium text-[#666666] tracking-[-0.01em]">
          Showcase
        </p>
        <h2 className="mt-2 max-w-3xl text-[clamp(2rem,4.2vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-white">
          Built for how you actually listen.
        </h2>
        <p className="mt-4 max-w-xl text-base text-[#A1A1A1] tracking-[-0.01em]">
          Every surface stripped down to sound, lyrics, and speed. Tap any card
          to inspect the interface.
        </p>
      </div>

      <Carousel items={cards} />
    </section>
  );
}
