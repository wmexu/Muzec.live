"use client";

import React, { useId, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";

/**
 * Adapted @aceternity/text-hover-effect:
 * - Straight Geist / Inter grotesque font with tight negative tracking (no +inline spacing)
 * - Monochrome Platinum -> Warm Mineral Amber (#E5A96D) reveal gradient (ZERO neon rainbow)
 * - 120fps zero-re-render pointer tracking via MotionValue + cached SVG rect
 */
export const TextHoverEffect = ({
  text,
  duration = 0.25,
}: {
  text: string;
  duration?: number;
  automatic?: boolean;
}) => {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const [hovered, setHovered] = useState(false);

  const rawCx = useMotionValue(50);
  const rawCy = useMotionValue(50);
  const springCx = useSpring(rawCx, { stiffness: 320, damping: 34 });
  const springCy = useSpring(rawCy, { stiffness: 320, damping: 34 });
  const cxPct = useTransform(springCx, (v) => `${v}%`);
  const cyPct = useTransform(springCy, (v) => `${v}%`);

  const handleMouseEnter = () => {
    if (svgRef.current) {
      rectRef.current = svgRef.current.getBoundingClientRect();
    }
    setHovered(true);
  };

  const handleMouseLeave = () => {
    rectRef.current = null;
    setHovered(false);
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect =
      rectRef.current ?? svgRef.current?.getBoundingClientRect() ?? null;
    if (!rect || rect.width === 0 || rect.height === 0) return;
    rawCx.set(((e.clientX - rect.left) / rect.width) * 100);
    rawCy.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  const gradId = `muzecTextGrad-${uid}`;
  const maskGradId = `muzecRevealMask-${uid}`;
  const maskId = `muzecTextMask-${uid}`;

  return (
    <svg
      ref={svgRef}
      width="100%"
      height="100%"
      viewBox="0 0 360 112"
      xmlns="http://www.w3.org/2000/svg"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      className="select-none"
      aria-label={text}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#D4D4D4" />
          <stop offset="72%" stopColor="#E5A96D" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>

        <motion.radialGradient
          id={maskGradId}
          gradientUnits="userSpaceOnUse"
          r="28%"
          cx={cxPct}
          cy={cyPct}
          transition={{ duration, ease: "easeOut" }}
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#000000" />
        </motion.radialGradient>

        <mask id={maskId}>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill={`url(#${maskGradId})`}
          />
        </mask>
      </defs>

      {/* Base subtle carbon hairline */}
      <text
        x="50%"
        y="54%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.45"
        className="fill-transparent stroke-[#1D1D1D] font-sans text-[88px] font-semibold tracking-[-0.055em]"
        style={{ opacity: hovered ? 0.9 : 0.45, transition: "opacity 220ms ease" }}
      >
        {text}
      </text>

      {/* Initial architectural stroke draw */}
      <motion.text
        x="50%"
        y="54%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.45"
        className="fill-transparent stroke-[#262626] font-sans text-[88px] font-semibold tracking-[-0.055em]"
        initial={{ strokeDashoffset: 900, strokeDasharray: 900 }}
        whileInView={{ strokeDashoffset: 0, strokeDasharray: 900 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
      >
        {text}
      </motion.text>

      {/* Cursor-masked monochrome platinum / warm amber reveal */}
      <text
        x="50%"
        y="54%"
        textAnchor="middle"
        dominantBaseline="middle"
        stroke={`url(#${gradId})`}
        strokeWidth="0.65"
        mask={`url(#${maskId})`}
        className="fill-transparent font-sans text-[88px] font-semibold tracking-[-0.055em]"
        style={{ opacity: hovered ? 1 : 0, transition: "opacity 180ms ease" }}
      >
        {text}
      </text>
    </svg>
  );
};
