
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/Header";
import { MotionRoll } from "@/components/MotionRoll";
import { NewsFeed } from "@/components/NewsFeed";
import { NewsXPanel } from "@/components/NewsXPanel";
import { ProfilePopover } from "@/components/ProfilePopover";
import { DEFAULT_STORY_ID, NEWS_STORIES } from "@/data/news";
import {
  ALL_CATEGORIES,
  type CategoryFilter,
  type Interest,
} from "@/types/news";

const INTERESTS_KEY = "newsx.interests.v1";
const TOPICS_KEY = "newsx.topics.v1";

export default function HomePage() {
  const [activeFilter] = useState<CategoryFilter>("All");
  const [selectedId, setSelectedId] = useState<string | null>(DEFAULT_STORY_ID);
  const [expandedDimensions, setExpandedDimensions] = useState<Set<number>>(
    () => new Set([1, 2, 3]),
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [showStory, setShowStory] = useState(false);

  const [interests, setInterests] = useState<Interest[]>([]);
  const [topics, setTopics] = useState<Interest[]>([]);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    try {
      const rawInterests = window.localStorage.getItem(INTERESTS_KEY);
      if (rawInterests) {
        const parsed = JSON.parse(rawInterests);
        if (
          Array.isArray(parsed) &&
          parsed.every((x): x is Interest => typeof x === "string")
        ) {
          setInterests(parsed);
        }
      }

      const rawTopics = window.localStorage.getItem(TOPICS_KEY);
      if (rawTopics) {
        const parsed = JSON.parse(rawTopics);
        if (
          Array.isArray(parsed) &&
          parsed.every((x): x is Interest => typeof x === "string")
        ) {
          setTopics(parsed);
        }
      }
    } catch {
      // localStorage may be disabled; in-memory state still works.
    }

    setHasHydrated(true);
  }, []);

  const filteredStories = useMemo(() => {
    if (activeFilter === "All") return NEWS_STORIES;
    return NEWS_STORIES.filter((story) =>
      story.categories.includes(activeFilter),
    );
  }, [activeFilter]);

  const selectedStory = useMemo(
    () => filteredStories.find((story) => story.id === selectedId) ?? null,
    [filteredStories, selectedId],
  );

  const toggleDimension = useCallback((index: number) => {
    setExpandedDimensions((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  const handleSelectStory = useCallback((id: string) => {
    setSelectedId(id);
    setExpandedDimensions(new Set([1, 2, 3]));
    setShowStory(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleSaveInterests = useCallback((next: Interest[]) => {
    setInterests(next);
  }, []);

  const handleTopicsChange = useCallback((next: Interest[]) => {
    setTopics(next);
    try {
      window.localStorage.setItem(TOPICS_KEY, JSON.stringify(next));
    } catch {
      // Ignore unavailable localStorage.
    }
  }, []);

  const handleBackToFeed = useCallback(() => {
    setShowStory(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <>
      <Header
        onOpenProfile={() => setProfileOpen(true)}
        selectedInterestCount={hasHydrated ? interests.length : 0}
        selectedTopics={topics}
        onTopicsChange={handleTopicsChange}
      />

      <MotionRoll />

      <main
        id="main"
        className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8"
      >
        {!showStory ? (
          <>
            <div className="mb-5">
              <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                Understand what changed.
                <span className="text-brand">
                  {" "}
                  Discover what becomes possible.
                </span>
              </h1>
              <p className="mt-1 text-sm text-muted">
                Seven stories, each unpacked in three dimensions.
              </p>
            </div>

            <section aria-label="News feed" className="min-w-0">
              <div className="mb-3 flex items-center justify-between text-xs text-muted">
                <span className="font-semibold uppercase tracking-[0.14em]">
                  News
                </span>
                <span className="tabular-nums">
                  {filteredStories.length}{" "}
                  {filteredStories.length === 1 ? "story" : "stories"}
                </span>
              </div>

              <div className="newsx-three-column-grid">
                <NewsFeed
                  stories={filteredStories}
                  selectedId={selectedId}
                  onSelect={handleSelectStory}
                />
              </div>
            </section>

            <footer className="mt-10 border-t border-hairline pt-5 text-xs text-muted">
              <p>
                NewsX prototype · Illustrative sample stories. Source
                attribution is representative only; only the Anthropic
                announcement link refers to a real, verified source.
              </p>
              <p className="mt-1">
                Categories: {ALL_CATEGORIES.join(" · ")}
              </p>
            </footer>
          </>
        ) : (
          <section aria-label="Selected story and NewsX analysis">
            <button
              type="button"
              onClick={handleBackToFeed}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition-base hover:bg-surface-hover"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to NewsBoxes
            </button>

            {selectedStory ? (
              <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <article className="min-w-0 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-7">
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    {selectedStory.categories.map((category) => (
                      <span
                        key={category}
                        className="rounded-full border border-line bg-surface-muted px-3 py-1 text-xs font-medium text-muted"
                      >
                        {category}
                      </span>
                    ))}
                  </div>

                  <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">
                    {selectedStory.headline}
                  </h1>

                  <p className="mt-4 text-base leading-relaxed text-muted">
                    {selectedStory.summary}
                  </p>

                  <div className="mt-6 border-t border-hairline pt-4 text-sm text-muted">
                    <p className="font-semibold text-ink">
                      {selectedStory.source}
                    </p>
                    <time dateTime={selectedStory.date}>
                      {selectedStory.date}
                    </time>
                  </div>

                  {selectedStory.sourceUrl ? (
                    <a
                      href={selectedStory.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline"
                    >
                      Read original source
                    </a>
                  ) : null}
                </article>

                <div className="min-w-0">
                  <NewsXPanel
                    story={selectedStory}
                    expandedDimensions={expandedDimensions}
                    onToggleDimension={toggleDimension}
                  />
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">
                No story selected. Return to the NewsBoxes grid.
              </p>
            )}
          </section>
        )}
      </main>

      <ProfilePopover
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        selected={interests}
        onSave={handleSaveInterests}
      />
    </>
  );
}
