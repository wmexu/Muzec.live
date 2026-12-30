"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDownToLine, ArrowUpRight, Check, Copy } from "lucide-react";
import { NoiseBackground } from "@/components/ui/noise-background";
import { MagicCard } from "@/components/ui/magic-card";
import type { MuzecReleaseData, PlatformKey } from "@/lib/releases";

const Heatwave = dynamic(() => import("@/components/Heatwave"), {
  ssr: false,
});

const HEATWAVE_COLORS = ["#4a3a9c", "#8eb2ea", "#6e8c3c", "#d6f2ef", "#f2d48c"];
const STOCK_NOISE_RAINBOW = [
  "rgb(255, 100, 150)",
  "rgb(100, 150, 255)",
  "rgb(255, 200, 100)",
];

const PLATFORM_ORDER: PlatformKey[] = ["windows", "macos", "linux", "android"];

function detectVisitorPlatform(): PlatformKey {
  if (typeof navigator === "undefined") return "windows";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("android")) return "android";
  if (ua.includes("mac os") || ua.includes("macintosh")) return "macos";
  if (ua.includes("linux") && !ua.includes("android")) return "linux";
  return "windows";
}

function PlatformGlyph({ platform }: { platform: PlatformKey }) {
  switch (platform) {
    case "windows":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M3 4.5L10.8 3.4V11.2H3V4.5ZM11.8 3.25L21 2V11.2H11.8V3.25ZM3 12.2H10.8V20.05L3 18.95V12.2ZM11.8 12.2H21V21.4L11.8 20.15V12.2Z" />
        </svg>
      );
    case "macos":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M16.52 12.76c-.03-2.46 2.01-3.65 2.1-3.71-1.15-1.68-2.93-1.91-3.56-1.93-1.5-.15-2.95.89-3.71.89-.78 0-1.95-.87-3.22-.84-1.65.02-3.18.96-4.03 2.45-1.73 3-.44 7.42 1.23 9.85.82 1.18 1.8 2.51 3.09 2.46 1.24-.05 1.71-.8 3.21-.8 1.5 0 1.92.8 3.23.77 1.34-.02 2.18-1.2 2.99-2.39.95-1.38 1.34-2.72 1.36-2.79-.03-.01-2.66-1.02-2.69-3.96ZM14.07 5.51c.68-.83 1.14-1.98 1.01-3.13-.98.04-2.18.65-2.88 1.48-.63.72-1.18 1.9-1.03 3.02 1.1.08 2.22-.55 2.9-1.37Z" />
        </svg>
      );
    case "linux":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 fill-none stroke-current"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="5 7 10 12 5 17" />
          <line x1="12" y1="17" x2="19" y2="17" />
        </svg>
      );
    case "android":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M17.6 9.48l1.84-3.18a.49.49 0 0 0-.18-.67.49.49 0 0 0-.67.18l-1.87 3.24a11.4 11.4 0 0 0-9.44 0L5.41 5.81a.49.49 0 0 0-.67-.18.49.49 0 0 0-.18.67l1.84 3.18C3.52 11.06 1.65 13.86 1.5 17.1h21c-.15-3.24-2.02-6.04-4.9-7.62ZM7.5 14.2a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm9 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
        </svg>
      );
  }
}

