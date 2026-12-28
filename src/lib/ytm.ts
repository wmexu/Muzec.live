import type { PlayableTrack } from "@/data/tracks";

const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36";
const VISIONOS_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
const ANDROID_VR_UA =
  "com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip";
const IOS_UA =
  "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)";

// Pre-accepted consent cookie so cloud/EU Vercel regions bypass consent.youtube.com redirects
const CONSENT_COOKIE = "SOCS=CAESEwgDEgk2ODE3MTM0OTQaAmVuIAEaBgiA_LyaBg";

interface YtmBootstrap {
  apiKey: string;
  clientVersion: string;
  visitorData: string;
  fetchedAt: number;
}

export interface ResolvedYtmAudio {
  url: string;
  mimeType: string;
  contentLength: number | null;
  durationSec: number;
  userAgent: string;
  clientUsed: string;
  fetchedAt: number;
}

const SESSION_TTL_MS = 25 * 60 * 1000;
const STREAM_TTL_MS = 25 * 60 * 1000;

let ytmBootstrapCache: YtmBootstrap | null = null;
let swVisitorCache: { value: string; fetchedAt: number } | null = null;
const streamCache = new Map<string, ResolvedYtmAudio>();

export async function getYoutubeVisitorData(force = false): Promise<string> {
  const now = Date.now();
  if (!force && swVisitorCache && now - swVisitorCache.fetchedAt < SESSION_TTL_MS) {
    return swVisitorCache.value;
  }
  try {
    const res = await fetch("https://www.youtube.com/sw.js_data", {
      headers: { "User-Agent": CHROME_UA, Cookie: CONSENT_COOKIE },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const txt = await res.text();
      const match = txt.match(/"(Cg[A-Za-z0-9_%-]{15,})"/);
      if (match?.[1]) {
        swVisitorCache = { value: match[1], fetchedAt: now };
        return match[1];
      }
    }
  } catch {
    // fallback to ytm bootstrap below
  }
  const boot = await getYtmBootstrap(false);
  return boot.visitorData;
}

export async function getYtmBootstrap(force = false): Promise<YtmBootstrap> {
  const now = Date.now();
  if (
    !force &&
    ytmBootstrapCache &&
    ytmBootstrapCache.apiKey &&
    now - ytmBootstrapCache.fetchedAt < SESSION_TTL_MS
  ) {
    return ytmBootstrapCache;
  }

  const fallback: YtmBootstrap = {
    apiKey: "",
    clientVersion: "1.20261213.16.00",
    visitorData: "",
    fetchedAt: now,
  };

  try {
    const res = await fetch("https://music.youtube.com/", {
      headers: {
        "User-Agent": CHROME_UA,
        "Accept-Language": "en-US,en;q=0.9",
        Cookie: CONSENT_COOKIE,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return ytmBootstrapCache ?? fallback;
    const html = await res.text();
    const apiKey = html.match(/"INNERTUBE_API_KEY"\s*:\s*"([^"]+)"/)?.[1] ?? "";
    const clientVersion =
      html.match(/"INNERTUBE_CLIENT_VERSION"\s*:\s*"([^"]+)"/)?.[1] ??
      fallback.clientVersion;
    const visitorData = html.match(/"VISITOR_DATA"\s*:\s*"([^"]+)"/)?.[1] ?? "";
    ytmBootstrapCache = { apiKey, clientVersion, visitorData, fetchedAt: now };
    return ytmBootstrapCache;
  } catch {
    return ytmBootstrapCache ?? fallback;
  }
}

function upgradeYtmCover(rawUrl: string, videoId: string): string {
  if (!rawUrl) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  if (rawUrl.includes("googleusercontent.com")) {
    return rawUrl.replace(/=w\d+-h\d+[^&]*/, "=w800-h800-l90-rj");
  }
  return rawUrl;
}

function parseDurationTextToSec(text: string): number {
  const m = text.trim().match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
  if (!m) return 0;
  const a = Number(m[1]);
  const b = Number(m[2]);
  const c = m[3] !== undefined ? Number(m[3]) : null;
  return c !== null ? a * 3600 + b * 60 + c : a * 60 + b;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export async function searchYtmSongs(
  query: string,
  limit = 6
): Promise<PlayableTrack[]> {
  const clean = query.trim();
  if (!clean) return [];

  const boot = await getYtmBootstrap(false);
  const url = boot.apiKey
    ? `https://music.youtube.com/youtubei/v1/search?key=${encodeURIComponent(boot.apiKey)}&prettyPrint=false`
    : "https://music.youtube.com/youtubei/v1/search?prettyPrint=false";

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": CHROME_UA,
      Origin: "https://music.youtube.com",
      Referer: "https://music.youtube.com/",
      "Accept-Language": "en-US,en;q=0.9",
      Cookie: CONSENT_COOKIE,
    },
    body: JSON.stringify({
      context: {
        client: {
          clientName: "WEB_REMIX",
          clientVersion: boot.clientVersion,
          hl: "en",
          gl: "US",
          ...(boot.visitorData ? { visitorData: boot.visitorData } : {}),
        },
      },
      query: clean,
      params: "EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) return [];
  const data = (await res.json()) as unknown;

  const results: PlayableTrack[] = [];
  const seen = new Set<string>();

  function walk(node: unknown) {
    if (!node || results.length >= limit) return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (typeof node === "object") {
      const obj = node as Record<string, unknown>;
      const renderer = obj.musicResponsiveListItemRenderer as
        | Record<string, unknown>
        | undefined;
      if (renderer) {
        const playlistData = renderer.playlistItemData as
          | { videoId?: string }
          | undefined;
        const overlay = renderer.overlay as
          | {
              musicItemThumbnailOverlayRenderer?: {
                content?: {
                  musicPlayButtonRenderer?: {
                    playNavigationEndpoint?: {
                      watchEndpoint?: { videoId?: string };
                    };
                  };
                };
              };
            }
          | undefined;
        const videoId =
          playlistData?.videoId ||
          overlay?.musicItemThumbnailOverlayRenderer?.content
            ?.musicPlayButtonRenderer?.playNavigationEndpoint?.watchEndpoint
            ?.videoId ||
          "";

        if (videoId.length === 11 && !seen.has(videoId)) {
          const flex =
            (renderer.flexColumns as Array<{
              musicResponsiveListItemFlexColumnRenderer?: {
                text?: {
                  runs?: Array<{
                    text?: string;
                    navigationEndpoint?: { browseEndpoint?: { browseId?: string } };
                  }>;
                };
              };
            }>) ?? [];

          const titleRuns =
            flex[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs ?? [];
          const title = titleRuns.map((r) => r.text ?? "").join("").trim();

          const metaRuns =
            flex[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs ?? [];

          let artist = "";
          let album = "";
          let durationSec = 0;
          const plainParts: string[] = [];

          for (const run of metaRuns) {
            const txt = (run.text ?? "").trim();
            if (!txt || txt === "•" || txt === "·" || txt === "Song") continue;
            const browseId = run.navigationEndpoint?.browseEndpoint?.browseId ?? "";
            const parsedDur = parseDurationTextToSec(txt);
            if (parsedDur > 0) {
              durationSec = parsedDur;
              continue;
            }
            if (browseId.startsWith("MPREb_") && !album) {
              album = txt;
            } else if (browseId.startsWith("UC")) {
              artist = artist ? `${artist}, ${txt}` : txt;
            } else if (!txt.includes("plays")) {
              plainParts.push(txt);
            }
          }

          if (!artist && plainParts.length > 0) {
            artist = plainParts[0];
          }
          if (!album && plainParts.length > 1) {
            album = plainParts[1];
          }

          const thumbs =
            (
              renderer.thumbnail as {
                musicThumbnailRenderer?: {
                  thumbnail?: { thumbnails?: Array<{ url?: string }> };
                };
              }
            )?.musicThumbnailRenderer?.thumbnail?.thumbnails ?? [];
          const lastThumb = thumbs[thumbs.length - 1]?.url ?? "";

          if (title && artist) {
            seen.add(videoId);
            const cover = upgradeYtmCover(lastThumb, videoId);
            results.push({
              id: `ytm-${videoId}`,
              videoId,
              title,
              artist,
              album: album || title,
              durationSec: durationSec || 210,
              duration: durationSec ? formatDuration(durationSec) : "3:30",
              cover,
              lyricsProvider: "YouLyPlus · Live Sync",
              codecTag: "YouTube Music · Full Track",
            });
          }
        }
      }

      for (const value of Object.values(obj)) {
        walk(value);
      }
    }
  }

  walk(data);
  return results;
}

/**
 * Finds an alternate embeddable YouTube videoId when a specific track disables embedding (YT error 101/150).
 * Verifies embeddability via YouTube's public oEmbed endpoint (works from all cloud/Vercel IPs).
 */
export async function findEmbeddableAltVideoId(
  title: string,
  artist: string,
  excludeVideoId?: string
): Promise<string | null> {
  const query = `${title} ${artist} audio`.trim();
  if (!query) return null;

  try {
    const boot = await getYtmBootstrap(false);
    const url = boot.apiKey
      ? `https://www.youtube.com/youtubei/v1/search?key=${encodeURIComponent(boot.apiKey)}&prettyPrint=false`
      : "https://www.youtube.com/youtubei/v1/search?prettyPrint=false";

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": CHROME_UA,
        "Accept-Language": "en-US,en;q=0.9",
        Cookie: CONSENT_COOKIE,
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: "WEB",
            clientVersion: "2.20261222.00.00",
            hl: "en",
            gl: "US",
          },
        },
        query,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as unknown;

    const candidates: string[] = [];
    const seen = new Set<string>();
    if (excludeVideoId) seen.add(excludeVideoId);

    function walk(node: unknown) {
      if (!node || candidates.length >= 6) return;
      if (Array.isArray(node)) {
        for (const item of node) walk(item);
        return;
      }
      if (typeof node === "object") {
        const obj = node as Record<string, unknown>;
        const vr = obj.videoRenderer as { videoId?: string } | undefined;
        if (vr?.videoId && vr.videoId.length === 11 && !seen.has(vr.videoId)) {
          seen.add(vr.videoId);
          candidates.push(vr.videoId);
        }
        for (const v of Object.values(obj)) walk(v);
      }
    }
    walk(json);

    for (const vid of candidates) {
      try {
        const oe = await fetch(
          `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${vid}&format=json`,
          {
            headers: { "User-Agent": CHROME_UA },
            signal: AbortSignal.timeout(3500),
          }
        );
        if (oe.ok) return vid;
      } catch {
        continue;
      }
    }
  } catch {
    return null;
  }

  return null;
}

interface AdaptiveFormat {
  itag?: number;
  url?: string;
  mimeType?: string;
  bitrate?: number;
  contentLength?: string;
}

interface PlayerResponse {
  playabilityStatus?: { status?: string };
  videoDetails?: { lengthSeconds?: string };
  streamingData?: {
    adaptiveFormats?: AdaptiveFormat[];
  };
}

function pickBestAudioFormat(formats: AdaptiveFormat[]): AdaptiveFormat | null {
  const audio = formats.filter(
    (f) =>
      typeof f.url === "string" &&
      f.url.startsWith("https://") &&
      typeof f.mimeType === "string" &&
      f.mimeType.startsWith("audio/")
  );
  if (!audio.length) return null;

  const aacLc = audio
    .filter(
      (f) => f.mimeType!.includes("audio/mp4") && f.mimeType!.includes("mp4a.40.2")
    )
    .sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0));
  if (aacLc.length) return aacLc[0];

  const anyMp4 = audio
    .filter((f) => f.mimeType!.includes("audio/mp4"))
    .sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0));
  if (anyMp4.length) return anyMp4[0];

  return audio.sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0))[0];
}

