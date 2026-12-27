"use client";

import dynamic from "next/dynamic";
import { useMotionValue, motion, useMotionTemplate } from "motion/react";
import React, { type MouseEvent as ReactMouseEvent, useState } from "react";
import { cn } from "@/lib/utils";

// Dynamically load WebGL dot matrix only when hovered — zero initial bundle cost
const CanvasRevealEffect = dynamic(
  () =>
    import("@/components/ui/canvas-reveal-effect").then(
      (m) => m.CanvasRevealEffect
    ),
  { ssr: false }
);

/**
 * Adapted @aceternity/card-spotlight:
 * - Zero borders, zero shadows, zero neon/cyan/purple glow
 * - Pure #0D0D0D carbon surface with restrained #161616 monochrome dot-matrix spotlight
 */
export const CardSpotlight = ({
  children,
  radius = 340,
  color = "#161616",
  className,
  ...props
}: {
  radius?: number;
  color?: string;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [isHovering, setIsHovering] = useState(false);

  const maskImage = useMotionTemplate`radial-gradient(${radius}px circle at ${mouseX}px ${mouseY}px, white, transparent 78%)`;

  function handleMouseMove({
    currentTarget,
    clientX,
    clientY,
  }: ReactMouseEvent<HTMLDivElement>) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <div
      className={cn(
        "group/spotlight relative overflow-hidden rounded-3xl bg-[#0C0C0C] p-8 md:p-10",
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      {...props}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover/spotlight:opacity-100"
        style={{
          backgroundColor: color,
          maskImage,
          WebkitMaskImage: maskImage,
        }}
      >
        {isHovering ? (
          <CanvasRevealEffect
            animationSpeed={4}
            containerClassName="pointer-events-none absolute inset-0 bg-transparent"
            colors={[
              [255, 255, 255],
              [140, 140, 140],
            ]}
            opacities={[0.04, 0.06, 0.08, 0.1, 0.14, 0.18, 0.22, 0.28, 0.34, 0.44]}
            dotSize={2}
            showGradient
          />
        ) : null}
      </motion.div>
      <div className="relative z-10 flex h-full w-full flex-col justify-between">
        {children}
      </div>
    </div>
  );
};
