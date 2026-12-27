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
  toggleTrack: (track: PlayableTrack) => void;
  stop: () => void;
  subscribeProgress: (cb: (progress: number, currentSec: number, durationSec: number) => void) => () => void;
  seekToRatio: (ratio: number) => void;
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
 * Isolated 120fps-safe progress bar — subscribes via ref + rAF without
 * triggering re-renders in parent cards or page trees.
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
      className={`relative h-[3px] w-full overflow-hidden rounded-full bg-[#222222] ${
        interactive && isCurrent ? "cursor-pointer" : ""
      } ${className}`}
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-[#E5A96D] will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

export function TrackTimeReadout({ trackId }: { trackId: string }) {
  const { currentTrack, subscribeProgress } = useAudioPlayer();
  const textRef = useRef<HTMLSpanElement>(null);
  const isCurrent = currentTrack?.id === trackId;

  useEffect(() => {
    if (!isCurrent) {
      if (textRef.current) textRef.current.textContent = "0:00";
      return;
    }
    let lastSec = -1;
    return subscribeProgress((_ratio, cur, dur) => {
      const s = Math.floor(cur);
      if (s !== lastSec && textRef.current) {
        lastSec = s;
        textRef.current.textContent = `${formatTime(cur)} / ${formatTime(dur || 30)}`;
      }
    });
  }, [isCurrent, subscribeProgress]);

  return (
    <span
      ref={textRef}
      className="text-xs font-medium text-[#A1A1A1] tabular-nums tracking-[-0.01em]"
    >
      0:00 / 0:30
    </span>
  );
}

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number>(0);
  const progressRafRef = useRef<number>(0);
  const listenersRef = useRef<
    Set<(progress: number, currentSec: number, durationSec: number) => void>
  >(new Set());
  const usedFallbackRef = useRef(false);

  const [currentTrack, setCurrentTrack] = useState<PlayableTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const currentTrackRef = useRef<PlayableTrack | null>(null);

  const emitProgress = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 30;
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
        const eased = target > startVol ? Math.pow(t, 1.35) : 1 - Math.pow(1 - t, 1.8);
        el.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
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
    audio.preload = "none";
    audio.crossOrigin = "anonymous";
    audioRef.current = audio;

    const onEnded = () => {
      setIsPlaying(false);
      emitProgress();
    };
    const onWaiting = () => setIsLoading(true);
    const onCanPlay = () => setIsLoading(false);
    const onError = () => {
      const track = currentTrackRef.current;
      if (track && !usedFallbackRef.current && track.fallbackAudioUrl) {
        usedFallbackRef.current = true;
        audio.src = track.fallbackAudioUrl;
        audio.load();
        audio.volume = 0;
        audio
          .play()
          .then(() => {
            setIsLoading(false);
            setIsPlaying(true);
            animateVolume(0.88, 220);
          })
          .catch(() => {
            setIsLoading(false);
            setIsPlaying(false);
          });
      } else {
        setIsLoading(false);
        setIsPlaying(false);
      }
    };

    audio.addEventListener("ended", onEnded);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("error", onError);

    return () => {
      cancelAnimationFrame(fadeRafRef.current);
      cancelAnimationFrame(progressRafRef.current);
      audio.pause();
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("error", onError);
    };
  }, [animateVolume, emitProgress]);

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

  const toggleTrack = useCallback(
    (track: PlayableTrack) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (currentTrackRef.current?.id === track.id) {
        if (isPlaying) {
          setIsPlaying(false);
          animateVolume(0, 150, () => audio.pause());
        } else {
          setIsPlaying(true);
          audio.volume = 0;
          audio
            .play()
            .then(() => animateVolume(0.88, 220))
            .catch(() => setIsPlaying(false));
        }
        return;
      }

      usedFallbackRef.current = false;
      currentTrackRef.current = track;
      setCurrentTrack(track);
      setIsLoading(true);
      setIsPlaying(false);

      audio.pause();
      audio.src = track.previewUrl;
      audio.currentTime = 0;
      audio.volume = 0;
      audio.load();

      audio
        .play()
        .then(() => {
          setIsLoading(false);
          setIsPlaying(true);
          animateVolume(0.88, 220);
        })
        .catch(() => {
          // If external preview is blocked, fall back to bundled local MP3 immediately
          if (!usedFallbackRef.current && track.fallbackAudioUrl) {
            usedFallbackRef.current = true;
            audio.src = track.fallbackAudioUrl;
            audio.load();
            audio
              .play()
              .then(() => {
                setIsLoading(false);
                setIsPlaying(true);
                animateVolume(0.88, 220);
              })
              .catch(() => {
                setIsLoading(false);
                setIsPlaying(false);
              });
          } else {
            setIsLoading(false);
            setIsPlaying(false);
          }
        });
    },
    [isPlaying, animateVolume]
  );

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      animateVolume(0, 140, () => {
        audio.pause();
        audio.currentTime = 0;
      });
    }
    currentTrackRef.current = null;
    setCurrentTrack(null);
    setIsPlaying(false);
    setIsLoading(false);
  }, [animateVolume]);

  const subscribeProgress = useCallback(
    (cb: (progress: number, currentSec: number, durationSec: number) => void) => {
      listenersRef.current.add(cb);
      emitProgress();
      return () => {
        listenersRef.current.delete(cb);
      };
    },
    [emitProgress]
  );

  const seekToRatio = useCallback(
    (ratio: number) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      audio.currentTime = Math.max(0, Math.min(1, ratio)) * audio.duration;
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
        toggleTrack,
        stop,
        subscribeProgress,
        seekToRatio,
      }}
    >
      {children}

      {/* Minimal Matte OLED Floating Now-Playing Pill (zero border, zero shadow, zero blur) */}
      <AnimatePresence>
        {currentTrack ? (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-md overflow-hidden rounded-2xl bg-[#0D0D0D] md:right-6 md:bottom-6 md:left-auto md:w-[360px]"
          >
            <div className="flex items-center gap-3 p-3">
              <img
                src={currentTrack.cover}
                alt={currentTrack.title}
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
                  <TrackTimeReadout trackId={currentTrack.id} />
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
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#161616] text-[#A1A1A1] transition-colors duration-150 hover:bg-[#222222] hover:text-white"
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
