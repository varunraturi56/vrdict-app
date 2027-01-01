"use client";

import { useState, type ReactNode } from "react";
import { RotateCcw, Star, X } from "lucide-react";
import { posterUrl } from "@/lib/tmdb";
import { DEFAULT_TAGS, type WatchlistItem } from "@/lib/types";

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

const CELL = "flex items-center justify-center gap-1.5 h-12 w-full rounded-xl border font-body text-[15px] font-semibold transition-colors";
const OFF = "border-white/10 bg-white/[0.04] text-[#b9b6c3]";

/** Everything the user can set, as one-tap controls. Pass `seasons` to ask how many were watched. */
export function YourTake({ take, onChange, seasons = 0 }: { take: Take; onChange: (change: Partial<Take>) => void; seasons?: number }) {
  // The title's own tags lead, in an order fixed on opening so nothing jumps when tapped.
  const [allTags] = useState(() => [...new Set<string>([...take.tags, ...DEFAULT_TAGS])]);
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => String(thisYear - i));
  if (take.year_watched && !years.includes(take.year_watched)) years.push(take.year_watched);

  const rating = take.my_rating;
  const whole = Math.floor(rating);
  const hasHalf = rating > whole;
  const color = ratingColor(rating);

  return (
    <div className="mt-3 border-t border-white/10 pt-3 font-body">
      <div className="flex items-center gap-3 mb-2">
        <h3 className="flex-1 text-[15px] font-semibold text-white">Your rating</h3>
        <button
          type="button"
          aria-label="Add half a mark"
          aria-pressed={hasHalf}
          disabled={rating >= 10}
          onClick={() => onChange({ my_rating: hasHalf ? whole : whole + 0.5 })}
          className={`h-9 px-3.5 rounded-full border text-[15px] font-semibold transition-colors disabled:opacity-35 ${hasHalf ? "border-white/40 bg-white/15 text-white" : OFF}`}
        >
          +½
        </button>
        <span data-testid="rating" className="min-w-[3ch] text-right font-mono-stats text-2xl font-bold" style={{ color }}>{rating}</span>
      </div>
      <div className="grid grid-cols-10 gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((mark) => {
          const filled = mark <= whole;
          const half = hasHalf && mark === whole + 1;
          return (
            <button
              key={mark}
              type="button"
              aria-label={`Rate ${mark}`}
              aria-pressed={mark === whole}
              onClick={() => onChange({ my_rating: mark })}
              className={`h-11 rounded-lg text-[15px] font-bold transition-colors ${filled ? "text-[#08080e]" : half ? "text-white" : "text-[#b9b6c3]"}`}
              style={{ background: filled ? color : half ? `color-mix(in srgb, ${color} 45%, #16161f)` : "rgba(255,255,255,0.07)" }}
            >
              {mark}
            </button>
          );
        })}
      </div>

      <div className={`grid gap-2 mt-3 ${seasons > 0 ? "grid-cols-2" : "grid-cols-3"}`}>
        <button type="button" aria-pressed={take.recommended} onClick={() => onChange({ recommended: !take.recommended })} className={`${CELL} ${take.recommended ? "border-amber-400/60 bg-amber-400/15 text-amber-300" : OFF}`}>
          <Star size={17} fill={take.recommended ? "currentColor" : "none"} />Favourite
        </button>
        <button type="button" aria-pressed={take.rewatch} onClick={() => onChange({ rewatch: !take.rewatch })} className={`${CELL} ${take.rewatch ? "border-vr-blue-light/60 bg-vr-blue/20 text-vr-blue-light" : OFF}`}>
          <RotateCcw size={17} />Rewatch
        </button>
        <Picker label="Year watched" value={take.year_watched ?? ""} onChange={(year) => onChange({ year_watched: year || null })}>
          <option value="">No year</option>
          {years.map((year) => <option key={year} value={year}>{`Seen ${year}`}</option>)}
        </Picker>
        {seasons > 0 && (
          <Picker label="Seasons watched" value={String(take.seasons_watched)} onChange={(count) => onChange({ seasons_watched: Number(count) })}>
            {Array.from({ length: seasons }, (_, i) => i + 1).map((count) => <option key={count} value={count}>{count} of {seasons} seasons</option>)}
          </Picker>
        )}
      </div>

      <h3 className="mt-3 mb-2 text-[15px] font-semibold text-white">
        Tags {take.tags.length > 0 && <span className="font-medium text-[#a7a4b2]">({take.tags.length} chosen)</span>}
      </h3>
      <div role="group" aria-label="Tags" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 tv-grid-scroll">
        {allTags.map((tag) => {
          const on = take.tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={on}
              onClick={() => onChange({ tags: on ? take.tags.filter((t) => t !== tag) : [...take.tags, tag] })}
              className={`shrink-0 w-[128px] h-11 truncate rounded-xl border px-2 text-sm font-semibold transition-colors ${on ? "border-vr-violet/60 bg-vr-violet/20 text-vr-violet-light" : OFF}`}
            >
              {tag}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The phone's own picker, styled as one of the cells. */
function Picker({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${CELL} ${OFF} appearance-none px-2 [color-scheme:dark] [text-align-last:center]`}
    >
      {children}
    </select>
  );
}

const ACTION = "h-12 rounded-xl font-body text-base font-semibold transition-colors disabled:opacity-50";
export const primaryAction = `${ACTION} flex-1 px-4 bg-vr-blue text-[#04121b]`;
export const quietAction = `${ACTION} px-4 border border-white/10 text-[#cfcbd6]`;
export const dangerAction = `${ACTION} px-4 border border-red-500/30 text-red-400`;
