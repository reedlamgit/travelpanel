import { useState } from "react";
import { removeFavorite, toggleFavorite } from "../lib/api";
import { shareTravelItem } from "../lib/publicItems";
import { buildYouTubeEmbedUrl } from "../lib/youtube";
import type { TravelItem } from "../types/api";

const NA = "NA";

type ExperienceCardProps = {
  item: TravelItem;
  categoryLabel?: string;
};

function openExternalUrl(url: string | null | undefined) {
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

export function ExperienceCard({ item, categoryLabel }: ExperienceCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFavorited, setIsFavorited] = useState(item.is_favorited ?? false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [shareStatus, setShareStatus] = useState<string>("");

  const iframeSrc = buildYouTubeEmbedUrl(item.ytlink);

  const hasRating = item.rating && item.rating !== NA;
  const hasLocation = item.location_summary && item.location_summary !== NA;
  const hasDistrict = item.district && item.district !== NA;
  const hasLocalShopName = item.local_shop_name && item.local_shop_name !== NA;
  const hasYoutubeChannel = item.youtube_channel_name && item.youtube_channel_name !== NA;
  const hasYoutubePublishDate = item.youtube_publish_date && item.youtube_publish_date !== NA;
  const displayCategoryLabel = categoryLabel ?? item.category_raw;
  const thumbnailMobileUrl = item.thumbnail_mobile_url ?? item.thumbnail_url;
  const thumbnailDesktopUrl = item.thumbnail_desktop_url ?? item.thumbnail_url;

  async function handleFavoriteClick() {
    if (favoriteLoading) return;
    setFavoriteLoading(true);
    try {
      if (isFavorited) {
        await removeFavorite(item.id);
        setIsFavorited(false);
      } else {
        await toggleFavorite(item.id);
        setIsFavorited(true);
      }
    } catch {
      // silently fail — optimistic UI would roll back here in production
    } finally {
      setFavoriteLoading(false);
    }
  }

  function handlePlayClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsPlaying(true);
  }

  function handleExternalAction(url: string | null | undefined) {
    return (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      openExternalUrl(url);
    };
  }

  async function handleShareClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setShareStatus("");

    try {
      const outcome = await shareTravelItem(item);
      if (outcome === "shared") {
        setShareStatus("Shared");
      } else if (outcome === "copied") {
        setShareStatus("Copied");
      }
    } catch {
      setShareStatus("Share unavailable");
    }
  }

  return (
    <article
      className="group relative w-full min-w-0 overflow-hidden bg-surface-container-lowest shadow-[0_8px_32px_-4px_rgba(42,52,58,0.06)] transition-all hover:shadow-[0_14px_40px_-10px_rgba(42,52,58,0.12)]"
      data-item-id={item.id}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        {!isPlaying ? (
          <>
            <img
              alt={item.name}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              src={thumbnailMobileUrl}
              srcSet={`${thumbnailMobileUrl} 640w, ${thumbnailDesktopUrl} 960w`}
              sizes="(max-width: 639px) calc(100vw - 2rem), (max-width: 1279px) 50vw, 33vw"
              loading="lazy"
              decoding="async"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20 mix-blend-multiply" />

            <div className="absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-black/45 to-transparent p-4 sm:p-5">
              <span className="max-w-[70%] rounded-full border border-white/30 bg-white/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-white backdrop-blur-md">
                {displayCategoryLabel}
              </span>
              <button
                aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 backdrop-blur-md transition-all hover:scale-105 ${
                  isFavorited
                    ? "bg-rose-500 text-white shadow-lg"
                    : "bg-white/20 text-white hover:bg-white/30"
                } ${favoriteLoading ? "opacity-50" : ""}`}
                onClick={handleFavoriteClick}
                type="button"
              >
                <span
                  className="material-symbols-outlined"
                  style={isFavorited ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  favorite
                </span>
              </button>
            </div>

            {iframeSrc && (
              <button
                className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-700/80 text-white shadow-2xl backdrop-blur-lg transition-transform hover:scale-110 hover:bg-teal-600/85"
                onClick={handlePlayClick}
                type="button"
              >
                <span className="material-symbols-outlined text-3xl">play_arrow</span>
              </button>
            )}
          </>
        ) : (
          <iframe
            className="absolute inset-0 h-full w-full border-0"
            src={iframeSrc ?? undefined}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={item.name}
          />
        )}
      </div>

      <div className="space-y-4 p-5 sm:p-6">
          <div className="flex min-w-0 items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <h3 className="line-clamp-2 text-2xl font-bold tracking-tight text-on-surface">
              {item.name}
            </h3>
            {hasDistrict ? (
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-container/45 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-primary">
                  <span className="material-symbols-outlined text-[12px]">place</span>
                  {item.district}
                </span>
              </div>
            ) : null}
            {hasLocation && (
              <div className="flex min-w-0 items-center gap-2 text-sm text-on-surface-variant">
                <span className="material-symbols-outlined shrink-0 text-[14px]">location_on</span>
                <span className="truncate">{item.location_summary}</span>
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-3">
            {hasRating ? (
              <>
                <div className="flex items-center gap-1 font-bold text-primary">
                  <span
                    className="material-symbols-outlined text-base"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    star
                  </span>
                  <span>{item.rating}</span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-outline">
                  Top Rated
                </span>
              </>
            ) : null}
            <div className="flex flex-col items-end gap-1">
              <button
                aria-label={`Share ${item.name}`}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-primary hover:text-primary"
                onClick={handleShareClick}
                type="button"
              >
                <span className="material-symbols-outlined text-[14px]">share</span>
                Share
              </button>
              {shareStatus ? (
                <span aria-live="polite" className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {shareStatus}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <p className="min-w-0 truncate text-sm font-medium text-slate-500">{item.shop_name}</p>
          {hasLocalShopName ? (
            <p className="min-w-0 truncate text-sm font-medium text-slate-400">{item.local_shop_name}</p>
          ) : null}
          <p className="line-clamp-3 leading-relaxed text-slate-600">{item.remark}</p>
        </div>

        {hasYoutubeChannel || hasYoutubePublishDate ? (
          <div className="flex flex-wrap gap-2">
            {hasYoutubeChannel ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600">
                <span className="material-symbols-outlined text-[13px]">subscriptions</span>
                {item.youtube_channel_name}
              </span>
            ) : null}
            {hasYoutubePublishDate ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600">
                <span className="material-symbols-outlined text-[13px]">calendar_month</span>
                {item.youtube_publish_date}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-2 border-t border-slate-100 pt-4">
          <p className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Source: {item.source}
          </p>
          {!hasRating ? (
            <div className="shrink-0">
              <div className="text-base font-bold text-teal-900">{item.price}</div>
            </div>
          ) : null}
        </div>

        {item.catchtable_url || item.google_map_pin_url || item.naver_map_pin_url ? (
          <div className="flex flex-wrap gap-2">
            {item.catchtable_url ? (
              <button
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-primary hover:text-primary"
                onClick={handleExternalAction(item.catchtable_url)}
                type="button"
              >
                <span className="material-symbols-outlined text-[14px]">restaurant</span>
                CatchTable
              </button>
            ) : null}
            {item.google_map_pin_url ? (
              <button
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-primary hover:text-primary"
                onClick={handleExternalAction(item.google_map_pin_url)}
                type="button"
              >
                <span className="material-symbols-outlined text-[14px]">map</span>
                Google Map
              </button>
            ) : null}
            {item.naver_map_pin_url ? (
              <button
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-primary hover:text-primary"
                onClick={handleExternalAction(item.naver_map_pin_url)}
                type="button"
              >
                <span className="material-symbols-outlined text-[14px]">explore</span>
                Naver Map
              </button>
            ) : null}
          </div>
        ) : null}

        {item.ytlink ? (
          <div className="hidden sm:block">
            <button
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-4 text-sm font-bold tracking-wide text-on-primary shadow-lg shadow-primary/20 transition-all duration-300 hover:bg-teal-600 hover:shadow-xl hover:shadow-teal-900/15"
              onClick={handleExternalAction(item.ytlink)}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">play_circle</span>
              Open Source
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
