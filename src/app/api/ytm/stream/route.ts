import { NextRequest } from "next/server";
import { resolveYtmAudioStream } from "@/lib/ytm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

async function proxyStream(request: NextRequest, headOnly: boolean) {
  const videoId = request.nextUrl.searchParams.get("v")?.trim() ?? "";
  if (!VIDEO_ID_RE.test(videoId)) {
    return new Response("Invalid videoId", { status: 400 });
  }

  const rangeHeader = request.headers.get("range");

  for (let attempt = 0; attempt < 2; attempt++) {
    const resolved = await resolveYtmAudioStream(videoId, attempt === 1);
    if (!resolved) {
      return new Response("Could not resolve YouTube Music stream", {
        status: 502,
      });
    }

    const upstreamHeaders: Record<string, string> = {
      "User-Agent": resolved.userAgent,
      Accept: "*/*",
    };
    if (rangeHeader) {
      upstreamHeaders["Range"] = rangeHeader;
    } else if (headOnly) {
      upstreamHeaders["Range"] = "bytes=0-0";
    }

    let upstream: Response;
    try {
      upstream = await fetch(resolved.url, {
        method: "GET",
        headers: upstreamHeaders,
        cache: "no-store",
        signal: request.signal,
      });
    } catch {
      if (attempt === 0) continue;
      return new Response("Upstream audio fetch failed", { status: 502 });
    }

    if ((upstream.status === 403 || upstream.status === 410) && attempt === 0) {
      upstream.body?.cancel().catch(() => {});
      continue;
    }

    if (!upstream.ok && upstream.status !== 206) {
      upstream.body?.cancel().catch(() => {});
      return new Response(`Upstream error ${upstream.status}`, {
        status: 502,
      });
    }

    const headers = new Headers();
    headers.set(
      "Content-Type",
      upstream.headers.get("content-type") || resolved.mimeType || "audio/mp4"
    );
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", "private, max-age=1800");

    const contentRange = upstream.headers.get("content-range");
    const contentLength = upstream.headers.get("content-length");

    if (headOnly) {
      upstream.body?.cancel().catch(() => {});
      if (contentRange) {
        const total = contentRange.split("/")[1];
        if (total && /^\d+$/.test(total)) {
          headers.set("Content-Length", total);
        }
      } else if (resolved.contentLength) {
        headers.set("Content-Length", String(resolved.contentLength));
      }
      return new Response(null, { status: 200, headers });
    }

    if (contentRange) headers.set("Content-Range", contentRange);
    if (contentLength) headers.set("Content-Length", contentLength);

    return new Response(upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers,
    });
  }

  return new Response("Failed to stream audio", { status: 502 });
}

export async function GET(request: NextRequest) {
  return proxyStream(request, false);
}

export async function HEAD(request: NextRequest) {
  return proxyStream(request, true);
}
