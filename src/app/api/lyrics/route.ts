import { NextRequest, NextResponse } from "next/server";
import { fetchYouLyPlusLyrics } from "@/lib/youlyplus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const title = request.nextUrl.searchParams.get("title")?.trim() ?? "";
  const artist = request.nextUrl.searchParams.get("artist")?.trim() ?? "";
  const durRaw = request.nextUrl.searchParams.get("duration")?.trim() ?? "0";
  const durationSec = Number(durRaw) || 0;

  if (!title) {
    return NextResponse.json(
      { provider: "YouLyPlus", syncType: "none", latencyMs: 0, lines: [] },
      { status: 400 }
    );
  }

  const data = await fetchYouLyPlusLyrics({ title, artist, durationSec });
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "public, max-age=3600",
    },
  });
}
