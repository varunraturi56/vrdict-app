"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronRight, RotateCcw, Star, X } from "lucide-react";
import { posterUrl } from "@/lib/tmdb";
import { DEFAULT_TAGS, type WatchlistItem } from "@/lib/types";
import styles from "./title-sheet.module.css";

/** What the pop-up says about a title, whichever list it came from. */
export type TitleFacts = Pick<
  WatchlistItem,
  "title" | "poster" | "media_type" | "year" | "runtime" | "seasons" | "episodes" | "tmdb_rating" | "imdb_id" | "genres" | "overview"
>;

/** The pop-up shared by Library, Watchlist and Add: the facts on top, `children` below, `actions` always in view. */
export function TitleSheet({ facts, onClose, actions, children }: { facts: TitleFacts | null; onClose: () => void; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 lg:px-40 lg:py-16">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-modal-backdrop" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={facts?.title ?? "Details"} className="relative flex flex-col w-full max-w-lg max-h-full overflow-hidden rounded-2xl border border-white/10 bg-bg-card animate-modal-enter">
        <div className="h-px shrink-0" style={{ background: "linear-gradient(90deg, transparent 5%, #38bdf8 30%, #a78bfa 70%, transparent 95%)" }} />
        <button onClick={onClose} aria-label="Close" className="absolute top-1.5 right-1.5 z-10 grid place-items-center w-11 h-11 rounded-full text-[#a7a4b2] hover:text-white transition-colors"><X size={20} /></button>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4">
          {facts && <Facts facts={facts} />}
          {children}
        </div>
        {actions && <div className="flex shrink-0 gap-2.5 border-t border-white/10 px-4 py-3">{actions}</div>}
      </div>
    </div>
  );
}