export function DownloadPageClient({
  release,
}: {
  release: MuzecReleaseData;
}) {
  const [detected, setDetected] = useState<PlatformKey>("windows");
  const [activeGuide, setActiveGuide] = useState<PlatformKey>("windows");
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    const os = detectVisitorPlatform();
    setDetected(os);
    setActiveGuide(os);
  }, []);

  const primaryPlatform = release.platforms[detected];
  const linuxFileName =
    release.platforms.linux.url.split("/").pop() ||
    `muzec-v${release.version}-linux-x86_64.AppImage`;
  const linuxCmd = `chmod +x ${linuxFileName} && ./${linuxFileName}`;

  const handleCopyLinuxCmd = async () => {
    try {
      await navigator.clipboard.writeText(linuxCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // ignore if clipboard unavailable
    }
  };

  const directFiles = [
    {
      platform: "Windows",
      arch: "x64 Installer",
      filename:
        release.platforms.windows.url.split("/").pop() ||
        `muzec-v${release.version}-setup.exe`,
      size: release.platforms.windows.sizeLabel,
      url: release.platforms.windows.url,
    },
    {
      platform: "macOS",
      arch: "Apple Silicon (M1–M4)",
      filename:
        release.platforms.macos.url.split("/").pop() ||
        `muzec-v${release.version}-macos-aarch64.dmg`,
      size: release.platforms.macos.sizeLabel,
      url: release.platforms.macos.url,
    },
    ...(release.platforms.macos.secondaryUrl
      ? [
          {
            platform: "macOS",
            arch: "Intel x64",
            filename:
              release.platforms.macos.secondaryUrl.split("/").pop() ||
              `muzec-v${release.version}-macos-x86_64.dmg`,
            size: release.platforms.macos.secondarySizeLabel || "12.5 MB",
            url: release.platforms.macos.secondaryUrl,
          },
        ]
      : []),
    {
      platform: "Linux",
      arch: "x86_64 Portable",
      filename: linuxFileName,
      size: release.platforms.linux.sizeLabel,
      url: release.platforms.linux.url,
    },
    {
      platform: "Android",
      arch: "Universal APK",
      filename:
        release.platforms.android.url.split("/").pop() ||
        `muzec-v${release.version}-android.apk`,
      size: release.platforms.android.sizeLabel,
      url: release.platforms.android.url,
    },
  ];

  const installSteps: Record<PlatformKey, { title: string; steps: string[] }> = {
    windows: {
      title: "Installing on Windows",
      steps: [
        `Run ${release.platforms.windows.url.split("/").pop() || "muzec-setup.exe"} and follow the quick installer.`,
        "Muzec opens immediately after setup and adds a Start Menu shortcut.",
        "Future updates install automatically in the background.",
      ],
    },
    macos: {
      title: "Installing on macOS",
      steps: [
        "Open the downloaded .dmg file (choose Apple Silicon for M1–M4 Macs, or Intel Mac for x64).",
        "Drag muzec into your Applications folder, then launch it from Spotlight or Launchpad.",
        "If macOS asks about an unidentified developer on first launch, open System Settings → Privacy & Security → Open Anyway.",
      ],
    },
    linux: {
      title: "Running on Linux",
      steps: [
        "No installation needed — AppImage runs as a single portable executable.",
        "Enable Execute permissions in file properties, or run the command below in your terminal.",
        "On Ubuntu 22.04 / 24.04+, install libfuse2 if the AppImage does not launch on double-click.",
      ],
    },
    android: {
      title: "Installing on Android",
      steps: [
        "Tap the downloaded .apk file from your browser downloads or Files app.",
        "Allow installing apps from your browser when Android prompts for permission.",
        "Tap Install — works on Android 8.0 and newer with background playback and offline caching.",
      ],
    },
  };

  return (
    <main className="w-full bg-black text-white">
      {/* Upper Section with same Heatwave WebGL2 background as homepage */}
      <section className="relative isolate w-full overflow-hidden bg-black pt-14 pb-10 md:pt-20 md:pb-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[620px] w-full overflow-hidden md:h-[680px]"
        >
          <Heatwave
            colors={HEATWAVE_COLORS}
            source="bottom"
            spacing={1}
            spread={1}
            heat={1}
            speed={1}
            mouseInteraction={true}
            clickWave={true}
            dpr={1.5}
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/25 to-black" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-5 md:px-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-4 py-1.5 text-xs font-medium text-white/80 tracking-[-0.01em] backdrop-blur-md">
            <span className="tabular-nums font-semibold text-white">
              v{release.version}
            </span>
            <span className="text-white/40">·</span>
            <span>Windows · macOS · Linux · Android</span>
          </div>

          <h1 className="mt-6 max-w-4xl text-[clamp(2.75rem,6vw,5rem)] font-semibold leading-[1.0] tracking-[-0.045em] text-white">
            Download muzec
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-[1.55] text-[#A1A1A1] tracking-[-0.015em] md:text-lg">
            Free native builds for desktop and mobile — automatic updates
            included, no account or subscription required.
          </p>

          {/* Primary CTA Row: Rainbow NoiseBackground + Try-live-player glass style Release Notes */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <NoiseBackground
              containerClassName="w-fit p-2 rounded-full"
              gradientColors={STOCK_NOISE_RAINBOW}
            >
              <a
                href={primaryPlatform.url}
                className="inline-flex h-12 items-center gap-2.5 rounded-full bg-black px-7 text-sm font-semibold text-white tracking-[-0.015em] transition-colors duration-150 hover:bg-[#0D0D0D] active:scale-[0.99]"
              >
                <ArrowDownToLine className="h-4 w-4 text-white" />
                <span>Download for {primaryPlatform.name}</span>
              </a>
            </NoiseBackground>

            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[60px] items-center gap-2 rounded-full bg-white/[0.08] px-7 text-sm font-medium text-white tracking-[-0.015em] backdrop-blur-md transition-colors duration-150 hover:bg-white/[0.14]"
            >
              <span>Release Notes v{release.version}</span>
              <ArrowUpRight className="h-4 w-4 text-white/75" />
            </a>
          </div>

          {/* 4 FULL Platform Downloader Cards powered by Stock MagicCard */}
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_ORDER.map((key) => {
              const p = release.platforms[key];
              return (
                <MagicCard
                  key={p.key}
                  className="rounded-3xl"
                  gradientColor="#262626"
                >
                  <div className="flex h-full flex-col justify-between p-7">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#141414] text-white">
                          <PlatformGlyph platform={p.key} />
                        </div>
                        <span className="rounded-full bg-[#141414] px-3 py-1 text-xs font-medium text-[#A1A1A1] tabular-nums tracking-[-0.01em]">
                          {p.sizeLabel}
                        </span>
                      </div>

                      <h2 className="mt-6 text-2xl font-semibold text-white tracking-[-0.03em]">
                        {p.name}
                      </h2>
                      <p className="mt-1 text-sm font-medium text-[#B5B5B5] tracking-[-0.01em]">
                        {p.arch}
                      </p>
                      <p className="mt-1.5 text-xs text-[#666666] tracking-[-0.01em]">
                        {p.requirement}
                      </p>

                      {p.secondaryUrl && p.secondaryArch ? (
                        <a
                          href={p.secondaryUrl}
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1A1] tracking-[-0.01em] transition-colors duration-150 hover:text-white"
                        >
                          <span>Also for {p.secondaryArch}</span>
                          {p.secondarySizeLabel ? (
                            <span className="text-[#666666] tabular-nums">
                              ({p.secondarySizeLabel})
                            </span>
                          ) : null}
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#666666]" />
                        </a>
                      ) : null}
                    </div>

                    <div className="mt-7">
                      <a
                        href={p.url}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-black tracking-[-0.015em] transition-colors duration-150 hover:bg-[#E5E5E5]"
                      >
                        <ArrowDownToLine className="h-4 w-4" />
                        <span>Download {p.format}</span>
                      </a>
                    </div>
                  </div>
                </MagicCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick Install Guide + All Direct Release Files */}
      <section className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Install Guide Tabs */}
          <div className="lg:col-span-5">
            <MagicCard className="h-full rounded-3xl" gradientColor="#262626">
              <div className="flex h-full flex-col justify-between p-7 md:p-8">
                <div>
                  <p className="text-xs font-medium text-[#666666] tracking-[-0.01em]">
                    Install guide
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-white tracking-[-0.03em]">
                    {installSteps[activeGuide].title}
                  </h2>

                  <div
                    role="tablist"
                    aria-label="Platform install steps"
                    className="mt-5 inline-flex flex-wrap gap-1.5 rounded-2xl bg-[#111111] p-1"
                  >
                    {PLATFORM_ORDER.map((key) => {
                      const p = release.platforms[key];
                      const active = activeGuide === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveGuide(key)}
                          className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold tracking-[-0.01em] transition-colors duration-150 ${
                            active
                              ? "bg-white text-black"
                              : "text-[#A1A1A1] hover:text-white"
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>

                  <ol className="mt-6 space-y-3.5">
                    {installSteps[activeGuide].steps.map((step, i) => (
                      <li
                        key={step}
                        className="flex items-start gap-3 text-sm leading-relaxed text-[#A1A1A1] tracking-[-0.01em]"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#181818] text-[11px] font-semibold text-white tabular-nums">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {activeGuide === "linux" ? (
                  <div className="mt-6 flex items-center justify-between gap-2 rounded-2xl bg-[#111111] px-4 py-3">
                    <code className="truncate text-xs text-[#D4D4D4]">
                      {linuxCmd}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyLinuxCmd}
                      aria-label="Copy Linux launch command"
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#1E1E1E] px-3 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#2A2A2A]"
                    >
                      {copiedCmd ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-[#A1A1A1]" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : null}
              </div>
            </MagicCard>
          </div>

          {/* All Direct Release Files */}
          <div className="lg:col-span-7">
            <MagicCard className="h-full rounded-3xl" gradientColor="#262626">
              <div className="flex h-full flex-col justify-between p-7 md:p-8">
                <div>
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#666666] tracking-[-0.01em] tabular-nums">
                        Release v{release.version}
                      </p>
                      <h2 className="mt-2 text-2xl font-semibold text-white tracking-[-0.03em]">
                        Direct release files
                      </h2>
                    </div>
                    <a
                      href="https://github.com/wmexu/muzec/releases"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1A1] tracking-[-0.01em] transition-colors duration-150 hover:text-white"
                    >
                      <span>All previous releases</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <ul className="mt-6 flex flex-col gap-2">
                    {directFiles.map((file) => (
                      <li key={file.filename} className="list-none">
                        <a
                          href={file.url}
                          className="group flex items-center justify-between gap-4 rounded-2xl bg-[#111111] px-4 py-3.5 transition-colors duration-150 hover:bg-[#191919]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white tracking-[-0.015em]">
                              {file.filename}
                            </p>
                            <p className="mt-0.5 text-xs text-[#777777] tracking-[-0.01em]">
                              {file.platform} · {file.arch}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <span className="text-xs font-medium text-[#A1A1A1] tabular-nums">
                              {file.size}
                            </span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E1E1E] text-white transition-colors duration-150 group-hover:bg-white group-hover:text-black">
                              <ArrowDownToLine className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="mt-6 text-xs text-[#666666] tracking-[-0.01em]">
                  All installers are hosted directly on GitHub Releases under{" "}
                  <a
                    href={release.releaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#A1A1A1] transition-colors duration-150 hover:text-white"
                  >
                    wmexu/muzec
                  </a>
                  .
                </p>
              </div>
            </MagicCard>
          </div>
        </div>
      </section>
    </main>
  );
}
