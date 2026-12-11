
"use client";

import { ArrowUpRight } from "lucide-react";
import type { NewsStory } from "@/types/news";
import { cn, formatDate } from "@/lib/utils";
import { SafeImage } from "./SafeImage";

interface NewsCardProps {
  story: NewsStory;
  isSelected: boolean;
  onSelect: () => void;
}

export function NewsCard({ story, isSelected, onSelect }: NewsCardProps) {
  return (
    <article
      className={cn(
        "newsx-card group relative overflow-hidden rounded-xl border transition-base",
        "bg-surface shadow-card hover:shadow-elevated",
        isSelected
          ? "border-brand ring-1 ring-brand/40"
          : "border-line hover:border-brand",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        aria-label={`Read the NewsX analysis for: ${story.headline}`}
        className="block w-full text-left"
      >
        <SafeImage
          src={story.image}
          alt={story.imageAlt}
          category={story.categories[0] ?? "Technology"}
          aspectClass="aspect-[16/9]"
        />

        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            {story.categories.map((c) => (
              <span
                key={c}
                className="inline-flex items-center rounded-full border border-line bg-surface-muted px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider"
                style={{ color: "rgb(var(--ink-muted))" }}
              >
                {c}
              </span>
            ))}
          </div>

          {story.corroboration ? (
            <p className="text-[11px] font-semibold text-brand">
              Also covered by {story.corroboration.publisherCount - 1} other{" "}
              {story.corroboration.publisherCount === 2 ? "publisher" : "publishers"}
            </p>
          ) : null}

          <h3
            className="font-editorial text-lg font-semibold leading-snug tracking-tightish sm:text-xl"
            style={{ color: "rgb(var(--ink))" }}
          >
            {story.teaserHeadline ?? story.headline}
          </h3>

          <p
            className="line-clamp-3 text-sm leading-relaxed"
            style={{ color: "rgb(var(--ink-muted))" }}
          >
            {story.summary}
          </p>

          <div
            className="flex items-center justify-between pt-1 text-xs"
            style={{ color: "rgb(var(--ink-muted))" }}
          >
            <span
              className="font-medium"
              style={{ color: "rgb(var(--ink))" }}
            >
              {story.source}
            </span>
            <span className="tabular-nums">
              <time dateTime={story.date}>{formatDate(story.date)}</time>
            </span>
          </div>
        </div>
      </button>

      {story.sourceUrl ? (
        <a
          href={story.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-black/35 text-white opacity-0 backdrop-blur transition-base hover:bg-black/50 group-hover:opacity-100"
          aria-label={`Open source: ${story.source}`}
        >
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      ) : null}

      {isSelected ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-brand"
        />
      ) : null}
    </article>
  );
}
