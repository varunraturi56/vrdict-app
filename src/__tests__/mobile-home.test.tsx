import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MobileHome } from "@/components/library/mobile-home";
import type { Entry, WatchlistItem } from "@/lib/types";

const lists = vi.hoisted(() => ({ items: [] as unknown[] }));
vi.mock("@/lib/watchlist-context", () => ({ useWatchlist: () => ({ items: lists.items }) }));

const film = (id: number, extra = {}) => ({
  id: `f${id}`, title: `Film ${id}`, media_type: "movie", poster: `/p${id}.jpg`, genres: ["Drama"], my_rating: 8, recommended: false, ...extra,
}) as Entry;
const films = (count: number) => Array.from({ length: count }, (_, i) => film(i));
const postersIn = (element: Element) => [...element.querySelectorAll("img")].map((img) => img.getAttribute("src")?.split("/").pop());

describe("phone homepage", () => {
  beforeEach(() => { lists.items = [film(90), film(91)] as unknown as WatchlistItem[]; });

  it("leads to every part of the app, with real counts", () => {
    render(<MobileHome entries={[...films(40), film(41, { recommended: true, media_type: "tv" })]} />);
    expect(screen.queryByText("titles")).toBeNull();
    expect(screen.getByRole("link", { name: /Library/ })).toHaveAttribute("href", "/?view=library");
    expect(screen.getByRole("link", { name: /Library/ })).toHaveTextContent("40 movies, 1 TV");
    expect(screen.getByRole("link", { name: /Favourites/ })).toHaveTextContent("1");
    expect(screen.getByRole("link", { name: /Watchlist/ })).toHaveTextContent("2");
    expect(screen.getByRole("link", { name: /Discover/ })).toHaveAttribute("href", "/discover");
    expect(screen.getByRole("link", { name: /Stats/ })).toHaveTextContent("Top genre: Drama 41");
  });

  it("gives each part of the app its own animation instead of posters", () => {
    render(<MobileHome entries={films(40)} />);
    const bars = screen.getAllByRole("link");
    expect(bars).toHaveLength(5);
    expect(bars.flatMap(postersIn)).toEqual([]);
    expect(new Set(bars.map((bar) => bar.querySelector("svg")?.innerHTML)).size).toBe(5);
  });

  it("fills the wall with different posters, each column doubled so it loops without a jump", () => {
    render(<MobileHome entries={films(60)} />);
    const columns = [...screen.getByTestId("poster-wall").children].map(postersIn);
    expect(columns).toHaveLength(4);
    for (const column of columns) expect(column.slice(0, column.length / 2)).toEqual(column.slice(column.length / 2));
    const shown = columns.flatMap((column) => column.slice(0, column.length / 2));
    expect(new Set(shown).size).toBe(28);
  });

  it("keeps the same wall while the page redraws", () => {
    const entries = films(60);
    const { rerender } = render(<MobileHome entries={entries} />);
    const before = postersIn(screen.getByTestId("poster-wall"));
    rerender(<MobileHome entries={entries} />);
    expect(postersIn(screen.getByTestId("poster-wall"))).toEqual(before);
  });

  it("tilts the wall towards a finger and levels it again afterwards", () => {
    render(<MobileHome entries={films(60)} />);
    const wall = screen.getByTestId("poster-wall");
    const hero = wall.closest("header")!;
    vi.spyOn(hero, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 400, height: 400 } as DOMRect);
    fireEvent.pointerMove(hero, { clientX: 400, clientY: 200 });
    expect(wall.style.getPropertyValue("--turn")).toBe("4deg");
    fireEvent.pointerLeave(hero);
    expect(wall.style.getPropertyValue("--turn")).toBe("0deg");
  });

  it("still works for an empty library", () => {
    lists.items = [];
    render(<MobileHome entries={[]} />);
    expect(screen.queryByTestId("poster-wall")).toBeNull();
    expect(screen.getByRole("link", { name: /Discover/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Stats/ })).not.toHaveTextContent("Top genre");
  });
});
