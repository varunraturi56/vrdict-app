"use client";

import { memo, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { useWatchlist } from "@/lib/watchlist-context";
import { normalizeGenres, posterUrl } from "@/lib/tmdb";
import type { Entry } from "@/lib/types";
import styles from "./mobile-home.module.css";

const COLUMNS = 4;
const PER_COLUMN = 7;
/** The most the wall turns towards a finger, in degrees. */
const WALL_TURN = 4;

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

/** The phone homepage: the user's own posters drift behind the logo, above an animated bar for each part of the app. */
export const MobileHome = memo(function MobileHome({ entries }: { entries: Entry[] }) {
  const { items: watchlist } = useWatchlist();
  const movies = entries.filter((entry) => entry.media_type === "movie").length;
  const favourites = entries.filter((entry) => entry.recommended).length;
  const [today] = useState(() => new Date().toDateString());

  const { columns, topGenre } = useMemo(() => {
    const wall = postersOf(shuffled(entries, today));
    const counts = new Map<string, number>();
    for (const entry of entries) {
      for (const genre of normalizeGenres(entry.genres ?? [])) counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
    return {
      columns: wall.length === 0 ? [] : Array.from({ length: COLUMNS }, (_, column) =>
        Array.from({ length: PER_COLUMN }, (_, row) => wall[(column * PER_COLUMN + row) % wall.length])),
      topGenre: [...counts].sort((a, b) => b[1] - a[1])[0],
    };
  }, [entries, today]);

  const wall = useRef<HTMLDivElement>(null);
  const turn = (across: number, up: number) => {
    wall.current?.style.setProperty("--turn", `${across * WALL_TURN}deg`);
    wall.current?.style.setProperty("--nod", `${up * WALL_TURN}deg`);
  };
  const lean = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    turn(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
  };
  const level = () => turn(0, 0);

  return (
    <div className={styles.screen}>
      <header className={styles.hero} onPointerDown={lean} onPointerMove={lean} onPointerUp={level} onPointerCancel={level} onPointerLeave={level}>
        {columns.length > 0 && (
          <div className={styles.wall} aria-hidden="true">
            <div ref={wall} className={styles.tilt} data-testid="poster-wall">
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
        </div>
      </header>

      <div className={styles.bars}>
        <Bar href="/?view=library" label="Library" art={<ShelfArt />} tone={styles.blueBar}>{movies} movies, {entries.length - movies} TV</Bar>
        <Bar href="/favourites" label="Favourites" art={<StarArt />} tone={styles.amberBar}>{favourites}</Bar>
        <Bar href="/watchlist" label="Watchlist" art={<QueueArt />} tone={styles.cyanBar}>{watchlist.length}</Bar>
        <Bar href="/discover" label="Discover" art={<RadarArt />} tone={styles.pinkBar}>Find something new</Bar>
        <Bar href="/stats?view=visualise" label="Stats" art={<ChartArt />} tone={styles.tealBar}>
          {topGenre && `Top genre: ${topGenre[0]} ${topGenre[1]}`}
        </Bar>
      </div>
    </div>
  );
});

function Bar({ href, label, art, tone, children }: { href: string; label: string; art: ReactNode; tone: string; children: ReactNode }) {
  return (
    <Link href={href} className={`${styles.bar} ${tone}`}>
      <svg viewBox="0 0 40 40" className={styles.art} aria-hidden="true">{art}</svg>
      <b>{label}</b>
      <span>{children}</span>
    </Link>
  );
}

/* One small looping picture per bar. The movement is in mobile-home.module.css. */

/** Spines on a shelf, each pulled up in turn. */
const ShelfArt = () => (
  <>
    {[6, 13, 20, 27].map((x, i) => (
      <rect key={x} className={styles.spine} style={{ animationDelay: `${i * 0.6}s` }} x={x} y={[12, 9, 14, 10][i]} width="5" height={[20, 23, 18, 22][i]} rx="1.5" />
    ))}
    <path className={styles.line} d="M4 34h32" />
  </>
);

/** A star that beats and throws off a ring and sparks. */
const StarArt = () => (
  <>
    <circle className={styles.ring} cx="20" cy="20" r="11" />
    <path className={styles.star} d="m20 9 3.4 6.9 7.6 1.1-5.5 5.4 1.3 7.6-6.8-3.6-6.8 3.6 1.3-7.6L9 17l7.6-1.1z" />
    {[[6, 9], [34, 12], [32, 33]].map(([cx, cy], i) => (
      <circle key={cx} className={styles.spark} style={{ animationDelay: `${i * 0.8}s` }} cx={cx} cy={cy} r="1.6" />
    ))}
  </>
);

/** A queue of cards: the front one slides off and the next moves up. */
const QueueArt = () => (
  <>
    {[0, 1, 2].map((i) => (
      <g key={i} className={styles.card} style={{ animationDelay: `${i * -1.6}s` }}>
        <rect x="11" y="9" width="17" height="23" rx="3" />
        <path d="m17.5 16.5 6 4-6 4z" />
      </g>
    ))}
  </>
);

/** A radar sweep with blips that light as it passes. */
const RadarArt = () => (
  <>
    <circle className={styles.line} cx="20" cy="20" r="15" />
    <circle className={styles.line} cx="20" cy="20" r="7.5" opacity="0.5" />
    <g className={styles.sweep}>
      <path d="M20 20V5a15 15 0 0 1 13 7.500z" />
    </g>
    <circle className={styles.blip} style={{ animationDelay: "0.9s" }} cx="29" cy="18" r="1.8" />
    <circle className={styles.blip} style={{ animationDelay: "2.9s" }} cx="13" cy="27" r="1.8" />
  </>
);

/** Columns that rise and fall. */
const ChartArt = () => (
  <>
    {[6, 13, 20, 27].map((x, i) => (
      <rect key={x} className={styles.level} style={{ animationDelay: `${i * -0.7}s` }} x={x} y="9" width="5" height="24" rx="1.5" />
    ))}
    <path className={styles.line} d="M4 35h32" />
  </>
);
