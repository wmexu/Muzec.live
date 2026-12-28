"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";

const VIEWBOX_W = 300;
const VIEWBOX_H = 74;

/**
 * Stock Aceternity @aceternity/text-hover-effect rainbow stroke reveal:
 * - Desktop (hover: hover, pointer: fine): unchanged — subtle dark outline at rest, 120fps cursor-tracked rainbow reveal from all sides.
 * - Mobile & Tablet (hover: none / pointer: coarse): full-word always-visible vivid rainbow outline that shifts & pulses alive when tapped or dragged!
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
  const mobileGradRef = useRef<SVGLinearGradientElement>(null);
  const [hovered, setHovered] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const targetRef = useRef({ x: VIEWBOX_W / 2, y: VIEWBOX_H / 2 });
  const currentRef = useRef({ x: VIEWBOX_W / 2, y: VIEWBOX_H / 2 });
  const rafRef = useRef<number>(0);

  // Detect strictly touch-primary phones/tablets without touching desktop mouse behavior
  useEffect(() => {
    const mq = window.matchMedia("(hover: none), (pointer: coarse)");
    const update = () => setIsTouchDevice(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  // Desktop 120fps cursor mask tracking (unchanged on PC)
  useEffect(() => {
    if (isTouchDevice) return;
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
  }, [isTouchDevice]);

  // Mobile/tablet live rainbow shimmer + interactive touch boost (pauses offscreen)
  useEffect(() => {
    if (!isTouchDevice) return;
    const el = svgRef.current;
    if (!el) return;

    let visible = true;
    let raf = 0;
    let lastTs = 0;
    let phase = 0;
    let boostVelocity = 0;
    let touchOffset = 0;
    let targetTouchOffset = 0;

    const tick = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
      lastTs = now;

      // Gentle ambient rainbow drift + fast lively wave surge when user taps/drags
      boostVelocity *= Math.exp(-dt * 2.4);
      touchOffset += (targetTouchOffset - touchOffset) * Math.min(1, dt * 10);
      phase = (phase + dt * (28 + boostVelocity * 190)) % VIEWBOX_W;

      const shift = (phase + touchOffset) % VIEWBOX_W;
      if (mobileGradRef.current) {
        mobileGradRef.current.setAttribute(
          "gradientTransform",
          `translate(${shift.toFixed(2)}, 0)`
        );
      }

      raf = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!raf && visible) {
        lastTs = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) startLoop();
        else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0.01 }
    );
    io.observe(el);

    const onPointerDown = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        targetTouchOffset = nx * VIEWBOX_W;
      }
      boostVelocity = Math.min(2.6, boostVelocity + 1.5);
      startLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons === 0 && e.pointerType !== "touch") return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        targetTouchOffset = nx * VIEWBOX_W;
        boostVelocity = Math.min(2.2, boostVelocity + 0.35);
      }
    };

    el.addEventListener("pointerdown", onPointerDown, { passive: true });
    el.addEventListener("pointermove", onPointerMove, { passive: true });
    startLoop();

    return () => {
      io.disconnect();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isTouchDevice]);

  const gradId = `textGradient-${uid}`;
  const mobileGradId = `mobileRainbowGrad-${uid}`;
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
      className="select-none touch-manipulation"
      aria-label={text}
    >
      <defs>
        {/* Stock Aceternity full-spectrum rainbow gradient (PC) */}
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

        {/* Seamless repeating rainbow gradient exclusively for mobile/tablet live flow */}
        <linearGradient
          ref={mobileGradRef}
          id={mobileGradId}
          gradientUnits="userSpaceOnUse"
          spreadMethod="repeat"
          x1="0"
          y1="0"
          x2={VIEWBOX_W}
          y2="0"
        >
          <stop offset="0%" stopColor="#eab308" />
          <stop offset="20%" stopColor="#ef4444" />
          <stop offset="40%" stopColor="#8b5cf6" />
          <stop offset="60%" stopColor="#3b82f6" />
          <stop offset="80%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#eab308" />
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

      {isTouchDevice ? (
        /* Mobile & tablet: always-visible full-width animated rainbow outline that reacts vividly to tap/touch */
        <text
          x="50%"
          y="53%"
          textAnchor="middle"
          dominantBaseline="middle"
          stroke={`url(#${mobileGradId})`}
          strokeWidth="0.9"
          className="fill-transparent font-sans text-[84px] font-semibold tracking-[-0.055em]"
        >
          {text}
        </text>
      ) : (
        /* Desktop PC: 100% unchanged subtle outline + cursor-tracked rainbow mask */
        <>
          <text
            x="50%"
            y="53%"
            textAnchor="middle"
            dominantBaseline="middle"
            strokeWidth="0.4"
            className="fill-transparent stroke-neutral-800 font-sans text-[84px] font-semibold tracking-[-0.055em]"
            style={{
              opacity: hovered ? 0.8 : 0.45,
              transition: "opacity 180ms ease",
            }}
          >
            {text}
          </text>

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

          <text
            x="50%"
            y="53%"
            textAnchor="middle"
            dominantBaseline="middle"
            stroke={`url(#${gradId})`}
            strokeWidth="0.65"
            mask={`url(#${maskId})`}
            className="fill-transparent font-sans text-[84px] font-semibold tracking-[-0.055em]"
            style={{
              opacity: hovered ? 1 : 0,
              transition: "opacity 150ms ease",
            }}
          >
            {text}
          </text>
        </>
      )}
    </svg>
  );
};
