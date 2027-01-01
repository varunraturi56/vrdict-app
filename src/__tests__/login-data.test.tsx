import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { EntriesProvider, useEntries } from "@/lib/entries-context";
import { WatchlistProvider, useWatchlist } from "@/lib/watchlist-context";
import type { Entry, WatchlistItem } from "@/lib/types";

// Signed out, row-level security answers with an empty list rather than an error.
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({ select: () => ({ order: () => Promise.resolve({ data: [], error: null }) }) }),
  }),
}));

function Counts() {
  const films = useEntries();
  const list = useWatchlist();
  return <p>{films.loading || list.loading ? "loading" : `${films.entries.length} films, ${list.items.length} to watch`}</p>;
}

const app = (entries: Entry[] | null, items: WatchlistItem[] | null) => (
  <EntriesProvider initialEntries={entries}>
    <WatchlistProvider initialItems={items}>
      <Counts />
    </WatchlistProvider>
  </EntriesProvider>
);

describe("signing in", () => {
  // The providers sit in the root layout, so they stay mounted from the login page onwards.
  it("shows the library the server sends after login, not the empty list from the login page", async () => {
    const { rerender } = render(app(null, null));
    await waitFor(() => expect(screen.getByText("0 films, 0 to watch")).toBeInTheDocument());
    rerender(app([{ id: "a" } as Entry, { id: "b" } as Entry], [{ id: "c" } as WatchlistItem]));
    expect(screen.getByText("2 films, 1 to watch")).toBeInTheDocument();
  });
});
