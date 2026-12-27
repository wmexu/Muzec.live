import { NextRequest, NextResponse } from "next/server";
import { searchYtmSongs } from "@/lib/ytm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!q || q.length > 140) {
    return NextResponse.json({ tracks: [] });
  }

  try {
    const tracks = await searchYtmSongs(q, 6);
    return NextResponse.json(
      { tracks },
      {
        headers: {
          "Cache-Control": "public, max-age=300",
        },
      }
    );
  } catch {
    return NextResponse.json({ tracks: [] }, { status: 502 });
  }
}
