"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
} from "react";
import { createPortal } from "react-dom";
import {
  IconArrowNarrowLeft,
  IconArrowNarrowRight,
  IconX,
} from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import { useOutsideClick } from "@/hooks/use-outside-click";

interface CarouselProps {
  items: React.JSX.Element[];
  initialScroll?: number;
}

export type AppleCarouselCardData = {
  src: string;
  title: string;
  category: string;
  content: React.ReactNode;
};

export const CarouselContext = createContext<{
  onCardClose: (index: number) => void;
  currentIndex: number;
}>({
  onCardClose: () => {},
  currentIndex: 0,
});

/**
 * Adapted @aceternity/apple-cards-carousel:
 * - Zero borders, zero shadows, zero backdrop-blur, zero DOM prop warnings
 * - Pure #000000 / #0D0D0D / #161616 monochrome surface hierarchy
 * - GPU-only 120fps motion with clean horizontal inertial scroll
 */
export const Carousel = ({ items, initialScroll = 0 }: CarouselProps) => {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  const checkScrollability = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  useEffect(() => {
    if (carouselRef.current) {
      carouselRef.current.scrollLeft = initialScroll;
      checkScrollability();
    }
  }, [initialScroll, checkScrollability]);

  const scrollLeft = () => {
    carouselRef.current?.scrollBy({ left: -380, behavior: "smooth" });
  };

  const scrollRight = () => {
    carouselRef.current?.scrollBy({ left: 380, behavior: "smooth" });
  };

  const handleCardClose = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  return (
    <CarouselContext.Provider
      value={{ onCardClose: handleCardClose, currentIndex }}
    >
      <div className="relative w-full">
        <div
          className="no-scrollbar flex w-full overflow-x-scroll overscroll-x-auto scroll-smooth py-8 md:py-12"
          ref={carouselRef}
          onScroll={checkScrollability}
        >
          <div className="mx-auto flex max-w-7xl flex-row justify-start gap-4 px-5 md:gap-5 md:px-8">
            {items.map((item, index) => (
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(index * 0.06, 0.28),
                  ease: [0.22, 1, 0.36, 1],
                }}
                key={"carousel-card-" + index}
                className="shrink-0 rounded-3xl last:pr-6 md:last:pr-16"
              >
                {item}
              </motion.div>
            ))}
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl justify-end gap-2 px-5 md:px-8">
          <button
            type="button"
            aria-label="Scroll carousel left"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#161616] text-white transition-colors duration-150 hover:bg-[#222222] disabled:cursor-default disabled:opacity-30"
            onClick={scrollLeft}
            disabled={!canScrollLeft}
          >
            <IconArrowNarrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Scroll carousel right"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#161616] text-white transition-colors duration-150 hover:bg-[#222222] disabled:cursor-default disabled:opacity-30"
            onClick={scrollRight}
            disabled={!canScrollRight}
          >
            <IconArrowNarrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </CarouselContext.Provider>
  );
};

export const Card = ({
  card,
  index,
  layout = false,
}: {
  card: AppleCarouselCardData;
  index: number;
  layout?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { onCardClose } = useContext(CarouselContext);

  const handleClose = useCallback(() => {
    setOpen(false);
    onCardClose(index);
  }, [index, onCardClose]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, handleClose]);

  useOutsideClick(containerRef, () => {
    if (open) handleClose();
  });

  return (
    <>
      {typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <div className="fixed inset-0 z-[100] h-screen overflow-y-auto">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="fixed inset-0 h-full w-full bg-black/90"
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 20, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 12, scale: 0.98 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    ref={containerRef}
                    layoutId={layout ? `card-${card.title}` : undefined}
                    className="relative z-[110] mx-auto my-8 h-fit max-w-4xl rounded-3xl bg-[#0D0D0D] p-6 font-sans md:my-14 md:p-10"
                  >
                    <button
                      type="button"
                      aria-label="Close detail"
                      className="sticky top-4 right-0 ml-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#161616] text-white transition-colors duration-150 hover:bg-[#222222]"
                      onClick={handleClose}
                    >
                      <IconX className="h-4 w-4" />
                    </button>
                    <p className="text-sm font-medium text-[#A1A1A1] tracking-[-0.01em]">
                      {card.category}
                    </p>
                    <h3 className="mt-2 text-2xl font-semibold text-white tracking-[-0.035em] md:text-4xl">
                      {card.title}
                    </h3>
                    <div className="pt-8">{card.content}</div>
                  </motion.div>
                </div>
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null}

      <motion.button
        type="button"
        layoutId={layout ? `card-${card.title}` : undefined}
        onClick={() => setOpen(true)}
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 360, damping: 28 }}
        className="group relative z-10 flex h-[26rem] w-[17.5rem] cursor-pointer flex-col items-start justify-start overflow-hidden rounded-3xl bg-[#0D0D0D] text-left md:h-[36rem] md:w-[23rem]"
      >
        {/* Clean dark readability scrim fading smoothly into obsidian at top & bottom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-b from-black/80 via-black/10 to-black/85"
        />
        <div className="relative z-30 flex h-full w-full flex-col justify-between p-7 md:p-8">
          <div>
            <p className="text-xs font-medium text-[#A1A1A1] tracking-[-0.01em] md:text-sm">
              {card.category}
            </p>
            <p className="mt-2 max-w-[16rem] text-xl font-semibold leading-[1.12] tracking-[-0.03em] text-white [text-wrap:balance] md:text-[1.75rem]">
              {card.title}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 tracking-[-0.01em] transition-transform duration-200 group-hover:translate-x-1">
            Inspect feature
            <IconArrowNarrowRight className="h-4 w-4" />
          </span>
        </div>
        <BlurImage
          src={card.src}
          alt={card.title}
          className="absolute inset-0 z-10 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </motion.button>
    </>
  );
};

export const BlurImage = ({
  src,
  className,
  alt,
  width,
  height,
}: {
  src: string;
  className?: string;
  alt?: string;
  width?: number;
  height?: number;
}) => {
  return (
    <img
      src={src}
      width={width}
      height={height}
      alt={alt || "Muzec showcase"}
      loading="eager"
      decoding="async"
      className={cn("h-full w-full object-cover object-center", className)}
    />
  );
};
