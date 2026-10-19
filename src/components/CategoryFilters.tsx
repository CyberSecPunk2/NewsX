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
      className="border-b border-ink-100 bg-paper-50"
    >
      <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
        {FILTER_ORDER.map((filter) => {
          const isActive = filter === active;
          return (
              <button
                key={filter}
                type="button"
                onClick={() => onChange(filter)}
                aria-pressed={isActive}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-base",
                  isActive
                    ? "border-accent-500 bg-accent-500 text-white shadow-sm"
                    : "border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:text-ink-900",
                )}
              >
                <span>{filter}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    isActive
                      ? "bg-white/15 text-white"
                      : "bg-ink-50 text-ink-500",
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