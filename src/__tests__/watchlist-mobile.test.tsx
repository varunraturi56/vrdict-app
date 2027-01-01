import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import WatchlistPage from "@/app/watchlist/page";
import type { Entry, WatchlistItem } from "@/lib/types";

const film = (id: string, title: string, extra = {}) => ({
  id, title, tmdb_id: Number(id), user_id: "u", media_type: "movie", year: "2020", genres: ["Drama"],
  poster: `/${id}.jpg`, overview: "", tmdb_rating: 7, runtime: 100, seasons: 0, episodes: 0,
  imdb_id: null, added_at: "2026-01-01", ...extra,
}) as WatchlistItem;

const lists = vi.hoisted(() => ({ items: [] as unknown[], entries: [] as unknown[], params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => lists.params, useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/use-media-query", () => ({ useMediaQuery: (query: string) => query.includes("max-width") }));
vi.mock("@/lib/watchlist-context", () => ({ useWatchlist: () => ({ items: lists.items, loading: false, addItem: vi.fn(), removeItem: vi.fn() }) }));
vi.mock("@/lib/entries-context", () => ({ useEntries: () => ({ entries: lists.entries, loading: false, addEntry: vi.fn(), updateEntry: vi.fn(), removeEntry: vi.fn() }) }));

describe("watchlist on a phone", () => {
  beforeEach(() => {
    lists.items = [film("1", "Heat"), film("2", "Alien", { genres: ["Horror"] })];
    lists.entries = [film("3", "Dark", { rewatch: true, my_rating: 10, tags: [] }) as unknown as Entry];
  });

  it("shows posters like Library, and keeps the actions in the details", () => {
    render(<WatchlistPage />);
    expect(screen.getByRole("button", { name: "Heat" }).querySelector("img")).not.toBeNull();
    expect(screen.queryByText(/Add to Library/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Heat" }));
    expect(screen.getByRole("button", { name: /Add to Library/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
  });

  it("can be filtered by genre, like Library", () => {
    render(<WatchlistPage />);
    fireEvent.click(screen.getByRole("button", { name: /All Genres/ }));
    fireEvent.click(screen.getByRole("button", { name: "Horror" }));
    expect(screen.getByRole("button", { name: "Alien" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Heat" })).toBeNull();
  });

  it("shows rewatches as posters that open the library details", () => {
    render(<WatchlistPage />);
    fireEvent.click(screen.getByRole("button", { name: /Rewatch/ }));
    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(screen.getByText("Your Rating")).toBeInTheDocument();
  });
});
