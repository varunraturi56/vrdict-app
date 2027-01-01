import { normalizeGenres } from "./tmdb";
import type { Entry } from "./types";

/** True mean of my_rating across entries, one decimal. "0" for empty input. */
export function meanRating(entries: { my_rating: number }[]): string {
  if (entries.length === 0) return "0";
  return (entries.reduce((s, e) => s + e.my_rating, 0) / entries.length).toFixed(1);
}

/** Assumed length of an episode when TMDB gives none. */
const EPISODE_MINUTES = 45;
/** A mark this close to TMDB's counts as agreeing with it. */
const SIMILAR_WITHIN = 0.5;
const GENRES_SHOWN = 8;
const TITLES_PER_GROUP = 4;

/** Minutes spent on a title: a film's running time, or every episode of the seasons watched. */
export function watchMinutes(entry: Entry): number {
  if (entry.media_type === "movie") return entry.runtime || 0;
  if (!entry.seasons || !entry.episodes) return 0;
  const seasons = entry.seasons_watched > 0 ? entry.seasons_watched : entry.seasons;
  const episodes = entry.season_episode_counts?.length
    ? entry.season_episode_counts.slice(0, seasons).reduce((sum, count) => sum + count, 0)
    : Math.round((entry.episodes / entry.seasons) * seasons);
  return episodes * (entry.runtime || EPISODE_MINUTES);
}

const byMark = (a: Entry, b: Entry) => b.my_rating - a.my_rating || Number(b.tmdb_rating) - Number(a.tmdb_rating);

/** The ten best by the user's own mark. Equal marks go to the higher TMDB score. */
export const topTen = (entries: Entry[]) => [...entries].sort(byMark).slice(0, 10);

export interface Tally { label: string; count: number }
export interface TitledTally extends Tally { titles: Entry[] }

const hours = (entries: Entry[]) => Math.round(entries.reduce((sum, entry) => sum + watchMinutes(entry), 0) / 60);

function tally(entries: Entry[], labelsOf: (entry: Entry) => string[]): Map<string, Entry[]> {
  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    for (const label of labelsOf(entry)) {
      const group = groups.get(label);
      if (group) group.push(entry);
      else groups.set(label, [entry]);
    }
  }
  return groups;
}

/** One row for every step between the first and last value, so gaps show as zero. */
function steps(groups: Map<string, Entry[]>, step: number, last?: number): { value: number; titles: Entry[] }[] {
  if (groups.size === 0) return [];
  const values = [...groups.keys()].map(Number);
  const first = Math.min(...values);
  const length = Math.round(((last ?? Math.max(...values)) - first) / step) + 1;
  return Array.from({ length }, (_, i) => first + i * step).map((value) => ({ value, titles: groups.get(String(value)) ?? [] }));
}

const yearIn = (text: string | null) => text?.match(/\d{4}/)?.[0];

/** Everything the phone's Stats page says, worked out from the titles it is given. */
export function buildStory(entries: Entry[]) {
  const films = entries.filter((entry) => entry.media_type === "movie");
  const shows = entries.filter((entry) => entry.media_type === "tv");
  const best = (titles: Entry[]) => [...titles].sort(byMark).slice(0, TITLES_PER_GROUP);

  const scored = entries
    .filter((entry) => Number(entry.tmdb_rating) > 0)
    .map((entry) => ({ entry, gap: Math.round((entry.my_rating - Number(entry.tmdb_rating)) * 100) / 100 }))
    .sort((a, b) => b.gap - a.gap);
  const higher = scored.filter(({ gap }) => gap > SIMILAR_WITHIN).map(({ entry }) => entry);
  const lower = scored.filter(({ gap }) => gap < -SIMILAR_WITHIN).map(({ entry }) => entry);

  return {
    total: entries.length,
    films: films.length,
    shows: shows.length,
    filmHours: hours(films),
    tvHours: hours(shows),
    average: meanRating(entries),
    genres: [...tally(entries, (entry) => normalizeGenres(entry.genres ?? []))]
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, GENRES_SHOWN)
      .map(([label, titles]): TitledTally => ({ label, count: titles.length, titles: best(titles) })),
    years: steps(tally(entries, (entry) => { const year = yearIn(entry.year_watched); return year ? [year] : []; }), 1)
      .map(({ value, titles }): Tally => ({ label: String(value), count: titles.length })),
    marks: steps(tally(entries, (entry) => [String(Math.round(entry.my_rating * 2) / 2)]), 0.5, 10)
      .map(({ value, titles }): Tally => ({ label: String(value), count: titles.length })),
    versus: {
      higher: higher.length,
      similar: scored.length - higher.length - lower.length,
      lower: lower.length,
      likedMore: higher.slice(0, 3),
      likedLess: lower.slice(-3).reverse(),
    },
    decades: steps(tally(entries, (entry) => { const year = yearIn(entry.year); return year ? [`${year.slice(0, 3)}0`] : []; }), 10)
      .map(({ value, titles }): TitledTally => ({ label: `${value}s`, count: titles.length, titles: best(titles) })),
  };
}

export type Story = ReturnType<typeof buildStory>;
