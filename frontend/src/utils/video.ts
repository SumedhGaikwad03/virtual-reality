/*
 * PURPOSE:
 * Shared YouTube URL parsing, privacy-enhanced embed URL construction, and thumbnail helpers.
 *
 * FLOW:
 * ProjectVideoSection / ExclusiveInterviewSection -> video.ts -> youtube-nocookie.com / i.ytimg.com.
 *
 * RESPONSIBILITY:
 * Centralizes YouTube video ID validation and URL normalization so video sections
 * share one consistent, privacy-enhanced implementation without duplicating regex logic.
 */

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function isValidYouTubeVideoId(videoId: string): boolean {
  return YOUTUBE_ID_REGEX.test(videoId.trim());
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");

    // 1. youtu.be shortlinks: https://youtu.be/VIDEO_ID
    if (hostname === "youtu.be") {
      const id = parsed.pathname.slice(1).split("/")[0]?.split("?")[0];
      if (id && YOUTUBE_ID_REGEX.test(id)) {
        return id;
      }
    }

    // 2. youtube.com & youtube-nocookie.com (including m.youtube.com, etc.)
    if (
      hostname === "youtube.com" ||
      hostname.endsWith(".youtube.com") ||
      hostname === "youtube-nocookie.com" ||
      hostname.endsWith(".youtube-nocookie.com")
    ) {
      if (parsed.pathname === "/watch") {
        const v = parsed.searchParams.get("v");
        if (v && YOUTUBE_ID_REGEX.test(v)) {
          return v;
        }
      }

      const pathSegments = parsed.pathname.split("/").filter(Boolean);
      if (
        pathSegments.length >= 2 &&
        ["embed", "shorts", "live", "v"].includes(pathSegments[0])
      ) {
        const id = pathSegments[1];
        if (id && YOUTUBE_ID_REGEX.test(id)) {
          return id;
        }
      }
    }
  } catch {
    const regexFallback =
      /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/|youtube-nocookie\.com\/embed\/)([a-zA-Z0-9_-]{11})/;
    const match = rawUrl.match(regexFallback);
    if (match?.[1] && YOUTUBE_ID_REGEX.test(match[1])) {
      return match[1];
    }
  }

  return null;
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  options?: { autoplay?: boolean },
): string {
  const params = new URLSearchParams({ rel: "0" });
  if (options?.autoplay) {
    params.set("autoplay", "1");
  }
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function getYouTubeThumbnailUrl(
  videoId: string,
  quality: "maxresdefault" | "hqdefault" = "maxresdefault",
): string {
  return `https://i.ytimg.com/vi/${videoId}/${quality}.jpg`;
}
