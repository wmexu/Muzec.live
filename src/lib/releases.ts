export type PlatformKey = "windows" | "macos" | "linux" | "android";

export interface PlatformDownload {
  key: PlatformKey;
  name: string;
  arch: string;
  format: string;
  sizeLabel: string;
  url: string;
  secondaryArch?: string;
  secondarySizeLabel?: string;
  secondaryUrl?: string;
  requirement: string;
}

export interface MuzecReleaseData {
  version: string;
  tag: string;
  releaseUrl: string;
  platforms: Record<PlatformKey, PlatformDownload>;
}

const FALLBACK_VERSION = "2.0.1";
const REPO = "wmexu/muzec";

function formatBytes(bytes?: number, fallback = ""): string {
  if (!bytes || !Number.isFinite(bytes)) return fallback;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function buildFallbackRelease(version = FALLBACK_VERSION): MuzecReleaseData {
  const tag = version.startsWith("v") ? version : `v${version}`;
  const clean = tag.replace(/^v/, "");
  const base = `https://github.com/${REPO}/releases/download/${tag}`;

  return {
    version: clean,
    tag,
    releaseUrl: `https://github.com/${REPO}/releases/tag/${tag}`,
    platforms: {
      windows: {
        key: "windows",
        name: "Windows",
        arch: "x64 Native Installer",
        format: ".exe",
        sizeLabel: "12.3 MB",
        url: `${base}/muzec-v${clean}-setup.exe`,
        requirement: "Windows 10 / 11 (64-bit)",
      },
      macos: {
        key: "macos",
        name: "macOS",
        arch: "Apple Silicon",
        format: ".dmg",
        sizeLabel: "11.5 MB",
        url: `${base}/muzec-v${clean}-macos-aarch64.dmg`,
        secondaryArch: "Intel x64",
        secondarySizeLabel: "12.2 MB",
        secondaryUrl: `${base}/muzec-v${clean}-macos-x86_64.dmg`,
        requirement: "macOS 12 Monterey or later",
      },
      linux: {
        key: "linux",
        name: "Linux",
        arch: "x86_64 Portable",
        format: ".AppImage",
        sizeLabel: "152.6 MB",
        url: `${base}/muzec-v${clean}-linux-x86_64.AppImage`,
        requirement: "Ubuntu, Fedora, Arch & derivatives",
      },
      android: {
        key: "android",
        name: "Android",
        arch: "120Hz Native Kotlin",
        format: ".apk",
        sizeLabel: "20.7 MB",
        url: `${base}/muzec-v${clean}-android.apk`,
        requirement: "Android 8.0+ (ARM64 / ARMv7)",
      },
    },
  };
}

interface GitHubReleaseAsset {
  name: string;
  size: number;
  browser_download_url: string;
}

interface GitHubReleasePayload {
  tag_name?: string;
  html_url?: string;
  assets?: GitHubReleaseAsset[];
}

export async function getLatestRelease(): Promise<MuzecReleaseData> {
  const fallback = buildFallbackRelease();
  try {
    const res = await fetch(
      `https://api.github.com/repos/${REPO}/releases/latest`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "muzec-live-web",
        },
        next: { revalidate: 600 },
      }
    );
    if (!res.ok) return fallback;

    const json = (await res.json()) as GitHubReleasePayload;
    const tag = json.tag_name?.trim() || fallback.tag;
    const version = tag.replace(/^v/i, "");
    const assets = json.assets ?? [];

    const findAsset = (pred: (name: string) => boolean) =>
      assets.find((a) => pred(a.name.toLowerCase()));

    const win = findAsset((n) => n.endsWith(".exe"));
    const macArm = findAsset(
      (n) => n.endsWith(".dmg") && (n.includes("aarch64") || n.includes("arm64"))
    );
    const macIntel = findAsset(
      (n) => n.endsWith(".dmg") && (n.includes("x86_64") || n.includes("x64"))
    );
    const linux = findAsset((n) => n.endsWith(".appimage"));
    const android = findAsset((n) => n.endsWith(".apk"));

    const result = buildFallbackRelease(version);
    result.releaseUrl = json.html_url || result.releaseUrl;

    if (win) {
      result.platforms.windows.url = win.browser_download_url;
      result.platforms.windows.sizeLabel = formatBytes(win.size, result.platforms.windows.sizeLabel);
    }
    if (macArm) {
      result.platforms.macos.url = macArm.browser_download_url;
      result.platforms.macos.sizeLabel = formatBytes(macArm.size, result.platforms.macos.sizeLabel);
    }
    if (macIntel) {
      result.platforms.macos.secondaryUrl = macIntel.browser_download_url;
      result.platforms.macos.secondarySizeLabel = formatBytes(
        macIntel.size,
        result.platforms.macos.secondarySizeLabel
      );
    }
    if (linux) {
      result.platforms.linux.url = linux.browser_download_url;
      result.platforms.linux.sizeLabel = formatBytes(linux.size, result.platforms.linux.sizeLabel);
    }
    if (android) {
      result.platforms.android.url = android.browser_download_url;
      result.platforms.android.sizeLabel = formatBytes(android.size, result.platforms.android.sizeLabel);
    }

    return result;
  } catch {
    return fallback;
  }
}
