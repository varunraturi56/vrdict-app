"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { MobileHome } from "@/components/library/mobile-home";
import { MobileDropdown } from "@/components/ui/mobile-dropdown";
import { MobilePosterGrid } from "@/components/ui/mobile-poster-grid";
import { MobileHero } from "@/components/ui/mobile-hero";
import { MAJOR_GENRES, type Entry } from "@/lib/types";
import type { SortKey } from "@/hooks/use-library-filters";
import { SORT_OPTIONS } from "@/hooks/use-library-filters";

interface MobileViewProps {
  isHome: boolean;
  entries: Entry[];
  filteredEntries: Entry[];
  heroEntry: Entry | null;
  movieCount: number;
  tvCount: number;
  mediaTab: string;
  genreFilter: string | null;
  tagFilter: string | null;
  searchQuery: string;
  sortBy: SortKey;
  topTags: string[];
  setGenreFilter: (v: string | null) => void;
  setTagFilter: (v: string | null) => void;
  setSearchQuery: (v: string) => void;
  setSortBy: (v: SortKey) => void;
  onSelectEntry: (entry: Entry) => void;
}

export function LibraryMobileView(props: MobileViewProps) {
  const {
    isHome, entries, filteredEntries, heroEntry,
    movieCount, tvCount, mediaTab,
    genreFilter, tagFilter, searchQuery, sortBy, topTags,
    setGenreFilter, setTagFilter, setSearchQuery, setSortBy,
    onSelectEntry,
  } = props;

  const isMovie = mediaTab === "movie";

  if (isHome) {
    return <MobileHome entries={entries} />;
  }

  return (
    <>
      {/* Hero banner */}
      {heroEntry && (
        <MobileHero
          item={heroEntry}
          eyebrow="From your collection"
          rgb={heroEntry.media_type === "movie" ? "14,165,233" : "139,92,246"}
          onSelect={() => onSelectEntry(heroEntry)}
          facts={<><b>{Number(heroEntry.my_rating)}/10</b> {heroEntry.year} <span>{heroEntry.genres?.slice(0, 2).join(", ")}</span></>}
        />
      )}

      {/* Movies/TV tabs */}
      <div className="flex justify-center mb-2 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Link
            href="/?tab=movie"
            scroll={false}
            className={`px-4 py-1.5 rounded-[20px] text-xs font-display uppercase tracking-wider transition-all whitespace-nowrap ${
              isMovie
                ? "bg-gradient-to-br from-vr-blue to-vr-blue-dark text-white"
                : "text-[#5c5954] hover:text-[#9a968e]"
            }`}
          >
            🎬 Movies <span className="font-mono-stats text-[10px] ml-1 px-1.5 py-0.5 rounded-full bg-white/10">{movieCount}</span>
          </Link>
          <Link
            href="/?tab=tv"
            scroll={false}
            className={`px-4 py-1.5 rounded-[20px] text-xs font-display uppercase tracking-wider transition-all whitespace-nowrap ${
              !isMovie
                ? "bg-gradient-to-br from-vr-violet to-vr-violet-dark text-white"
                : "text-[#5c5954] hover:text-[#9a968e]"
            }`}
          >
            📺 TV Shows <span className="font-mono-stats text-[10px] ml-1 px-1.5 py-0.5 rounded-full bg-white/10">{tvCount}</span>
          </Link>
        </div>
      </div>

      {/* Filter dropdowns */}
      <div className="space-y-1.5 mb-1 flex-shrink-0">
        <div className="flex items-center gap-2">
          <MobileDropdown
            value={genreFilter || ""}
            options={[{ key: "", label: "All Genres" }, ...MAJOR_GENRES.map((g) => ({ key: g, label: g }))]}
            onChange={(v) => setGenreFilter(v || null)}
            className="flex-1"
            rgb={isMovie ? "14,165,233" : "139,92,246"}
          />
          {topTags.length > 0 && (
            <MobileDropdown
              value={tagFilter || ""}
              options={[{ key: "", label: "All Tags" }, ...topTags.map((t) => ({ key: t, label: t }))]}
              onChange={(v) => setTagFilter(v || null)}
              className="flex-1"
              rgb={isMovie ? "14,165,233" : "139,92,246"}
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-display text-[8px] uppercase tracking-wider text-[#5c5954] shrink-0">Sort by:</span>
          <MobileDropdown
            value={sortBy}
            options={SORT_OPTIONS.map((o) => ({ key: o.key, label: o.label }))}
            onChange={(v) => setSortBy(v as SortKey)}
            rgb={isMovie ? "14,165,233" : "139,92,246"}
          />
          <div className="relative flex-1">
            <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5c5954]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full h-7 rounded-lg border border-border-glow/30 bg-[#0e0e14] pl-8 pr-3 font-body text-[10px] text-[#e8e4dc] placeholder:text-[#5c5954]/50 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Poster grid */}
      <div className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto pb-20">
        <MobilePosterGrid items={filteredEntries} onSelect={onSelectEntry} starred={(entry) => entry.recommended} />
      </div>
    </>
  );
}
