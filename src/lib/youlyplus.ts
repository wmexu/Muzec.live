const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36";

const KPOE_HOST = "https://lyricsplus.binimum.org";
const KPOE_SOURCE_ORDER =
  "apple,lyricsplus,musixmatch,spotify,musixmatch-word";
const LRCRED_API_V1 = "https://lrc.red/api/v1";

export interface SyncedLyricWord {
  startMs: number;
  endMs: number;
  text: string;
}

export interface SyncedLyricLine {
  startMs: number;
  endMs: number;
  text: string;
  words: SyncedLyricWord[];
  isBackground?: boolean;
  isDuet?: boolean;
}

export interface YouLyPlusResult {
  provider: string;
  syncType: "syllable" | "line" | "none";
  latencyMs: number;
  lines: SyncedLyricLine[];
}

interface CacheEntry {
  value: YouLyPlusResult;
  ts: number;
}

const LYRICS_CACHE = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 60 * 1000;

function unescapeHtml(s: string): string {
  return s
    .replace(/&apos;|&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function stripFeat(s: string): string {
  return s
    .replace(
      /\s*[\(\[]\s*(?:feat\.?|ft\.?|with|remaster(?:ed)?|deluxe|radio edit|explicit|single version|bonus|19\d{2}|20\d{2}).*?[\)\]]/gi,
      ""
    )
    .replace(/\s*[-–—]\s*(?:remaster(?:ed)?|19\d{2}|20\d{2}).*$/i, "")
    .trim();
}

function cleanArtistName(s: string): string {
  return s
    .replace(/\s*(?:ft\.?|feat\.?)\s+.*$/i, "")
    .split(/[,&•|]/)[0]
    .trim();
}

function foldText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenOverlap(a: string, b: string): number {
  const ta = new Set(a.split(" ").filter(Boolean));
  const tb = new Set(b.split(" ").filter(Boolean));
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  for (const w of ta) {
    if (tb.has(w)) shared++;
  }
  return shared / Math.max(ta.size, tb.size);
}

interface KpoeSyllable {
  time?: number;
  duration?: number;
  text?: string;
  isBackground?: boolean;
}

interface KpoeItem {
  time?: number;
  duration?: number;
  text?: string;
  syllabus?: KpoeSyllable[];
  element?: { isBackground?: boolean; singer?: string };
}

function parseKpoeResponse(
  raw: string
): { lines: SyncedLyricLine[]; hasSyllables: boolean } | null {
  let json: { lyrics?: KpoeItem[] };
  try {
    json = JSON.parse(raw) as { lyrics?: KpoeItem[] };
  } catch {
    return null;
  }
  if (!Array.isArray(json.lyrics) || json.lyrics.length === 0) return null;

  const lines: SyncedLyricLine[] = [];
  let hasSyllables = false;

  for (const item of json.lyrics) {
    const startMs = Math.max(0, Math.round(Number(item.time ?? 0)));
    const durMs = Math.max(300, Math.round(Number(item.duration ?? 3000)));
    const endMs = startMs + durMs;

    const words: SyncedLyricWord[] = [];
    let sylText = "";

    if (Array.isArray(item.syllabus)) {
      for (const s of item.syllabus) {
        if (s.isBackground) continue;
        const wt = unescapeHtml(String(s.text ?? ""));
        if (!wt) continue;
        const ws = Math.max(0, Math.round(Number(s.time ?? startMs)));
        const wd = Math.max(40, Math.round(Number(s.duration ?? 120)));
        words.push({ startMs: ws, endMs: ws + wd, text: wt });
        sylText += wt;
      }
    }

    if (words.length > 1) hasSyllables = true;

    const text = unescapeHtml(String(item.text ?? "").trim()) || sylText.trim();
    if (!text) continue;

    lines.push({
      startMs,
      endMs,
      text,
      words,
      isBackground: Boolean(item.element?.isBackground),
      isDuet: item.element?.singer === "v2",
    });
  }

  return lines.length > 0 ? { lines, hasSyllables } : null;
}

function parseTtmlTimestampMs(ts: string): number {
  const clean = ts.trim();
  if (!clean) return 0;
  if (clean.endsWith("s") && !clean.includes(":")) {
    return Math.round(parseFloat(clean) * 1000) || 0;
  }
  const parts = clean.split(":");
  if (parts.length === 3) {
    return Math.round(
      (Number(parts[0]) * 3600 + Number(parts[1]) * 60 + parseFloat(parts[2])) *
        1000
    );
  }
  if (parts.length === 2) {
    return Math.round((Number(parts[0]) * 60 + parseFloat(parts[1])) * 1000);
  }
  return Math.round(parseFloat(clean) * 1000) || 0;
}

function parseTtml(
  xml: string
): { lines: SyncedLyricLine[]; hasSyllables: boolean } | null {
  const lines: SyncedLyricLine[] = [];
  let hasSyllables = false;

  const pRegex = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
  const spanRegex = /<span\b([^>]*)>([\s\S]*?)<\/span>/gi;

  let pMatch: RegExpExecArray | null;
  while ((pMatch = pRegex.exec(xml)) !== null) {
    const pAttrs = pMatch[1];
    const pInner = pMatch[2];
    const beginAttr = pAttrs.match(/\bbegin="([^"]+)"/i)?.[1];
    const endAttr = pAttrs.match(/\bend="([^"]+)"/i)?.[1];
    if (!beginAttr) continue;

    const startMs = parseTtmlTimestampMs(beginAttr);
    const endMs = endAttr ? parseTtmlTimestampMs(endAttr) : startMs + 3500;
    const isDuet = /ttm:agent="v2"/i.test(pAttrs);

    const words: SyncedLyricWord[] = [];
    let sMatch: RegExpExecArray | null;
    spanRegex.lastIndex = 0;

    let lastIndex = 0;
    while ((sMatch = spanRegex.exec(pInner)) !== null) {
      const sAttrs = sMatch[1];
      if (/ttm:role="x-bg"|x-translation|x-roman/i.test(sAttrs)) {
        lastIndex = spanRegex.lastIndex;
        continue;
      }
      const sBegin = sAttrs.match(/\bbegin="([^"]+)"/i)?.[1];
      if (!sBegin) continue;
      const sEnd = sAttrs.match(/\bend="([^"]+)"/i)?.[1];
      const rawWord = unescapeHtml(sMatch[2].replace(/<[^>]+>/g, ""));
      if (!rawWord) continue;

      // Preserve inter-span space if present in TTML between </span> and next <span>
      const gap = pInner.slice(lastIndex, sMatch.index);
      const needsLeadingSpace = words.length > 0 && /\s/.test(gap) && !words[words.length - 1].text.endsWith(" ") && !rawWord.startsWith(" ");
      if (needsLeadingSpace) {
        words[words.length - 1].text += " ";
      }

      const ws = parseTtmlTimestampMs(sBegin);
      const we = sEnd ? parseTtmlTimestampMs(sEnd) : ws + 220;
      words.push({
        startMs: ws,
        endMs: Math.max(ws + 40, we),
        text: rawWord,
      });
      lastIndex = spanRegex.lastIndex;
    }

    if (words.length > 1) hasSyllables = true;

    const text =
      words.length > 0
        ? words
            .map((w) => w.text)
            .join("")
            .replace(/\s+/g, " ")
            .trim()
        : unescapeHtml(
            pInner
              .replace(/<span[^>]*ttm:role="x-bg"[^>]*>[\s\S]*?<\/span>/gi, "")
              .replace(/<[^>]+>/g, "")
          )
            .replace(/\s+/g, " ")
            .trim();

    if (!text) continue;
    lines.push({
      startMs,
      endMs: Math.max(startMs + 300, endMs),
      text,
      words,
      isDuet,
    });
  }

  return lines.length > 0 ? { lines, hasSyllables } : null;
}

