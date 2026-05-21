import React, { useDeferredValue, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { ErrorState } from "../components/ErrorState";
import { Pagination } from "../components/Pagination";
import { fetchItems } from "../lib/api";
import {
  ApiError,
  createAdminItem,
  deleteAdminItem,
  fetchTaxonomy,
  fetchAdminProfile,
  fetchAdminStats,
  updateAdminItem,
  uploadAdminThumbnail,
  uploadItemThumbnail,
  bulkDeleteAdminItems,
} from "../lib/adminApi";
import type { AdminItemDraft, AdminItemPayload } from "../types/admin";
import type { TravelItem } from "../types/api";
import { AdminShell } from "./AdminShell";

type AdminManagePageProps = {
  token: string;
  onLogout: () => void;
};

const PAGE_SIZE = 100;
const URL_FIELDS: Array<keyof Pick<
  AdminItemDraft,
  "catchtable_url" | "google_map_pin_url" | "naver_map_pin_url"
>> = ["catchtable_url", "google_map_pin_url", "naver_map_pin_url"];

const EMPTY_DRAFT: AdminItemDraft = {
  name: "",
  category_raw: "",
  price: "",
  remark: "",
  shop_name: "",
  local_shop_name: "",
  source: "",
  ytlink: "",
  youtube_channel_name: "",
  youtube_title: "",
  youtube_publish_date: "",
  script: "",
  catchtable_url: "",
  google_map_pin_url: "",
  naver_map_pin_url: "",
  rating: "",
  location_summary: "",
  continent: "",
  country: "",
  region: "",
  district: "",
  custom_thumbnail_path: "",
  custom_thumbnail_url: "",
  clear_custom_thumbnail: false,
};

function toDraft(item: TravelItem): AdminItemDraft {
  return {
    name: item.name,
    category_raw: item.category_raw,
    price: item.price,
    remark: item.remark,
    shop_name: item.shop_name,
    local_shop_name: item.local_shop_name ?? "",
    source: item.source,
    ytlink: item.ytlink,
    youtube_channel_name: item.youtube_channel_name ?? "",
    youtube_title: item.youtube_title ?? "",
    youtube_publish_date: item.youtube_publish_date ?? "",
    script: item.script ?? "",
    catchtable_url: item.catchtable_url ?? "",
    google_map_pin_url: item.google_map_pin_url ?? "",
    naver_map_pin_url: item.naver_map_pin_url ?? "",
    rating: item.rating && item.rating !== "NA" ? item.rating : "",
    location_summary:
      item.location_summary && item.location_summary !== "NA" ? item.location_summary : "",
    continent: item.continent && item.continent !== "NA" ? item.continent : "",
    country: item.country && item.country !== "NA" ? item.country : "",
    region: item.region && item.region !== "NA" ? item.region : "",
    district: item.district && item.district !== "NA" ? item.district : "",
    custom_thumbnail_path: "",
    custom_thumbnail_url: item.custom_thumbnail_url ?? "",
    clear_custom_thumbnail: false,
  };
}

function toPayload(draft: AdminItemDraft): AdminItemPayload {
  const payload: AdminItemPayload = {
    name: draft.name.trim(),
    category_raw: draft.category_raw.trim(),
    price: draft.price.trim(),
    remark: draft.remark.trim(),
    shop_name: draft.shop_name.trim(),
    local_shop_name: draft.local_shop_name.trim() || null,
    source: draft.source.trim(),
    ytlink: draft.ytlink.trim(),
    youtube_channel_name: draft.youtube_channel_name.trim() || null,
    youtube_title: draft.youtube_title.trim() || null,
    youtube_publish_date: draft.youtube_publish_date.trim() || null,
    script: draft.script.trim() || null,
    catchtable_url: draft.catchtable_url.trim() || null,
    google_map_pin_url: draft.google_map_pin_url.trim() || null,
    naver_map_pin_url: draft.naver_map_pin_url.trim() || null,
    rating: draft.rating.trim() ? Number(draft.rating) : null,
    location_summary: draft.location_summary.trim() || null,
    continent: draft.continent.trim() || null,
    country: draft.country.trim() || null,
    region: draft.region.trim() || null,
    district: draft.district.trim() || null,
  };
  if (draft.custom_thumbnail_path.trim()) {
    payload.custom_thumbnail_path = draft.custom_thumbnail_path.trim();
  }
  if (draft.clear_custom_thumbnail) {
    payload.clear_custom_thumbnail = true;
  }
  return payload;
}

function formatRating(rating?: string | null) {
  return rating && rating !== "NA" ? rating : "NA";
}

function validateDraft(draft: AdminItemDraft): string | null {
  if (!draft.name.trim() || !draft.category_raw.trim()) {
    return "Name and category are required.";
  }

  if (draft.youtube_publish_date.trim() && Number.isNaN(Date.parse(draft.youtube_publish_date))) {
    return "YouTube publish date must use YYYY-MM-DD.";
  }

  for (const field of URL_FIELDS) {
    const value = draft[field].trim();
    const label = field.replace(/_/g, " ");
    if (!value) continue;
    try {
      const parsed = new URL(value);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        return `${label} must start with http:// or https://.`;
      }
    } catch {
      return `${label} must be a valid URL.`;
    }
  }

  return null;
}

