
"use client";

import { ChevronDown, ArrowRight } from "lucide-react";
import type { AnalysisSegment } from "@/types/news";
import { cn } from "@/lib/utils";
import { useId } from "react";

interface NewsXDimensionProps {
  index: number;
  title: string;
  segment: AnalysisSegment;
  isExpanded: boolean;
  onToggle: () => void;
}

export function NewsXDimension({
  index,
  title,
  segment,
  isExpanded,
  onToggle,
}: NewsXDimensionProps) {
  const bodyId = useId();

  return (
    <section
      className={cn(
        "group min-w-0 overflow-hidden rounded-2xl border bg-surface transition-base",
        isExpanded
          ? "border-brand/40 shadow-card"
          : "border-line hover:border-brand/40 hover:shadow-card",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={bodyId}
        className="flex min-h-[96px] w-full items-center justify-between gap-3 p-4 text-left transition-base hover:bg-surface-hover sm:p-5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-bold tabular-nums transition-base",
              isExpanded
                ? "border-brand bg-brand text-white"
                : "border-line bg-surface-muted text-muted group-hover:border-brand/40 group-hover:text-brand",
            )}
          >
            {String(index).padStart(2, "0")}
          </span>

          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
              NewsX Dimension
            </p>
            <h3 className="break-words text-base font-bold leading-snug tracking-tight text-ink sm:text-lg">
              {title}
            </h3>
          </div>
        </div>

        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-base",
            isExpanded
              ? "bg-brand-soft text-brand"
              : "bg-surface-muted text-muted group-hover:text-brand",
          )}
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              isExpanded && "rotate-180",
            )}
            aria-hidden="true"
          />
        </span>
      </button>

      {/* Key Insight */}
      <div className="border-t border-hairline bg-surface px-4 py-4 sm:px-5">
        <div className="min-w-0 border-l-[3px] border-brand pl-3 sm:pl-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-brand">
            Key Insight
          </p>

          <p className="break-words text-sm font-semibold leading-6 tracking-tight text-ink sm:text-base">
            {segment.insight}
          </p>
        </div>
      </div>

      {/* Expanded analysis */}
      {isExpanded && (
        <div
          id={bodyId}
          className="animate-fade-in border-t border-hairline bg-surface-muted p-4 sm:p-5"
        >
          <div className="mb-5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted">
              From Context to Impact
            </p>
          </div>

          <div className="space-y-5">
            <AnalysisStep
              number="01"
              label="Before"
              body={segment.before}
            />

            <AnalysisStep
              number="02"
              label="Now"
              body={segment.now}
              highlight
            />

            <AnalysisStep
              number="03"
              label="Example"
              body={segment.example}
              last
            />
          </div>
        </div>
      )}
    </section>
  );
}

function AnalysisStep({
  number,
  label,
  body,
  highlight = false,
  last = false,
}: {
  number: string;
  label: string;
  body: string;
  highlight?: boolean;
  last?: boolean;
}) {
  return (
    <div
      className={cn(
        "min-w-0",
        !last && "border-b border-hairline pb-5",
      )}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "text-[10px] font-bold tabular-nums",
            highlight ? "text-brand" : "text-muted",
          )}
        >
          {number}
        </span>

        <span
          className={cn(
            "text-[10px] font-bold uppercase tracking-[0.15em]",
            highlight ? "text-brand" : "text-muted",
          )}
        >
          {label}
        </span>

        {highlight && (
          <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand">
            Current State
          </span>
        )}
      </div>

      <div
        className={cn(
          "min-w-0 space-y-3 break-words text-sm leading-7 text-ink",
          highlight && "font-medium",
        )}
      >
        {body.split(/\n\n+/).map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
      </div>

      {label === "Before" && (
        <div className="mt-3 flex items-center gap-2 text-muted">
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0"
            aria-hidden="true"
          />
          <span className="text-[10px] font-medium">
            What changed next
          </span>
        </div>
      )}
    </div>
  );
}
