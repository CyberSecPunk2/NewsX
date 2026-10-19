"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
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
      {errored ? (
        <Fallback alt={alt} />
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

function Fallback({ alt }: { alt: string }) {
  return (
    <div
      role="img"
      aria-label={alt}
      className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface-muted to-line px-6 text-center"
    >
      <div className="max-w-xs">
        <div className="mx-auto mb-2 h-6 w-6 rounded-full border border-line" />
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
          Image unavailable
        </p>
        <p className="mt-1 text-[10px] leading-snug text-muted">{alt}</p>
      </div>
    </div>
  );
}