export function AdminManagePage({ token, onLogout }: AdminManagePageProps) {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editorMode, setEditorMode] = useState<"create" | "edit" | null>(null);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [draft, setDraft] = useState<AdminItemDraft>(EMPTY_DRAFT);
  const [saveError, setSaveError] = useState("");
  const [savePending, setSavePending] = useState(false);
  const [deletePendingId, setDeletePendingId] = useState<number | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState("");
  const deferredQuery = useDeferredValue(query);

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeletePending, setBulkDeletePending] = useState(false);

  const inlineUploadInputRef = React.useRef<HTMLInputElement>(null);
  const [inlineUploadTargetId, setInlineUploadTargetId] = useState<number | null>(null);
  const [inlineUploadPendingId, setInlineUploadPendingId] = useState<number | null>(null);
  const [inlineFieldPendingKey, setInlineFieldPendingKey] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: ["admin", "profile", token],
    queryFn: () => fetchAdminProfile(token),
    retry: false,
  });
  const statsQuery = useQuery({
    queryKey: ["admin", "stats", token],
    queryFn: () => fetchAdminStats(token),
    retry: false,
  });
  const countryOptionsQuery = useQuery({
    queryKey: ["admin", "taxonomy", "country", token],
    queryFn: () => fetchTaxonomy(token, "country"),
    retry: false,
  });
  const regionOptionsQuery = useQuery({
    queryKey: ["admin", "taxonomy", "region", token],
    queryFn: () => fetchTaxonomy(token, "region"),
    retry: false,
  });
  const districtOptionsQuery = useQuery({
    queryKey: ["admin", "taxonomy", "district", token],
    queryFn: () => fetchTaxonomy(token, "district"),
    retry: false,
  });
  const itemsQuery = useQuery({
    queryKey: ["admin", "items", deferredQuery, page],
    queryFn: () =>
      fetchItems({
        q: deferredQuery || undefined,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: (previousData) => previousData,
  });

  useEffect(() => {
    const authError =
      profileQuery.error ??
      statsQuery.error ??
      countryOptionsQuery.error ??
      regionOptionsQuery.error ??
      districtOptionsQuery.error;
    if (authError instanceof ApiError && authError.status === 401) {
      onLogout();
    }
  }, [
    countryOptionsQuery.error,
    districtOptionsQuery.error,
    onLogout,
    profileQuery.error,
    regionOptionsQuery.error,
    statsQuery.error,
  ]);

  useEffect(() => {
    if (!thumbnailFile) {
      setThumbnailPreviewUrl("");
      return;
    }

    const objectUrl = URL.createObjectURL(thumbnailFile);
    setThumbnailPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [thumbnailFile]);

  function openCreateEditor() {
    setEditorMode("create");
    setEditingItemId(null);
    setDraft(EMPTY_DRAFT);
    setThumbnailFile(null);
    setSaveError("");
  }

  function openEditEditor(item: TravelItem) {
    setEditorMode("edit");
    setEditingItemId(item.id);
    setDraft(toDraft(item));
    setThumbnailFile(null);
    setSaveError("");
  }

  function closeEditor() {
    setEditorMode(null);
    setEditingItemId(null);
    setDraft(EMPTY_DRAFT);
    setThumbnailFile(null);
    setSaveError("");
  }

  function updateDraft<Key extends keyof AdminItemDraft>(key: Key, value: AdminItemDraft[Key]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError("");
    setSavePending(true);

    try {
      const validationError = validateDraft(draft);
      if (validationError) {
        setSaveError(validationError);
        return;
      }
      const payload = toPayload(draft);

      if (thumbnailFile) {
        const uploadedThumbnail = await uploadAdminThumbnail(token, thumbnailFile);
        payload.custom_thumbnail_path = uploadedThumbnail.thumbnail_path;
      }

      if (editorMode === "edit" && editingItemId !== null) {
        await updateAdminItem(token, editingItemId, payload);
      } else {
        await createAdminItem(token, payload);
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "items"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "stats"] }),
      ]);
      closeEditor();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
        return;
      }
      setSaveError(error instanceof Error ? error.message : "Unable to save this entry.");
    } finally {
      setSavePending(false);
    }
  }

  async function handleDelete(itemId: number) {
    if (!window.confirm("Delete this travel item from the catalog?")) {
      return;
    }

    setDeletePendingId(itemId);
    try {
      await deleteAdminItem(token, itemId);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "items"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "stats"] }),
      ]);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
        return;
      }
      window.alert(error instanceof Error ? error.message : "Unable to delete this entry.");
    } finally {
      setDeletePendingId(null);
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Delete ${selectedIds.size} selected travel items?`)) {
      return;
    }
    setBulkDeletePending(true);
    try {
      await bulkDeleteAdminItems(token, Array.from(selectedIds));
      setSelectedIds(new Set());
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "items"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "stats"] }),
      ]);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
        return;
      }
      window.alert(error instanceof Error ? error.message : "Unable to bulk delete entries.");
    } finally {
      setBulkDeletePending(false);
    }
  }

  function handleSelectAll(checked: boolean) {
    if (!itemsQuery.data) return;
    if (checked) {
      const allIds = itemsQuery.data.items.map((i) => i.id);
      setSelectedIds(new Set(allIds));
    } else {
      setSelectedIds(new Set());
    }
  }

  function handleSelectOne(id: number, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }

  async function handleInlineUploadChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const targetId = inlineUploadTargetId;
    if (!file || targetId === null) return;
    
    // reset input
    event.target.value = "";
    setInlineUploadTargetId(null);
    setInlineUploadPendingId(targetId);

    try {
      await uploadItemThumbnail(token, targetId, file);
      await queryClient.invalidateQueries({ queryKey: ["admin", "items"] });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
        return;
      }
      window.alert(error instanceof Error ? error.message : "Unable to upload thumbnail.");
    } finally {
      setInlineUploadPendingId(null);
    }
  }

  async function handleInlineTaxonomyUpdate(
    item: TravelItem,
    field: "country" | "region" | "district",
    value: string,
  ) {
    const normalizedValue = value.trim();
    const currentValue = item[field] && item[field] !== "NA" ? item[field] : "";
    if (normalizedValue === currentValue) return;

    const pendingKey = `${item.id}:${field}`;
    setInlineFieldPendingKey(pendingKey);
    try {
      await updateAdminItem(token, item.id, {
        [field]: normalizedValue || null,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "items"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "stats"] }),
      ]);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
        return;
      }
      window.alert(error instanceof Error ? error.message : `Unable to update ${field}.`);
    } finally {
      setInlineFieldPendingKey((current) => (current === pendingKey ? null : current));
    }
  }

  function getSelectOptions(
    labels: string[],
    currentValue?: string | null,
  ) {
    const trimmedCurrentValue = currentValue && currentValue !== "NA" ? currentValue.trim() : "";
    if (!trimmedCurrentValue || labels.includes(trimmedCurrentValue)) {
      return labels;
    }
    return [trimmedCurrentValue, ...labels];
  }

  const countryLabels = countryOptionsQuery.data?.values.map((value) => value.label) ?? [];
  const regionLabels = regionOptionsQuery.data?.values.map((value) => value.label) ?? [];
  const districtLabels = districtOptionsQuery.data?.values.map((value) => value.label) ?? [];

  const topActions = (
    <>
      <label className="group relative min-w-[260px] flex-1 lg:flex-none">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline transition-colors group-focus-within:text-primary">
          search
        </span>
        <input
          className="w-full rounded-xl border border-transparent bg-surface-container-high py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15 lg:w-72"
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Search entries..."
          value={query}
        />
      </label>
      <button
        className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 font-bold text-on-primary shadow-[0_8px_16px_-4px_rgba(0,105,115,0.2)] transition-all hover:bg-primary-dim active:scale-95"
        onClick={openCreateEditor}
        type="button"
      >
        <span className="material-symbols-outlined text-sm">add</span>
        New Entry
      </button>
    </>
  );

  return (
    <AdminShell
      activeSection="manage"
      onLogout={onLogout}
      profile={profileQuery.data}
      subtitle="Refine and curate your global travel catalog."
      title="Inventory Management"
      topActions={topActions}
    >
      <section className="space-y-8 pb-20 lg:pb-0">
        <div className="grid gap-6 xl:grid-cols-4">
          <StatCard
            label="Total Assets"
            value={statsQuery.data?.total_items.toLocaleString() ?? "—"}
          />
          <StatCard
            label="Top Region"
            value={statsQuery.data?.top_region ?? "Unassigned"}
          />
          <div className="rounded-xl bg-gradient-to-br from-primary to-primary-dim p-6 text-on-primary shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)] xl:col-span-2">
            <p className="mb-1 text-xs font-bold uppercase tracking-widest text-on-primary/70">
              Quality Index
            </p>
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <p className="text-2xl font-black">
                {statsQuery.data?.avg_rating ? `${statsQuery.data.avg_rating} Average Rating` : "No ratings yet"}
              </p>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-on-primary/20">
                <div
                  className="h-full rounded-full bg-primary-container transition-all duration-500"
                  style={{ width: `${statsQuery.data?.quality_percent ?? 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-surface-container-high px-6 py-4 shadow-sm animate-in fade-in slide-in-from-top-4">
            <span className="font-bold text-on-surface">
              {selectedIds.size} item{selectedIds.size === 1 ? "" : "s"} selected
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
                onClick={() => setSelectedIds(new Set())}
              >
                Clear Selection
              </button>
              <button
                type="button"
                className="rounded-lg bg-error px-4 py-2 text-sm font-bold text-on-error transition-colors hover:bg-error/90 disabled:opacity-50"
                onClick={handleBulkDelete}
                disabled={bulkDeletePending}
              >
                {bulkDeletePending ? "Deleting..." : "Delete Selected"}
              </button>
            </div>
          </div>
        )}

        {editorMode ? (
          <section className="rounded-xl border border-outline-variant/10 bg-surface-container-lowest p-6 shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
            <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">
                  {editorMode === "edit" ? "Editing Entry" : "Create Entry"}
                </p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-on-surface">
                  {editorMode === "edit" ? "Update travel content" : "Add a new travel item"}
                </h3>
              </div>
              <button
                className="rounded-full border border-outline-variant px-4 py-2 text-sm font-semibold text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
                onClick={closeEditor}
                type="button"
              >
                Cancel
              </button>
            </div>

            <form className="space-y-5" onSubmit={handleSave}>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Name" required>
                  <input
                    className={inputClassName}
                    onChange={(event) => updateDraft("name", event.target.value)}
                    value={draft.name}
                  />
                </Field>
                <Field label="Raw Category" required>
                  <input
                    className={inputClassName}
                    onChange={(event) => updateDraft("category_raw", event.target.value)}
                    value={draft.category_raw}
                  />
                </Field>
                <Field label="Shop Name">
                  <input
                    className={inputClassName}
                    placeholder="Primary display name"
                    onChange={(event) => updateDraft("shop_name", event.target.value)}
                    value={draft.shop_name}
                  />
                </Field>
                <Field label="Local Shop Name">
                  <>
                    <input
                      className={inputClassName}
                      placeholder="Optional native-language name"
                      onChange={(event) => updateDraft("local_shop_name", event.target.value)}
                      value={draft.local_shop_name}
                    />
                    <p className="text-xs text-on-surface-variant">
                      Use Korean, Japanese, or other local-script naming when helpful.
                    </p>
                  </>
                </Field>
                <Field label="Price">
                  <input
                    className={inputClassName}
                    onChange={(event) => updateDraft("price", event.target.value)}
                    value={draft.price}
                  />
                </Field>
                <Field label="Source">
                  <input
                    className={inputClassName}
                    onChange={(event) => updateDraft("source", event.target.value)}
                    value={draft.source}
                  />
                </Field>
                <Field label="YouTube URL">
                  <>
                    <input
                      className={inputClassName}
                      onChange={(event) => updateDraft("ytlink", event.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={draft.ytlink}
                    />
                    <p className="text-xs text-on-surface-variant">
                      The backend extracts the YouTube video ID from this URL.
                    </p>
                  </>
                </Field>
                <Field label="YouTube Channel Name">
                  <>
                    <input
                      className={inputClassName}
                      onChange={(event) => updateDraft("youtube_channel_name", event.target.value)}
                      placeholder="Optional channel attribution"
                      value={draft.youtube_channel_name}
                    />
                    <p className="text-xs text-on-surface-variant">
                      Stored as optional metadata and exposed to the public API.
                    </p>
                  </>
                </Field>
                <Field label="YouTube Title">
                  <>
                    <input
                      className={inputClassName}
                      onChange={(event) => updateDraft("youtube_title", event.target.value)}
                      placeholder="Optional title captured from the source video"
                      value={draft.youtube_title}
                    />
                    <p className="text-xs text-on-surface-variant">
                      Editor-managed short text metadata, separate from the item name.
                    </p>
                  </>
                </Field>
                <Field label="YouTube Publish Date">
                  <>
                    <input
                      className={inputClassName}
                      onChange={(event) => updateDraft("youtube_publish_date", event.target.value)}
                      type="date"
                      value={draft.youtube_publish_date}
                    />
                    <p className="text-xs text-on-surface-variant">
                      Use `YYYY-MM-DD`. Time-of-day is intentionally not stored.
                    </p>
                  </>
                </Field>
                <Field label="CatchTable URL">
                  <>
                    <input
                      className={inputClassName}
                      onChange={(event) => updateDraft("catchtable_url", event.target.value)}
                      placeholder="https://..."
                      value={draft.catchtable_url}
                    />
                    <p className="text-xs text-on-surface-variant">
                      Must be a full absolute URL when provided.
                    </p>
                  </>
                </Field>
                <Field label="Google Map Pin URL">
                  <>
                    <input
                      className={inputClassName}
                      onChange={(event) => updateDraft("google_map_pin_url", event.target.value)}
                      placeholder="https://..."
                      value={draft.google_map_pin_url}
                    />
                    <p className="text-xs text-on-surface-variant">
                      Must be a full absolute URL when provided.
                    </p>
                  </>
                </Field>
                <Field label="Naver Map Pin URL">
                  <>
                    <input
                      className={inputClassName}
                      onChange={(event) => updateDraft("naver_map_pin_url", event.target.value)}
                      placeholder="https://..."
                      value={draft.naver_map_pin_url}
                    />
                    <p className="text-xs text-on-surface-variant">
                      Must be a full absolute URL when provided.
                    </p>
                  </>
                </Field>
                <Field label="Location Summary">
                  <input
                    className={inputClassName}
                    onChange={(event) => updateDraft("location_summary", event.target.value)}
                    value={draft.location_summary}
                  />
                </Field>
                <Field label="Rating">
                  <input
                    className={inputClassName}
                    max="5"
                    min="0"
                    onChange={(event) => updateDraft("rating", event.target.value)}
                    step="0.1"
                    type="number"
                    value={draft.rating}
                  />
                </Field>
                <Field label="Continent">
                  <input
                    className={inputClassName}
                    onChange={(event) => updateDraft("continent", event.target.value)}
                    value={draft.continent}
                  />
                </Field>
                <Field label="Country">
                  <InlineTaxonomySelect
                    currentValue={draft.country}
                    onChange={(value) => updateDraft("country", value)}
                    options={getSelectOptions(countryLabels, draft.country)}
                    pending={countryOptionsQuery.isLoading}
                  />
                </Field>
                <Field label="Region">
                  <input
                    className={inputClassName}
                    onChange={(event) => updateDraft("region", event.target.value)}
                    value={draft.region}
                  />
                </Field>
                <Field label="District">
                  <input
                    className={inputClassName}
                    onChange={(event) => updateDraft("district", event.target.value)}
                    value={draft.district}
                  />
                </Field>
              </div>

              <Field label="Remark">
                <textarea
                  className={`${inputClassName} min-h-32 resize-y`}
                  onChange={(event) => updateDraft("remark", event.target.value)}
                  value={draft.remark}
                />
              </Field>

              <Field label="Script">
                <>
                  <textarea
                    className={`${inputClassName} min-h-48 resize-y`}
                    onChange={(event) => updateDraft("script", event.target.value)}
                    placeholder="Optional long-form transcript or script"
                    value={draft.script}
                  />
                  <p className="text-xs text-on-surface-variant">
                    Multiline transcript-style content is preserved and exposed to the public API.
                  </p>
                </>
              </Field>

              <Field label="Custom Thumbnail">
                <div className="space-y-3">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start">
                    <div className="h-28 w-28 overflow-hidden rounded-xl bg-surface-container-high">
                      {thumbnailPreviewUrl || draft.custom_thumbnail_url ? (
                        <img
                          alt="Thumbnail preview"
                          className="h-full w-full object-cover"
                          src={thumbnailPreviewUrl || draft.custom_thumbnail_url}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-[0.18em] text-outline">
                          Auto
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-3">
                      <input
                        accept="image/*"
                        className={inputClassName}
                        onChange={(event) => {
                          const file = event.target.files?.[0] ?? null;
                          setThumbnailFile(file);
                          setDraft((current) => ({
                            ...current,
                            custom_thumbnail_path: "",
                            clear_custom_thumbnail: false,
                          }));
                        }}
                        type="file"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
                          onClick={() => {
                            setThumbnailFile(null);
                            setDraft((current) => ({
                              ...current,
                              custom_thumbnail_path: "",
                              custom_thumbnail_url: "",
                              clear_custom_thumbnail: Boolean(current.custom_thumbnail_url),
                            }));
                          }}
                          type="button"
                        >
                          Remove Custom Thumbnail
                        </button>
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        Upload a custom image to override the generated YouTube thumbnail. If no custom
                        image is present, the app falls back to the YouTube-derived thumbnail.
                      </p>
                    </div>
                  </div>
                </div>
              </Field>

              {saveError ? (
                <div className="rounded-lg bg-error-container/20 px-4 py-3 text-sm font-medium text-on-error-container">
                  {saveError}
                </div>
              ) : null}

              <div className="flex flex-wrap justify-end gap-3">
                <button
                  className="rounded-xl border border-outline-variant px-4 py-2 font-semibold text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
                  onClick={closeEditor}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="rounded-xl bg-primary px-6 py-2.5 font-bold text-on-primary transition-all hover:bg-primary-dim active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={savePending}
                  type="submit"
                >
                  {savePending ? "Saving..." : editorMode === "edit" ? "Save Changes" : "Create Entry"}
                </button>
              </div>
            </form>
          </section>
        ) : null}

        {itemsQuery.isError ? (
          <ErrorState message="Unable to load the content catalog for management." />
        ) : (
          <section className="overflow-hidden rounded-xl bg-surface-container-lowest shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-container-low">
                    <th className="px-4 py-5 w-12 text-center">
                      <input 
                        type="checkbox" 
                        className="rounded border-outline-variant text-primary focus:ring-primary"
                        checked={
                          (itemsQuery.data?.items?.length ?? 0) > 0 && 
                          selectedIds.size === itemsQuery.data?.items?.length
                        }
                        onChange={(e) => handleSelectAll(e.target.checked)}
                      />
                    </th>
                    <th className="px-6 py-5 text-xs font-bold uppercase tracking-widest text-outline">
                      Destination Name
                    </th>
                    <th className="px-5 py-5 text-xs font-bold uppercase tracking-widest text-outline">
                      Category
                    </th>
                    <th className="px-5 py-5 text-xs font-bold uppercase tracking-widest text-outline">
                      Country
                    </th>
                    <th className="px-5 py-5 text-xs font-bold uppercase tracking-widest text-outline">
                      Region
                    </th>
                    <th className="px-5 py-5 text-xs font-bold uppercase tracking-widest text-outline">
                      District
                    </th>
                    <th className="px-5 py-5 text-xs font-bold uppercase tracking-widest text-outline">
                      Rating
                    </th>
                    <th className="px-6 py-5 text-right text-xs font-bold uppercase tracking-widest text-outline">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {itemsQuery.isLoading
                    ? Array.from({ length: 4 }).map((_, index) => (
                        <tr key={index}>
                          <td className="px-6 py-5" colSpan={8}>
                            <div className="h-12 animate-pulse rounded-xl bg-surface-container-high" />
                          </td>
                        </tr>
                      ))
                    : itemsQuery.data?.items.map((item) => (
                        <tr className={`group transition-colors hover:bg-surface-container-low/50 ${selectedIds.has(item.id) ? 'bg-primary/5' : ''}`} key={item.id}>
                          <td className="px-4 py-5 text-center">
                            <input 
                              type="checkbox"
                              className="rounded border-outline-variant text-primary focus:ring-primary"
                              checked={selectedIds.has(item.id)}
                              onChange={(e) => handleSelectOne(item.id, e.target.checked)}
                            />
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-4">
                              <div className="h-10 w-10 overflow-hidden rounded-lg bg-surface-container-high">
                                <img
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                  src={item.thumbnail_url}
                                />
                              </div>
                              <div>
                                {item.ytlink ? (
                                  <a
                                    href={item.ytlink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-bold text-on-background hover:text-primary hover:underline transition-colors"
                                  >
                                    {item.name}
                                  </a>
                                ) : (
                                  <p className="font-bold text-on-background">{item.name}</p>
                                )}
                                <p className="text-sm text-on-surface-variant">{item.shop_name}</p>
                                {item.local_shop_name ? (
                                  <p className="text-xs text-on-surface-variant">Local: {item.local_shop_name}</p>
                                ) : null}
                                <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-on-surface-variant">
                                  {item.youtube_channel_name ? <span>Channel: {item.youtube_channel_name}</span> : null}
                                  {item.youtube_title ? <span>Title: {item.youtube_title}</span> : null}
                                  {item.youtube_publish_date ? <span>Published: {item.youtube_publish_date}</span> : null}
                                  {item.script ? (
                                    <span className="max-w-xs truncate">Script: {item.script}</span>
                                  ) : null}
                                  {item.catchtable_url ? (
                                    <a
                                      className="rounded-full bg-surface-container-high px-2 py-1 text-primary hover:underline"
                                      href={item.catchtable_url}
                                      rel="noreferrer"
                                      target="_blank"
                                    >
                                      CatchTable
                                    </a>
                                  ) : null}
                                  {item.google_map_pin_url ? (
                                    <a
                                      className="rounded-full bg-surface-container-high px-2 py-1 text-primary hover:underline"
                                      href={item.google_map_pin_url}
                                      rel="noreferrer"
                                      target="_blank"
                                    >
                                      Google Map
                                    </a>
                                  ) : null}
                                  {item.naver_map_pin_url ? (
                                    <a
                                      className="rounded-full bg-surface-container-high px-2 py-1 text-primary hover:underline"
                                      href={item.naver_map_pin_url}
                                      rel="noreferrer"
                                      target="_blank"
                                    >
                                      Naver Map
                                    </a>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-5">
                            <span className="inline-flex rounded-full bg-secondary-container px-3 py-1 text-xs font-bold uppercase text-on-secondary-container">
                              {item.category_raw}
                            </span>
                          </td>
                          <td className="px-5 py-5 text-sm font-medium text-on-surface-variant">
                            <InlineTaxonomySelect
                              currentValue={item.country}
                              onChange={(value) => handleInlineTaxonomyUpdate(item, "country", value)}
                              options={getSelectOptions(countryLabels, item.country)}
                              pending={
                                inlineFieldPendingKey === `${item.id}:country` ||
                                countryOptionsQuery.isLoading
                              }
                            />
                          </td>
                          <td className="px-5 py-5 text-sm font-medium text-on-surface-variant">
                            <InlineTaxonomySelect
                              currentValue={item.region}
                              onChange={(value) => handleInlineTaxonomyUpdate(item, "region", value)}
                              options={getSelectOptions(regionLabels, item.region)}
                              pending={
                                inlineFieldPendingKey === `${item.id}:region` ||
                                regionOptionsQuery.isLoading
                              }
                            />
                          </td>
                          <td className="px-5 py-5 text-sm font-medium text-on-surface-variant">
                            <InlineTaxonomySelect
                              currentValue={item.district}
                              onChange={(value) => handleInlineTaxonomyUpdate(item, "district", value)}
                              options={getSelectOptions(districtLabels, item.district)}
                              pending={
                                inlineFieldPendingKey === `${item.id}:district` ||
                                districtOptionsQuery.isLoading
                              }
                            />
                          </td>
                          <td className="px-5 py-5">
                            <div className="flex items-center gap-1">
                              <span
                                className="material-symbols-outlined text-sm text-primary"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                              >
                                star
                              </span>
                              <span className="font-bold text-on-background">{formatRating(item.rating)}</span>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex justify-end gap-2 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                              <button
                                className="rounded-lg p-2 text-primary transition-colors hover:bg-primary-container/30"
                                onClick={() => openEditEditor(item)}
                                type="button"
                                title="Edit Item"
                              >
                                <span className="material-symbols-outlined">edit</span>
                              </button>
                              <button
                                className="rounded-lg p-2 text-primary transition-colors hover:bg-primary-container/30 disabled:opacity-50"
                                onClick={() => {
                                  setInlineUploadTargetId(item.id);
                                  inlineUploadInputRef.current?.click();
                                }}
                                type="button"
                                title="Upload Custom Thumbnail"
                                disabled={inlineUploadPendingId === item.id}
                              >
                                {inlineUploadPendingId === item.id ? (
                                  <span className="material-symbols-outlined animate-spin">sync</span>
                                ) : (
                                  <span className="material-symbols-outlined">image</span>
                                )}
                              </button>
                              <button
                                className="rounded-lg p-2 text-error transition-colors hover:bg-error-container/30 disabled:cursor-not-allowed disabled:opacity-50"
                                disabled={deletePendingId === item.id}
                                onClick={() => handleDelete(item.id)}
                                type="button"
                                title="Delete Item"
                              >
                                <span className="material-symbols-outlined">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
              <input 
                type="file" 
                accept="image/*" 
                ref={inlineUploadInputRef} 
                className="hidden" 
                onChange={handleInlineUploadChange}
              />
            </div>

            {itemsQuery.data ? (
              <div className="border-t border-outline-variant/10 px-6 py-4">
                <Pagination
                  onPageChange={setPage}
                  page={itemsQuery.data.page}
                  size={itemsQuery.data.size}
                  total={itemsQuery.data.total}
                />
              </div>
            ) : null}
          </section>
        )}
      </section>
    </AdminShell>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-container-lowest p-6 shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
      <p className="mb-1 text-xs font-bold uppercase tracking-widest text-outline">{label}</p>
      <p className="text-2xl font-black text-on-background">{value}</p>
    </div>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs font-bold uppercase tracking-[0.18em] text-on-surface-variant">
        {label}
        {required ? " *" : ""}
      </span>
      {children}
    </label>
  );
}

function InlineTaxonomySelect({
  currentValue,
  onChange,
  options,
  pending,
}: {
  currentValue?: string | null;
  onChange: (value: string) => void;
  options: string[];
  pending: boolean;
}) {
  const value = currentValue && currentValue !== "NA" ? currentValue : "";

  return (
    <div className="relative">
      <select
        className="w-full appearance-none rounded-lg border border-outline-variant/20 bg-surface-container-low px-3 py-2 pr-9 text-sm font-medium text-on-surface outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-wait disabled:opacity-60"
        disabled={pending}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="">Unassigned</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-outline">
        <span className="material-symbols-outlined text-base">
          {pending ? "progress_activity" : "expand_more"}
        </span>
      </span>
    </div>
  );
}

const inputClassName =
  "w-full rounded-xl border border-outline-variant/15 bg-surface-container-low px-4 py-3 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15";
