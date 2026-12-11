import { createHash } from "node:crypto";
import type {
  AnalysisSegment,
  Category,
  NewsSource,
  NewsStory,
} from "@/types/news";

type ProviderName =
  | "DataCube AI"
  | "TechCrunch"
  | "Ars Technica"
  | "BBC Technology"
  | "GNews"
  | "Currents"
  | "NewsData"
  | "NewsAPI"
  | "Mediastack";

interface ProviderResult {
  provider: ProviderName;
  articles: NewsStory[];
  error?: string;
  configured: boolean;
}

interface NormalizedArticle {
  title: string;
  description: string;
  source: string;
  url: string;
  image?: string;
  publishedAt: string;
  categories?: Category[];
}

interface NewsApiResult {
  articles: NewsStory[];
  providers: Array<{
    name: ProviderName;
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
}

const CATEGORY_RULES: Array<{ category: Category; pattern: RegExp }> = [
  {
    category: "AI",
    pattern: /\b(ai|artificial intelligence|machine learning|llm|chatgpt|openai|anthropic|generative ai|language model)\b/i,
  },
  {
    category: "Technology",
    pattern: /\b(technology|tech|software|cybersecurity|robotics|semiconductor|cloud computing|chip|smartphone|computer|developer|internet|digital|app|platform)\b/i,
  },
];
const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "for",
  "from",
  "in",
  "is",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);
const NEWS_QUERY =
  '"artificial intelligence" OR technology OR software OR cybersecurity OR robotics OR semiconductor OR smartphone';
