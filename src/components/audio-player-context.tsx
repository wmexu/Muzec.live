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
import type { PlayableTrack } from "@/data/tracks";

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

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number>(0);
  const progressRafRef = useRef<number>(0);
  const pendingSeekRef = useRef<number | null>(null);
  const listenersRef = useRef<
    Set<(progress: number, currentSec: number, durationSec: number) => void>
  >(new Set());

  const [currentTrack, setCurrentTrack] = useState<PlayableTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const currentTrackRef = useRef<PlayableTrack | null>(null);
  const retriedRef = useRef(false);

  const emitProgress = useCallback(() => {
    const el = audioRef.current;
    const track = currentTrackRef.current;
    if (!el || !track) return;
    const dur =
      Number.isFinite(el.duration) && el.duration > 0
        ? el.duration
        : track.durationSec || 0;
    const cur = el.currentTime || 0;
    const ratio = dur > 0 ? cur / dur : 0;
    listenersRef.current.forEach((cb) => cb(ratio, cur, dur));
  }, []);

  const animateVolume = useCallback(
    (target: number, durationMs: number, onDone?: () => void) => {
      const el = audioRef.current;
      if (!el) return;
      cancelAnimationFrame(fadeRafRef.current);
      const startVol = el.volume;
      const start = performance.now();

      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        const eased =
          target > startVol ? Math.pow(t, 1.35) : 1 - Math.pow(1 - t, 1.8);
        el.volume = Math.max(
          0,
          Math.min(1, startVol + (target - startVol) * eased)
        );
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

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;

    const onEnded = () => {
      setIsPlaying(false);
      emitProgress();
    };
    const onWaiting = () => setIsLoading(true);
    const onPlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      setErrorMessage(null);
    };
    const onCanPlay = () => {
      setIsLoading(false);
      if (pendingSeekRef.current !== null) {
        const target = pendingSeekRef.current;
        pendingSeekRef.current = null;
        try {
          audio.currentTime = Math.max(0, target);
        } catch {
          // ignore if not seekable yet
        }
        emitProgress();
      }
    };
    const onLoadedMetadata = () => {
      if (pendingSeekRef.current !== null) {
        const target = pendingSeekRef.current;
        pendingSeekRef.current = null;
        try {
          audio.currentTime = Math.max(0, target);
        } catch {
          // ignore
        }
      }
      emitProgress();
    };
    const onError = () => {
      const track = currentTrackRef.current;
      if (track && !retriedRef.current) {
        retriedRef.current = true;
        audio.src = `/api/ytm/stream?v=${encodeURIComponent(track.videoId)}&r=1`;
        audio.load();
        audio.play().catch(() => {
          setIsLoading(false);
          setIsPlaying(false);
          setErrorMessage("Stream unavailable. Click Play to retry.");
        });
        return;
      }
      setIsLoading(false);
      setIsPlaying(false);
      setErrorMessage("Stream unavailable. Click Play to retry.");
    };

    audio.addEventListener("ended", onEnded);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("error", onError);

    return () => {
      cancelAnimationFrame(fadeRafRef.current);
      cancelAnimationFrame(progressRafRef.current);
      audio.pause();
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("error", onError);
    };
  }, [emitProgress]);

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
      const audio = audioRef.current;
      if (!audio) return;

      retriedRef.current = false;
      setErrorMessage(null);
      currentTrackRef.current = track;
      setCurrentTrack(track);
      setIsLoading(true);
      setIsPlaying(false);
      pendingSeekRef.current = startAtSec > 0 ? startAtSec : null;

      audio.pause();
      audio.src = `/api/ytm/stream?v=${encodeURIComponent(track.videoId)}`;
      audio.volume = 0;
      audio.load();

      audio
        .play()
        .then(() => {
          setIsLoading(false);
          setIsPlaying(true);
          if (pendingSeekRef.current !== null && audio.readyState >= 1) {
            const target = pendingSeekRef.current;
            pendingSeekRef.current = null;
            audio.currentTime = Math.max(0, target);
          }
          animateVolume(0.9, 220);
          emitProgress();
        })
        .catch(() => {
          setIsLoading(false);
          setIsPlaying(false);
        });
    },
    [animateVolume, emitProgress]
  );

  const toggleTrack = useCallback(
    (track: PlayableTrack) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (currentTrackRef.current?.id === track.id && audio.src) {
        if (isPlaying) {
          setIsPlaying(false);
          animateVolume(0, 150, () => audio.pause());
        } else {
          setErrorMessage(null);
          setIsPlaying(true);
          audio.volume = 0;
          audio
            .play()
            .then(() => animateVolume(0.9, 220))
            .catch(() => {
              setIsPlaying(false);
              startTrack(track, 0);
            });
        }
        return;
      }

      startTrack(track, 0);
    },
    [isPlaying, animateVolume, startTrack]
  );

  const playTrackAtSec = useCallback(
    (track: PlayableTrack, sec: number) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (currentTrackRef.current?.id === track.id && audio.src) {
        setErrorMessage(null);
        if (audio.readyState >= 1) {
          audio.currentTime = Math.max(0, sec);
        } else {
          pendingSeekRef.current = Math.max(0, sec);
        }
        if (!isPlaying) {
          audio.volume = 0;
          audio
            .play()
            .then(() => {
              setIsPlaying(true);
              animateVolume(0.9, 180);
            })
            .catch(() => {});
        }
        emitProgress();
        return;
      }

      startTrack(track, sec);
    },
    [isPlaying, animateVolume, emitProgress, startTrack]
  );

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      animateVolume(0, 140, () => {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      });
    }
    currentTrackRef.current = null;
    pendingSeekRef.current = null;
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
      const audio = audioRef.current;
      if (!audio) return;
      const dur =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : currentTrackRef.current?.durationSec ?? 0;
      if (dur <= 0) return;
      audio.currentTime = Math.max(0, Math.min(dur, sec));
      emitProgress();
    },
    [emitProgress]
  );

  const seekToRatio = useCallback(
    (ratio: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const dur =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : currentTrackRef.current?.durationSec ?? 0;
      if (dur <= 0) return;
      audio.currentTime = Math.max(0, Math.min(1, ratio)) * dur;
      emitProgress();
    },
    [emitProgress]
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
