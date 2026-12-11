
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
  { index: 1, title: "What has changed", key: "hitOnExisting" },
  { index: 2, title: "What is newly possible", key: "newBreakthrough" },
  { index: 3, title: "What they can learn or adapt", key: "whatCanIDo" },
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
            NewsX insights
          </p>
          <h2 className="mt-1 font-editorial text-xl font-medium tracking-tight text-ink sm:text-2xl">
            What this story means
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Each section offers a distinct, article-specific takeaway grounded in
            the publisher&apos;s feed. Missing evidence is called out, not invented.
          </p>
        </div>
        <span className="text-xs text-muted">3 sections</span>
      </div>

      {story.sources?.length ? (
        <div className="newsx-source-card mb-4 rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">
              {story.sources.length > 1
                ? `Reported by ${story.sources.length} publishers`
                : "Single publisher"}
            </p>
            <span className="text-xs text-muted">
              Multiple publishers do not establish factual accuracy
            </span>
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {story.sources.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-brand hover:underline"
                >
                  {source.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {story.corroboration ? (
        <div className="mb-4 rounded-xl border border-brand/30 bg-brand-soft p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
            Cross-source coverage
          </p>
          <p className="mt-1 text-sm font-semibold text-ink">
            Similar coverage was found from{" "}
            {story.corroboration.publisherCount} publisher domains.
          </p>
          <p className="mt-2 text-xs text-muted">
            This indicates additional coverage only; it is not a truth rating
            and does not rule out syndicated or coordinated reporting.
          </p>
        </div>
      ) : null}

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
