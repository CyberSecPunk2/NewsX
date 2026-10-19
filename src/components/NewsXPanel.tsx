
"use client";

import type { NewsStory } from "@/types/news";
import { NewsXDimension } from "./NewsXDimension";

interface NewsXPanelProps {
  story: NewsStory | null;
  expandedDimensions: Set<number>;
  onToggleDimension: (index: number) => void;
}

const DIMENSIONS: Array<{
  index: number;
  title: string;
  key: keyof NewsStory["analysis"];
}> = [
  { index: 1, title: "Hit on Existing Stuff", key: "hitOnExisting" },
  { index: 2, title: "New Breakthrough", key: "newBreakthrough" },
  { index: 3, title: "What Can I Do?", key: "whatCanIDo" },
];

export function NewsXPanel({
  story,
  expandedDimensions,
  onToggleDimension,
}: NewsXPanelProps) {
  if (!story) {
    return (
      <aside
        aria-label="NewsX analysis"
        className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center"
      >
        <p className="text-sm text-muted">
          Select a story to see its NewsX breakdown.
        </p>
      </aside>
    );
  }

  return (
    <aside
      aria-label={`NewsX dimensions for: ${story.headline}`}
      className="min-w-0"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">
            NewsX Analysis
          </p>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-ink sm:text-xl">
            Three dimensions
          </h2>
        </div>
        <span className="text-xs text-muted">01 — 03</span>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DIMENSIONS.map(({ index, title, key }) => (
          <NewsXDimension
            key={index}
            index={index}
            title={title}
            segment={story.analysis[key]}
            isExpanded={expandedDimensions.has(index)}
            onToggle={() => onToggleDimension(index)}
          />
        ))}
      </div>
    </aside>
  );
}
