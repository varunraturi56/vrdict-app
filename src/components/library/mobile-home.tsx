"use client";

import { memo, useMemo, useState } from "react";
import Link from "next/link";
import { useWatchlist } from "@/lib/watchlist-context";
import { normalizeGenres, posterUrl } from "@/lib/tmdb";
import type { Entry } from "@/lib/types";
import styles from "./mobile-home.module.css";

const COLUMNS = 5;
const PER_COLUMN = 6;

interface HasPoster {
  id: string;
  poster: string | null;
}

/** A repeatable shuffle: the same seed gives the same order, so the wall changes daily, not on every redraw. */
function shuffled<T extends HasPoster>(items: T[], seed: string): T[] {
  const rank = (id: string) => {
    let hash = 2166136261;
    for (const char of seed + id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    return hash >>> 0;
  };
  return items.map((item) => ({ item, at: rank(item.id) })).sort((a, b) => a.at - b.at).map(({ item }) => item);
}

const postersOf = (items: HasPoster[]) => items.flatMap((item) => (item.poster ? [item.poster] : []));

/** The phone homepage: the user's own posters drift behind the logo, above a picture tile per list. */
export const MobileHome = memo(function MobileHome({ entries }: { entries: Entry[] }) {
  const { items: watchlist } = useWatchlist();
  const [today] = useState(() => new Date().toDateString());

  const { columns, favourites, topGenres, veiled } = useMemo(() => {
    const wall = postersOf(shuffled(entries, today));
    const counts = new Map<string, number>();
    for (const entry of entries) {
      for (const genre of normalizeGenres(entry.genres ?? [])) counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
    return {
      columns: wall.length === 0 ? [] : Array.from({ length: COLUMNS }, (_, column) =>
        Array.from({ length: PER_COLUMN }, (_, row) => wall[(column * PER_COLUMN + row) % wall.length])),
      favourites: entries.filter((entry) => entry.recommended),
      topGenres: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5),
      veiled: wall.slice(-3),
    };
  }, [entries, today]);

  return (
    <div className={styles.screen}>
      <header className={styles.hero}>
        {columns.length > 0 && (
          <div className={styles.wall} aria-hidden="true">
            <div className={styles.tilt} data-testid="poster-wall">
              {columns.map((column, i) => (
                <div key={i} className={styles.column}>
                  {[...column, ...column].map((poster, j) => (
                    <img key={j} src={posterUrl(poster, "small")} alt="" decoding="async" />
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
        <div className={styles.scrim} />
        <div className={styles.brand}>
          <h1><span className={styles.blue}>VR</span><span className={styles.violet}>dict</span></h1>
          <p><strong>{entries.length}</strong> <span>titles</span></p>
        </div>
      </header>

      <div className={styles.tiles}>
        <Tile href="/?view=library" label="Library" posters={postersOf(entries)} />
        <Tile href="/favourites" label="Favourites" posters={postersOf(favourites)} count={favourites.length} tone={styles.amber} />
        <Tile href="/watchlist" label="Watchlist" posters={postersOf(shuffled(watchlist, today))} count={watchlist.length} tone={styles.cyan} />
        <Tile href="/discover" label="Discover" posters={veiled} tone={styles.pink} radar />
        <Link href="/stats?view=visualise" className={styles.stats}>
          <span className={styles.bars} aria-hidden="true">
            {topGenres.map(([genre, count]) => <i key={genre} style={{ height: `${(count / topGenres[0][1]) * 100}%` }} />)}
          </span>
          <b>Stats</b>
          {topGenres[0] && <span className={styles.genre}>Top genre: {topGenres[0][0]} <em>{topGenres[0][1]}</em></span>}
        </Link>
      </div>
    </div>
  );
});

function Tile({
  href, label, posters, count, tone = "", radar = false,
}: {
  href: string;
  label: string;
  posters: string[];
  count?: number;
  tone?: string;
  radar?: boolean;
}) {
  return (
    <Link href={href} className={`${styles.tile} ${tone}`}>
      <span className={styles.fan} aria-hidden="true">
        {/* Drawn back to front: the first poster is the one on top */}
        {posters.slice(0, 3).reverse().map((poster) => <img key={poster} src={posterUrl(poster, "small")} alt="" decoding="async" />)}
        {radar && <span className={styles.radar} />}
      </span>
      <span className={styles.label}>
        <b>{label}</b>
        {count !== undefined && <small>{count}</small>}
      </span>
    </Link>
  );
}
