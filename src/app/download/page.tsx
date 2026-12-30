import React from "react";
import type { Metadata } from "next";
import { getLatestRelease } from "@/lib/releases";
import { TopNav } from "@/components/top-nav";
import { BrandFooter } from "@/components/brand-footer";
import { DownloadPageClient } from "./download-page-client";

export const metadata: Metadata = {
  title: "Download — muzec",
  description:
    "Download muzec for Windows, macOS, Linux, and Android. Free native music and 4K video player with synced lyrics and offline playback.",
  openGraph: {
    title: "Download muzec",
    description:
      "Free native builds for Windows, macOS (Apple Silicon & Intel), Linux, and Android.",
    url: "https://muzec.live/download",
    siteName: "muzec",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Download muzec",
    description:
      "Free native builds for Windows, macOS, Linux, and Android.",
  },
};

export default async function DownloadPage() {
  const release = await getLatestRelease();

  return (
    <div className="min-h-screen w-full bg-black text-white">
      <TopNav version={release.version} releaseUrl={release.releaseUrl} />
      <DownloadPageClient release={release} />
      <BrandFooter
        version={release.version}
        releaseUrl={release.releaseUrl}
      />
    </div>
  );
}
