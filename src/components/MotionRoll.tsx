"use client";

import { Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { NEWS_STORIES } from "@/data/news";
import { cn } from "@/lib/utils";

/**
 * MotionRoll — continuous headline ticker.
 *
 * Renders the seven existing headlines twice inside a horizontally
 * scrolling track. The CSS animation translates the track by -50%,
 * so when the first set scrolls fully out of view the second set is
 * already in place — the loop is seamless without depending on JS
 * timing. The component reads `prefers-reduced-motion` at runtime
 * and pauses the animation accordingly; it also pauses on hover for
 * desktop users.
 */
export function MotionRoll() {
  // Read the reduced-motion preference on the client to avoid SSR
  // mismatch. While we are hydrating, default to "no preference" so
  // the animation plays on first paint.
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Two copies of the same headline list create a seamless loop.
  const tickerItems = [...NEWS_STORIES, ...NEWS_STORIES];

  return (
    <div
      role="region"
      aria-label="News headlines ticker"
      className={cn(
        "group/ticker border-b border-hairline bg-surface",
        "h-10",
      )}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center gap-3 overflow-hidden px-4 sm:px-6 lg:px-8">
        <span className="hidden shrink-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted sm:inline-flex">
          <Radio className="h-3 w-3 text-brand" aria-hidden="true" />
          Live
        </span>

        <div
          className="relative flex-1 overflow-hidden"
          // The viewport hides overflow; the inner track scrolls.
        >
          <div
            className={cn(
              "flex w-max items-center gap-10 whitespace-nowrap",
              reduceMotion
                ? ""
                : "motion-safe:animate-marquee group-hover/ticker:[animation-play-state:paused]",
            )}
            // The animation translates the track -50% (one copy width),
            // then jumps back to 0% — visually identical.
          >
            {tickerItems.map((story, idx) => (
              <span
                key={`${story.id}-${idx}`}
                className="inline-flex items-center gap-3 text-sm text-ink"
              >
                <span className="inline-block h-1 w-1 shrink-0 rounded-full bg-brand" />
                <span className="font-medium">{story.headline}</span>
              </span>
            ))}
          </div>

          {/* Edge fades for visual polish. Pointer-events: none so they
              never interfere with hover/click. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-surface to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-surface to-transparent"
          />
        </div>
      </div>
    </div>
  );
}