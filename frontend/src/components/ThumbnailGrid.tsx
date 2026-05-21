import { useState } from "react";

import { buildYouTubeEmbedUrl } from "../lib/youtube";
import type { TravelItem } from "../types/api";

type ThumbnailGridProps = {
  items: TravelItem[];
  categoryMap: Map<string, string>;
};

export function ThumbnailGrid({ items, categoryMap }: ThumbnailGridProps) {
  return (
    <section className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <ThumbnailTile
          key={item.id}
          item={item}
          categoryLabel={categoryMap.get(item.category_normalized) ?? item.category_raw}
        />
      ))}
    </section>
  );
}

function ThumbnailTile({ item, categoryLabel }: { item: TravelItem; categoryLabel: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const thumbnailMobileUrl = item.thumbnail_mobile_url ?? item.thumbnail_url;
  const thumbnailDesktopUrl = item.thumbnail_desktop_url ?? item.thumbnail_url;
  const embedUrl = buildYouTubeEmbedUrl(item.ytlink);

  function handleMobilePlay() {
    if (!embedUrl) return;
    setIsPlaying(true);
  }

  function handleDesktopOpen() {
    if (!item.ytlink) return;
    window.open(item.ytlink, "_blank", "noopener,noreferrer");
  }

  return (
    <article
      className="group relative isolate aspect-[4/5] w-full overflow-hidden rounded-2xl bg-surface-container-low transition-all duration-300 hover:scale-105 hover:shadow-xl"
      data-item-id={item.id}
    >
      {isPlaying ? (
        <iframe
          className="absolute inset-0 h-full w-full border-0"
          src={embedUrl ?? undefined}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title={item.name}
        />
      ) : (
        <>
          <button
            className="absolute inset-0 block w-full cursor-default md:pointer-events-none"
            onClick={handleMobilePlay}
            type="button"
            aria-label={embedUrl ? `Play ${item.name}` : item.name}
          >
            <img
              alt={item.name}
              className="absolute inset-0 h-full w-full object-cover"
              src={thumbnailMobileUrl}
              srcSet={`${thumbnailMobileUrl} 640w, ${thumbnailDesktopUrl} 960w`}
              sizes="(max-width: 767px) calc((100vw - 3rem) / 2), (max-width: 1023px) calc((100vw - 5rem) / 3), 25vw"
              loading="lazy"
              decoding="async"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            {embedUrl ? (
              <div className="absolute inset-0 flex items-center justify-center md:hidden">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm">
                  <span className="material-symbols-outlined text-2xl">play_arrow</span>
                </span>
              </div>
            ) : null}
          </button>

          <div className="absolute inset-x-0 top-0 flex flex-col items-start gap-2 p-4">
            <span className="inline-block rounded-full bg-white/20 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
              {categoryLabel}
            </span>
            {item.district && item.district !== "NA" ? (
              <span className="inline-block rounded-full bg-black/25 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                {item.district}
              </span>
            ) : null}
          </div>

          <div className="absolute bottom-0 left-0 flex w-full flex-col p-4">
            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-white">{item.name}</h3>
            {item.local_shop_name ? (
              <p className="mt-1 line-clamp-1 text-xs text-white/80">{item.local_shop_name}</p>
            ) : null}
          </div>

          {item.ytlink ? (
            <>
              <button
                className="absolute inset-0 m-auto hidden h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white opacity-0 backdrop-blur-sm transition-all group-hover:scale-110 md:flex md:group-hover:opacity-100"
                onClick={handleDesktopOpen}
                type="button"
                aria-label={`Open ${item.name} on YouTube`}
              >
                <span className="material-symbols-outlined text-2xl">play_arrow</span>
              </button>
              <button
                className="absolute bottom-4 right-4 hidden items-center gap-1 rounded-full bg-slate-950/60 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-md md:inline-flex"
                onClick={handleDesktopOpen}
                type="button"
              >
                <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                YouTube
              </button>
            </>
          ) : null}
        </>
      )}
    </article>
  );
}
