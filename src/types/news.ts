export type Category =
  | "AI"
  | "Technology"
  | "Science"
  | "Sports"
  | "Entrepreneurship";

export type Interest = "AI" | "Technology";

export const ALL_CATEGORIES: Interest[] = ["AI", "Technology"];

export const ALL_INTERESTS: Interest[] = ["AI", "Technology"];

/**
 * A single analytical segment: the three required text fields plus
 * a short, bold one-line insight that anchors the dimension.
 */
export interface AnalysisSegment {
  /** Short, attributed label for the following source-grounded points. */
  insight: string;
  /** Facts from the publisher feed, or clearly labeled verification checks. */
  points?: string[];
  /** Legacy fields retained for the unused illustrative data file. */
  before?: string;
  now?: string;
  example?: string;
}

export interface NewsXAnalysis {
  hitOnExisting: AnalysisSegment;
  newBreakthrough: AnalysisSegment;
  whatCanIDo: AnalysisSegment;
}

export interface NewsStory {
  id: string;
  headline: string;
  teaserHeadline?: string;
  categories: Category[];
  source: string;
  /** ISO date string for the (illustrative) publication date. */
  date: string;
  summary: string;
  image: string;
  imageAlt: string;
  /** Optional link to the source. Only used when the source is verified. */
  sourceUrl?: string;
  sources?: NewsSource[];
  providers?: string[];
  coverage?: "single-publisher" | "multiple-publishers";
  corroboration?: {
    providerCount: number;
    publisherCount: number;
  };
  analysis: NewsXAnalysis;
}

export interface NewsSource {
  name: string;
  url: string;
}

export type CategoryFilter = "All" | Interest;