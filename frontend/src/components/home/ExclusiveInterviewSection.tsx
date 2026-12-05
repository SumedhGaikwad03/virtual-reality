/*
 * PURPOSE:
 * Dedicated homepage editorial section showcasing the exclusive Mahindra Lifespaces interview.
 *
 * FLOW:
 * HomePage -> ExclusiveInterviewSection -> Click-to-Load YouTube Facade (youtube-nocookie.com).
 *
 * RESPONSIBILITY:
 * Renders a split editorial card with a lazy-loaded YouTube thumbnail and custom play overlay,
 * deferring all YouTube iframe/script network requests until explicit visitor interaction.
 */

import { useCallback, useState } from "react";
import { FEATURED_INTERVIEW } from "../../config/featured-interview";
import {
  buildYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
} from "../../utils/video";

type ExclusiveInterviewSectionProps = {
  advisoryHref?: string;
};

export function ExclusiveInterviewSection({
  advisoryHref = "#contact",
}: ExclusiveInterviewSectionProps = {}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [useFallbackThumb, setUseFallbackThumb] = useState(false);
  const [hasPreconnected, setHasPreconnected] = useState(false);

  const videoId = FEATURED_INTERVIEW.videoId;

  const handleIntentPreconnect = useCallback(() => {
    if (hasPreconnected || typeof document === "undefined") {
      return;
    }
    setHasPreconnected(true);

    const existing = document.querySelector(
      'link[rel="preconnect"][href="https://www.youtube-nocookie.com"]',
    );
    if (!existing) {
      const link = document.createElement("link");
      link.rel = "preconnect";
      link.href = "https://www.youtube-nocookie.com";
      document.head.appendChild(link);
    }
  }, [hasPreconnected]);

  if (!videoId) {
    return null;
  }

  const thumbnailUrl = getYouTubeThumbnailUrl(
    videoId,
    useFallbackThumb ? "hqdefault" : "maxresdefault",
  );
  const embedUrl = buildYouTubeEmbedUrl(videoId, { autoplay: true });
  const watchOnYouTubeUrl = `https://youtu.be/${videoId}`;

  return (
    <section
      id="interview"
      className="exclusive-interview-section"
      aria-labelledby="exclusive-interview-heading"
    >
      <div className="section-header-editorial">
        <span className="section-eyebrow">{FEATURED_INTERVIEW.eyebrow}</span>
        <h2 id="exclusive-interview-heading" className="section-title">
          {FEATURED_INTERVIEW.sectionHeading}
        </h2>
      </div>

      <div className="exclusive-interview-card">
        {/* Left Column: 16:9 Privacy-Enhanced Click-to-Load Video Facade */}
        <div className="interview-media-col">
          <div className="interview-video-frame">
            {isPlaying ? (
              <iframe
                src={embedUrl}
                title={FEATURED_INTERVIEW.title}
                className="interview-video-iframe"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                className="interview-facade-btn"
                onClick={() => setIsPlaying(true)}
                onMouseEnter={handleIntentPreconnect}
                onFocus={handleIntentPreconnect}
                aria-label={`Play video: ${FEATURED_INTERVIEW.title}`}
              >
                <img
                  src={thumbnailUrl}
                  alt={FEATURED_INTERVIEW.title}
                  className="interview-thumbnail-img"
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  onError={() => {
                    if (!useFallbackThumb) {
                      setUseFallbackThumb(true);
                    }
                  }}
                />
                <span className="interview-thumbnail-scrim" aria-hidden="true" />
                <span className="interview-play-badge" aria-hidden="true">
                  <span className="interview-play-icon" />
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Editorial Context & Action */}
        <div className="interview-content-col">
          <span className="interview-partner-pill">
            {FEATURED_INTERVIEW.partnerBadge}
          </span>

          <h3 className="interview-video-title">{FEATURED_INTERVIEW.title}</h3>

          <div className="interview-description-group">
            {FEATURED_INTERVIEW.paragraphs.map((paragraph) => (
              <p key={paragraph} className="interview-description-text">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="interview-action-row">
            {isPlaying ? (
              <a
                href={watchOnYouTubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="interview-watch-cta"
              >
                Open on YouTube ↗
              </a>
            ) : (
              <button
                type="button"
                className="interview-watch-cta"
                onClick={() => setIsPlaying(true)}
                onMouseEnter={handleIntentPreconnect}
                onFocus={handleIntentPreconnect}
              >
                {FEATURED_INTERVIEW.ctaLabel}
              </button>
            )}

            <a href={advisoryHref} className="interview-advisory-link">
              Speak with Our Advisory Team →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