const PROVIDER_TIMEOUT_MS = 10_000;
const WEEK_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function safeUrl(value: unknown): string | undefined {
  const candidate = text(value);
  if (!candidate) return undefined;

  try {
    const url = new URL(candidate);
    if (
      url.protocol !== "https:" ||
      url.hostname === "localhost" ||
      url.hostname.endsWith(".localhost") ||
      url.hostname.endsWith(".local") ||
      /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname)
    ) {
      return undefined;
    }
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (
        key.toLowerCase().startsWith("utm_") ||
        ["fbclid", "gclid"].includes(key.toLowerCase())
      ) {
        url.searchParams.delete(key);
      }
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

function dateOnly(value: string): string | null {
  const parsed = new Date(value);
  return value && !Number.isNaN(parsed.getTime())
    ? parsed.toISOString()
    : null;
}

function weekDateRange(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to.getTime() - WEEK_WINDOW_MS);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function distinctSummaryDetails(summary: string, title: string): string[] {
  const headline = normalizeHeadline(title);
  return summary
    .trim()
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((point) => point.trim())
    .filter((point) => {
      const normalized = normalizeHeadline(point);
      return (
        normalized.length > 0 &&
        normalized !== headline &&
        titleSimilarity(point, title) < 0.72
      );
    })
    .slice(0, 4);
}

function storyFocus(content: string): string {
  const focusRules: Array<{ pattern: RegExp; focus: string }> = [
    { pattern: /\b(under[- ]?16s?|children|child|kids?|teenagers?|minors?)\b/i, focus: "young users' access and age-assurance controls" },
    { pattern: /\b(social media|instagram|tiktok|facebook)\b/i, focus: "social-platform use and safety" },
    { pattern: /\b(ceo|chief executive|jensen huang|executive pay|salary)\b/i, focus: "executive oversight and company governance" },
    { pattern: /\b(wearables?|smart glasses)\b/i, focus: "AI-enabled wearable devices" },
    { pattern: /\b(ai agents?|agentic)\b/i, focus: "AI-agent workflows" },
    { pattern: /\b(large language model|llm|generative ai|chatgpt|openai|anthropic)\b/i, focus: "generative-AI tools and workflows" },
    { pattern: /\b(chips?|semiconductors?|gpu|nvidia)\b/i, focus: "AI-compute hardware and supply" },
    { pattern: /\b(vulnerabilit|cyber[- ]attack|breach|hack|security incident)\b/i, focus: "security exposure and incident response" },
    { pattern: /\b(benchmark|performance|accuracy|beats|outperforms?)\b/i, focus: "measured performance on real workloads" },
    { pattern: /\b(research|study|paper|trial|scientists?)\b/i, focus: "the reported research result and its reproducibility" },
    { pattern: /\b(funding|raises?|valuation|series [a-f]|investors?|acquisition|acquires|merger)\b/i, focus: "the company's product roadmap and commercial commitments" },
    { pattern: /\b(regulat|investigat|law|bill|policy|fine|court|lawsuit|alleged|ban|guidance)\b/i, focus: "regulatory obligations and the affected organizations" },
    { pattern: /\b(cloud|data cent(?:er|re)|hosting)\b/i, focus: "cloud capacity, hosting, and operating costs" },
  ];
  return (
    focusRules.find(({ pattern }) => pattern.test(content))?.focus ??
    (/\b(ai|artificial intelligence|machine learning|model)\b/i.test(content)
      ? "AI capabilities and their practical use"
      : "the technology and workflows described in the report")
  );
}

function analysisRecommendations(content: string, focus: string): {
  possibility: string;
  adaptation: string;
} {
  if (/\b(vulnerabilit|cyber[- ]attack|breach|hack|security incident)\b/.test(content)) {
    return {
      possibility:
        `For ${focus}, the immediate opportunity is to reduce exposure if your systems are in scope; the feed does not identify affected versions or confirm which deployments are vulnerable.`,
      adaptation:
        `Compare your deployed products and versions with the vendor's security advisory for ${focus}, then prioritize its stated mitigations. Do not assume the report applies to every installation.`,
    };
  }
  if (/\b(benchmark|performance|accuracy|beats|outperforms?)\b/.test(content)) {
    return {
      possibility:
        `If the reported result holds under comparable conditions, it may make new approaches to ${focus} practical. The feed alone does not establish that the result transfers to your workload.`,
      adaptation:
        `Re-run the published comparison for ${focus} on a representative workload; check the baseline, dataset, cost, latency, and independent replication before changing your stack.`,
    };
  }
  if (/\b(research|study|paper|trial|scientists?)\b/.test(content)) {
    return {
      possibility:
        `The reported result may open a new direction for ${focus}; practical use depends on the paper's methods and whether other teams can reproduce it.`,
      adaptation:
        `For ${focus}, read the original paper's dataset, limitations, and review status. Treat the result as a lead to test—not a ready-to-deploy method—until independent work supports it.`,
    };
  }
  if (/\b(funding|raises?|valuation|series [a-f]|investors?|acquisition|acquires|merger)\b/.test(content)) {
    return {
      possibility:
        `The reported financing or company change could alter ${focus}, but the feed does not establish what customers will receive or when.`,
      adaptation:
        `Before committing to ${focus}, check the company's primary announcement and reassess its roadmap, support, and commercial terms when concrete changes are published.`,
    };
  }
  if (/\b(regulat|investigat|law|bill|policy|fine|court|lawsuit|alleged|ban|guidance)\b/.test(content)) {
    return {
      possibility:
        `The reported development could change expectations around ${focus}; its reach depends on the official text and whether the action is proposed or final.`,
      adaptation:
        `For ${focus}, review the regulator's or court's notice, confirm whether it is in force and applies to your organization, and document any required response with qualified counsel.`,
    };
  }
  if (/\b(launch|launches|release|releases|announces?|product|device|available)\b/.test(content)) {
    return {
      possibility:
        `The announcement may give users a new option for ${focus}. Availability, supported regions, limits, and pricing are not established unless the source excerpt states them.`,
      adaptation:
        `If this release addresses a need in ${focus}, pilot it on a low-risk task and compare its output, access requirements, privacy terms, and cost with your current tool.`,
    };
  }
  return {
    possibility:
      `The feed does not establish a specific new capability for ${focus}, so a concrete new use cannot yet be inferred from the available reporting.`,
    adaptation:
      `For ${focus}, use the original report to identify the claimed change and its evidence; test it against a real workflow before deciding whether to adapt it.`,
  };
}

function createAnalysis(
  title: string,
  summary: string,
): NewsStory["analysis"] {
  const details = distinctSummaryDetails(summary, title);
  const content = `${title} ${summary}`.toLowerCase();
  const focus = storyFocus(content);
  const recommendations = analysisRecommendations(content, focus);
  const changePoints =
    details.length > 0
      ? details.slice(0, 3).map((point) => `Reported development: ${point}`)
      : [
          "The available feed excerpt adds no distinct detail beyond the headline, so the specific before-and-after change cannot be established.",
        ];
  return {
    hitOnExisting: {
      insight:
        "The change described in the report, using details beyond the headline where available.",
      points: changePoints,
    },
    newBreakthrough: {
      insight:
        "A cautious implication of the reported development—not a confirmed outcome.",
      points: [recommendations.possibility],
    },
    whatCanIDo: {
      insight:
        "A practical next step matched to the kind of development being reported.",
      points: [recommendations.adaptation],
    },
  };
}

function makeStory(
  article: NormalizedArticle,
  provider: ProviderName,
): NewsStory | null {
  const headline = article.title.trim();
  const sourceUrl = safeUrl(article.url);
  const publishedDate = dateOnly(article.publishedAt);
  const content = `${headline} ${article.description}`;
  const categories = [
    ...new Set([
      ...(article.categories ?? []),
      ...CATEGORY_RULES.filter(({ pattern }) => pattern.test(content)).map(
        ({ category }) => category,
      ),
    ]),
  ].sort((left, right) => (left === "AI" ? -1 : right === "AI" ? 1 : 0));
  if (!headline || !sourceUrl || !publishedDate || categories.length === 0) {
    return null;
  }

  const source = article.source.trim() || new URL(sourceUrl).hostname;
  const summary =
    article.description.trim() ||
    "The publisher feed does not include a summary for this article.";
  const image = safeUrl(article.image) ?? "";
  const teaserHeadline =
    categories.includes("AI")
      ? `AI, unpacked: ${headline}`
      : `Tech, decoded: ${headline}`;
  const id = createHash("sha256")
    .update(canonicalUrl(sourceUrl) || normalizeHeadline(headline))
    .digest("hex")
    .slice(0, 20);
  return {
    id,
    headline,
    teaserHeadline,
    categories,
    source,
    date: publishedDate,
    summary,
    image,
    imageAlt: image
      ? `Article image for: ${headline}`
      : `${categories[0]} editorial illustration for: ${headline}`,
    sourceUrl,
    sources: [{ name: source, url: sourceUrl }],
    providers: [provider],
    coverage: "single-publisher",
    analysis: createAnalysis(headline, article.description),
  };
}

function canonicalUrl(value: string): string {
  return safeUrl(value) ?? "";
}

function normalizeHeadline(value: string): string {
  return value
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word))
    .join(" ");
}

