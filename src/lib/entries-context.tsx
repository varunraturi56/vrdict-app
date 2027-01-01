"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useSavedList } from "@/lib/use-saved-list";
import type { Entry } from "@/lib/types";

interface EntriesContextValue {
  entries: Entry[];
  loading: boolean;
  error: string | null;
  /** Replace one entry in-place (after edit) */
  updateEntry: (updated: Entry) => void;
  /** Remove an entry (after delete) */
  removeEntry: (id: string) => void;
  /** Add an entry (after adding from discover/watchlist) */
  addEntry: (entry: Entry) => void;
  /** Force a full re-fetch from Supabase */
  refresh: () => Promise<void>;
}

const EntriesContext = createContext<EntriesContextValue>({
  entries: [],
  loading: true,
  error: null,
  updateEntry: () => {},
  removeEntry: () => {},
  addEntry: () => {},
  refresh: async () => {},
});

export function EntriesProvider({ children }: { children: ReactNode }) {
  const { items, loading, error, add, remove, replace, refresh } = useSavedList<Entry>("entries");
  return (
    <EntriesContext.Provider value={{ entries: items, loading, error, updateEntry: replace, removeEntry: remove, addEntry: add, refresh }}>
      {children}
    </EntriesContext.Provider>
  );
}

export function useEntries() {
  return useContext(EntriesContext);
}
