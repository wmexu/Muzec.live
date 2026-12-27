import React from "react";
import { getLatestRelease } from "@/lib/releases";
import { AudioPlayerProvider } from "@/components/audio-player-context";
import { TopNav } from "@/components/top-nav";
import { HeroSection } from "@/components/hero-section";
import { ShowcaseCarouselSection } from "@/components/showcase-carousel";
import { ListeningRoomSection } from "@/components/listening-room";
import { ArchitectureCardsSection } from "@/components/architecture-cards";
import { DownloadsSection } from "@/components/downloads-section";
import { BrandFooter } from "@/components/brand-footer";

export default async function HomePage() {
  const release = await getLatestRelease();

  return (
    <AudioPlayerProvider>
      <div className="min-h-screen w-full bg-black text-white">
        <TopNav version={release.version} releaseUrl={release.releaseUrl} />
        <main>
          <HeroSection release={release} />
          <ShowcaseCarouselSection />
          <ListeningRoomSection />
          <ArchitectureCardsSection />
          <DownloadsSection release={release} />
        </main>
        <BrandFooter
          version={release.version}
          releaseUrl={release.releaseUrl}
        />
      </div>
    </AudioPlayerProvider>
  );
}