function titleSimilarity(left: string, right: string): number {
  const a = new Set(normalizeHeadline(left).split(" ").filter(Boolean));
  const b = new Set(normalizeHeadline(right).split(" ").filter(Boolean));
  if (!a.size || !b.size) return 0;
  const intersection = [...a].filter((word) => b.has(word)).length;
  return intersection / (a.size + b.size - intersection);
}

function mergeDuplicates(articles: NewsStory[]): NewsStory[] {
  const merged: NewsStory[] = [];

  for (const article of articles) {
    const match = merged.find((existing) => {
      const sameUrl = article.sourceUrl === existing.sourceUrl;
      const hoursApart = Math.abs(
        new Date(article.date).getTime() - new Date(existing.date).getTime(),
      ) / 3_600_000;
      return sameUrl || (hoursApart <= 72 && titleSimilarity(article.headline, existing.headline) >= 0.72);
    });

    if (!match) {
      merged.push(article);
      continue;
    }

    const sources = new Map<string, NewsSource>();
    for (const source of [...(match.sources ?? []), ...(article.sources ?? [])]) {
      const url = canonicalUrl(source.url);
      if (url) sources.set(new URL(url).hostname, source);
    }
    match.sources = [...sources.values()];
    match.providers = [
      ...new Set([...(match.providers ?? []), ...(article.providers ?? [])]),
    ];
    match.categories = [...new Set([...match.categories, ...article.categories])];
    match.coverage =
      match.sources.length > 1 ? "multiple-publishers" : "single-publisher";
    if (new Date(article.date).getTime() > new Date(match.date).getTime()) {
      match.date = article.date;
      match.summary = article.summary || match.summary;
      match.image = article.image || match.image;
      match.imageAlt = article.imageAlt || match.imageAlt;
      match.analysis = article.analysis;
    }
  }

  return merged.sort(
    (left, right) =>
      new Date(right.date).getTime() - new Date(left.date).getTime(),
  );
}

