"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";
import { TitleSheet, YourTake, dangerAction, primaryAction, type Take } from "@/components/title-sheet";
import type { Entry } from "@/lib/types";

export function EntryDetailModal({
  entry, onClose, onUpdate, onDelete,
}: {
  entry: Entry;
  onClose: () => void;
  onUpdate: (updated: Entry) => void;
  onDelete: (id: string) => void;
}) {
  const isTv = entry.media_type === "tv";
  const [take, setTake] = useState<Take>({
    my_rating: Number(entry.my_rating),
    tags: entry.tags || [],
    recommended: entry.recommended,
    rewatch: entry.rewatch,
    seasons_watched: entry.seasons_watched > 0 ? entry.seasons_watched : (isTv ? entry.seasons : 0),
    year_watched: entry.year_watched || null,
  });
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleSave() {
    setSaving(true);
    const supabase = createClient();
    const { data, error } = await supabase.from("entries").update(take).eq("id", entry.id).select().single();
    setSaving(false);
    if (!error && data) onUpdate(data as Entry);
    else toast("Save failed — your changes were not stored.");
    // modal stays open on failure so edits are not lost
  }

  async function handleDelete() {
    const supabase = createClient();
    const { error } = await supabase.from("entries").delete().eq("id", entry.id);
    if (error) {
      toast("Delete failed — entry was not removed.");
      setConfirmDelete(false);
      return;
    }
    onDelete(entry.id);
  }

  return (
    <TitleSheet
      facts={entry}
      onClose={onClose}
      actions={
        <>
          {confirmDelete
            ? <button onClick={handleDelete} className={`${dangerAction} bg-red-500/20`}>Confirm</button>
            : <button onClick={() => setConfirmDelete(true)} className={dangerAction}>Remove</button>}
          <button onClick={handleSave} disabled={saving} className={primaryAction}>{saving ? "Saving..." : "Save"}</button>
        </>
      }
    >
      <YourTake take={take} onChange={(change) => setTake((now) => ({ ...now, ...change }))} seasons={isTv ? entry.seasons : 0} />
    </TitleSheet>
  );
}
