"use client";

import { useState, type ReactNode } from "react";
import { posterUrl } from "@/lib/tmdb";
import { ROTATION_INTERVAL_MS } from "@/hooks/use-hero-rotation";
import styles from "./mobile-hero.module.css";

export interface HeroItem {
  id: string | number;
  title: string;
  poster: string | null;
}

interface MobileHeroProps {
  item: HeroItem;
  /** Small line above the title, such as "On your watchlist" */
  eyebrow: string;
  /** Rating, year and genres */
  facts: ReactNode;
  /** The screen's accent colour, as "r,g,b" */
  rgb: string;
  onSelect: () => void;
}

/** The banner on top of the phone lists. Each title slides in as the last one slides out. */
export function MobileHero({ item, eyebrow, facts, rgb, onSelect }: MobileHeroProps) {
  const now = { item, eyebrow, facts };
  const [slides, setSlides] = useState({ current: now, leaving: null as typeof now | null });
  if (slides.current.item.id !== item.id) setSlides({ current: now, leaving: slides.current });

  const { leaving } = slides;
  return (
    <button type="button" onClick={onSelect} className={styles.banner} style={{ "--rgb": rgb } as React.CSSProperties}>
      {leaving && leaving.item.id !== item.id && <Slide key={leaving.item.id} {...leaving} leaving />}
      <Slide key={item.id} {...now} />
    </button>
  );
}

function Slide({ item, eyebrow, facts, leaving = false }: { item: HeroItem; eyebrow: string; facts: ReactNode; leaving?: boolean }) {
  const poster = posterUrl(item.poster, "small");
  return (
    <span data-slide aria-hidden={leaving || undefined} className={`${styles.slide} ${leaving ? styles.leaving : ""}`}>
      <span className={styles.wash}>
        {poster && <span className={styles.backdrop} style={{ backgroundImage: `url(${poster})` }} />}
      </span>
      <span className={styles.content}>
        {poster && <img src={poster} alt="" className={styles.poster} />}
        <span className={styles.text}>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <span className={styles.title}>{item.title}</span>
          <span className={styles.facts}>{facts}</span>
          <span className={styles.timer} style={{ animationDuration: `${ROTATION_INTERVAL_MS}ms` }} />
        </span>
      </span>
    </span>
  );
}