async function requestJson(url: string, headers?: HeadersInit): Promise<unknown> {
  const response = await fetch(url, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Provider returned HTTP ${response.status}`);
  }
  return response.json();
}

function xmlText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(parseInt(code, 16)),
    )
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    )
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function xmlRawValue(block: string, tag: string): string {
  const escapedTag = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(
    new RegExp(`<${escapedTag}\\b[^>]*>([\\s\\S]*?)<\\/${escapedTag}\\s*>`, "i"),
  );
  return match ? match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1") : "";
}

function xmlValue(block: string, tag: string): string {
  return xmlText(xmlRawValue(block, tag));
}

function xmlAttribute(block: string, tag: string, attribute: string): string {
  const escapedTag = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escapedAttribute = attribute.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(
    new RegExp(`<${escapedTag}\\b[^>]*\\b${escapedAttribute}=["']([^"']+)["'][^>]*>`, "i"),
  );
  return match ? xmlText(match[1]) : "";
}

async function fetchRss(
  feedUrl: string,
  source: string,
  categories: Category[],
): Promise<NormalizedArticle[]> {
  const response = await fetch(feedUrl, {
    cache: "no-store",
    headers: { "User-Agent": "NewsX/1.0 (public RSS news reader)" },
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Publisher RSS returned HTTP ${response.status}`);
  const xml = await response.text();
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item\s*>/gi)]
    .map(([, item]) => {
      const content = xmlRawValue(item, "content:encoded");
      const rawDescription = xmlRawValue(item, "description");
      const description = xmlText(rawDescription);
      const mediaImage =
        xmlAttribute(item, "media:content", "url") ||
        xmlAttribute(item, "media:thumbnail", "url") ||
        xmlAttribute(item, "enclosure", "url");
      const embeddedImage =
        content.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1] ??
        rawDescription.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
      return {
        title: xmlValue(item, "title"),
        description: description || xmlText(content),
        source,
        url: xmlValue(item, "link"),
        image: mediaImage || embeddedImage,
        publishedAt: xmlValue(item, "pubDate") || xmlValue(item, "dc:date"),
        categories,
      };
    })
    .filter((article) => article.title && article.url && article.publishedAt);
}

function records(value: unknown, key: string): Record<string, unknown>[] {
  if (!value || typeof value !== "object") return [];
  const result = (value as Record<string, unknown>)[key];
  return Array.isArray(result)
    ? result.filter(
        (item): item is Record<string, unknown> =>
          !!item && typeof item === "object",
      )
    : [];
}

