"use client";

import { useState, useEffect } from "react";
import {
  type TmdbSearchResult,
  type TmdbMovieDetail,
  type TmdbTvDetail,
  getDisplayTitle,
  getYear,
  normalizeGenres,
} from "@/lib/tmdb";
import { TitleSheet, YourTake, primaryAction, quietAction, type Take, type TitleFacts } from "@/components/title-sheet";
import type { Entry } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";

interface AddModalProps {
  result: TmdbSearchResult;
  onClose: () => void;
  /** Receives the saved library entry so callers can sync the entries context */
  onAdded: (entry: Entry) => void;
  onAddToWatchlist?: (result: TmdbSearchResult) => void;
  isInWatchlist?: boolean;
}

export function AddModal({ result, onClose, onAdded, onAddToWatchlist, isInWatchlist }: AddModalProps) {
  const [detail, setDetail] = useState<TmdbMovieDetail | TmdbTvDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form state
  const [take, setTake] = useState<Take>(() => ({
    my_rating: 7, tags: [], recommended: false, rewatch: false, seasons_watched: 0, year_watched: new Date().getFullYear().toString(),
  }));

  const isMovie = result.media_type === "movie";

  // Fetch full detail
  useEffect(() => {
    async function fetchDetail() {
      try {
        const res = await fetch(
          `/api/tmdb?action=detail&id=${result.id}&media_type=${result.media_type}`
        );
        if (!res.ok) {
          setDetail(null);
          return;
        }
        const data = await res.json();
        setDetail(data);
      } catch {
        setDetail(null);
      } finally {
        setLoading(false);
      }
    }
    fetchDetail();
  }, [result.id, result.media_type]);

  const movieDetail = detail as TmdbMovieDetail;
  const tvDetail = detail as TmdbTvDetail;
  const facts: TitleFacts | null = detail && {
    title: getDisplayTitle(result),
    poster: detail.poster_path,
    media_type: isMovie ? "movie" : "tv",
    year: getYear(result),
    runtime: isMovie ? movieDetail.runtime : null,
    seasons: isMovie ? 0 : tvDetail.number_of_seasons || 0,
    episodes: isMovie ? 0 : tvDetail.number_of_episodes || 0,
    tmdb_rating: detail.vote_average,
    imdb_id: (isMovie && movieDetail.imdb_id) || detail.external_ids?.imdb_id || null,
    genres: (detail.genres || []).map((g) => g.name),
    overview: detail.overview,
  };

  async function handleSave() {
    if (!detail) return;
    setSaving(true);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const entry = {
        user_id: user.id,
        tmdb_id: result.id,
        media_type: result.media_type,
        title: isMovie ? movieDetail.title : tvDetail.name,
        year: (isMovie ? movieDetail.release_date : tvDetail.first_air_date)?.substring(0, 4) || null,
        genres: normalizeGenres((detail.genres || []).map((g) => g.name)),
        poster: detail.poster_path,
        overview: detail.overview,
        tmdb_rating: Math.round((detail.vote_average || 0) * 10) / 10,
        runtime: isMovie ? movieDetail.runtime : (tvDetail.episode_run_time?.[0] || 0),
        seasons: isMovie ? 0 : tvDetail.number_of_seasons || 0,
        episodes: isMovie ? 0 : tvDetail.number_of_episodes || 0,
        season_episode_counts: isMovie
          ? []
          : (tvDetail.seasons || [])
              .filter((s) => s.season_number > 0)
              .sort((a, b) => a.season_number - b.season_number)
              .map((s) => s.episode_count),
        imdb_id: isMovie
          ? movieDetail.imdb_id || movieDetail.external_ids?.imdb_id || null
          : tvDetail.external_ids?.imdb_id || null,
        my_rating: take.my_rating,
        tags: take.tags,
        recommended: take.recommended,
        rewatch: take.rewatch,
        year_watched: take.year_watched,
      };

      const { data, error } = await supabase.from("entries").insert(entry).select().single();
      if (error || !data) {
        toast("Could not add to library.");
        return;
      }
      onAdded(data as Entry);
    } catch {
      toast("Could not add to library.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <TitleSheet
      facts={facts}
      onClose={onClose}
      actions={detail && (
        <>
          {onAddToWatchlist && !isInWatchlist && (
            <button onClick={() => { onAddToWatchlist(result); onClose(); }} className={quietAction}>+ Watchlist</button>
          )}
          <button onClick={handleSave} disabled={saving} className={primaryAction}>{saving ? "Adding..." : "Add to Library"}</button>
        </>
      )}
    >
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-vr-blue/30 border-t-vr-blue rounded-full animate-spin" />
        </div>
      ) : detail ? (
        <YourTake take={take} onChange={(change) => setTake((now) => ({ ...now, ...change }))} />
      ) : (
        <p className="py-16 text-center font-body text-[#a7a4b2]">Failed to load details</p>
      )}
    </TitleSheet>
  );
}
