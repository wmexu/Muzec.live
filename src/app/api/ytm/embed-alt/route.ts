import { NextRequest, NextResponse } from "next/server";
import { findEmbeddableAltVideoId } from "@/lib/ytm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const title = request.nextUrl.searchParams.get("title")?.trim() ?? "";
  const artist = request.nextUrl.searchParams.get("artist")?.trim() ?? "";
  const exclude = request.nextUrl.searchParams.get("exclude")?.trim() ?? "";

  if (!title) {
    return NextResponse.json({ videoId: null }, { status: 400 });
  }

  const videoId = await findEmbeddableAltVideoId(title, artist, exclude);
  return NextResponse.json(
    { videoId },
    {
      headers: {
        "Cache-Control": "public, max-age=1800",
      },
    }
  );
}
