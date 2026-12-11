"use client";

import { ALL_CATEGORIES } from "@/types/news";
import type { CategoryFilter } from "@/types/news";
import { cn } from "@/lib/utils";

interface CategoryFiltersProps {
  active: CategoryFilter;
  onChange: (next: CategoryFilter) => void;
  /** Total count per category (including multi-category stories). */
  counts: Record<CategoryFilter, number>;
}

const FILTER_ORDER: CategoryFilter[] = ["All", ...ALL_CATEGORIES];

export function CategoryFilters({
  active,
  onChange,
  counts,
}: CategoryFiltersProps) {
  return (
    <nav
      aria-label="News categories"
      className="mb-4 border-b border-hairline bg-transparent"
    >
      <div className="newsx-scrollbar flex gap-2 overflow-x-auto py-3">
        {FILTER_ORDER.map((filter) => {
          const isActive = filter === active;
          return (
              <button
                key={filter}
                type="button"
                onClick={() => onChange(filter)}
                aria-pressed={isActive}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-base",
                  isActive
                    ? "border-brand bg-brand text-white shadow-sm"
                    : "border-line bg-surface text-muted hover:border-brand/50 hover:text-ink",
                )}
              >
                <span>{filter}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    isActive
                      ? "bg-white/15 text-white"
                      : "bg-surface-muted text-muted",
                  )}
                >
                  {counts[filter]}
                </span>
              </button>
            );
        })}
      </div>
    </nav>
  );
}