function Facts({ facts }: { facts: TitleFacts }) {
  const [expanded, setExpanded] = useState(false);
  const isMovie = facts.media_type === "movie";
  const length = isMovie
    ? facts.runtime ? `${facts.runtime} min` : null
    : facts.seasons > 0 ? `${facts.seasons} ${facts.seasons === 1 ? "season" : "seasons"}, ${facts.episodes} episodes` : null;
  const isLong = (facts.overview?.length ?? 0) > 150;

  return (
    <>
      <div className="flex gap-4">
        {facts.poster ? (
          <img src={posterUrl(facts.poster, "medium")} alt="" className="w-[92px] h-[138px] shrink-0 rounded-lg object-cover bg-bg-deep" />
        ) : (
          <div className="grid place-items-center w-[92px] h-[138px] shrink-0 rounded-lg bg-bg-deep text-xs text-[#a7a4b2]">No poster</div>
        )}
        <div className="min-w-0 flex-1 self-center font-body text-[15px] leading-snug text-[#b9b6c3]">
          <h2 className="pr-8 mb-1.5 font-display text-lg font-semibold leading-tight text-white">{facts.title}</h2>
          <p>{[isMovie ? "Film" : "TV", facts.year, length].filter(Boolean).join(" · ")}</p>
          <p>{facts.genres?.slice(0, 3).join(", ")}</p>
          <p className="flex gap-4 mt-1">
            {!!facts.tmdb_rating && <span className="font-semibold text-vr-blue-light">TMDB {Number(facts.tmdb_rating).toFixed(1)}</span>}
            {facts.imdb_id && <a href={`https://www.imdb.com/title/${facts.imdb_id}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">IMDb</a>}
          </p>
        </div>
      </div>
      {facts.overview && (
        <div className="mt-3 font-body text-[15px] leading-normal text-[#cfcbd6]">
          <p className={isLong && !expanded ? "line-clamp-3" : ""}>{facts.overview}</p>
          {isLong && (
            <button onClick={() => setExpanded(!expanded)} className="-ml-2 px-2 py-1.5 font-semibold text-vr-blue-light">{expanded ? "Less" : "More"}</button>
          )}
        </div>
      )}
    </>
  );
}

/** The user's own side of a library entry. */
export interface Take {
  my_rating: number;
  tags: string[];
  recommended: boolean;
  rewatch: boolean;
  year_watched: string | null;
  seasons_watched: number;
}

function ratingColor(value: number): string {
  if (value <= 4) return "#ef4444";
  if (value <= 6) return "#ffb800";
  if (value <= 8) return "#0ea5e9";
  return "#39ff14";
}

const CELL = "flex items-center h-12 w-full rounded-xl border font-body text-[15px] font-semibold transition-colors";
const OFF = "border-white/10 bg-white/[0.04] text-[#b9b6c3]";
const LABEL = "block mb-1.5 text-[15px] font-semibold text-white";

/** Everything the user can set. Pass `seasons` to ask how many were watched. */
export function YourTake({ take, onChange, seasons = 0 }: { take: Take; onChange: (change: Partial<Take>) => void; seasons?: number }) {
  const [choosingTags, setChoosingTags] = useState(false);
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => String(thisYear - i));
  if (take.year_watched && !years.includes(take.year_watched)) years.push(take.year_watched);
  const color = ratingColor(take.my_rating);

  return (
    <div className="mt-3 border-t border-white/10 pt-3 font-body">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[15px] font-semibold text-white">Your rating</h3>
        <p className="text-[15px] text-[#a7a4b2]">
          <span data-testid="rating" className="font-mono-stats text-2xl font-bold" style={{ color }}>{take.my_rating}</span> / 10
        </p>
      </div>
      <input
        type="range" min="1" max="10" step="0.5"
        aria-label="Your rating"
        value={take.my_rating}
        onChange={(e) => onChange({ my_rating: Number(e.target.value) })}
        className={styles.rating}
        style={{ "--tone": color, "--at": (take.my_rating - 1) / 9 } as React.CSSProperties}
      />

      <div className="grid grid-cols-2 gap-x-2.5 gap-y-3 mt-2">
        <button type="button" aria-pressed={take.recommended} onClick={() => onChange({ recommended: !take.recommended })} className={`${CELL} justify-center gap-2 ${take.recommended ? "border-amber-400/60 bg-amber-400/15 text-amber-300" : OFF}`}>
          <Star size={17} fill={take.recommended ? "currentColor" : "none"} />Favourite
        </button>
        <button type="button" aria-pressed={take.rewatch} onClick={() => onChange({ rewatch: !take.rewatch })} className={`${CELL} justify-center gap-2 ${take.rewatch ? "border-vr-blue-light/60 bg-vr-blue/20 text-vr-blue-light" : OFF}`}>
          <RotateCcw size={17} />Rewatch
        </button>
        <Dropdown
          label="Year watched"
          value={take.year_watched ?? ""}
          options={[{ key: "", label: "Not set" }, ...years.map((year) => ({ key: year, label: year }))]}
          onChange={(year) => onChange({ year_watched: year || null })}
        />
        {seasons > 0 && (
          <Dropdown
            label="Seasons watched"
            value={String(take.seasons_watched)}
            options={Array.from({ length: seasons }, (_, i) => ({ key: String(i + 1), label: `${i + 1} of ${seasons}` }))}
            onChange={(count) => onChange({ seasons_watched: Number(count) })}
          />
        )}
        <div className={seasons > 0 ? "col-span-2" : ""}>
          <span className={LABEL}>Tags</span>
          <button type="button" aria-label={`Tags: ${take.tags.join(", ") || "none"}`} onClick={() => setChoosingTags(true)} className={`${CELL} ${OFF} justify-between gap-2 px-3.5`}>
            <span className={`truncate ${take.tags.length > 0 ? "text-vr-violet-light" : ""}`}>{take.tags.join(", ") || "Choose tags"}</span>
            <ChevronRight size={17} className="shrink-0" />
          </button>
        </div>
      </div>
      {choosingTags && <TagScreen chosen={take.tags} onChange={(tags) => onChange({ tags })} onDone={() => setChoosingTags(false)} />}
    </div>
  );
}

/** A labelled field whose list opens upwards, over the rating, so the pop-up's buttons never cover it. */
function Dropdown({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: { key: string; label: string }[];
  onChange: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const shown = options.find((option) => option.key === value)?.label ?? value;

  useEffect(() => {
    if (!open) return;
    const chosen = list.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (list.current && chosen) list.current.scrollTop = chosen.offsetTop - 88;
    const closeOutside = (e: PointerEvent) => { if (!field.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <div>
      <span className={LABEL}>{label}</span>
      <div ref={field} className="relative">
        <button type="button" aria-label={`${label}: ${shown}`} aria-expanded={open} onClick={() => setOpen(!open)} className={`${CELL} justify-between px-3.5 ${open ? "border-vr-blue-light/60 bg-vr-blue/10 text-white" : OFF}`}>
          {shown}
          <ChevronDown size={17} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
          <div ref={list} className="absolute bottom-full left-0 z-10 mb-1.5 w-full max-h-[220px] overflow-y-auto overscroll-contain rounded-xl border border-white/15 bg-[#1a1a25] shadow-[0_8px_30px_rgba(0,0,0,0.7)] tv-grid-scroll">
            {options.map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={option.key === value}
                onClick={() => { onChange(option.key); setOpen(false); }}
                className={`flex h-11 w-full items-center justify-between px-3.5 text-[15px] font-semibold ${option.key === value ? "bg-vr-blue/15 text-vr-blue-light" : "text-[#cfcbd6]"}`}
              >
                {option.label}
                {option.key === value && <Check size={16} />}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Covers the pop-up with every tag at once. Choices apply as they are tapped. */
function TagScreen({ chosen, onChange, onDone }: { chosen: string[]; onChange: (tags: string[]) => void; onDone: () => void }) {
  // The title's own tags lead, in an order fixed on opening so nothing jumps when tapped.
  const [tags] = useState(() => [...new Set<string>([...chosen, ...DEFAULT_TAGS])]);
  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-bg-card animate-drawer-enter">
      <h3 className="shrink-0 px-4 pt-4 pb-3 font-display text-lg font-semibold text-white">Choose tags</h3>
      <div role="group" aria-label="Tags" className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto overscroll-contain px-4 pb-4">
        {tags.map((tag) => {
          const on = chosen.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? chosen.filter((t) => t !== tag) : [...chosen, tag])}
              className={`flex h-11 min-w-0 items-center justify-between gap-1 rounded-xl border px-3 text-[15px] font-semibold transition-colors ${on ? "border-vr-violet/60 bg-vr-violet/20 text-vr-violet-light" : OFF}`}
            >
              <span className="truncate">{tag}</span>
              {on && <Check size={16} className="shrink-0" />}
            </button>
          );
        })}
      </div>
      <div className="flex shrink-0 border-t border-white/10 px-4 py-3">
        <button type="button" onClick={onDone} className={primaryAction}>Done</button>
      </div>
    </div>
  );
}

const ACTION = "h-12 rounded-xl font-body text-base font-semibold transition-colors disabled:opacity-50";
export const primaryAction = `${ACTION} flex-1 px-4 bg-vr-blue text-[#04121b]`;
export const quietAction = `${ACTION} px-4 border border-white/10 text-[#cfcbd6]`;
export const dangerAction = `${ACTION} px-4 border border-red-500/30 text-red-400`;
