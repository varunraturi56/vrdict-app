"use client";

import { useMemo } from "react";
import { topTen } from "@/lib/stats-helpers";
import type { Entry } from "@/lib/types";
import { StatsStory } from "./stats-story";
import { TopTensCarousel } from "./top-tens-carousel";
import styles from "./phone-stats.module.css";

export type StatsFilter = "all" | "movies" | "tv";
type View = "visualise" | "top-tens";

const FILTERS: [StatsFilter, string][] = [["all", "All"], ["movies", "Films"], ["tv", "TV"]];

/** The phone's Stats screen: charts told as a story, or the two top tens. */
export function PhoneStats({ entries, view, filter, onView, onFilter, onGenre }: {
  entries: Entry[];
  view: View;
  filter: StatsFilter;
  onView: (view: View) => void;
  onFilter: (filter: StatsFilter) => void;
  onGenre: (genre: string) => void;
}) {
  const { all, movies, tv } = useMemo(() => ({
    all: entries,
    movies: entries.filter((entry) => entry.media_type === "movie"),
    tv: entries.filter((entry) => entry.media_type === "tv"),
  }), [entries]);
  const films = useMemo(() => topTen(movies), [movies]);
  const shows = useMemo(() => topTen(tv), [tv]);

  return (
    // The key starts each page from its top.
    <div key={view} className={styles.screen}>
      <div className={styles.top}>
        <div className={styles.switch} role="group" aria-label="Stats pages">
          <button aria-pressed={view === "visualise"} className={styles.teal} onClick={() => onView("visualise")}>Visualise</button>
          <button aria-pressed={view === "top-tens"} className={styles.gold} onClick={() => onView("top-tens")}>Top Tens</button>
        </div>
        {view === "visualise" && (
          <div className={styles.filter} role="group" aria-label="Show">
            {FILTERS.map(([value, label]) => (
              <button key={value} aria-pressed={filter === value} onClick={() => onFilter(value)}>{label}</button>
            ))}
          </div>
        )}
      </div>
      {view === "visualise"
        ? <StatsStory key={filter} entries={{ all, movies, tv }[filter]} filter={filter} onGenre={onGenre} onTopTens={() => onView("top-tens")} />
        : <TopTensCarousel films={films} shows={shows} />}
    </div>
  );
}