function parseLrc(raw: string): SyncedLyricLine[] {
  const entries: Array<{ startMs: number; text: string }> = [];
  const lineRe = /^\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\](.*)$/;

  for (const rawLine of raw.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    const m = trimmed.match(lineRe);
    if (!m) continue;
    const min = Number(m[1]);
    const sec = Number(m[2]);
    const fracRaw = m[3] ?? "0";
    const fracMs =
      fracRaw.length === 1
        ? Number(fracRaw) * 100
        : fracRaw.length === 2
        ? Number(fracRaw) * 10
        : Number(fracRaw.slice(0, 3));
    const text = m[4].trim();
    if (!text) continue;
    entries.push({ startMs: (min * 60 + sec) * 1000 + fracMs, text });
  }

  entries.sort((a, b) => a.startMs - b.startMs);
  return entries.map((e, i) => ({
    startMs: e.startMs,
    endMs:
      i + 1 < entries.length
        ? Math.max(e.startMs + 350, entries[i + 1].startMs)
        : e.startMs + 4000,
    text: e.text,
    words: [],
  }));
}

async function queryKpoe(
  cleanTitle: string,
  cleanArtist: string,
  durationSec: number
): Promise<{ lines: SyncedLyricLine[]; hasSyllables: boolean } | null> {
  try {
    const params = new URLSearchParams({
      title: cleanTitle,
      artist: cleanArtist,
      source: KPOE_SOURCE_ORDER,
    });
    if (durationSec > 10) params.set("duration", String(Math.round(durationSec)));

    const res = await fetch(`${KPOE_HOST}/v2/lyrics/get?${params.toString()}`, {
      headers: { "User-Agent": CHROME_UA, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const txt = await res.text();
    return parseKpoeResponse(txt);
  } catch {
    return null;
  }
}

interface LrcRedItem {
  lyricsUrl?: string;
  track_name?: string;
  artist_name?: string;
  duration?: number;
  timing_type?: string;
}

async function queryLrcRed(
  cleanTitle: string,
  cleanArtist: string,
  durationSec: number
): Promise<{ lines: SyncedLyricLine[]; hasSyllables: boolean } | null> {
  try {
    const q = `${cleanTitle} ${cleanArtist}`.trim();
    const res = await fetch(
      `${LRCRED_API_V1}?q=${encodeURIComponent(q)}`,
      {
        headers: { "User-Agent": CHROME_UA, Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { results?: LrcRedItem[] };
    const items = json.results ?? [];
    if (!items.length) return null;

    const targetTitle = foldText(cleanTitle);
    const targetArtist = foldText(cleanArtist);

    let bestUrl: string | null = null;
    let bestScore = -Infinity;

    for (const item of items) {
      const url = item.lyricsUrl?.trim() ?? "";
      if (!url.startsWith("https://")) continue;

      const itemTitle = foldText(stripFeat(item.track_name ?? ""));
      const itemArtist = foldText(item.artist_name ?? "");
      const itemDur = Number(item.duration ?? 0);
      const timing = (item.timing_type ?? "").toLowerCase();

      let titleScore = -900;
      if (itemTitle === targetTitle && targetTitle) titleScore = 520;
      else if (
        itemTitle &&
        targetTitle &&
        (itemTitle.includes(targetTitle) || targetTitle.includes(itemTitle))
      ) {
        titleScore = 320;
      } else if (tokenOverlap(targetTitle, itemTitle) >= 0.65) {
        titleScore = 190;
      }
      if (titleScore < 0) continue;

      let artistScore = -450;
      if (
        !targetArtist ||
        itemArtist.includes(targetArtist) ||
        targetArtist.includes(itemArtist)
      ) {
        artistScore = 360;
      } else if (tokenOverlap(targetArtist, itemArtist) >= 0.5) {
        artistScore = 220;
      }
      if (artistScore < 0) continue;

      let score = titleScore + artistScore;
      if (timing === "word" || timing === "syllable") score += 280;
      else if (timing === "line") score += 120;
      else if (timing === "none") score -= 380;

      if (durationSec > 10 && itemDur > 10) {
        const diff = Math.abs(itemDur - durationSec);
        if (diff <= 3) score += 220;
        else if (diff <= 8) score += 150;
        else if (diff <= 16) score += 50;
        else if (diff > 30) score -= 220;
      }

      if (score > bestScore) {
        bestScore = score;
        bestUrl = url;
      }
    }

    if (!bestUrl || bestScore < 240) return null;
    const ttmlRes = await fetch(bestUrl, {
      headers: { "User-Agent": CHROME_UA },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!ttmlRes.ok) return null;
    const ttml = await ttmlRes.text();
    return parseTtml(ttml);
  } catch {
    return null;
  }
}

async function queryLrcLibFallback(
  cleanTitle: string,
  cleanArtist: string,
  durationSec: number
): Promise<{ lines: SyncedLyricLine[]; hasSyllables: boolean } | null> {
  try {
    const params = new URLSearchParams({
      track_name: cleanTitle,
      artist_name: cleanArtist,
    });
    if (durationSec > 10) params.set("duration", String(Math.round(durationSec)));
    const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
      headers: { "User-Agent": "muzec/2.0 (https://muzec.live)" },
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { syncedLyrics?: string };
    if (!json.syncedLyrics) return null;
    const lines = parseLrc(json.syncedLyrics);
    return lines.length ? { lines, hasSyllables: false } : null;
  } catch {
    return null;
  }
}

export async function fetchYouLyPlusLyrics(params: {
  title: string;
  artist: string;
  durationSec?: number;
}): Promise<YouLyPlusResult> {
  const t0 = Date.now();
  const cleanTitle = stripFeat(params.title);
  const cleanArtist = cleanArtistName(params.artist);
  const durationSec = params.durationSec ?? 0;

  const cacheKey = `${foldText(cleanArtist)}::${foldText(cleanTitle)}::${Math.round(durationSec / 5)}`;
  const cached = LYRICS_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.value;
  }

  // Exact Muzec YouLyPlus strategy: race LyricsPlus v2 + lrc.red TTML, prefer syllable sync
  const [kpoeHit, lrcRedHit] = await Promise.all([
    queryKpoe(cleanTitle, cleanArtist, durationSec),
    queryLrcRed(cleanTitle, cleanArtist, durationSec),
  ]);

  let chosen: {
    lines: SyncedLyricLine[];
    hasSyllables: boolean;
    provider: string;
  } | null = null;

  if (kpoeHit?.hasSyllables) {
    chosen = { ...kpoeHit, provider: "YouLyPlus" };
  } else if (lrcRedHit?.hasSyllables) {
    chosen = { ...lrcRedHit, provider: "YouLyPlus · lrc.red" };
  } else if (kpoeHit) {
    chosen = { ...kpoeHit, provider: "YouLyPlus" };
  } else if (lrcRedHit) {
    chosen = { ...lrcRedHit, provider: "YouLyPlus · lrc.red" };
  } else {
    const lrcLib = await queryLrcLibFallback(cleanTitle, cleanArtist, durationSec);
    if (lrcLib) {
      chosen = { ...lrcLib, provider: "LrcLib" };
    }
  }

  const result: YouLyPlusResult = chosen
    ? {
        provider: chosen.provider,
        syncType: chosen.hasSyllables ? "syllable" : "line",
        latencyMs: Date.now() - t0,
        lines: chosen.lines,
      }
    : {
        provider: "YouLyPlus",
        syncType: "none",
        latencyMs: Date.now() - t0,
        lines: [],
      };

  if (result.lines.length > 0) {
    if (LYRICS_CACHE.size > 200) {
      const firstKey = LYRICS_CACHE.keys().next().value;
      if (firstKey) LYRICS_CACHE.delete(firstKey);
    }
    LYRICS_CACHE.set(cacheKey, { value: result, ts: Date.now() });
  }

  return result;
}