async function runProvider(
  provider: ProviderName,
  apiKey: string | undefined,
  fetchArticles: () => Promise<NormalizedArticle[]>,
): Promise<ProviderResult> {
  if (provider !== "DataCube AI" && !apiKey) {
    return { provider, articles: [], configured: false };
  }

  try {
    const articles = await fetchArticles();
    return {
      provider,
      articles: articles
        .map((article) => makeStory(article, provider))
        .filter((story): story is NewsStory => story !== null),
      configured: true,
    };
  } catch (error) {
    return {
      provider,
      articles: [],
      configured: true,
      error: error instanceof Error ? error.message : "Request failed",
    };
  }
}

async function runRssProvider(
  provider: ProviderName,
  feedUrl: string,
  categories: Category[],
): Promise<ProviderResult> {
  try {
    const articles = await fetchRss(feedUrl, provider, categories);
    return {
      provider,
      articles: articles
        .map((article) => makeStory(article, provider))
        .filter((story): story is NewsStory => story !== null),
      configured: true,
    };
  } catch (error) {
    return {
      provider,
      articles: [],
      configured: true,
      error: error instanceof Error ? error.message : "RSS request failed",
    };
  }
}

async function fetchDataCube(): Promise<NormalizedArticle[]> {
  const weeks = await requestJson(
    "https://api-production-3ee5.up.railway.app/api/weeks",
  );
  const today = new Date().toISOString().slice(0, 10);
  const days = records(weeks, "weeks").flatMap((week) =>
    records(week, "days"),
  );
  const cutoff = new Date(Date.now() - WEEK_WINDOW_MS).toISOString().slice(0, 10);
  const periods = days
    .map((day) => text(day.id))
    .filter(
      (id) =>
        /^\d{4}-\d{2}-\d{2}$/.test(id) && id >= cutoff && id <= today,
    )
    .sort();
  if (periods.length === 0) return [];

  const feeds = await Promise.all(
    periods.map((period) =>
      requestJson(
        `https://api-production-3ee5.up.railway.app/api/tech/${period}`,
      ).then((feed) => ({ period, feed })),
    ),
  );
  return feeds.flatMap(({ period, feed }) =>
    records(feed, "en").map((item) => ({
      title:
        text(item.content).split(/(?<=[.!?])\s/)[0]?.slice(0, 180) ||
        text(item.content),
      description: text(item.content),
      source: text(item.source),
      url: text(item.sourceUrl),
      publishedAt: text(item.timestamp) || period,
    })),
  );
}

async function fetchGNews(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    q: NEWS_QUERY,
    lang: "en",
    max: "10",
    from: dates.from,
    to: dates.to,
  });
  const data = await requestJson(
    `https://gnews.io/api/v4/search?${params.toString()}`,
    { "X-Api-Key": apiKey },
  );
  return records(data, "articles").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text((item.source as Record<string, unknown> | undefined)?.name),
    url: text(item.url),
    image: text(item.image),
    publishedAt: text(item.publishedAt),
  }));
}

async function fetchCurrents(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    keywords:
      "technology,artificial intelligence,software,cybersecurity,robotics",
    language: "en",
    page_size: "20",
    start_date: dates.from,
    end_date: dates.to,
  });
  const data = await requestJson(
    `https://api.currentsapi.services/v1/search?${params.toString()}`,
    { Authorization: `Bearer ${apiKey}` },
  );
  return records(data, "news").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text(item.source),
    url: text(item.url),
    image: text(item.image),
    publishedAt: text(item.published),
  }));
}

async function fetchNewsData(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    apikey: apiKey,
    q: NEWS_QUERY,
    language: "en",
    from_date: dates.from,
    to_date: dates.to,
  });
  const data = await requestJson(
    `https://newsdata.io/api/2/news?${params.toString()}`,
  );
  return records(data, "results").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text(item.source_name) || text(item.source_id),
    url: text(item.link),
    image: text(item.image_url),
    publishedAt: text(item.pubDate),
  }));
}

