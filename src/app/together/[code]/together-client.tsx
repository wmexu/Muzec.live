"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Check, Copy, ExternalLink } from "lucide-react";

interface TogetherRoomClientProps {
  code: string;
}

export function TogetherRoomClient({ code }: TogetherRoomClientProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const deepLink = `muzec://together/${code}`;
  const shareUrl = `https://muzec.live/together/${code}`;

  // Automatically prompt the browser to open the installed Muzec app shortly after mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.location.href = deepLink;
    }, 150);

    return () => {
      window.clearTimeout(timer);
    };
  }, [deepLink]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Clipboard blocked by browser policy; keep UI quiet
    }
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-[#0e0e11] px-5 py-12 font-[family-name:var(--font-inter),Inter,sans-serif] text-white">
      <div className="w-full max-w-[420px] rounded-3xl bg-[#131316] p-7 sm:p-9">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="text-base font-semibold tracking-[-0.04em] text-white transition-opacity duration-150 hover:opacity-80"
          >
            muzec
          </Link>
          <span className="rounded-full bg-[#1c1c21] px-3 py-1 text-xs font-medium text-[#9a9aa3] tracking-[-0.01em]">
            Real-time sync
          </span>
        </div>

        <h1 className="mt-7 text-3xl font-semibold leading-tight tracking-[-0.035em] text-white sm:text-[2rem]">
          Together!
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#9a9aa3] tracking-[-0.01em]">
          Opening Muzec to join this listening session automatically.
        </p>

        {/* Room Code Block */}
        <div className="mt-6 flex items-center justify-between rounded-2xl bg-[#1a1a1f] px-5 py-4">
          <span className="text-xs font-medium text-[#7c7c85] tracking-[-0.01em]">
            Room
          </span>
          <span className="text-xl font-semibold text-white tabular-nums tracking-normal">
            {code}
          </span>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          <a
            href={deepLink}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#0e0e11] tracking-[-0.015em] transition-colors duration-150 hover:bg-[#e5e5e5] active:scale-[0.99]"
          >
            <ExternalLink className="h-4 w-4" />
            <span>Open in Muzec</span>
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#222227] px-6 text-sm font-medium text-white tracking-[-0.015em] transition-colors duration-150 hover:bg-[#2c2c33] active:scale-[0.99]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-white" />
                <span>Copied room link</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#a1a1aa]" />
                <span>Copy room link</span>
              </>
            )}
          </button>
        </div>

        {/* Download Fallback */}
        <div className="mt-7 flex items-center justify-between gap-3 pt-1 text-xs text-[#7c7c85] tracking-[-0.01em]">
          <span>Don&apos;t have Muzec installed?</span>
          <Link
            href="/#downloads"
            className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[#d4d4d8] transition-colors duration-150 hover:text-white"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" />
            <span>Download Muzec</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