export async function resolveYtmAudioStream(
  videoId: string,
  forceRefresh = false
): Promise<ResolvedYtmAudio | null> {
  const now = Date.now();
  if (!forceRefresh) {
    const cached = streamCache.get(videoId);
    if (cached && now - cached.fetchedAt < STREAM_TTL_MS) {
      return cached;
    }
  }

  const visitorData = await getYoutubeVisitorData(forceRefresh);

  const clients: Array<{
    name: string;
    ua: string;
    clientId: string;
    clientVersion: string;
    client: Record<string, unknown>;
  }> = [
    {
      name: "VISIONOS",
      ua: VISIONOS_UA,
      clientId: "101",
      clientVersion: "1.02",
      client: {
        clientName: "VISIONOS",
        clientVersion: "1.02",
        deviceMake: "Apple",
        deviceModel: "RealityDevice17,1",
        osName: "visionOS",
        osVersion: "26.5.23O471",
        userAgent: VISIONOS_UA,
        hl: "en",
        gl: "US",
        ...(visitorData ? { visitorData } : {}),
      },
    },
    {
      name: "ANDROID_VR",
      ua: ANDROID_VR_UA,
      clientId: "28",
      clientVersion: "1.65.10",
      client: {
        clientName: "ANDROID_VR",
        clientVersion: "1.65.10",
        deviceMake: "Oculus",
        deviceModel: "Quest 3",
        osName: "Android",
        osVersion: "12L",
        androidSdkVersion: 32,
        hl: "en",
        gl: "US",
        ...(visitorData ? { visitorData } : {}),
      },
    },
    {
      name: "IOS",
      ua: IOS_UA,
      clientId: "5",
      clientVersion: "20.10.4",
      client: {
        clientName: "IOS",
        clientVersion: "20.10.4",
        deviceMake: "Apple",
        deviceModel: "iPhone16,2",
        osName: "iPhone",
        osVersion: "18.3.2.22D82",
        userAgent: IOS_UA,
        hl: "en",
        gl: "US",
        ...(visitorData ? { visitorData } : {}),
      },
    },
    {
      name: "TV_EMBED",
      ua: CHROME_UA,
      clientId: "85",
      clientVersion: "2.0",
      client: {
        clientName: "TVHTML5_SIMPLY_EMBEDDED_PLAYER",
        clientVersion: "2.0",
        hl: "en",
        gl: "US",
        ...(visitorData ? { visitorData } : {}),
      },
    },
  ];

  for (const cfg of clients) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "User-Agent": cfg.ua,
        "X-YouTube-Client-Name": cfg.clientId,
        "X-YouTube-Client-Version": cfg.clientVersion,
        Cookie: CONSENT_COOKIE,
      };
      if (visitorData) headers["X-Goog-Visitor-Id"] = visitorData;

      const resp = await fetch(
        "https://www.youtube.com/youtubei/v1/player?prettyPrint=false",
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            context: {
              client: cfg.client,
              ...(cfg.name === "TV_EMBED"
                ? { thirdParty: { embedUrl: "https://muzec.live/" } }
                : {}),
            },
            videoId,
            contentCheckOk: true,
            racyCheckOk: true,
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        }
      );

      if (!resp.ok) continue;
      const json = (await resp.json()) as PlayerResponse;
      const best = pickBestAudioFormat(json.streamingData?.adaptiveFormats ?? []);
      if (!best?.url) continue;

      const mimeBase = (best.mimeType ?? "audio/mp4").split(";")[0].trim();
      const cl = best.contentLength ? Number(best.contentLength) : null;
      const dur = Number(json.videoDetails?.lengthSeconds ?? 0) || 0;

      const resolved: ResolvedYtmAudio = {
        url: best.url,
        mimeType: mimeBase,
        contentLength: cl && Number.isFinite(cl) ? cl : null,
        durationSec: dur,
        userAgent: cfg.ua,
        clientUsed: cfg.name,
        fetchedAt: now,
      };

      if (streamCache.size > 120) {
        const oldestKey = streamCache.keys().next().value;
        if (oldestKey) streamCache.delete(oldestKey);
      }
      streamCache.set(videoId, resolved);
      return resolved;
    } catch {
      continue;
    }
  }

  return null;
}
