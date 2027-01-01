"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useSavedList } from "@/lib/use-saved-list";
import type { WatchlistItem } from "@/lib/types";

interface WatchlistContextValue {
  items: WatchlistItem[];
  loading: boolean;
  error: string | null;
  addItem: (item: WatchlistItem) => void;
  removeItem: (id: string) => void;
  refresh: () => Promise<void>;
}

const WatchlistContext = createContext<WatchlistContextValue>({
  items: [],
  loading: true,
  error: null,
  addItem: () => {},
  removeItem: () => {},
  refresh: async () => {},
});

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const { items, loading, error, add, remove, refresh } = useSavedList<WatchlistItem>("watchlist");
  return (
    <WatchlistContext.Provider value={{ items, loading, error, addItem: add, removeItem: remove, refresh }}>
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  return useContext(WatchlistContext);
}
