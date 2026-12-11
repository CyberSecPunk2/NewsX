"use client";

import { useEffect, useState } from "react";
import { Clock, User } from "lucide-react";
import { cn, formatClock } from "@/lib/utils";
import type { Interest } from "@/types/news";
import { ThemeToggle } from "./ThemeToggle";
import { TopicSelector } from "./TopicSelector";

interface HeaderProps {
  onOpenProfile: () => void;
  selectedInterestCount: number;
  /** Locally stored topic preferences used to prioritise the feed. */
  selectedTopics: Interest[];
  onTopicsChange: (next: Interest[]) => void;
}

export function Header({
  onOpenProfile,
  selectedInterestCount,
  selectedTopics,
  onTopicsChange,
}: HeaderProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    // Set the initial time on the client to avoid hydration mismatches.
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header
      className={cn(
        "newsx-header sticky top-0 z-30 border-b border-hairline bg-surface/85 backdrop-blur supports-[backdrop-filter]:bg-surface/70",
      )}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        {/* Wordmark — styled text only, no SVG asset. */}
        <a
          href="/"
          className="group flex items-center gap-2 text-ink transition-base focus-visible:outline-none"
          aria-label="NewsX home"
        >
          <span className="inline-flex items-center gap-2 text-lg font-bold tracking-[0.12em] sm:text-xl">
            <span className="h-2 w-2 rounded-full bg-brand shadow-[0_0_12px_rgb(var(--brand)/0.85)]" />
            <span>
              NEWS<span className="text-brand">X</span>
            </span>
          </span>
          <span className="hidden border-l border-line pl-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted lg:inline">
            Signal intelligence
          </span>
        </a>

        {/* Topic preferences are available in the header. */}
        <div className="hidden md:block">
          <TopicSelector selected={selectedTopics} onChange={onTopicsChange} />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <ClockDisplay now={now} />
          <ThemeToggle />

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={`Open profile and interests${
              selectedInterestCount
                ? `, ${selectedInterestCount} selected`
                : ""
            }`}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-medium text-ink transition-base",
              "hover:bg-surface-hover",
            )}
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Profile</span>
          </button>

          {/* Topic selector also surfaced on small screens so it's always reachable. */}
          <div className="md:hidden">
            <TopicSelector selected={selectedTopics} onChange={onTopicsChange} />
          </div>
        </div>
      </div>
    </header>
  );
}

function ClockDisplay({ now }: { now: Date | null }) {
  return (
    <div
      className={cn(
        "hidden items-center gap-2 rounded-full border border-hairline bg-surface px-3 py-1.5 font-mono text-xs text-muted sm:inline-flex",
      )}
      aria-live="polite"
      aria-label={now ? `Current local time ${formatClock(now)}` : "Current local time"}
      suppressHydrationWarning
    >
      <Clock className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
      <span className="tabular-nums">{now ? formatClock(now) : "—"}</span>
    </div>
  );
}