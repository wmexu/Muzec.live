"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";

const VIEWBOX_W = 300;
const VIEWBOX_H = 74;

/**
 * Stock Aceternity @aceternity/text-hover-effect rainbow stroke reveal:
 * - Smooth 120fps cursor tracking across the ENTIRE width & height of "muzec" (all edges & sides)
 * - Uses exact SVG viewBox user-space coordinates updated via rAF (no stuck-center % bug)
 * - Keeps full-width monumental size with zero vertical void
 */
export const TextHoverEffect = ({
  text,
}: {
  text: string;
  duration?: number;
  automatic?: boolean;
}) => {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const gradMaskRef = useRef<SVGRadialGradientElement>(null);
  const [hovered, setHovered] = useState(false);

  const targetRef = useRef({ x: VIEWBOX_W / 2, y: VIEWBOX_H / 2 });
  const currentRef = useRef({ x: VIEWBOX_W / 2, y: VIEWBOX_H / 2 });
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const animate = () => {
      const t = targetRef.current;
      const c = currentRef.current;
      c.x += (t.x - c.x) * 0.22;
      c.y += (t.y - c.y) * 0.22;

      if (gradMaskRef.current) {
        gradMaskRef.current.setAttribute("cx", c.x.toFixed(2));
        gradMaskRef.current.setAttribute("cy", c.y.toFixed(2));
      }

      if (Math.abs(t.x - c.x) > 0.05 || Math.abs(t.y - c.y) > 0.05) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        rafRef.current = 0;
      }
    };

    const el = svgRef.current;
    if (!el) return;

    const handleMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      targetRef.current = { x: nx * VIEWBOX_W, y: ny * VIEWBOX_H };
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    const handleEnter = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        const x = nx * VIEWBOX_W;
        const y = ny * VIEWBOX_H;
        targetRef.current = { x, y };
        currentRef.current = { x, y };
        if (gradMaskRef.current) {
          gradMaskRef.current.setAttribute("cx", x.toFixed(2));
          gradMaskRef.current.setAttribute("cy", y.toFixed(2));
        }
      }
      setHovered(true);
    };

    const handleLeave = () => {
      setHovered(false);
    };

    el.addEventListener("mousemove", handleMove, { passive: true });
    el.addEventListener("mouseenter", handleEnter);
    el.addEventListener("mouseleave", handleLeave);

    return () => {
      el.removeEventListener("mousemove", handleMove);
      el.removeEventListener("mouseenter", handleEnter);
      el.removeEventListener("mouseleave", handleLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const gradId = `textGradient-${uid}`;
  const maskGradId = `revealMask-${uid}`;
  const maskId = `textMask-${uid}`;

  return (
    <svg
      ref={svgRef}
      width="100%"
      height="100%"
      viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
      preserveAspectRatio="xMidYMid meet"
      xmlns="http://www.w3.org/2000/svg"
      className="select-none"
      aria-label={text}
    >
      <defs>
        {/* Stock Aceternity full-spectrum rainbow gradient */}
        <linearGradient
          id={gradId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={VIEWBOX_W}
          y2="0"
        >
          <stop offset="0%" stopColor="#eab308" />
          <stop offset="25%" stopColor="#ef4444" />
          <stop offset="50%" stopColor="#3b82f6" />
          <stop offset="75%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>

        <radialGradient
          ref={gradMaskRef}
          id={maskGradId}
          gradientUnits="userSpaceOnUse"
          cx={VIEWBOX_W / 2}
          cy={VIEWBOX_H / 2}
          r="58"
        >
          <stop offset="0%" stopColor="white" />
          <stop offset="100%" stopColor="black" />
        </radialGradient>

        <mask id={maskId}>
          <rect
            x="0"
            y="0"
            width={VIEWBOX_W}
            height={VIEWBOX_H}
            fill={`url(#${maskGradId})`}
          />
        </mask>
      </defs>

      {/* Base subtle outline */}
      <text
        x="50%"
        y="53%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.4"
        className="fill-transparent stroke-neutral-800 font-sans text-[84px] font-semibold tracking-[-0.055em]"
        style={{ opacity: hovered ? 0.8 : 0.45, transition: "opacity 180ms ease" }}
      >
        {text}
      </text>

      {/* Initial draw stroke animation */}
      <motion.text
        x="50%"
        y="53%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.4"
        className="fill-transparent stroke-neutral-800 font-sans text-[84px] font-semibold tracking-[-0.055em]"
        initial={{ strokeDashoffset: 1000, strokeDasharray: 1000 }}
        whileInView={{ strokeDashoffset: 0, strokeDasharray: 1000 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 3.2, ease: "easeInOut" }}
      >
        {text}
      </motion.text>

      {/* Cursor-tracked rainbow outline across entire width & height */}
      <text
        x="50%"
        y="53%"
        textAnchor="middle"
        dominantBaseline="middle"
        stroke={`url(#${gradId})`}
        strokeWidth="0.65"
        mask={`url(#${maskId})`}
        className="fill-transparent font-sans text-[84px] font-semibold tracking-[-0.055em]"
        style={{ opacity: hovered ? 1 : 0, transition: "opacity 150ms ease" }}
      >
        {text}
      </text>
    </svg>
  );
};
