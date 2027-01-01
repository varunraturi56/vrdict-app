"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { normalizeGenres, posterUrl } from "@/lib/tmdb";
import type { Entry } from "@/lib/types";
import styles from "./top-tens-carousel.module.css";

/** How far apart neighbouring posters sit, as a share of a poster's width. */
const SPACING = 0.66;
const DRAG_STARTS_AT = 6;
const LONG_ENOUGH = 45;

/** Steps from the front poster to poster i, the short way round. */
const stepsAway = (i: number, front: number, count: number) => ((((i - front) % count) + count * 1.5) % count) - count / 2;

/** The top ten films or shows, as posters turning in 3D with the full list underneath. */
export function TopTensCarousel({ films, shows }: { films: Entry[]; shows: Entry[] }) {
  const [kind, setKind] = useState<"Films" | "Shows">(films.length > 0 ? "Films" : "Shows");
  return (
    <>
      <div className={styles.kinds} role="group" aria-label="Which list">
        {(["Films", "Shows"] as const).map((name) => (
          <button key={name} aria-pressed={kind === name} onClick={() => setKind(name)}>{name}</button>
        ))}
      </div>
      <Carousel key={kind} items={kind === "Films" ? films : shows} kind={kind.toLowerCase()} />
    </>
  );
}

function Carousel({ items, kind }: { items: Entry[]; kind: string }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; card: number; moved: number } | null>(null);
  const count = items.length;
  const front = Math.min(at, count - 1);
  const now = items[front];

  /** Turns the ring so that `position` faces the viewer. Fractions are used while a finger drags it. */
  const turnTo = (position: number) => {
    const cards = [...(stage.current?.children ?? [])] as HTMLElement[];
    const width = cards[0]?.offsetWidth ?? 0;
    cards.forEach((card, i) => {
      const steps = stepsAway(i, position, count);
      const away = Math.abs(steps), side = Math.sign(steps);
      const near = Math.min(away, 1), far = Math.max(0, away - 1);
      card.style.transform = `translate3d(${side * width * (near * SPACING + far * 0.27)}px, 0, ${-near * 130 - far * 70}px) rotateY(${-side * near * 48}deg)`;
      card.style.zIndex = String(100 - Math.round(away * 10));
      card.style.opacity = away > 2.5 ? "0" : "1";
      card.style.setProperty("--shade", String(near * 0.5 + Math.min(far, 1) * 0.2));
    });
  };
  useLayoutEffect(() => {
    turnTo(front);
    const again = () => turnTo(front);
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  });

  useEffect(() => {
    if (!stage.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([seen]) => setInView(seen.isIntersecting), { threshold: 0.4 });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  if (!now) return <p className={styles.empty}>No {kind} yet</p>;

  const go = (index: number) => setAt((index + count) % count);
  const draggedBy = (moved: number) => moved / ((stage.current!.children[0] as HTMLElement).offsetWidth * SPACING || 1);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>("[data-card]");
    press.current = { x: event.clientX, card: card ? Number(card.dataset.card) : front, moved: 0 };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setHeld(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!press.current) return;
    press.current.moved = event.clientX - press.current.x;
    if (Math.abs(press.current.moved) < DRAG_STARTS_AT) return;
    event.currentTarget.dataset.dragging = "";
    turnTo(front - draggedBy(press.current.moved));
  };
  const release = (cancelled: boolean) => {
    const pressed = press.current;
    if (!pressed) return;
    press.current = null;
    delete stage.current!.dataset.dragging;
    setHeld(false);
    if (cancelled) return turnTo(front);
    if (Math.abs(pressed.moved) < DRAG_STARTS_AT) return go(pressed.card);
    // At least one poster for a real swipe, at most the two that can be seen on that side.
    const far = Math.max(-2, Math.min(2, Math.round(-draggedBy(pressed.moved))));
    const step = far || (Math.abs(pressed.moved) > LONG_ENOUGH ? -Math.sign(pressed.moved) : 0);
    if (step) go(front + step);
    else turnTo(front);
  };
  const pickFromList = (index: number) => {
    go(index);
    stage.current?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  };

  return (
    <>
      <div className={styles.glow} aria-hidden="true">
        {now.poster && <div key={now.id} style={{ backgroundImage: `url(${posterUrl(now.poster, "small")})` }} />}
      </div>

      <div ref={stage} className={styles.stage} role="group" aria-roledescription="carousel" aria-label={`Top ten posters, ${kind}. Swipe to move.`} tabIndex={0}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => release(false)} onPointerCancel={() => release(true)}
        onKeyDown={(event) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (step) go(front + step); }}>
        {items.map((entry, i) => (
          <div key={entry.id} data-card={i} data-front={i === front || undefined} className={styles.card}>
            {entry.poster ? <img src={posterUrl(entry.poster)} alt="" draggable={false} decoding="async" /> : <span>{entry.title}</span>}
          </div>
        ))}
      </div>

      <div key={now.id} className={styles.now} data-testid="top-ten-now">
        <b>{front + 1}</b>
        <div>
          <h2>{now.title}</h2>
          <p><strong>{now.my_rating.toFixed(1)}</strong> {now.year}</p>
          <p>{normalizeGenres(now.genres ?? []).slice(0, 2).join(", ")}</p>
        </div>
      </div>

      <div className={styles.controls}>
        <button aria-label="Previous" onClick={() => go(front - 1)}><ChevronLeft /></button>
        <span className={styles.timer}>
          {playing && <i key={now.id} data-testid="top-ten-timer" style={{ animationPlayState: held || !inView ? "paused" : "running" }} onAnimationEnd={() => go(front + 1)} />}
        </span>
        <button aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}</button>
        <button aria-label="Next" onClick={() => go(front + 1)}><ChevronRight /></button>
      </div>

      <section className={styles.list}>
        <h3>{count === 10 ? "All ten" : "The list"}</h3>
        <p>Ranked by your mark. Equal marks go to the higher TMDB score.</p>
        <ol>
          {items.map((entry, i) => (
            <li key={entry.id}>
              <button aria-current={i === front || undefined} onClick={() => pickFromList(i)}>
                <b>{i + 1}</b>
                {entry.poster ? <img src={posterUrl(entry.poster, "small")} alt="" loading="lazy" decoding="async" /> : <i />}
                <span>{entry.title}<small>{entry.year}</small></span>
                <strong>{entry.my_rating.toFixed(1)}</strong>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
