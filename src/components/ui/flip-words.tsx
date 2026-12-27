"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Adapted @aceternity/flip-words:
 * - Pure GPU transform (translateY + opacity) — ZERO blur filter for crisp 120fps typography
 * - Proper timeout cleanup (React 19 StrictMode safe)
 * - Tight grotesque negative tracking, zero horizontal shift
 */
export const FlipWords = ({
  words,
  duration = 2800,
  className,
}: {
  words: string[];
  duration?: number;
  className?: string;
}) => {
  const [index, setIndex] = useState(0);
  const currentWord = words[index] ?? words[0];

  const advance = useCallback(() => {
    setIndex((prev) => (prev + 1) % words.length);
  }, [words.length]);

  useEffect(() => {
    const timer = window.setTimeout(advance, duration);
    return () => window.clearTimeout(timer);
  }, [index, duration, advance]);

  return (
    <span className="relative inline-grid overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={currentWord}
          initial={{ opacity: 0, y: "42%" }}
          animate={{ opacity: 1, y: "0%" }}
          exit={{ opacity: 0, y: "-42%" }}
          transition={{
            type: "spring",
            stiffness: 340,
            damping: 32,
            mass: 0.75,
          }}
          className={cn(
            "col-start-1 row-start-1 inline-block text-left text-white will-change-transform",
            className
          )}
        >
          {currentWord}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};
