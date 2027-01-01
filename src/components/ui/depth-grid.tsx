"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { attachPosterDepth } from "@/lib/poster-depth";
import styles from "./depth-grid.module.css";

/** The phone's three-across poster grid, with depth as it scrolls. `items` is what it shows, so it can measure again when that changes. */
export function DepthGrid({ items, children }: { items: unknown; children: ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => attachPosterDepth(grid.current!, styles.gloss), [items]);
  return <div ref={grid} className={`${styles.grid} grid grid-cols-3 sm:grid-cols-4 gap-0.5`}>{children}</div>;
}

/** The part of a grid cell that moves. Everything drawn on the poster goes inside it. */
export const DepthPoster = ({ children }: { children: ReactNode }) => <div data-poster className={styles.poster}>{children}</div>;
