/*
 * PURPOSE:
 * Optional Project Video section component for the public Project page.
 *
 * FLOW:
 * Public Project Media Narrative: ProjectPage -> ProjectVideoSection.
 *
 * RESPONSIBILITY:
 * Normalizes YouTube, Vimeo, and direct video file URLs into a responsive 16:9 lazy-loaded player embed.
 * Omitted gracefully if no project video exists.
 */

import type { Media } from "../../types/project";
import { buildYouTubeEmbedUrl, extractYouTubeVideoId } from "../../utils/video";

type ProjectVideoSectionProps = {
  media: Media[];
};

type VideoEmbedConfig = {
  kind: "iframe" | "native";
  embedUrl: string;
};

function extractVimeoVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (hostname === "vimeo.com" || hostname === "player.vimeo.com") {
      const match = parsed.pathname.match(/\/(?:video\/)?([0-9]+)/);
      if (match?.[1]) {
        return match[1];
      }
    }
  } catch {
    const match = rawUrl.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)([0-9]+)/);
    if (match?.[1]) {
      return match[1];
    }
  }
  return null;
}

// Converts YouTube, Vimeo, and direct video URLs into normalized embed configurations
function getEmbedConfig(rawUrl: string): VideoEmbedConfig {
  const url = rawUrl.trim();

  // 1. YouTube video (normalized to privacy-enhanced youtube-nocookie embed)
  const ytId = extractYouTubeVideoId(url);
  if (ytId) {
    return {
      kind: "iframe",
      embedUrl: buildYouTubeEmbedUrl(ytId),
    };
  }

  // 2. Vimeo video
  const vimeoId = extractVimeoVideoId(url);
  if (vimeoId) {
    return {
      kind: "iframe",
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
    };
  }

  // 3. Native MP4 / WebM video file
  return {
    kind: "native",
    embedUrl: url,
  };
}

export function ProjectVideoSection({ media }: ProjectVideoSectionProps) {
  // Find project video asset: category === "PROJECT_VIDEO" or type === "VIDEO"
  const videoMedia =
    media.find((item) => item.category === "PROJECT_VIDEO") ??
    media.find((item) => item.type === "VIDEO");

  if (!videoMedia || !videoMedia.url) {
    return null;
  }

  const embedConfig = getEmbedConfig(videoMedia.url);

  return (
    <section className="project-video-section" aria-labelledby="project-video-heading">
      <div className="project-video-container">
        <span className="section-eyebrow">CINEMATIC TOUR</span>
        <h2 id="project-video-heading" className="project-video-title">
          {videoMedia.altText ?? "Project Showcase Video"}
        </h2>

        <div className="project-video-embed-wrapper">
          {embedConfig.kind === "iframe" ? (
            <iframe
              src={embedConfig.embedUrl}
              title={videoMedia.altText ?? "Project video tour"}
              className="project-video-iframe"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <video
              controls
              src={embedConfig.embedUrl}
              preload="metadata"
              className="project-video-native"
              aria-label={videoMedia.altText ?? "Project video tour"}
            />
          )}
        </div>
      </div>
    </section>
  );
}
