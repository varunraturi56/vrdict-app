import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/layout/app-shell";
import { useEntries } from "@/lib/entries-context";
import { useWatchlist } from "@/lib/watchlist-context";
import type { Entry } from "@/lib/types";

type Row = { id: string };
const h = vi.hoisted(() => ({
  path: "/",
  user: null as string | null,
  rows: { entries: [] as Row[], watchlist: [] as Row[] },
  fetches: 0,
  offline: false,
  hold: null as Promise<void> | null,
  signedOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => h.path }));
vi.mock("@/components/layout/navigation", () => ({ TopNav: () => null, BottomNav: () => null }));
vi.mock("@/lib/go-to-login", () => ({ goToLogin: h.signedOut }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { getSession: async () => ({ data: { session: h.user ? { user: { id: h.user } } : null }, error: null }) },
    from: (table: "entries" | "watchlist") => ({
      select: () => ({
        order: async () => {
          h.fetches++;
          const data = h.user ? h.rows[table] : [];
          if (h.hold) await h.hold;
          return h.offline ? { data: null, error: { message: "offline" } } : { data, error: null };
        },
      }),
    }),
  }),
}));

function Counts() {
  const films = useEntries();
  const list = useWatchlist();
  return (
    <>
      <p>{films.loading || list.loading ? "loading" : `${films.entries.length} films, ${list.items.length} to watch`}</p>
      <p>{films.error ?? "no error"}</p>
      <button onClick={() => films.addEntry({ id: "new" } as Entry)}>add</button>
    </>
  );
}
const app = () => <AppShell><Counts /></AppShell>;
const films = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `f${i}` }));
const shows = (text: string) => waitFor(() => expect(screen.getByText(text)).toBeInTheDocument());
const comeBack = () => act(async () => { document.dispatchEvent(new Event("visibilitychange")); });

describe("saved lists", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.assign(h, { path: "/", user: "me", rows: { entries: films(2), watchlist: films(1) }, fetches: 0, offline: false, hold: null });
    h.signedOut.mockClear();
  });
  afterEach(() => vi.restoreAllMocks());

  it("shows the library straight after signing in", async () => {
    Object.assign(h, { path: "/login", user: null });
    const { rerender } = render(app());
    await act(async () => {});
    expect(h.fetches).toBe(0);
    Object.assign(h, { path: "/", user: "me" });
    rerender(app());
    await shows("2 films, 1 to watch");
  });

  it("opens with the saved list before the server has answered, then updates it", async () => {
    render(app()).unmount();
    const first = render(app());
    await shows("2 films, 1 to watch");
    first.unmount();

    let answer = () => {};
    h.hold = new Promise((resolve) => { answer = resolve; });
    h.rows.entries = films(3);
    render(app());
    await shows("2 films, 1 to watch");
    await act(async () => answer());
    await shows("3 films, 1 to watch");
  });

  it("keeps showing the saved list when the server can't be reached", async () => {
    const first = render(app());
    await shows("2 films, 1 to watch");
    first.unmount();
    h.offline = true;
    render(app());
    await shows("2 films, 1 to watch");
    expect(screen.getByText("no error")).toBeInTheDocument();
  });

  it("reports an error when there is nothing saved to show", async () => {
    h.offline = true;
    render(app());
    await shows("offline");
  });

  it("only downloads again on coming back once the list is over five minutes old", async () => {
    render(app());
    await shows("2 films, 1 to watch");
    await comeBack();
    expect(h.fetches).toBe(2);
    const later = Date.now() + 6 * 60_000;
    vi.spyOn(Date, "now").mockReturnValue(later);
    await comeBack();
    await waitFor(() => expect(h.fetches).toBe(4));
  });

  it("never loses a film added while a download is under way", async () => {
    render(app());
    await shows("2 films, 1 to watch");
    let answer = () => {};
    h.hold = new Promise((resolve) => { answer = resolve; });
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 6 * 60_000);
    await comeBack();
    fireEvent.click(screen.getByText("add"));
    h.rows.entries = [{ id: "new" }, ...films(2)];
    await act(async () => answer());
    await shows("3 films, 1 to watch");
  });

  it("never shows one person's saved list to another, and forgets it at the login page", async () => {
    const first = render(app());
    await shows("2 films, 1 to watch");
    first.unmount();
    Object.assign(h, { user: "someone-else", rows: { entries: [], watchlist: [] }, hold: new Promise(() => {}) });
    const second = render(app());
    await act(async () => {});
    expect(screen.getByText("loading")).toBeInTheDocument();
    second.unmount();
    h.path = "/login";
    render(app());
    await act(async () => {});
    expect(window.localStorage.length).toBe(0);
  });

  it("goes to the login page when the sign-in has run out", async () => {
    h.user = null;
    render(app());
    await waitFor(() => expect(h.signedOut).toHaveBeenCalled());
  });
});
