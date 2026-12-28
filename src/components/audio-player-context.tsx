"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Pause, Play, X, Loader2 } from "lucide-react";
import { SHOWCASE_TRACKS, type PlayableTrack } from "@/data/tracks";
import { MagicCard } from "@/components/ui/magic-card";
import { SyncedLyricsView } from "@/components/synced-lyrics-view";
import { useOutsideClick } from "@/hooks/use-outside-click";

interface YtPlayerInstance {
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setVolume: (vol: number) => void;
  getVolume: () => number;
  unMute: () => void;
  destroy: () => void;
}

interface YtApiGlobal {
  Player: new (
    element: HTMLElement | string,
    config: {
      width?: number | string;
      height?: number | string;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YtPlayerInstance }) => void;
        onStateChange?: (e: { data: number; target: YtPlayerInstance }) => void;
        onError?: (e: { data: number; target: YtPlayerInstance }) => void;
      };
    }
  ) => YtPlayerInstance;
}

declare global {
  interface Window {
    YT?: YtApiGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface AudioPlayerContextValue {
  currentTrack: PlayableTrack | null;
  expandedTrack: PlayableTrack | null;
  openExpandedTrack: (track: PlayableTrack | null) => void;
  isPlaying: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  toggleTrack: (track: PlayableTrack) => void;
  playTrackAtSec: (track: PlayableTrack, sec: number) => void;
  stop: () => void;
  subscribeProgress: (
    cb: (progress: number, currentSec: number, durationSec: number) => void
  ) => () => void;
  seekToRatio: (ratio: number) => void;
  seekToSec: (sec: number) => void;
  previewScrubRatio: (ratio: number | null) => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextValue | null>(null);

export function useAudioPlayer() {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) {
    throw new Error("useAudioPlayer must be used within AudioPlayerProvider");
  }
  return ctx;
}

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

/**
 * Isolated 120fps scrubber bar with full mouse & touch drag support (pointer capture).
 * Updates bar & thumb transform via refs + rAF without parent React re-renders.
 */
export function TrackProgressHairline({
  trackId,
  className = "",
  interactive = false,
  showThumb = false,
}: {
  trackId: string;
  className?: string;
  interactive?: boolean;
  showThumb?: boolean;
}) {
  const { currentTrack, subscribeProgress, seekToRatio, previewScrubRatio } =
    useAudioPlayer();
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const lastRatioRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const isCurrent = currentTrack?.id === trackId;

  const paintRatio = useCallback((ratio: number) => {
    const clamped = Math.max(0, Math.min(1, ratio));
    lastRatioRef.current = clamped;
    if (barRef.current) {
      barRef.current.style.transform = `scaleX(${clamped})`;
    }
    if (thumbRef.current) {
      thumbRef.current.style.left = `${clamped * 100}%`;
    }
  }, []);

  useEffect(() => {
    if (!isCurrent) {
      paintRatio(0);
      return;
    }
    return subscribeProgress((ratio) => {
      if (!draggingRef.current) {
        paintRatio(ratio);
      }
    });
  }, [isCurrent, subscribeProgress, paintRatio]);

  const ratioFromClientX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return lastRatioRef.current;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !isCurrent) return;
    e.stopPropagation();
    e.preventDefault();
    draggingRef.current = true;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    const r = ratioFromClientX(e.clientX);
    paintRatio(r);
    previewScrubRatio(r);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !interactive || !isCurrent) return;
    e.stopPropagation();
    const r = ratioFromClientX(e.clientX);
    paintRatio(r);
    previewScrubRatio(r);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    draggingRef.current = false;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    const r = ratioFromClientX(e.clientX);
    paintRatio(r);
    previewScrubRatio(null);
    seekToRatio(r);
  };

  if (interactive) {
    return (
      <div
        ref={trackRef}
        role="slider"
        aria-label="Seek audio position"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(lastRatioRef.current * 100)}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={`group/scrub relative flex w-full select-none touch-none items-center py-2.5 -my-2.5 ${
          isCurrent ? "cursor-pointer" : "cursor-default"
        } ${className}`}
      >
        <div
          className={`relative w-full overflow-hidden rounded-full bg-[#222222] transition-[height] duration-150 ${
            isDragging
              ? "h-[6px]"
              : "h-[4px] group-hover/scrub:h-[6px]"
          }`}
        >
          <div
            ref={barRef}
            className="h-full w-full origin-left bg-white will-change-transform"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
        {showThumb && isCurrent ? (
          <div
            ref={thumbRef}
            className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white transition-transform duration-150 ${
              isDragging
                ? "scale-110 opacity-100"
                : "scale-75 opacity-0 group-hover/scrub:scale-100 group-hover/scrub:opacity-100"
            }`}
            style={{ left: "0%" }}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div
      ref={trackRef}
      className={`relative h-[3px] w-full overflow-hidden rounded-full bg-[#222222] ${className}`}
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-white will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

export function TrackTimeReadout({
  trackId,
  fallbackDuration = "0:00",
}: {
  trackId: string;
  fallbackDuration?: string;
}) {
  const { currentTrack, subscribeProgress } = useAudioPlayer();
  const textRef = useRef<HTMLSpanElement>(null);
  const isCurrent = currentTrack?.id === trackId;

  useEffect(() => {
    if (!isCurrent) {
      if (textRef.current) textRef.current.textContent = fallbackDuration;
      return;
    }
    let lastKey = "";
    return subscribeProgress((_ratio, cur, dur) => {
      const displayDur = dur > 0 ? dur : currentTrack?.durationSec ?? 0;
      const key = `${Math.floor(cur)}/${Math.floor(displayDur)}`;
      if (key !== lastKey && textRef.current) {
        lastKey = key;
        textRef.current.textContent = `${formatTime(cur)} / ${formatTime(displayDur)}`;
      }
    });
  }, [isCurrent, currentTrack, fallbackDuration, subscribeProgress]);

  return (
    <span
      ref={textRef}
      className="text-xs font-medium text-[#A1A1A1] tabular-nums tracking-[-0.01em]"
    >
      0:00 / {fallbackDuration}
    </span>
  );
}

let ytApiPromise: Promise<YtApiGlobal> | null = null;

function loadYouTubeIframeApi(): Promise<YtApiGlobal> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("SSR"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YtApiGlobal>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      ytApiPromise = null;
      reject(new Error("YouTube IFrame API timeout"));
    }, 8000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      prevReady?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error("YouTube IFrame API missing"));
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = () => {
        window.clearTimeout(timeout);
        ytApiPromise = null;
        reject(new Error("YouTube IFrame API blocked"));
      };
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

/**
 * Resilient full-length YouTube Music player:
 * - Official YouTube IFrame Player API primary engine (immune to Vercel datacenter IP blocks)
 * - Unified expanded track modal reachable from track cards OR by clicking the bottom-right mini-player
 * - Full mouse/touch drag scrubbing on timeline + MagicCard rainbow outline & flashlight hover on mini-player
 */
export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YtPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const ytFailedRef = useRef(false);

  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeEngineRef = useRef<"yt" | "html">("yt");

  const fadeRafRef = useRef<number>(0);
  const progressRafRef = useRef<number>(0);
  const listenersRef = useRef<
    Set<(progress: number, currentSec: number, durationSec: number) => void>
  >(new Set());

  const anchorMediaSecRef = useRef(0);
  const anchorPerfMsRef = useRef(0);
  const lastYtRawSecRef = useRef(-1);
  const scrubPreviewRatioRef = useRef<number | null>(null);

  const pendingYtLoadRef = useRef<{ videoId: string; startSec: number } | null>(
    null
  );
  const triedEmbedAltRef = useRef(false);
  const pendingHtmlSeekRef = useRef<number | null>(null);
  const wantPlayRef = useRef(false);
  const loadedYtVideoIdRef = useRef<string | null>(
    SHOWCASE_TRACKS[0]?.videoId ?? null
  );

  const [currentTrack, setCurrentTrack] = useState<PlayableTrack | null>(null);
  const [expandedTrack, setExpandedTrack] = useState<PlayableTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const currentTrackRef = useRef<PlayableTrack | null>(null);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Body scroll lock & Escape close for unified expanded modal
  useEffect(() => {
    if (!expandedTrack) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpandedTrack(null);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expandedTrack]);

  useOutsideClick(modalRef, () => setExpandedTrack(null));

  const openExpandedTrack = useCallback((track: PlayableTrack | null) => {
    setExpandedTrack(track);
  }, []);

  const getPlaybackClock = useCallback((): { cur: number; dur: number } => {
    const track = currentTrackRef.current;
    if (!track) return { cur: 0, dur: 0 };

    if (activeEngineRef.current === "html") {
      const el = htmlAudioRef.current;
      const dur =
        el && Number.isFinite(el.duration) && el.duration > 0
          ? el.duration
          : track.durationSec || 0;
      const cur = el ? el.currentTime || 0 : 0;
      return { cur, dur };
    }

    const yt = ytPlayerRef.current;
    let dur = track.durationSec || 0;
    if (yt && ytReadyRef.current) {
      try {
        const d = yt.getDuration();
        if (Number.isFinite(d) && d > 0) dur = d;
        const raw = yt.getCurrentTime();
        if (Number.isFinite(raw) && raw >= 0) {
          const now = performance.now();
          if (isPlayingRef.current) {
            const predicted =
              anchorMediaSecRef.current + (now - anchorPerfMsRef.current) / 1000;
            if (
              Math.abs(raw - lastYtRawSecRef.current) > 0.001 ||
              Math.abs(raw - predicted) > 0.25
            ) {
              lastYtRawSecRef.current = raw;
              anchorMediaSecRef.current = raw;
              anchorPerfMsRef.current = now;
            }
            const smooth =
              anchorMediaSecRef.current + (now - anchorPerfMsRef.current) / 1000;
            return {
              cur: dur > 0 ? Math.min(dur, Math.max(0, smooth)) : Math.max(0, smooth),
              dur,
            };
          } else {
            lastYtRawSecRef.current = raw;
            anchorMediaSecRef.current = raw;
            anchorPerfMsRef.current = now;
            return { cur: raw, dur };
          }
        }
      } catch {
        // ignore transient iframe readiness read
      }
    }
    return { cur: anchorMediaSecRef.current, dur };
  }, []);

  const emitProgress = useCallback(() => {
    const { cur, dur } = getPlaybackClock();
    const preview = scrubPreviewRatioRef.current;
    if (preview !== null && dur > 0) {
      const previewSec = preview * dur;
      listenersRef.current.forEach((cb) => cb(preview, previewSec, dur));
      return;
    }
    const ratio = dur > 0 ? cur / dur : 0;
    listenersRef.current.forEach((cb) => cb(ratio, cur, dur));
  }, [getPlaybackClock]);

  const previewScrubRatio = useCallback(
    (ratio: number | null) => {
      scrubPreviewRatioRef.current = ratio;
      emitProgress();
    },
    [emitProgress]
  );

  const animateVolume = useCallback(
    (targetPct: number, durationMs: number, onDone?: () => void) => {
      cancelAnimationFrame(fadeRafRef.current);

      let startPct = 0;
      if (activeEngineRef.current === "html") {
        startPct = (htmlAudioRef.current?.volume ?? 0) * 100;
      } else if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          startPct = ytPlayerRef.current.getVolume();
        } catch {
          startPct = 0;
        }
      }

      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        const eased =
          targetPct > startPct ? Math.pow(t, 1.35) : 1 - Math.pow(1 - t, 1.8);
        const vol = Math.max(
          0,
          Math.min(100, startPct + (targetPct - startPct) * eased)
        );

        if (activeEngineRef.current === "html") {
          if (htmlAudioRef.current) htmlAudioRef.current.volume = vol / 100;
        } else if (ytPlayerRef.current && ytReadyRef.current) {
          try {
            ytPlayerRef.current.setVolume(Math.round(vol));
          } catch {
            // ignore
          }
        }

        if (t < 1) {
          fadeRafRef.current = requestAnimationFrame(tick);
        } else {
          onDone?.();
        }
      };

      fadeRafRef.current = requestAnimationFrame(tick);
    },
    []
  );

  const startHtmlAudioFallback = useCallback(
    (track: PlayableTrack, startSec: number) => {
      const audio = htmlAudioRef.current;
      if (!audio) {
        setIsLoading(false);
        setIsPlaying(false);
        setErrorMessage("Playback unavailable. Click Play to retry.");
        return;
      }

      try {
        ytPlayerRef.current?.pauseVideo();
      } catch {
        // ignore
      }

      activeEngineRef.current = "html";
      pendingHtmlSeekRef.current = startSec > 0 ? startSec : null;
      audio.pause();
      audio.src = `/api/ytm/stream?v=${encodeURIComponent(track.videoId)}`;
      audio.volume = 0;
      audio.load();

      audio
        .play()
        .then(() => {
          setIsLoading(false);
          setIsPlaying(true);
          setErrorMessage(null);
          if (pendingHtmlSeekRef.current !== null && audio.readyState >= 1) {
            const s = pendingHtmlSeekRef.current;
            pendingHtmlSeekRef.current = null;
            audio.currentTime = Math.max(0, s);
          }
          animateVolume(90, 220);
          emitProgress();
        })
        .catch(() => {
          setIsLoading(false);
          setIsPlaying(false);
          setErrorMessage("Stream unavailable. Click Play to retry.");
        });
    },
    [animateVolume, emitProgress]
  );

  // Initialize hidden HTML5 fallback audio element
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    htmlAudioRef.current = audio;

    const onEnded = () => {
      if (activeEngineRef.current !== "html") return;
      setIsPlaying(false);
      emitProgress();
    };
    const onWaiting = () => {
      if (activeEngineRef.current === "html") setIsLoading(true);
    };
    const onPlaying = () => {
      if (activeEngineRef.current !== "html") return;
      setIsLoading(false);
      setIsPlaying(true);
      setErrorMessage(null);
    };
    const onCanPlay = () => {
      if (activeEngineRef.current !== "html") return;
      setIsLoading(false);
      if (pendingHtmlSeekRef.current !== null) {
        const target = pendingHtmlSeekRef.current;
        pendingHtmlSeekRef.current = null;
        try {
          audio.currentTime = Math.max(0, target);
        } catch {
          // ignore
        }
        emitProgress();
      }
    };
    const onError = () => {
      if (activeEngineRef.current !== "html") return;
      setIsLoading(false);
      setIsPlaying(false);
      setErrorMessage("Stream unavailable. Click Play to retry.");
    };

    audio.addEventListener("ended", onEnded);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("error", onError);

    return () => {
      cancelAnimationFrame(fadeRafRef.current);
      cancelAnimationFrame(progressRafRef.current);
      audio.pause();
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("error", onError);
    };
  }, [emitProgress]);

  // Preload & initialize Official YouTube IFrame Player API on mount
  useEffect(() => {
    let disposed = false;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (disposed || !ytHostRef.current) return;

        const targetEl = document.createElement("div");
        ytHostRef.current.innerHTML = "";
        ytHostRef.current.appendChild(targetEl);

        const player = new YT.Player(targetEl, {
          width: 200,
          height: 200,
          videoId: SHOWCASE_TRACKS[0]?.videoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: ({ target }) => {
              if (disposed) return;
              ytPlayerRef.current = target;
              ytReadyRef.current = true;
              try {
                target.unMute();
                target.setVolume(90);
              } catch {
                // ignore
              }
              const pending = pendingYtLoadRef.current;
              if (
                pending &&
                activeEngineRef.current === "yt" &&
                wantPlayRef.current
              ) {
                pendingYtLoadRef.current = null;
                anchorMediaSecRef.current = pending.startSec;
                anchorPerfMsRef.current = performance.now();
                lastYtRawSecRef.current = pending.startSec;
                loadedYtVideoIdRef.current = pending.videoId;
                target.loadVideoById({
                  videoId: pending.videoId,
                  startSeconds: pending.startSec,
                });
              }
            },
            onStateChange: ({ data, target }) => {
              if (disposed || activeEngineRef.current !== "yt") return;
              if (data === 1) {
                const raw = target.getCurrentTime() || 0;
                anchorMediaSecRef.current = raw;
                anchorPerfMsRef.current = performance.now();
                lastYtRawSecRef.current = raw;
                setIsLoading(false);
                setIsPlaying(true);
                setErrorMessage(null);
                animateVolume(90, 200);
                emitProgress();
              } else if (data === 3) {
                if (wantPlayRef.current) setIsLoading(true);
              } else if (data === 2) {
                const raw = target.getCurrentTime() || 0;
                anchorMediaSecRef.current = raw;
                anchorPerfMsRef.current = performance.now();
                lastYtRawSecRef.current = raw;
                setIsLoading(false);
                setIsPlaying(false);
                emitProgress();
              } else if (data === 0) {
                wantPlayRef.current = false;
                setIsLoading(false);
                setIsPlaying(false);
                emitProgress();
              } else if (
                data === 5 &&
                currentTrackRef.current &&
                wantPlayRef.current
              ) {
                try {
                  target.playVideo();
                } catch {
                  // ignore
                }
              }
            },
            onError: ({ data }) => {
              if (disposed || activeEngineRef.current !== "yt") return;
              const track = currentTrackRef.current;
              if (!track) {
                setIsLoading(false);
                setIsPlaying(false);
                return;
              }

              if (
                (data === 101 || data === 150 || data === 100) &&
                !triedEmbedAltRef.current
              ) {
                triedEmbedAltRef.current = true;
                const params = new URLSearchParams({
                  title: track.title,
                  artist: track.artist,
                  exclude: track.videoId,
                });
                fetch(`/api/ytm/embed-alt?${params.toString()}`)
                  .then((r) => (r.ok ? r.json() : null))
                  .then((json: { videoId?: string | null } | null) => {
                    if (disposed || currentTrackRef.current?.id !== track.id)
                      return;
                    if (
                      json?.videoId &&
                      ytPlayerRef.current &&
                      ytReadyRef.current
                    ) {
                      loadedYtVideoIdRef.current = json.videoId;
                      ytPlayerRef.current.loadVideoById({
                        videoId: json.videoId,
                        startSeconds: anchorMediaSecRef.current,
                      });
                    } else {
                      startHtmlAudioFallback(track, anchorMediaSecRef.current);
                    }
                  })
                  .catch(() => {
                    if (!disposed && currentTrackRef.current?.id === track.id) {
                      startHtmlAudioFallback(track, anchorMediaSecRef.current);
                    }
                  });
                return;
              }

              startHtmlAudioFallback(track, anchorMediaSecRef.current);
            },
          },
        });

        ytPlayerRef.current = player;
      })
      .catch(() => {
        if (disposed) return;
        ytFailedRef.current = true;
        const pending = pendingYtLoadRef.current;
        const track = currentTrackRef.current;
        if (pending && track) {
          pendingYtLoadRef.current = null;
          startHtmlAudioFallback(track, pending.startSec);
        }
      });

    return () => {
      disposed = true;
      ytReadyRef.current = false;
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    };
  }, [animateVolume, emitProgress, startHtmlAudioFallback]);

  useEffect(() => {
    if (!isPlaying) {
      cancelAnimationFrame(progressRafRef.current);
      return;
    }
    const loop = () => {
      emitProgress();
      progressRafRef.current = requestAnimationFrame(loop);
    };
    progressRafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(progressRafRef.current);
  }, [isPlaying, emitProgress]);

  const startTrack = useCallback(
    (track: PlayableTrack, startAtSec = 0) => {
      triedEmbedAltRef.current = false;
      wantPlayRef.current = true;
      setErrorMessage(null);
      currentTrackRef.current = track;
      setCurrentTrack(track);
      setIsLoading(true);
      setIsPlaying(false);

      anchorMediaSecRef.current = startAtSec;
      anchorPerfMsRef.current = performance.now();
      lastYtRawSecRef.current = startAtSec;

      if (htmlAudioRef.current) {
        htmlAudioRef.current.pause();
      }

      if (ytFailedRef.current) {
        startHtmlAudioFallback(track, startAtSec);
        return;
      }

      activeEngineRef.current = "yt";

      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(0);
          if (loadedYtVideoIdRef.current === track.videoId && startAtSec === 0) {
            ytPlayerRef.current.seekTo(0, true);
            ytPlayerRef.current.playVideo();
          } else {
            loadedYtVideoIdRef.current = track.videoId;
            ytPlayerRef.current.loadVideoById({
              videoId: track.videoId,
              startSeconds: startAtSec,
            });
          }
          emitProgress();
          return;
        } catch {
          startHtmlAudioFallback(track, startAtSec);
          return;
        }
      }

      pendingYtLoadRef.current = { videoId: track.videoId, startSec: startAtSec };
      emitProgress();
    },
    [emitProgress, startHtmlAudioFallback]
  );

  const toggleTrack = useCallback(
    (track: PlayableTrack) => {
      if (currentTrackRef.current?.id === track.id) {
        if (activeEngineRef.current === "html") {
          const audio = htmlAudioRef.current;
          if (!audio || !audio.src) {
            startTrack(track, 0);
            return;
          }
          if (isPlaying) {
            setIsPlaying(false);
            animateVolume(0, 150, () => audio.pause());
          } else {
            setErrorMessage(null);
            setIsPlaying(true);
            audio.volume = 0;
            audio
              .play()
              .then(() => animateVolume(90, 220))
              .catch(() => startTrack(track, 0));
          }
          return;
        }

        const yt = ytPlayerRef.current;
        if (yt && ytReadyRef.current) {
          if (isPlaying) {
            wantPlayRef.current = false;
            setIsPlaying(false);
            animateVolume(0, 150, () => {
              try {
                yt.pauseVideo();
              } catch {
                // ignore
              }
            });
          } else {
            wantPlayRef.current = true;
            setErrorMessage(null);
            setIsPlaying(true);
            try {
              yt.unMute();
              yt.setVolume(0);
              yt.playVideo();
              animateVolume(90, 200);
            } catch {
              startTrack(track, anchorMediaSecRef.current);
            }
          }
          return;
        }
      }

      startTrack(track, 0);
    },
    [isPlaying, animateVolume, startTrack]
  );

  const playTrackAtSec = useCallback(
    (track: PlayableTrack, sec: number) => {
      const targetSec = Math.max(0, sec);

      if (currentTrackRef.current?.id === track.id) {
        setErrorMessage(null);
        anchorMediaSecRef.current = targetSec;
        anchorPerfMsRef.current = performance.now();
        lastYtRawSecRef.current = targetSec;

        if (activeEngineRef.current === "html") {
          const audio = htmlAudioRef.current;
          if (audio && audio.src) {
            if (audio.readyState >= 1) audio.currentTime = targetSec;
            else pendingHtmlSeekRef.current = targetSec;
            if (!isPlaying) {
              audio.volume = 0;
              audio
                .play()
                .then(() => {
                  setIsPlaying(true);
                  animateVolume(90, 180);
                })
                .catch(() => {});
            }
            emitProgress();
            return;
          }
        } else if (ytPlayerRef.current && ytReadyRef.current) {
          try {
            wantPlayRef.current = true;
            ytPlayerRef.current.unMute();
            ytPlayerRef.current.seekTo(targetSec, true);
            if (!isPlaying) {
              ytPlayerRef.current.setVolume(0);
              ytPlayerRef.current.playVideo();
              setIsPlaying(true);
              animateVolume(90, 180);
            }
            emitProgress();
            return;
          } catch {
            // fall through
          }
        }
      }

      startTrack(track, targetSec);
    },
    [isPlaying, animateVolume, emitProgress, startTrack]
  );

  const stop = useCallback(() => {
    cancelAnimationFrame(fadeRafRef.current);
    wantPlayRef.current = false;
    pendingYtLoadRef.current = null;
    pendingHtmlSeekRef.current = null;
    scrubPreviewRatioRef.current = null;

    if (activeEngineRef.current === "html" && htmlAudioRef.current) {
      const audio = htmlAudioRef.current;
      animateVolume(0, 140, () => {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      });
    } else if (ytPlayerRef.current && ytReadyRef.current) {
      const yt = ytPlayerRef.current;
      animateVolume(0, 140, () => {
        try {
          yt.stopVideo();
        } catch {
          // ignore
        }
      });
    }

    currentTrackRef.current = null;
    anchorMediaSecRef.current = 0;
    lastYtRawSecRef.current = -1;
    setCurrentTrack(null);
    setIsPlaying(false);
    setIsLoading(false);
    setErrorMessage(null);
  }, [animateVolume]);

  const subscribeProgress = useCallback(
    (
      cb: (progress: number, currentSec: number, durationSec: number) => void
    ) => {
      listenersRef.current.add(cb);
      emitProgress();
      return () => {
        listenersRef.current.delete(cb);
      };
    },
    [emitProgress]
  );

  const seekToSec = useCallback(
    (sec: number) => {
      const { dur } = getPlaybackClock();
      if (dur <= 0) return;
      const clamped = Math.max(0, Math.min(dur, sec));
      anchorMediaSecRef.current = clamped;
      anchorPerfMsRef.current = performance.now();
      lastYtRawSecRef.current = clamped;

      if (activeEngineRef.current === "html") {
        if (htmlAudioRef.current) htmlAudioRef.current.currentTime = clamped;
      } else if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.seekTo(clamped, true);
        } catch {
          // ignore
        }
      }
      emitProgress();
    },
    [getPlaybackClock, emitProgress]
  );

  const seekToRatio = useCallback(
    (ratio: number) => {
      const { dur } = getPlaybackClock();
      if (dur <= 0) return;
      seekToSec(Math.max(0, Math.min(1, ratio)) * dur);
    },
    [getPlaybackClock, seekToSec]
  );

  return (
    <AudioPlayerContext.Provider
      value={{
        currentTrack,
        expandedTrack,
        openExpandedTrack,
        isPlaying,
        isLoading,
        errorMessage,
        toggleTrack,
        playTrackAtSec,
        stop,
        subscribeProgress,
        seekToRatio,
        seekToSec,
        previewScrubRatio,
      }}
    >
      {children}

      {/* Offscreen zero-chrome YouTube IFrame audio engine */}
      <div
        ref={ytHostRef}
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 -left-[9999px] h-[200px] w-[200px] overflow-hidden opacity-[0.001]"
      />

      {/* Unified Portaled Expanded Track Modal (opens from any List/Grid card OR clicking the mini-player) */}
      {typeof document !== "undefined"
        ? createPortal(
            <>
              <AnimatePresence>
                {expandedTrack ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="fixed inset-0 z-[100] h-full w-full bg-black/82 backdrop-blur-sm"
                  />
                ) : null}
              </AnimatePresence>

              <AnimatePresence>
                {expandedTrack ? (
                  <div className="fixed inset-0 z-[110] grid place-items-center p-4">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: 10 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      ref={modalRef}
                      className="relative flex max-h-[90vh] w-full max-w-[560px] flex-col overflow-hidden rounded-3xl bg-[#0D0D0D]"
                    >
                      <button
                        type="button"
                        aria-label="Close track detail"
                        onClick={() => setExpandedTrack(null)}
                        className="absolute top-4 right-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md transition-colors duration-150 hover:bg-black"
                      >
                        <X className="h-4 w-4" />
                      </button>

                      <div className="flex flex-col gap-5 overflow-y-auto p-6 no-scrollbar">
                        <div className="flex items-center gap-4 pr-10">
                          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#161616]">
                            <img
                              src={expandedTrack.cover}
                              alt={expandedTrack.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="line-clamp-2 text-xl font-semibold text-white tracking-[-0.03em] sm:text-2xl">
                              {expandedTrack.title}
                            </h3>
                            <p className="mt-1 truncate text-sm text-[#A1A1A1] tracking-[-0.01em]">
                              {expandedTrack.artist} · {expandedTrack.album}
                            </p>
                            <div className="mt-3 flex items-center gap-2.5">
                              {(() => {
                                const activePlaying =
                                  currentTrack?.id === expandedTrack.id &&
                                  isPlaying;
                                const activeLoading =
                                  currentTrack?.id === expandedTrack.id &&
                                  isLoading;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => toggleTrack(expandedTrack)}
                                    className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-black tracking-[-0.01em] transition-transform duration-150 hover:bg-[#E5E5E5] active:scale-95"
                                  >
                                    {activeLoading ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : activePlaying ? (
                                      <Pause className="h-4 w-4 fill-current" />
                                    ) : (
                                      <Play className="h-4 w-4 fill-current" />
                                    )}
                                    {activePlaying ? "Pause" : "Play full song"}
                                  </button>
                                );
                              })()}
                            </div>
                          </div>
                        </div>

                        {/* Draggable 120fps timeline scrubber */}
                        <div className="space-y-2.5">
                          <TrackProgressHairline
                            trackId={expandedTrack.id}
                            interactive
                            showThumb
                          />
                          <div className="flex items-center justify-between text-xs text-[#777777] tracking-[-0.01em]">
                            <span>{expandedTrack.codecTag}</span>
                            {currentTrack?.id === expandedTrack.id ? (
                              <TrackTimeReadout
                                trackId={expandedTrack.id}
                                fallbackDuration={expandedTrack.duration}
                              />
                            ) : (
                              <span className="tabular-nums">
                                0:00 / {expandedTrack.duration}
                              </span>
                            )}
                          </div>
                          {currentTrack?.id === expandedTrack.id &&
                          errorMessage ? (
                            <p className="text-xs text-white/70">
                              {errorMessage}
                            </p>
                          ) : null}
                        </div>

                        <SyncedLyricsView track={expandedTrack} />
                      </div>
                    </motion.div>
                  </div>
                ) : null}
              </AnimatePresence>
            </>,
            document.body
          )
        : null}

      {/* Floating Now-Playing Mini Player with MagicCard rainbow outline, flashlight hover & click-to-expand */}
      <AnimatePresence>
        {currentTrack ? (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-md md:right-6 md:bottom-6 md:left-auto md:w-[376px]"
          >
            <MagicCard
              className="w-full cursor-pointer rounded-2xl"
              gradientColor="#262626"
              onClick={() => openExpandedTrack(currentTrack)}
            >
              <div className="flex items-center gap-3 p-3">
                <img
                  src={currentTrack.cover}
                  alt={currentTrack.title}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white tracking-[-0.02em]">
                    {currentTrack.title}
                  </p>
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs text-[#A1A1A1] tracking-[-0.01em]">
                      {currentTrack.artist}
                    </p>
                    <span className="text-[#666666]">·</span>
                    <TrackTimeReadout
                      trackId={currentTrack.id}
                      fallbackDuration={currentTrack.duration}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={isPlaying ? "Pause track" : "Play track"}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleTrack(currentTrack);
                  }}
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-black transition-transform duration-150 active:scale-95"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Close mini player"
                  onClick={(e) => {
                    e.stopPropagation();
                    stop();
                  }}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#1C1C1C] text-[#A1A1A1] transition-colors duration-150 hover:bg-[#2A2A2A] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="px-3 pb-2.5">
                <TrackProgressHairline trackId={currentTrack.id} interactive />
              </div>
            </MagicCard>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </AudioPlayerContext.Provider>
  );
}
