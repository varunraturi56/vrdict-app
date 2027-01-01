import { describe, expect, it } from "vitest";
import { buildStory, topTen, watchMinutes } from "@/lib/stats-helpers";
import type { Entry } from "@/lib/types";

let id = 0;
const title = (extra: Partial<Entry> = {}) => ({
  id: `e${id++}`, title: `Title ${id}`, media_type: "movie", year: "2014", genres: ["Drama"], poster: "/p.jpg",
  tmdb_rating: 8, runtime: 120, seasons: 0, episodes: 0, my_rating: 8, seasons_watched: 0, season_episode_counts: null,
  year_watched: "2015", ...extra,
}) as Entry;
const show = (extra: Partial<Entry> = {}) => title({ media_type: "tv", runtime: 30, seasons: 2, episodes: 20, ...extra });

describe("watchMinutes", () => {
  it("counts a film's running time", () => {
    expect(watchMinutes(title({ runtime: 142 }))).toBe(142);
    expect(watchMinutes(title({ runtime: null }))).toBe(0);
  });

  it("counts only the seasons watched, with their real episode counts", () => {
    expect(watchMinutes(show({ seasons_watched: 1, season_episode_counts: [8, 12] }))).toBe(8 * 30);
    expect(watchMinutes(show({ seasons_watched: 0, season_episode_counts: [8, 12] }))).toBe(20 * 30);
  });

  it("shares episodes out evenly, at 45 minutes each, when details are missing", () => {
    expect(watchMinutes(show({ seasons_watched: 1, runtime: null }))).toBe(10 * 45);
    expect(watchMinutes(show({ seasons: 0 }))).toBe(0);
  });
});

describe("topTen", () => {
  it("ranks by the user's mark, and puts the higher TMDB score first when marks are equal", () => {
    const list = [title({ title: "C", my_rating: 9, tmdb_rating: 7 }), title({ title: "B", my_rating: 9, tmdb_rating: 8.5 }), title({ title: "A", my_rating: 10, tmdb_rating: 6 })];
    expect(topTen(list).map((e) => e.title)).toEqual(["A", "B", "C"]);
    expect(topTen(Array.from({ length: 14 }, () => title()))).toHaveLength(10);
  });
});

describe("buildStory", () => {
  it("splits the hours between films and TV", () => {
    const story = buildStory([title({ runtime: 120 }), title({ runtime: 60 }), show()]);
    expect(story).toMatchObject({ total: 3, films: 2, shows: 1, filmHours: 3, tvHours: 10 });
  });

  it("ranks genres, each with its best titles", () => {
    const best = title({ genres: ["Drama", "Crime"], my_rating: 10 });
    const { genres } = buildStory([title(), best, show({ genres: ["Action & Adventure"] })]);
    expect(genres.map((g) => [g.label, g.count])).toEqual([["Drama", 2], ["Crime", 1], ["Action", 1], ["Adventure", 1]]);
    expect(genres[0].titles[0]).toBe(best);
  });

  it("keeps years with nothing watched, and leaves out titles with no year", () => {
    const { years } = buildStory([title({ year_watched: "2012" }), title({ year_watched: "2014" }), title({ year_watched: null })]);
    expect(years.map((y) => [y.label, y.count])).toEqual([["2012", 1], ["2013", 0], ["2014", 1]]);
  });

  it("counts half marks from the lowest one given up to 10", () => {
    const { marks } = buildStory([title({ my_rating: 8.5 }), title({ my_rating: 8.5 }), title({ my_rating: 9 })]);
    expect(marks.map((m) => [m.label, m.count])).toEqual([["8.5", 2], ["9", 1], ["9.5", 0], ["10", 0]]);
  });

  it("compares with TMDB, skipping titles TMDB has not scored", () => {
    const dark = title({ my_rating: 10, tmdb_rating: 8.4 });
    const arcane = title({ my_rating: 7, tmdb_rating: 8.8 });
    const { versus } = buildStory([dark, arcane, title({ my_rating: 8, tmdb_rating: 7.6 }), title({ tmdb_rating: 0 }), title({ tmdb_rating: null })]);
    expect(versus).toMatchObject({ higher: 1, similar: 1, lower: 1 });
    expect(versus.likedMore).toEqual([dark]);
    expect(versus.likedLess).toEqual([arcane]);
  });

  it("groups by decade, oldest first, filling gaps", () => {
    const { decades } = buildStory([title({ year: "1994" }), title({ year: "2014" }), title({ year: null })]);
    expect(decades.map((d) => [d.label, d.count])).toEqual([["1990s", 1], ["2000s", 0], ["2010s", 1]]);
    expect(decades[1].titles).toEqual([]);
  });

  it("copes with no titles at all", () => {
    expect(buildStory([])).toMatchObject({ total: 0, filmHours: 0, genres: [], years: [], marks: [], decades: [] });
  });
});
