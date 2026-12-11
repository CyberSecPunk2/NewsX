"use client";

import { useState } from "react";
import {
  BrainCircuit,
  Cpu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/news";

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  category?: Category;
  /** Optional aspect-ratio class (e.g. "aspect-[16/10]"). */
  aspectClass?: string;
}

/**
 * An <img> wrapper that:
 *  - prevents layout shift with a fixed aspect ratio
 *  - swaps in a graceful fallback if the asset is missing or invalid
 *  - never silently substitutes an unrelated image
 */
export function SafeImage({
  src,
  alt,
  className,
  category = "Technology",
  aspectClass = "aspect-[16/10]",
}: SafeImageProps) {
  const [errored, setErrored] = useState(false);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-surface-muted",
        aspectClass,
        className,
      )}
    >
      {errored || !src ? (
        <Fallback category={category} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setErrored(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}

function Fallback({ category }: { category: Category }) {
  const Icon = category === "AI" ? BrainCircuit : Cpu;

  return (
    <div
      role="img"
      aria-label={`${category} editorial illustration`}
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-brand-soft via-surface-muted to-line"
    >
      <div className="absolute -right-5 -top-8 h-36 w-36 rounded-full border border-brand/15" />
      <div className="absolute -bottom-16 -left-7 h-40 w-40 rounded-full border border-brand/15" />
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-brand/20 bg-surface/75 text-brand shadow-card">
        <Icon className="h-8 w-8" aria-hidden="true" />
      </div>
    </div>
  );
}