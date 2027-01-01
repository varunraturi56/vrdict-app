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

  it("rates with one tap, and adds or drops a half", async () => {
    open();
    press("Rate 9");
    expect(screen.getByTestId("rating")).toHaveTextContent("9");
    press("Add half a mark");
    expect(screen.getByTestId("rating")).toHaveTextContent("9.5");
    press("Rate 10");
    expect(screen.getByRole("button", { name: "Add half a mark" })).toBeDisabled();
    expect((await save()).my_rating).toBe(10);
  });

  it("switches favourite, rewatch and tags with a tap", async () => {
    open();
    press("Favourite"); press("Rewatch"); press("Masterpiece"); press("Slow Burn");
    expect(screen.getByRole("button", { name: "Favourite" })).toHaveAttribute("aria-pressed", "true");
    expect(await save()).toMatchObject({ recommended: true, rewatch: true, tags: ["My Own Tag", "Masterpiece"] });
  });

  it("offers every tag, and a tag stays put when tapped", () => {
    open();
    const names = () => [...screen.getByRole("group", { name: "Tags" }).querySelectorAll("button")].map((b) => b.textContent);
    const before = names();
    expect(before.slice(0, 2)).toEqual(["Slow Burn", "My Own Tag"]);
    expect(new Set(before)).toEqual(new Set([...DEFAULT_TAGS, "My Own Tag"]));
    press("Masterpiece");
    expect(names()).toEqual(before);
  });

  it("opens the full story on request", () => {
    open();
    press("More");
    expect(screen.getByRole("button", { name: "Less" })).toBeInTheDocument();
  });

  it("asks for seasons only for TV", async () => {
    open({ media_type: "tv", seasons: 5, seasons_watched: 2 });
    fireEvent.change(screen.getByLabelText("Seasons watched"), { target: { value: "4" } });
    expect((await save()).seasons_watched).toBe(4);
  });
});
