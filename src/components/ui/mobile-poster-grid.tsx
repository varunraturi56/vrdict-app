import Image from "next/image";
import { posterUrl } from "@/lib/tmdb";

interface PosterItem {
  id: string;
  title: string;
  poster: string | null;
}

/** The phone layout shared by Library, Favourites and Watchlist. */
export function MobilePosterGrid<T extends PosterItem>({
  items, onSelect, starred,
}: {
  items: T[];
  onSelect: (item: T) => void;
  starred?: (item: T) => boolean;
}) {
  return (
    <div className="poster-grid grid grid-cols-3 sm:grid-cols-4 gap-0.5">
      {items.map((item, i) => (
        <button
          key={item.id}
          type="button"
          aria-label={item.title}
          className="poster-card relative block w-full overflow-hidden bg-bg-deep cursor-pointer animate-slide-in"
          style={{ animationDelay: `${Math.min(i * 30, 400)}ms`, border: "1px solid rgba(255,255,255,0.05)" }}
          onClick={() => onSelect(item)}
        >
          <div className="aspect-[2/3] relative">
            {item.poster ? (
              <Image
                src={posterUrl(item.poster, "medium")}
                alt=""
                fill
                sizes="(max-width: 640px) 33vw, 25vw"
                className="object-cover rounded-[6px]"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#5c5954] text-[8px] font-display p-1 text-center bg-bg-card rounded-[6px]">
                {item.title}
              </div>
            )}
          </div>
          {starred?.(item) && <div className="absolute top-0.5 left-0.5 text-[8px] drop-shadow-lg">⭐</div>}
        </button>
      ))}
    </div>
  );
}
