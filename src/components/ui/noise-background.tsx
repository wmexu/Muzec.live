"use client";

import { cn } from "@/lib/utils";
import {
  motion,
  useAnimationFrame,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef } from "react";

// Zero-network inline film grain pattern (no external image request, no blur)
const INLINE_NOISE_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E";

function GradientLayer({
  springX,
  springY,
  gradientColor,
  opacity,
  multiplier,
}: {
  springX: MotionValue<number>;
  springY: MotionValue<number>;
  gradientColor: string;
  opacity: number;
  multiplier: number;
}) {
  const x = useTransform(springX, (val) => val * multiplier);
  const y = useTransform(springY, (val) => val * multiplier);
  const background = useMotionTemplate`radial-gradient(circle at ${x}px ${y}px, ${gradientColor} 0%, transparent 56%)`;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{
        opacity,
        background,
      }}
    />
  );
}

interface NoiseBackgroundProps {
  children?: React.ReactNode;
  className?: string;
  containerClassName?: string;
  gradientColors?: string[];
  noiseIntensity?: number;
  speed?: number;
  animating?: boolean;
}

/**
 * Adapted @aceternity/noise-background:
 * - Zero shadows, zero borders, zero backdrop-blur, zero neon
 * - Muzec Color Rule defaults: monochrome mineral platinum + subtle warm amber (#E5A96D)
 * - 120fps safe: caches dimensions via ResizeObserver, pauses offscreen via IntersectionObserver,
 *   and integrates true frame delta instead of hardcoded 60fps steps.
 */
export const NoiseBackground = ({
  children,
  className,
  containerClassName,
  gradientColors = ["#4A4A4A", "#8A8A8A", "#E5A96D"],
  noiseIntensity = 0.28,
  speed = 0.08,
  animating = true,
}: NoiseBackgroundProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef({ width: 220, height: 52 });
  const visibleRef = useRef(true);
  const reducedMotionRef = useRef(false);

  const x = useMotionValue(110);
  const y = useMotionValue(26);

  const springX = useSpring(x, { stiffness: 90, damping: 28 });
  const springY = useSpring(y, { stiffness: 90, damping: 28 });

  const velocityRef = useRef({ x: speed * 0.7, y: speed * 0.4 });
  const lastDirectionChangeRef = useRef(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    reducedMotionRef.current =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const updateSize = () => {
      sizeRef.current = {
        width: Math.max(el.clientWidth, 40),
        height: Math.max(el.clientHeight, 32),
      };
    };
    updateSize();
    x.set(sizeRef.current.width / 2);
    y.set(sizeRef.current.height / 2);

    const ro = new ResizeObserver(updateSize);
    ro.observe(el);

    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.01 }
    );
    io.observe(el);

    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [x, y]);

  const pickVelocity = (baseSpeed: number) => {
    const angle = Math.random() * Math.PI * 2;
    const mag = baseSpeed * (0.55 + Math.random() * 0.45);
    return { x: Math.cos(angle) * mag, y: Math.sin(angle) * mag };
  };

  useAnimationFrame((time, delta) => {
    if (!animating || !visibleRef.current || reducedMotionRef.current) return;

    const { width: maxX, height: maxY } = sizeRef.current;
    const clampedDelta = Math.min(delta, 32);

    if (time - lastDirectionChangeRef.current > 1800) {
      velocityRef.current = pickVelocity(speed);
      lastDirectionChangeRef.current = time;
    }

    let nextX = x.get() + velocityRef.current.x * clampedDelta;
    let nextY = y.get() + velocityRef.current.y * clampedDelta;
    const pad = 12;

    if (
      nextX < pad ||
      nextX > maxX - pad ||
      nextY < pad ||
      nextY > maxY - pad
    ) {
      velocityRef.current = pickVelocity(speed);
      lastDirectionChangeRef.current = time;
      nextX = Math.max(pad, Math.min(maxX - pad, nextX));
      nextY = Math.max(pad, Math.min(maxY - pad, nextY));
    }

    x.set(nextX);
    y.set(nextY);
  });

  return (
    <div
      ref={containerRef}
      className={cn(
        "group relative inline-flex overflow-hidden rounded-full bg-[#161616] p-[3px]",
        containerClassName
      )}
    >
      <GradientLayer
        springX={springX}
        springY={springY}
        gradientColor={gradientColors[0]}
        opacity={0.52}
        multiplier={1}
      />
      <GradientLayer
        springX={springX}
        springY={springY}
        gradientColor={gradientColors[1] ?? gradientColors[0]}
        opacity={0.42}
        multiplier={0.75}
      />
      <GradientLayer
        springX={springX}
        springY={springY}
        gradientColor={gradientColors[2] ?? gradientColors[0]}
        opacity={0.34}
        multiplier={1.15}
      />

      {/* Tactile inline mineral grain overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `url("${INLINE_NOISE_URI}")`,
          backgroundSize: "140px 140px",
          opacity: noiseIntensity,
          mixBlendMode: "overlay",
        }}
      />

      <div className={cn("relative z-10", className)}>{children}</div>
    </div>
  );
};
