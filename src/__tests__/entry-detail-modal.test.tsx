import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EntryDetailModal } from "@/components/entry-detail-modal";
import { DEFAULT_TAGS, type Entry } from "@/lib/types";

const db = vi.hoisted(() => ({ saved: null as Record<string, unknown> | null }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({
      update: (values: Record<string, unknown>) => {
        db.saved = values;
        return { eq: () => ({ select: () => ({ single: async () => ({ data: values, error: null }) }) }) };
      },
    }),
  }),
}));

const entry = {
  id: "1", media_type: "movie", title: "Heat", year: "1995", genres: ["Crime"], poster: "/h.jpg", overview: "A long story. ".repeat(20),
  tmdb_rating: 7.9, runtime: 170, seasons: 0, episodes: 0, seasons_watched: 0, imdb_id: null,
  my_rating: 8.5, tags: ["Slow Burn", "My Own Tag"], recommended: false, rewatch: false, year_watched: "1996",
} as unknown as Entry;
const open = (extra = {}) => render(<EntryDetailModal entry={{ ...entry, ...extra }} onClose={vi.fn()} onUpdate={vi.fn()} onDelete={vi.fn()} />);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const save = async () => { press("Save"); await waitFor(() => expect(db.saved).not.toBeNull()); return db.saved!; };

describe("details pop-up", () => {
  beforeEach(() => { db.saved = null; });

  it("saves everything unchanged when nothing is touched, half marks and old years included", async () => {
    open();
    expect(await save()).toEqual({ my_rating: 8.5, tags: ["Slow Burn", "My Own Tag"], recommended: false, rewatch: false, seasons_watched: 0, year_watched: "1996" });
  });

  it("rates by dragging, in half marks", async () => {
    open();
    const slider = screen.getByRole("slider", { name: "Your rating" });
    expect(slider).toHaveValue("8.5");
    expect(slider).toHaveAttribute("step", "0.5");
    fireEvent.change(slider, { target: { value: "9.5" } });
    expect(screen.getByTestId("rating")).toHaveTextContent("9.5");
    expect((await save()).my_rating).toBe(9.5);
  });

  it("switches favourite and rewatch with a tap", async () => {
    open();
    press("Favourite"); press("Rewatch");
    expect(screen.getByRole("button", { name: "Favourite" })).toHaveAttribute("aria-pressed", "true");
    expect(await save()).toMatchObject({ recommended: true, rewatch: true });
  });

  it("picks the year from a labelled drop-down, and can clear it", async () => {
    open();
    press("Year watched: 1996");
    press("2020");
    expect(screen.queryByRole("button", { name: "2019" })).toBeNull();
    press("Year watched: 2020");
    press("Not set");
    expect((await save()).year_watched).toBeNull();
  });

  it("chooses tags on a screen of their own", async () => {
    open();
    expect(screen.queryByRole("button", { name: "Masterpiece" })).toBeNull();
    press("Tags: Slow Burn, My Own Tag");
    const names = [...screen.getByRole("group", { name: "Tags" }).querySelectorAll("button")].map((b) => b.textContent);
    expect(new Set(names)).toEqual(new Set([...DEFAULT_TAGS, "My Own Tag"]));
    press("Masterpiece"); press("Slow Burn"); press("Done");
    expect(screen.queryByRole("button", { name: "Hidden Gem" })).toBeNull();
    expect((await save()).tags).toEqual(["My Own Tag", "Masterpiece"]);
  });

  it("opens the full story on request", () => {
    open();
    press("More");
    expect(screen.getByRole("button", { name: "Less" })).toBeInTheDocument();
  });

  it("asks for seasons only for TV", async () => {
    open({ media_type: "tv", seasons: 5, seasons_watched: 2 });
    press("Seasons watched: 2 of 5");
    press("4 of 5");
    expect((await save()).seasons_watched).toBe(4);
  });
});
