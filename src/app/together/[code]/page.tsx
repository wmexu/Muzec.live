import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLatestRelease } from "@/lib/releases";
import { TogetherRoomClient } from "./together-client";

const ROOM_CODE_RE = /^[A-Za-z0-9]{4,12}$/;

function parseRoomCode(raw: string): string | null {
  const trimmed = raw.trim();
  if (!ROOM_CODE_RE.test(trimmed)) return null;
  return trimmed.toUpperCase();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code: rawCode } = await params;
  const code = parseRoomCode(rawCode);

  if (!code) {
    return {
      title: "Together! — Muzec",
      description: "Listen together in real-time sync on Muzec",
      robots: { index: false, follow: false },
    };
  }

  const description = `Listen together in real-time sync · Room ${code}`;

  return {
    title: "Together! — Muzec",
    description,
    openGraph: {
      title: "Join Together! on Muzec",
      description,
      url: `https://muzec.live/together/${code}`,
      siteName: "Muzec",
      type: "website",
    },
    twitter: {
      card: "summary",
      title: "Join Together! on Muzec",
      description,
    },
  };
}

export default async function TogetherRoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = await params;
  const code = parseRoomCode(rawCode);

  if (!code) {
    notFound();
  }

  const release = await getLatestRelease();

  // `code` is strictly validated against /^[A-Za-z0-9]{4,12}$/ — launch immediately once initial document paints
  const immediateLaunchScript = `(function(){var launch=function(){try{if(window.__muzecTogetherLaunched==="${code}")return;window.__muzecTogetherLaunched="${code}";window.location.assign("muzec://together/${code}");}catch(e){}};if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",launch,{once:true});}else{launch();}})();`;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: immediateLaunchScript }} />
      <TogetherRoomClient code={code} version={release.version} />
    </>
  );
}
