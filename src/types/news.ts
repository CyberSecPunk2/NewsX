export type Category = "AI" | "Technology" | "Science" | "Sports";

export type Interest =
  | "AI"
  | "Technology"
  | "Science"
  | "Sports"
  | "Entrepreneurship";

export const ALL_CATEGORIES: Category[] = [
  "AI",
  "Technology",
  "Science",
  "Sports",
];

export const ALL_INTERESTS: Interest[] = [
  "AI",
  "Technology",
  "Science",
  "Sports",
  "Entrepreneurship",
];

/**
 * A single analytical segment: the three required text fields plus
 * a short, bold one-line insight that anchors the dimension.
 */
export interface AnalysisSegment {
  /** Bold, memorable one-line insight. */
  insight: string;
  /** The previous state of the world. */
  before: string;
  /** What has changed with this development. */
  now: string;
  /** A concrete real-life scenario. */
  example: string;
}

export interface NewsXAnalysis {
  hitOnExisting: AnalysisSegment;
  newBreakthrough: AnalysisSegment;
  whatCanIDo: AnalysisSegment;
}

export interface NewsStory {
  id: string;
  headline: string;
  categories: Category[];
  source: string;
  /** ISO date string for the (illustrative) publication date. */
  date: string;
  summary: string;
  image: string;
  imageAlt: string;
  /** Optional link to the source. Only used when the source is verified. */
  sourceUrl?: string;
  analysis: NewsXAnalysis;
}

export type CategoryFilter = "All" | Category;