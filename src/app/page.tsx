
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Radio, Search, Sparkles } from "lucide-react";
import { Header } from "@/components/Header";
import { MotionRoll } from "@/components/MotionRoll";
import { NewsFeed } from "@/components/NewsFeed";
import { NewsXPanel } from "@/components/NewsXPanel";
import { ProfilePopover } from "@/components/ProfilePopover";
import { CategoryFilters } from "@/components/CategoryFilters";
import { SafeImage } from "@/components/SafeImage";
import { formatDate } from "@/lib/utils";
import {
  ALL_CATEGORIES,
  type CategoryFilter,
  type Interest,
  type NewsStory,
} from "@/types/news";

const INTERESTS_KEY = "newsx.interests.v1";
const TOPICS_KEY = "newsx.topics.v1";

export default function HomePage() {
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("All");
  const [stories, setStories] = useState<NewsStory[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedDimensions, setExpandedDimensions] = useState<Set<number>>(
    () => new Set([1, 2, 3]),
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [showStory, setShowStory] = useState(false);

  const [interests, setInterests] = useState<Interest[]>([]);
  const [topics, setTopics] = useState<Interest[]>([]);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] = useState<
    Array<{
      name: string;
      configured: boolean;
      count: number;
      error?: string;
    }>
  >([]);
  const [corroborationStatus, setCorroborationStatus] = useState<{
    candidates: number;
    accepted: number;
    held: number;
  } | null>(null);
  const [newStories, setNewStories] = useState(0);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [visibleStoryCount, setVisibleStoryCount] = useState(24);
  const seenIds = useRef<Set<string> | null>(null);

  const refreshNews = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/news", {
        cache: "no-store",
        signal,
      });
      if (!response.ok) {
        throw new Error(`News feed returned HTTP ${response.status}`);
      }

      const result = (await response.json()) as {
        articles: NewsStory[];
        providers: Array<{
          name: string;
          configured: boolean;
          count: number;
          error?: string;
        }>;
        corroboration: {
          candidates: number;
          accepted: number;
          held: number;
        };
        refreshedAt: string;
      };
      const incomingIds = new Set(result.articles.map((story) => story.id));
      if (seenIds.current) {
        const freshCount = [...incomingIds].filter(
          (id) => !seenIds.current?.has(id),
        ).length;
        if (freshCount > 0) setNewStories((count) => count + freshCount);
      }
      seenIds.current = new Set([
        ...(seenIds.current ?? []),
        ...incomingIds,
      ]);

      setStories(result.articles);
      setProviderStatus(result.providers);
      setCorroborationStatus(result.corroboration);
      setLastUpdated(result.refreshedAt);
      setFeedError(null);
      setSelectedId((current) =>
        current && incomingIds.has(current)
          ? current
          : (result.articles[0]?.id ?? null),
      );
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setFeedError(
        error instanceof Error ? error.message : "Unable to load news.",
      );
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refreshNews(controller.signal);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshNews();
      }
    }, 5 * 60 * 1000);
    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [refreshNews]);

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

  const filteredStories =
    activeFilter === "All"
      ? stories
      : stories.filter((story) => story.categories.includes(activeFilter));
  const preferences = [...new Set([...interests, ...topics])];
  const personalizedStories = [...filteredStories].sort((left, right) => {
    const preferenceScore = (story: NewsStory) =>
      preferences.reduce(
        (score, preference) =>
          score + (story.categories.includes(preference) ? 1 : 0),
        0,
      );
    return (
      preferenceScore(right) - preferenceScore(left) ||
      new Date(right.date).getTime() - new Date(left.date).getTime()
    );
  });
  const searchedStories = personalizedStories.filter((story) => {
    const query = searchText.trim().toLowerCase();
    return (
      !query ||
      `${story.headline} ${story.teaserHeadline ?? ""} ${story.summary} ${story.source} ${story.categories.join(" ")}`
        .toLowerCase()
        .includes(query)
    );
  });
  const featuredStory = searchedStories[0] ?? null;
  const remainingStories = featuredStory
    ? searchedStories.slice(1)
    : searchedStories;
  const latestStories = featuredStory ? remainingStories.slice(0, 3) : [];
  const feedStories = remainingStories.slice(latestStories.length);
  const visibleStories = feedStories.slice(0, visibleStoryCount);
  const selectedStory =
    searchedStories.find((story) => story.id === selectedId) ?? null;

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

      <MotionRoll stories={stories} />

      <main
        id="main"
        className="newsx-page mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        {!showStory ? (
          <>
            <div className="newsx-masthead mb-5 overflow-hidden rounded-xl border border-line">
              <div className="relative px-5 py-5 sm:px-7 sm:py-6">
                <div className="newsx-orbit newsx-orbit-one" />
                <div className="newsx-orbit newsx-orbit-two" />
                <div className="relative z-10 max-w-3xl">
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-surface/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-brand backdrop-blur">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    The signal, not the noise
                  </div>
                  <h1 className="font-editorial text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-3xl">
                    A clearer view of what&apos;s happening.
                  </h1>
                  <p
                    className="mt-2 max-w-2xl text-sm leading-5 text-muted"
                    style={{ color: "rgb(var(--ink-muted))" }}
                  >
                    AI and technology reporting from established publishers.
                    Follow the source, compare the coverage, and make up your
                    own mind.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-muted">
                    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/75 px-3 py-1.5 backdrop-blur">
                      <Radio className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                      Live publisher feeds
                    </span>
                    <span className="rounded-full border border-line bg-surface/75 px-3 py-1.5 backdrop-blur">
                      Past 7 days
                    </span>
                    <span className="rounded-full border border-line bg-surface/75 px-3 py-1.5 backdrop-blur">
                      No borrowed API keys
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <section aria-label="News feed" className="min-w-0">
              <CategoryFilters
                active={activeFilter}
                onChange={(next) => {
                  setActiveFilter(next);
                  setVisibleStoryCount(24);
                }}
                counts={{
                  All: stories.length,
                  AI: stories.filter((story) => story.categories.includes("AI")).length,
                  Technology: stories.filter((story) => story.categories.includes("Technology")).length,
                }}
              />
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span className="font-semibold uppercase tracking-[0.14em]">
                  {activeFilter === "All" ? "All categories" : activeFilter}
                </span>
                <div className="flex items-center gap-3">
                  {lastUpdated ? (
                    <time dateTime={lastUpdated}>
                      Checked {new Date(lastUpdated).toLocaleTimeString()}
                    </time>
                  ) : null}
                  <span className="tabular-nums">
                    {searchedStories.length}{" "}
                    {searchedStories.length === 1 ? "story" : "stories"}
                  </span>
                </div>
              </div>

              <label className="newsx-search mb-5 flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 shadow-card transition-base focus-within:border-brand/50 focus-within:ring-2 focus-within:ring-brand/10">
                <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <span className="sr-only">Search headlines, sources, and topics</span>
                <input
                  type="search"
                  value={searchText}
                  onChange={(event) => {
                    setSearchText(event.target.value);
                    setVisibleStoryCount(24);
                  }}
                  placeholder="Search headlines, sources, topics…"
                  className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
                />
                <kbd className="hidden rounded-md border border-line bg-surface-muted px-2 py-1 font-mono text-[10px] text-muted sm:inline">
                  LIVE
                </kbd>
              </label>

              {newStories > 0 ? (
                <div className="mb-3 flex items-center justify-between rounded-xl border border-brand/30 bg-brand-soft px-4 py-2 text-sm text-ink">
                  <span>{newStories} new {newStories === 1 ? "story" : "stories"} since the last check</span>
                  <button
                    type="button"
                    onClick={() => setNewStories(0)}
                    className="font-semibold text-brand hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
              ) : null}

              {feedError ? (
                <p role="alert" className="mb-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {feedError}
                </p>
              ) : null}

              {corroborationStatus ? (
                <p className="mb-4 text-xs leading-5 text-muted">
                  {corroborationStatus.accepted} recent stories from{" "}
                  {providerStatus.filter((provider) => provider.configured && !provider.error).length}{" "}
                  available feeds. Stories from multiple publishers are marked;
                  source agreement is not a truth verdict.
                </p>
              ) : null}

              {providerStatus.length > 0 ? (
                <details className="mb-3 rounded-xl border border-line bg-surface px-4 py-3 text-xs text-muted">
                  <summary className="cursor-pointer font-semibold text-ink">
                    News source status
                  </summary>
                  <ul className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                    {providerStatus.map((provider) => (
                      <li key={provider.name}>
                        {provider.name}:{" "}
                        {!provider.configured
                          ? "API key not configured"
                          : provider.error
                            ? provider.error
                            : `${provider.count} articles`}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}

              {isLoading ? (
                <p role="status" className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted">
                  Checking the past seven days of news across providers…
                </p>
              ) : null}

              <div className="newsx-three-column-grid">
                {!isLoading ? (
                  <>
                    {featuredStory ? (
                      <article className="newsx-featured mb-6 overflow-hidden rounded-xl border border-line shadow-card">
                        <SafeImage
                          src={featuredStory.image}
                          alt={featuredStory.imageAlt}
                          category={featuredStory.categories[0] ?? "Technology"}
                          aspectClass="h-full w-full"
                          className="newsx-featured-image"
                        />
                        <div className="newsx-featured-content relative z-10 grid min-h-[440px] gap-8 p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(16rem,0.42fr)] lg:min-h-[500px] lg:p-10">
                          <div className="newsx-featured-copy flex min-w-0 flex-col justify-end">
                            <div className="mb-4 flex flex-wrap items-center gap-2">
                              <span className="newsx-kicker rounded-full border border-brand/40 bg-brand-soft px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-brand">
                                Featured signal
                              </span>
                              {featuredStory.categories.slice(0, 2).map((category) => (
                                <span key={category} className="rounded-full border border-line px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                                  {category}
                                </span>
                              ))}
                            </div>
                            <h2 className="newsx-display max-w-3xl font-editorial text-3xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-4xl lg:text-5xl">
                              {featuredStory.teaserHeadline ?? featuredStory.headline}
                            </h2>
                            <p className="mt-4 line-clamp-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                              {featuredStory.summary}
                            </p>
                            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-muted">
                              <span className="font-semibold text-ink">{featuredStory.source}</span>
                              <span aria-hidden="true">·</span>
                              <time dateTime={featuredStory.date}>
                                {new Date(featuredStory.date).toLocaleString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                  hour: "numeric",
                                  minute: "2-digit",
                                })}
                              </time>
                              {featuredStory.corroboration &&
                              featuredStory.corroboration.providerCount > 1 ? (
                                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
                                  {featuredStory.corroboration.publisherCount} publishers
                                </span>
                              ) : null}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSelectStory(featuredStory.id)}
                              className="newsx-read-button mt-6 w-fit rounded-md border border-brand/60 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-brand transition-base hover:bg-brand hover:text-base"
                            >
                              Explore story
                            </button>
                          </div>

                          {latestStories.length > 0 ? (
                            <aside className="newsx-latest self-center rounded-xl border border-white/10 p-4 sm:p-5">
                              <div className="mb-4 flex items-center justify-between gap-3">
                                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
                                  Latest
                                </p>
                                <span className="h-px flex-1 bg-brand/25" />
                              </div>
                              <ul className="space-y-2">
                                {latestStories.map((story) => (
                                  <li key={story.id}>
                                    <button
                                      type="button"
                                      onClick={() => handleSelectStory(story.id)}
                                      className="newsx-latest-item group flex w-full items-center gap-3 rounded-lg p-2 text-left transition-base"
                                    >
                                      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-md">
                                        <SafeImage
                                          src={story.image}
                                          alt={story.imageAlt}
                                          category={story.categories[0] ?? "Technology"}
                                          aspectClass="h-full w-full"
                                          className="rounded-md"
                                        />
                                      </span>
                                      <span className="min-w-0">
                                        <span className="newsx-latest-title block line-clamp-2 text-xs font-semibold leading-5 text-ink transition-base group-hover:text-brand">
                                          {story.headline}
                                        </span>
                                        <span className="mt-1 block text-[10px] uppercase tracking-wider text-muted">
                                          {story.source}
                                        </span>
                                      </span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            </aside>
                          ) : null}
                        </div>
                      </article>
                    ) : null}
                    <NewsFeed
                      stories={visibleStories}
                      selectedId={selectedId}
                      onSelect={handleSelectStory}
                    />
                    {feedStories.length > visibleStories.length ? (
                      <div className="mt-6 flex flex-col items-center gap-2">
                        <p className="text-xs text-muted">
                          Showing {Math.min(visibleStoryCount, feedStories.length)} of{" "}
                          {feedStories.length} more stories
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleStoryCount((count) => count + 24)
                          }
                          className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-card transition-base hover:border-brand/50 hover:bg-surface-hover"
                        >
                          Load more stories
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            </section>

            <footer className="mt-10 border-t border-hairline pt-5 text-xs text-muted">
              <p>
                Cross-source coverage does not prove a claim is true and can
                include syndicated or coordinated reporting. It is not a
                substitute for a professional fact-check.
              </p>
              <p className="mt-1">
                Categories: {ALL_CATEGORIES.join(" · ")}. Choose interests in
                Profile or the topic menu to prioritise matching stories.
              </p>
            </footer>
          </>
        ) : (
          <section aria-label="Selected story and NewsX analysis">
            <button
              type="button"
              onClick={handleBackToFeed}
              className="mb-5 inline-flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition-base hover:border-brand/50 hover:bg-surface-hover"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to NewsBoxes
            </button>

            {selectedStory ? (
              <div className="mx-auto w-full max-w-6xl space-y-7">
                <article
                  aria-labelledby="selected-story-title"
                  className="newsx-detail-card relative isolate min-w-0 overflow-hidden rounded-xl border border-line shadow-card"
                >
                  <SafeImage
                    src={selectedStory.image}
                    alt={selectedStory.imageAlt}
                    category={selectedStory.categories[0] ?? "Technology"}
                    aspectClass="h-full w-full"
                    className="newsx-detail-image"
                  />
                  <div className="newsx-detail-overlay absolute inset-0 z-[1]" />
                  <div className="newsx-detail-content relative z-10 flex min-h-[430px] flex-col justify-end p-5 sm:min-h-[480px] sm:p-8 lg:min-h-[520px] lg:p-10">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                      {selectedStory.categories.map((category) => (
                        <span
                          key={category}
                          className="rounded-full border border-white/25 bg-black/20 px-3 py-1 text-xs font-medium text-white/85 backdrop-blur"
                        >
                          {category}
                        </span>
                      ))}
                    </div>

                    <h1
                      id="selected-story-title"
                      className="newsx-display max-w-4xl break-words font-editorial text-3xl font-semibold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-5xl"
                    >
                      {selectedStory.headline}
                    </h1>

                    <p className="mt-4 max-w-3xl text-base leading-7 text-white/80 sm:text-lg">
                      {selectedStory.summary}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/20 pt-4 text-sm text-white/70">
                      <p className="font-semibold text-white">
                        {selectedStory.source}
                      </p>
                      <span aria-hidden="true">·</span>
                      <time dateTime={selectedStory.date}>
                        {formatDate(selectedStory.date)}
                      </time>
                    </div>

                    {selectedStory.corroboration ? (
                      <p className="mt-3 w-fit max-w-3xl rounded-lg border border-white/15 bg-black/25 p-3 text-sm leading-6 text-white/80 backdrop-blur">
                        Similar coverage appears in{" "}
                        <strong className="text-white">
                          {selectedStory.corroboration.providerCount} feeds
                        </strong>{" "}
                        across{" "}
                        <strong className="text-white">
                          {selectedStory.corroboration.publisherCount} publisher
                          domains
                        </strong>
                        ; this is not a truth verdict.
                      </p>
                    ) : null}

                    {selectedStory.sourceUrl ? (
                      <a
                        href={selectedStory.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="newsx-read-button mt-5 w-fit rounded-md border border-brand/60 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-brand transition-base hover:bg-brand hover:text-base"
                      >
                        Read original source
                      </a>
                    ) : null}
                  </div>
                </article>

                <NewsXPanel
                  story={selectedStory}
                  expandedDimensions={expandedDimensions}
                  onToggleDimension={toggleDimension}
                />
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
