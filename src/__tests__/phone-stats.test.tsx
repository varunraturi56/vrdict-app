import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { PhoneStats } from "@/components/stats/phone-stats";
import type { Entry } from "@/lib/types";

let id = 0;
const film = (extra: Partial<Entry> = {}) => ({
  id: `e${id++}`, title: `Film ${id}`, media_type: "movie", year: "2014", genres: ["Drama"], poster: `/p${id}.jpg`, tmdb_rating: 8,
  runtime: 120, seasons: 0, episodes: 0, my_rating: 8, seasons_watched: 0, season_episode_counts: null, year_watched: "2015", ...extra,
}) as Entry;
const entries = [
  film({ title: "Interstellar", my_rating: 10, tmdb_rating: 8.4 }),
  film({ title: "Inception", my_rating: 9, tmdb_rating: 8.8, year_watched: "2016" }),
  film({ title: "Alien", my_rating: 8, year: "1979", genres: ["Horror", "Drama"] }),
  film({ title: "Dark", media_type: "tv", runtime: 60, seasons: 1, episodes: 10, my_rating: 9, tmdb_rating: 8.7, genres: ["Mystery"] }),
];
const setup = (props: Partial<Parameters<typeof PhoneStats>[0]> = {}) => {
  const calls = { onView: vi.fn(), onFilter: vi.fn(), onGenre: vi.fn() };
  render(<PhoneStats entries={entries} view="visualise" filter="all" {...calls} {...props} />);
  return calls;
};

describe("Stats story on the phone", () => {
  it("says what each chart means in its headline", () => {
    setup();
    const headlines = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headlines).toEqual([
      "TV took most of your time", "You watch drama most", "2015 was your biggest year", "You mostly give 9",
      "You mostly agree with everyone else", "The 2010s lead your list", "Now, your favourites",
    ]);
  });

  it("recounts every chapter for films only", () => {
    setup({ filter: "movies" });
    expect(screen.getByRole("heading", { name: "3 films, about 6 hours" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mystery/ })).toBeNull();
  });

  it("shows a genre's count when its bar is tapped, and can open the full list", () => {
    const { onGenre } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Horror, 1 title" }));
    fireEvent.click(screen.getByRole("button", { name: "See your 1 horror title" }));
    expect(onGenre).toHaveBeenCalledWith("Horror");
  });

  it("steps through the years with buttons big enough to tap", () => {
    setup();
    const chapter = screen.getByRole("region", { name: "2015 was your biggest year" });
    expect(chapter).toHaveTextContent("In 2015 you watched 3 titles");
    fireEvent.click(within(chapter).getByRole("button", { name: "Next" }));
    expect(chapter).toHaveTextContent("In 2016 you watched 1 title");
  });

  it("leaves out chapters it has no data for", () => {
    setup({ entries: [film({ year_watched: null, tmdb_rating: null })] });
    expect(screen.queryByRole("heading", { name: /biggest year|everyone else/ })).toBeNull();
  });

  it("says so when there are no shows", () => {
    setup({ entries: entries.slice(0, 3), filter: "tv" });
    expect(screen.getByText("No shows yet")).toBeInTheDocument();
  });

  it("switches page and filter", () => {
    const { onView, onFilter } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Top Tens" }));
    fireEvent.click(screen.getByRole("button", { name: "TV" }));
    expect(onView).toHaveBeenCalledWith("top-tens");
    expect(onFilter).toHaveBeenCalledWith("tv");
  });
});

describe("Top Tens on the phone", () => {
  // jsdom lays nothing out, and React listens for the older event name there.
  beforeAll(() => { vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(190); });
  const timerRunsOut = () => fireEvent(screen.getByTestId("top-ten-timer"), new Event("webkitAnimationEnd", { bubbles: true }));
  const shown = () => screen.getByTestId("top-ten-now").textContent;

  it("starts at number one and lists all of them underneath", () => {
    setup({ view: "top-tens" });
    expect(shown()).toContain("1Interstellar");
    expect(within(screen.getByRole("list")).getAllByRole("button").map((b) => b.textContent)).toEqual([
      expect.stringContaining("Interstellar"), expect.stringContaining("Inception"), expect.stringContaining("Alien"),
    ]);
  });

  it("moves on by itself, round to the start again", () => {
    setup({ view: "top-tens" });
    for (const name of ["Inception", "Alien", "Interstellar"]) {
      timerRunsOut();
      expect(shown()).toContain(name);
    }
  });

  it("can be paused", () => {
    setup({ view: "top-tens" });
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.queryByTestId("top-ten-timer")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(screen.getByTestId("top-ten-timer")).toBeInTheDocument();
  });

  it("follows a swipe, in either direction", () => {
    setup({ view: "top-tens" });
    const stage = screen.getByRole("group", { name: /Top ten posters/ });
    const swipe = (from: number, to: number) => {
      fireEvent.pointerDown(stage, { clientX: from, pointerId: 1 });
      fireEvent.pointerMove(stage, { clientX: to, pointerId: 1 });
      fireEvent.pointerUp(stage, { clientX: to, pointerId: 1 });
    };
    swipe(300, 180);
    expect(shown()).toContain("2Inception");
    swipe(100, 220);
    expect(shown()).toContain("1Interstellar");
  });

  it("jumps to a title tapped in the list", () => {
    setup({ view: "top-tens" });
    fireEvent.click(within(screen.getByRole("list")).getByRole("button", { name: /Alien/ }));
    expect(shown()).toContain("3Alien");
  });

  it("switches to shows, starting from the top", () => {
    setup({ view: "top-tens" });
    timerRunsOut();
    fireEvent.click(screen.getByRole("button", { name: "Shows" }));
    expect(shown()).toContain("1Dark");
  });
});
