"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { goToLogin } from "@/lib/go-to-login";

type Table = "entries" | "watchlist";

const STALE_AFTER_MS = 5 * 60_000;
const storageKey = (table: Table) => `vrdict-saved-${table}`;

function readSaved<T>(table: Table, userId: string): T[] | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey(table)) ?? "null");
    return saved?.userId === userId && Array.isArray(saved.items) ? saved.items : null;
  } catch {
    return null;
  }
}

/** Called on the login page: whoever signs in next must not find the last person's lists. */
export function clearSavedLists() {
  try {
    (["entries", "watchlist"] as const).forEach((table) => window.localStorage.removeItem(storageKey(table)));
  } catch {
    // Storage blocked: nothing was saved.
  }
}

/**
 * One of the signed-in user's lists, loaded by the phone rather than the server so every screen can
 * be static and ready before it is tapped. Shows the copy saved on this device at once, then
 * replaces it with the server's.
 */
export function useSavedList<T extends { id: string }>(table: Table) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null); // set once there is a list to save
  const shown = useRef(false);
  const fetchedAt = useRef(0);
  const changes = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data: auth, error: authError } = await supabase.auth.getSession();
      if (authError) throw authError;
      const user = auth.session?.user.id;
      if (!user) return goToLogin();

      const saved = shown.current ? null : readSaved<T>(table, user);
      if (saved) {
        shown.current = true;
        setItems(saved);
        setUserId(user);
        setLoading(false);
      }

      // A list fetched while the user was changing it is already out of date, so fetch it again.
      let rows: T[];
      let changesBefore: number;
      do {
        changesBefore = changes.current;
        const { data, error: fetchError } = await supabase
          .from(table)
          .select("*")
          .order("added_at", { ascending: false });
        if (fetchError) throw new Error(fetchError.message);
        rows = (data ?? []) as T[];
      } while (changesBefore !== changes.current);

      shown.current = true;
      fetchedAt.current = Date.now();
      setItems(rows);
      setUserId(user);
      setError(null);
    } catch (err) {
      // With a list on screen, an older copy beats an error page.
      if (!shown.current) setError(err instanceof Error ? err.message : `Failed to load ${table}`);
    } finally {
      setLoading(false);
    }
  }, [table]);

  useEffect(() => {
    void refresh();
    function handleVisible() {
      if (document.visibilityState === "visible" && Date.now() - fetchedAt.current > STALE_AFTER_MS) void refresh();
    }
    document.addEventListener("visibilitychange", handleVisible);
    return () => document.removeEventListener("visibilitychange", handleVisible);
  }, [refresh]);

  useEffect(() => {
    if (!userId) return;
    try {
      window.localStorage.setItem(storageKey(table), JSON.stringify({ userId, items }));
    } catch {
      // Storage full or blocked: the next open simply waits for the server.
    }
  }, [table, userId, items]);

  const change = useCallback((update: (current: T[]) => T[]) => {
    changes.current++;
    setItems(update);
  }, []);
  const add = useCallback((item: T) => change((all) => [item, ...all]), [change]);
  const remove = useCallback((id: string) => change((all) => all.filter((item) => item.id !== id)), [change]);
  const replace = useCallback(
    (updated: T) => change((all) => all.map((item) => (item.id === updated.id ? updated : item))),
    [change]
  );

  return { items, loading, error, add, remove, replace, refresh };
}
