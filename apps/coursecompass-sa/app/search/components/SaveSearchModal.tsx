"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Bookmark, X } from "lucide-react";
import type { SavedSearch, SearchFilters } from "@/lib/search/search-types";
import { savedSearchFormSchema, savedSearchFromForm, type SavedSearchFormInput } from "@/lib/search/search-utils";

export function SaveSearchModal({ open, query, filters, onClose, onSave }: { open: boolean; query: string; filters: SearchFilters; onClose: () => void; onSave: (savedSearch: SavedSearch) => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<SavedSearchFormInput>({ resolver: zodResolver(savedSearchFormSchema), defaultValues: { name: query || "My course search" } });

  useEffect(() => {
    if (open) reset({ name: query || "My course search" });
  }, [open, query, reset]);
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) { if (event.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return <div className="save-search-modal" role="dialog" aria-modal="true" aria-labelledby="save-search-title"><button aria-label="Close save search dialog" className="save-search-scrim" onClick={onClose} /><form onSubmit={handleSubmit((values) => { onSave(savedSearchFromForm(values, query, filters)); onClose(); })}>
    <header><span><Bookmark size={21} /></span><div><h2 id="save-search-title">Save this search</h2><p>Keep this query and its filters on this device.</p></div><button aria-label="Close dialog" onClick={onClose} type="button"><X size={20} /></button></header>
    <div className="save-search-fields"><label><span>Search name</span><input autoFocus {...register("name")} aria-invalid={Boolean(errors.name)} />{errors.name ? <small role="alert">{errors.name.message}</small> : null}</label></div>
    <footer><button onClick={onClose} type="button">Cancel</button><button disabled={isSubmitting} type="submit"><Bookmark size={15} />Save search</button></footer>
  </form></div>;
}
