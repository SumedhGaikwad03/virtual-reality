/*
 * PURPOSE:
 * Configuration for the featured homepage industry interview video.
 *
 * FLOW:
 * ExclusiveInterviewSection -> FEATURED_INTERVIEW -> video.ts.
 *
 * RESPONSIBILITY:
 * Centralizes the YouTube video ID and editorial metadata for the Mahindra Lifespaces
 * founder interview, allowing environment-level override without code changes.
 */

import { extractYouTubeVideoId, isValidYouTubeVideoId } from "../utils/video";

const DEFAULT_INTERVIEW_VIDEO_ID = "yyrODW8KsT0";

function resolveInterviewVideoId(): string | null {
  const envUrlOrId = import.meta.env.VITE_INTERVIEW_YOUTUBE_ID?.trim();
  if (envUrlOrId) {
    if (isValidYouTubeVideoId(envUrlOrId)) {
      return envUrlOrId;
    }
    const extracted = extractYouTubeVideoId(envUrlOrId);
    if (extracted) {
      return extracted;
    }
  }

  return isValidYouTubeVideoId(DEFAULT_INTERVIEW_VIDEO_ID)
    ? DEFAULT_INTERVIEW_VIDEO_ID
    : null;
}

export const FEATURED_INTERVIEW = {
  videoId: resolveInterviewVideoId(),
  eyebrow: "INDUSTRY CONVERSATION",
  sectionHeading: "Exclusive Interview with Mahindra Lifespaces",
  partnerBadge: "Mahindra Lifespaces × Virtual Reality",
  title:
    "Exclusive Interview with Mahindra Lifespaces | A Conversation with the Founder of Virtual Reality",
  paragraphs: [
    "Check out this exclusive interview featuring Mahindra Lifespaces and the Founder of Virtual Reality. Discover insightful perspectives, industry experiences, real estate trends, and a conversation about the evolving landscape of the real estate industry.",
    "Watch the full interview to gain valuable insights from the people shaping the real estate space.",
  ],
  ctaLabel: "Watch Full Interview",
} as const;

export function isFeaturedInterviewDeveloper(
  slug?: string | null,
  name?: string | null,
): boolean {
  const normalizedSlug = slug?.trim().toLowerCase() ?? "";
  const normalizedName = name?.trim().toLowerCase() ?? "";
  return normalizedSlug.includes("mahindra") || normalizedName.includes("mahindra");
}