async function fetchNewsApi(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    q: NEWS_QUERY,
    language: "en",
    sortBy: "publishedAt",
    pageSize: "20",
    from: dates.from,
    to: dates.to,
  });
  const data = await requestJson(
    `https://newsapi.org/v2/everything?${params.toString()}`,
    { "X-Api-Key": apiKey },
  );
  return records(data, "articles").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text((item.source as Record<string, unknown> | undefined)?.name),
    url: text(item.url),
    image: text(item.urlToImage),
    publishedAt: text(item.publishedAt),
  }));
}

async function fetchMediastack(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    access_key: apiKey,
    keywords:
      "technology,artificial intelligence,software,cybersecurity,robotics",
    categories: "technology",
    languages: "en",
    sort: "published_desc",
    limit: "20",
    date: `${dates.from},${dates.to}`,
  });
  const data = await requestJson(
    `https://api.mediastack.com/v1/news?${params.toString()}`,
  );
  return records(data, "data").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text(item.source),
    url: text(item.url),
    image: text(item.image),
    publishedAt: text(item.published_at),
  }));
}

function crossCheckStories(stories: NewsStory[]): {
  articles: NewsStory[];
  corroboration: NewsApiResult["corroboration"];
} {
  const articles = stories
    .map((story) => {
      const providerCount = story.providers?.length ?? 1;
      const publisherCount = story.sources?.length ?? 1;
      if (publisherCount > 1) {
        story.corroboration = { providerCount, publisherCount };
      } else {
        delete story.corroboration;
      }
      story.coverage =
        providerCount > 1 || publisherCount > 1
          ? "multiple-publishers"
          : "single-publisher";
      return story;
    })
    .sort(
      (left, right) =>
        new Date(right.date).getTime() - new Date(left.date).getTime(),
    );
  return {
    articles,
    corroboration: {
      candidates: stories.length,
      accepted: articles.length,
      held: 0,
    },
  };
}

export async function fetchLiveNews(): Promise<NewsApiResult> {
  const keyedProvider = (
    provider: Exclude<ProviderName, "DataCube AI">,
    apiKey: string | undefined,
    fetchArticles: (key: string) => Promise<NormalizedArticle[]>,
  ) => runProvider(provider, apiKey, () => fetchArticles(apiKey ?? ""));
  const results = await Promise.all([
    runProvider("DataCube AI", undefined, fetchDataCube),
    runRssProvider(
      "TechCrunch",
      "https://techcrunch.com/feed/",
      ["Technology"],
    ),
    runRssProvider(
      "Ars Technica",
      "https://feeds.arstechnica.com/arstechnica/index",
      [],
    ),
    runRssProvider(
      "BBC Technology",
      "https://feeds.bbci.co.uk/news/technology/rss.xml",
      ["Technology"],
    ),
    keyedProvider("GNews", process.env.GNEWS_API_KEY, fetchGNews),
    keyedProvider("Currents", process.env.CURRENTS_API_KEY, fetchCurrents),
    keyedProvider("NewsData", process.env.NEWSDATA_API_KEY, fetchNewsData),
    keyedProvider("NewsAPI", process.env.NEWSAPI_API_KEY, fetchNewsApi),
    keyedProvider("Mediastack", process.env.MEDIASTACK_API_KEY, fetchMediastack),
  ]);
  const cutoff = Date.now() - WEEK_WINDOW_MS;
  const recentArticles = mergeDuplicates(
    results
      .flatMap((result) => result.articles)
      .filter((article) => {
        const publishedAt = new Date(article.date).getTime();
        return publishedAt >= cutoff && publishedAt <= Date.now();
      }),
  );
  const checked = crossCheckStories(recentArticles);
  const providers = results.map((result) => ({
    name: result.provider,
    configured: result.configured,
    count: result.articles.length,
    ...(result.error ? { error: result.error } : {}),
  }));

  return {
    articles: checked.articles,
    providers,
    corroboration: checked.corroboration,
    refreshedAt: new Date().toISOString(),
  };
}
