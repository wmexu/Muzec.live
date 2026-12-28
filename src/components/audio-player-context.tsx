"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pause, Play, X, Loader2 } from "lucide-react";
import { SHOWCASE_TRACKS, type PlayableTrack } from "@/data/tracks";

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
  PlayerState?: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YtApiGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface AudioPlayerContextValue {
  currentTrack: PlayableTrack | null;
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
 * Isolated 120fps progress bar — updates transform via ref + rAF without parent re-renders.
 */
export function TrackProgressHairline({
  trackId,
  className = "",
  interactive = false,
}: {
  trackId: string;
  className?: string;
  interactive?: boolean;
}) {
  const { currentTrack, subscribeProgress, seekToRatio } = useAudioPlayer();
  const barRef = useRef<HTMLDivElement>(null);
  const isCurrent = currentTrack?.id === trackId;

  useEffect(() => {
    if (!isCurrent) {
      if (barRef.current) {
        barRef.current.style.transform = "scaleX(0)";
      }
      return;
    }
    return subscribeProgress((ratio) => {
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`;
      }
    });
  }, [isCurrent, subscribeProgress]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || !isCurrent) return;
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    seekToRatio((e.clientX - rect.left) / rect.width);
  };

  return (
    <div
      onClick={handleClick}
      className={`relative h-[4px] w-full overflow-hidden rounded-full bg-[#222222] ${
        interactive && isCurrent ? "cursor-pointer" : ""
      } ${className}`}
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
 * - Primary engine: Official YouTube IFrame Player API running directly in the user's browser
 *   (immune to Vercel/cloud datacenter IP blocks, zero 403/bot errors, zero serverless limits, full-length songs).
 * - 120fps interpolated clock drives silky scrubber + real YouLyPlus syllable karaoke sync.
 * - Automatic fallbacks: alternate embeddable YouTube ID (`/api/ytm/embed-alt`) -> HTML5 `<audio>` (`/api/ytm/stream`).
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

  // 120fps clock interpolation anchor for YouTube IFrame Player
  const anchorMediaSecRef = useRef(0);
  const anchorPerfMsRef = useRef(0);
  const lastYtRawSecRef = useRef(-1);

  const pendingYtLoadRef = useRef<{ videoId: string; startSec: number } | null>(
    null
  );
  const triedEmbedAltRef = useRef(false);
  const pendingHtmlSeekRef = useRef<number | null>(null);
  const wantPlayRef = useRef(false);
  const loadedYtVideoIdRef = useRef<string | null>(SHOWCASE_TRACKS[0]?.videoId ?? null);

  const [currentTrack, setCurrentTrack] = useState<PlayableTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentTrackRef = useRef<PlayableTrack | null>(null);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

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
    const ratio = dur > 0 ? cur / dur : 0;
    listenersRef.current.forEach((cb) => cb(ratio, cur, dur));
  }, [getPlaybackClock]);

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

  // Preload & initialize Official YouTube IFrame Player API on client mount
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
              if (pending && activeEngineRef.current === "yt" && wantPlayRef.current) {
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
              // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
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
              } else if (data === 5 && currentTrackRef.current && wantPlayRef.current) {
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

              // Error 101 / 150 = embed disabled by label -> try official embeddable alt first, then HTML5 stream
              if ((data === 101 || data === 150 || data === 100) && !triedEmbedAltRef.current) {
                triedEmbedAltRef.current = true;
                const params = new URLSearchParams({
                  title: track.title,
                  artist: track.artist,
                  exclude: track.videoId,
                });
                fetch(`/api/ytm/embed-alt?${params.toString()}`)
                  .then((r) => (r.ok ? r.json() : null))
                  .then((json: { videoId?: string | null } | null) => {
                    if (disposed || currentTrackRef.current?.id !== track.id) return;
                    if (json?.videoId && ytPlayerRef.current && ytReadyRef.current) {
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

  // 120fps rAF progress publisher while playing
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

      // Stop HTML audio if previously active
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
          // fall through to HTML fallback if iframe threw
          startHtmlAudioFallback(track, startAtSec);
          return;
        }
      }

      // YouTube API still booting (<300ms after initial page load): queue for onReady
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
        isPlaying,
        isLoading,
        errorMessage,
        toggleTrack,
        playTrackAtSec,
        stop,
        subscribeProgress,
        seekToRatio,
        seekToSec,
      }}
    >
      {children}

      {/* Offscreen zero-chrome YouTube IFrame audio engine (runs on user's residential IP, works on Vercel/everywhere) */}
      <div
        ref={ytHostRef}
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 -left-[9999px] h-[200px] w-[200px] overflow-hidden opacity-[0.001]"
      />

      {/* Floating Obsidian Now-Playing Mini Player */}
      <AnimatePresence>
        {currentTrack ? (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-md overflow-hidden rounded-2xl bg-[#0D0D0D]/95 backdrop-blur-xl md:right-6 md:bottom-6 md:left-auto md:w-[370px]"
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
                onClick={() => toggleTrack(currentTrack)}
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
                onClick={stop}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#1C1C1C] text-[#A1A1A1] transition-colors duration-150 hover:bg-[#2A2A2A] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <TrackProgressHairline trackId={currentTrack.id} interactive />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </AudioPlayerContext.Provider>
  );
}
