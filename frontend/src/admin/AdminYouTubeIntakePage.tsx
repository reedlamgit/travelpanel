import { useDeferredValue, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { ErrorState } from "../components/ErrorState";
import { Pagination } from "../components/Pagination";
import {
  ApiError,
  deleteYouTubeIntakeItem,
  fetchAdminProfile,
  fetchYouTubeIntakeItems,
  importYouTubeIntake,
  updateYouTubeIntakeItem,
} from "../lib/adminApi";
import type { YouTubeIntakeImportResponse, YouTubeIntakeItem } from "../types/admin";
import { AdminShell } from "./AdminShell";

type AdminYouTubeIntakePageProps = {
  token: string;
  onLogout: () => void;
};

type IntakeDraft = {
  title: string;
  description: string;
  channel_name: string;
  publish_date: string;
  url: string;
  youtube_video_id: string;
  use_in_platform: boolean;
};

const PAGE_SIZE = 50;

function toDraft(item: YouTubeIntakeItem): IntakeDraft {
  return {
    title: item.title,
    description: item.description ?? "",
    channel_name: item.channel_name ?? "",
    publish_date: item.publish_date ?? "",
    url: item.url,
    youtube_video_id: item.youtube_video_id,
    use_in_platform: item.use_in_platform,
  };
}

function toPayload(draft: IntakeDraft) {
  return {
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    channel_name: draft.channel_name.trim() || null,
    publish_date: draft.publish_date.trim() || null,
    url: draft.url.trim(),
    youtube_video_id: draft.youtube_video_id.trim(),
    use_in_platform: draft.use_in_platform,
  };
}

function formatDate(value: string | null) {
  return value || "No date";
}

export function AdminYouTubeIntakePage({ token, onLogout }: AdminYouTubeIntakePageProps) {
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const [maxResults, setMaxResults] = useState("50");
  const [query, setQuery] = useState("");
  const [candidateFilter, setCandidateFilter] = useState<"all" | "true" | "false">("all");
  const [page, setPage] = useState(1);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [lastImport, setLastImport] = useState<YouTubeIntakeImportResponse | null>(null);
  const [editingItem, setEditingItem] = useState<YouTubeIntakeItem | null>(null);
  const [draft, setDraft] = useState<IntakeDraft | null>(null);
  const [saveError, setSaveError] = useState("");
  const [savePending, setSavePending] = useState(false);
  const [deletePendingId, setDeletePendingId] = useState<number | null>(null);
  const deferredQuery = useDeferredValue(query);

  const profileQuery = useQuery({
    queryKey: ["admin", "profile", token],
    queryFn: () => fetchAdminProfile(token),
    retry: false,
  });

  const itemsQuery = useQuery({
    queryKey: ["admin", "youtube-intake", deferredQuery, candidateFilter, page, token],
    queryFn: () =>
      fetchYouTubeIntakeItems(token, {
        q: deferredQuery || undefined,
        use_in_platform: candidateFilter === "all" ? null : candidateFilter === "true",
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: (previousData) => previousData,
  });

  useEffect(() => {
    const authError = profileQuery.error ?? itemsQuery.error;
    if (authError instanceof ApiError && authError.status === 401) {
      onLogout();
    }
  }, [itemsQuery.error, onLogout, profileQuery.error]);

  useEffect(() => {
    setPage(1);
  }, [deferredQuery, candidateFilter]);

  async function handleImport() {
    setImportError("");
    setLastImport(null);
    setIsImporting(true);
    try {
      const result = await importYouTubeIntake(token, url, Number(maxResults) || 50);
      setLastImport(result);
      await queryClient.invalidateQueries({ queryKey: ["admin", "youtube-intake"] });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
        return;
      }
      setImportError(error instanceof Error ? error.message : "Unable to import this YouTube URL.");
    } finally {
      setIsImporting(false);
    }
  }

  function openEditor(item: YouTubeIntakeItem) {
    setEditingItem(item);
    setDraft(toDraft(item));
    setSaveError("");
  }

  function closeEditor() {
    setEditingItem(null);
    setDraft(null);
    setSaveError("");
  }

  async function saveEditor() {
    if (!editingItem || !draft) return;
    if (!draft.title.trim() || !draft.url.trim() || !draft.youtube_video_id.trim()) {
      setSaveError("Title, URL, and video ID are required.");
      return;
    }
    setSaveError("");
    setSavePending(true);
    try {
      await updateYouTubeIntakeItem(token, editingItem.id, toPayload(draft));
      closeEditor();
      await queryClient.invalidateQueries({ queryKey: ["admin", "youtube-intake"] });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
        return;
      }
      setSaveError(error instanceof Error ? error.message : "Unable to save this record.");
    } finally {
      setSavePending(false);
    }
  }

  async function toggleCandidate(item: YouTubeIntakeItem) {
    try {
      await updateYouTubeIntakeItem(token, item.id, {
        use_in_platform: !item.use_in_platform,
      });
      await queryClient.invalidateQueries({ queryKey: ["admin", "youtube-intake"] });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
      }
    }
  }

  async function handleDelete(item: YouTubeIntakeItem) {
    if (!window.confirm(`Delete YouTube intake record "${item.title}"?`)) {
      return;
    }
    setDeletePendingId(item.id);
    try {
      await deleteYouTubeIntakeItem(token, item.id);
      await queryClient.invalidateQueries({ queryKey: ["admin", "youtube-intake"] });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
      }
    } finally {
      setDeletePendingId(null);
    }
  }

  const topActions = (
    <button
      className="inline-flex items-center gap-3 rounded-xl bg-gradient-to-br from-primary to-primary-dim px-6 py-3 font-bold text-on-primary shadow-[0_8px_16px_-4px_rgba(0,105,115,0.2)] transition-all hover:shadow-lg active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
      disabled={isImporting || !url.trim()}
      onClick={handleImport}
      type="button"
    >
      <span className="material-symbols-outlined">video_library</span>
      {isImporting ? "Importing..." : "Import Metadata"}
    </button>
  );

  return (
    <AdminShell
      activeSection="youtube-intake"
      onLogout={onLogout}
      profile={profileQuery.data}
      subtitle="Capture YouTube playlist metadata as a separate curation queue."
      title="YouTube Intake"
      topActions={topActions}
    >
      <section className="space-y-8 pb-20 lg:pb-0">
        <section className="rounded-xl border border-outline-variant/10 bg-surface-container-lowest p-6 shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
            <label className="block">
              <span className="text-sm font-bold uppercase tracking-[0.18em] text-on-surface">
                YouTube Video, Playlist, Or Channel URL
              </span>
              <input
                className="mt-3 w-full rounded-xl border border-outline-variant/15 bg-surface-container-low px-4 py-3 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15"
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://www.youtube.com/playlist?list=..."
                value={url}
              />
            </label>
            <label className="block">
              <span className="text-sm font-bold uppercase tracking-[0.18em] text-on-surface">
                Max Videos
              </span>
              <input
                className="mt-3 w-28 rounded-xl border border-outline-variant/15 bg-surface-container-low px-4 py-3 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15"
                max={200}
                min={1}
                onChange={(event) => setMaxResults(event.target.value)}
                type="number"
                value={maxResults}
              />
            </label>
            <div className="flex items-end">
              <button
                className="inline-flex w-full items-center justify-center gap-3 rounded-xl bg-primary px-6 py-3 font-bold text-on-primary transition-all hover:bg-primary-dim active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 lg:w-auto"
                disabled={isImporting || !url.trim()}
                onClick={handleImport}
                type="button"
              >
                <span className="material-symbols-outlined">download</span>
                {isImporting ? "Importing..." : "Import"}
              </button>
            </div>
          </div>

          {importError ? (
            <div className="mt-5 rounded-lg bg-error-container/20 px-4 py-3 text-sm font-medium text-on-error-container">
              {importError}
            </div>
          ) : null}

          {lastImport ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <Metric label="Imported" value={String(lastImport.imported_count)} />
              <Metric label="Skipped" value={String(lastImport.skipped_count)} />
              <Metric label="Errors" value={String(lastImport.error_count)} />
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-outline-variant/10 bg-surface-container-lowest p-6 shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-extrabold text-cyan-900">Intake Records</h3>
              <p className="mt-1 text-sm text-on-surface-variant">
                Records stay separate from platform travel items until a future conversion flow.
              </p>
            </div>
            <div className="flex w-full flex-wrap gap-3 lg:w-auto">
              <input
                className="min-w-64 flex-1 rounded-lg border border-outline-variant/15 bg-surface-container-low px-4 py-2.5 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search title, channel, description, URL"
                value={query}
              />
              <select
                className="rounded-lg border border-outline-variant/15 bg-surface-container-low px-4 py-2.5 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15"
                onChange={(event) =>
                  setCandidateFilter(event.target.value as "all" | "true" | "false")
                }
                value={candidateFilter}
              >
                <option value="all">All records</option>
                <option value="true">Marked for platform</option>
                <option value="false">Not marked</option>
              </select>
            </div>
          </div>

          {itemsQuery.isError ? (
            <ErrorState message="Unable to load YouTube intake records." />
          ) : null}

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-outline-variant/10 text-sm">
              <thead>
                <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-outline">
                  <th className="px-3 py-3">Use</th>
                  <th className="px-3 py-3">Video</th>
                  <th className="px-3 py-3">Channel</th>
                  <th className="px-3 py-3">Published</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {(itemsQuery.data?.items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-4 align-top">
                      <button
                        aria-label={`Toggle platform candidate for ${item.title}`}
                        className={[
                          "inline-flex h-8 w-14 items-center rounded-full px-1 transition-colors",
                          item.use_in_platform ? "bg-primary" : "bg-surface-variant",
                        ].join(" ")}
                        onClick={() => toggleCandidate(item)}
                        type="button"
                      >
                        <span
                          className={[
                            "h-6 w-6 rounded-full bg-white shadow-sm transition-transform",
                            item.use_in_platform ? "translate-x-6" : "translate-x-0",
                          ].join(" ")}
                        />
                      </button>
                    </td>
                    <td className="max-w-xl px-3 py-4 align-top">
                      <a
                        className="font-bold text-cyan-900 hover:text-primary"
                        href={item.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {item.title}
                      </a>
                      <p className="mt-1 line-clamp-2 text-xs text-on-surface-variant">
                        {item.description || "No description"}
                      </p>
                      <p className="mt-2 font-mono text-xs text-outline">{item.youtube_video_id}</p>
                    </td>
                    <td className="px-3 py-4 align-top text-on-surface-variant">
                      {item.channel_name || "No channel"}
                    </td>
                    <td className="px-3 py-4 align-top text-on-surface-variant">
                      {formatDate(item.publish_date)}
                    </td>
                    <td className="px-3 py-4 align-top">
                      <div className="flex gap-2">
                        <button
                          className="rounded-lg border border-outline-variant/20 px-3 py-2 font-bold text-cyan-800 transition-colors hover:bg-cyan-50"
                          onClick={() => openEditor(item)}
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          className="rounded-lg border border-error/20 px-3 py-2 font-bold text-error transition-colors hover:bg-error-container/15 disabled:opacity-50"
                          disabled={deletePendingId === item.id}
                          onClick={() => handleDelete(item)}
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {itemsQuery.data && itemsQuery.data.total > PAGE_SIZE ? (
            <Pagination
              onPageChange={setPage}
              page={itemsQuery.data.page}
              size={itemsQuery.data.size}
              total={itemsQuery.data.total}
            />
          ) : null}
        </section>
      </section>

      {editingItem && draft ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-8 backdrop-blur-sm">
          <section className="max-h-full w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-extrabold text-cyan-900">Edit Intake Record</h3>
                <p className="mt-1 text-sm text-on-surface-variant">
                  Metadata edits apply only to the intake table.
                </p>
              </div>
              <button
                className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100"
                onClick={closeEditor}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Title" value={draft.title} onChange={(value) => setDraft({ ...draft, title: value })} />
              <Field
                label="Video ID"
                value={draft.youtube_video_id}
                onChange={(value) => setDraft({ ...draft, youtube_video_id: value })}
              />
              <Field label="URL" value={draft.url} onChange={(value) => setDraft({ ...draft, url: value })} />
              <Field
                label="Channel"
                value={draft.channel_name}
                onChange={(value) => setDraft({ ...draft, channel_name: value })}
              />
              <Field
                label="Publish Date"
                value={draft.publish_date}
                onChange={(value) => setDraft({ ...draft, publish_date: value })}
                placeholder="YYYY-MM-DD"
              />
              <label className="flex items-center gap-3 rounded-lg border border-outline-variant/15 px-4 py-3 text-sm font-bold text-on-surface">
                <input
                  checked={draft.use_in_platform}
                  onChange={(event) =>
                    setDraft({ ...draft, use_in_platform: event.target.checked })
                  }
                  type="checkbox"
                />
                Mark for platform use
              </label>
              <label className="md:col-span-2">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-outline">
                  Description
                </span>
                <textarea
                  className="mt-2 min-h-32 w-full resize-y rounded-lg border border-outline-variant/15 px-4 py-3 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15"
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                  value={draft.description}
                />
              </label>
            </div>

            {saveError ? (
              <div className="mt-5 rounded-lg bg-error-container/20 px-4 py-3 text-sm font-medium text-on-error-container">
                {saveError}
              </div>
            ) : null}

            <div className="mt-6 flex justify-end gap-3">
              <button
                className="rounded-lg border border-outline-variant/20 px-5 py-3 font-bold text-slate-600"
                onClick={closeEditor}
                type="button"
              >
                Cancel
              </button>
              <button
                className="rounded-lg bg-primary px-5 py-3 font-bold text-on-primary disabled:opacity-60"
                disabled={savePending}
                onClick={saveEditor}
                type="button"
              >
                {savePending ? "Saving..." : "Save Record"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </AdminShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-container-low px-4 py-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-outline">{label}</p>
      <p className="mt-2 text-xl font-black text-on-surface">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label>
      <span className="text-xs font-bold uppercase tracking-[0.16em] text-outline">{label}</span>
      <input
        className="mt-2 w-full rounded-lg border border-outline-variant/15 px-4 py-3 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
    </label>
  );
}
