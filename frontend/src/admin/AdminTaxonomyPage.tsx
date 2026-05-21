import React, { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  ApiError,
  createTaxonomyLabel,
  deleteTaxonomyLabel,
  fetchAdminProfile,
  fetchTaxonomy,
  mapTaxonomyValue,
  renameTaxonomyLabel,
} from "../lib/adminApi";
import type { TaxonomyValue, UnmappedValue } from "../lib/adminApi";
import { AdminShell } from "./AdminShell";

type AdminTaxonomyPageProps = {
  token: string;
  fieldType: "region" | "country" | "category" | "district";
  onLogout: () => void;
};

const CONFIG = {
  region: {
    title: "Region Management",
    subtitle: "Create and manage canonical region labels for your travel catalog.",
    section: "regions" as const,
  },
  country: {
    title: "Country Management",
    subtitle: "Create and manage canonical country labels for your travel catalog.",
    section: "countries" as const,
  },
  category: {
    title: "Category Management",
    subtitle: "Create and manage canonical category labels for your travel catalog.",
    section: "categories" as const,
  },
  district: {
    title: "District Management",
    subtitle: "Create and manage canonical district labels for your travel catalog.",
    section: "districts" as const,
  },
};

export function AdminTaxonomyPage({ token, fieldType, onLogout }: AdminTaxonomyPageProps) {
  const queryClient = useQueryClient();
  const config = CONFIG[fieldType];

  const [newLabel, setNewLabel] = useState("");
  const [createPending, setCreatePending] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [actionPending, setActionPending] = useState(false);
  const [search, setSearch] = useState("");

  const profileQuery = useQuery({
    queryKey: ["admin", "profile", token],
    queryFn: () => fetchAdminProfile(token),
    retry: false,
  });

  const taxonomyQuery = useQuery({
    queryKey: ["admin", "taxonomy", fieldType, token],
    queryFn: () => fetchTaxonomy(token, fieldType),
    retry: false,
  });

  useEffect(() => {
    const authError = profileQuery.error ?? taxonomyQuery.error;
    if (authError instanceof ApiError && authError.status === 401) {
      onLogout();
    }
  }, [onLogout, profileQuery.error, taxonomyQuery.error]);

  const invalidate = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "taxonomy", fieldType] });
  }, [queryClient, fieldType]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setCreatePending(true);
    try {
      await createTaxonomyLabel(token, fieldType, newLabel.trim());
      setNewLabel("");
      await invalidate();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) { onLogout(); return; }
      window.alert(error instanceof Error ? error.message : "Unable to create label.");
    } finally {
      setCreatePending(false);
    }
  }

  async function handleRename(valueId: number) {
    if (!editingLabel.trim()) return;
    setActionPending(true);
    try {
      await renameTaxonomyLabel(token, fieldType, valueId, editingLabel.trim());
      setEditingId(null);
      setEditingLabel("");
      await invalidate();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) { onLogout(); return; }
      window.alert(error instanceof Error ? error.message : "Unable to rename label.");
    } finally {
      setActionPending(false);
    }
  }

  async function handleDelete(value: TaxonomyValue) {
    if (!window.confirm(`Delete "${value.label}"? ${value.item_count} items will have this field set to empty.`)) return;
    setActionPending(true);
    try {
      await deleteTaxonomyLabel(token, fieldType, value.id);
      await invalidate();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) { onLogout(); return; }
      window.alert(error instanceof Error ? error.message : "Unable to delete label.");
    } finally {
      setActionPending(false);
    }
  }

  async function handleMap(rawValue: string, targetLabel: string) {
    setActionPending(true);
    try {
      await mapTaxonomyValue(token, fieldType, rawValue, targetLabel);
      await invalidate();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) { onLogout(); return; }
      window.alert(error instanceof Error ? error.message : "Unable to map value.");
    } finally {
      setActionPending(false);
    }
  }

  const canonicalValues = taxonomyQuery.data?.values ?? [];
  const unmappedValues = taxonomyQuery.data?.unmapped ?? [];
  const lowerSearch = search.toLowerCase();
  const filteredCanonical = search
    ? canonicalValues.filter((v) => v.label.toLowerCase().includes(lowerSearch))
    : canonicalValues;
  const filteredUnmapped = search
    ? unmappedValues.filter((v) => v.raw_value.toLowerCase().includes(lowerSearch))
    : unmappedValues;

  const topActions = (
    <>
      <label className="group relative min-w-[260px] flex-1 lg:flex-none">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline transition-colors group-focus-within:text-primary">
          search
        </span>
        <input
          className="w-full rounded-xl border border-transparent bg-surface-container-high py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15 lg:w-72"
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter labels..."
          value={search}
        />
      </label>
    </>
  );

  return (
    <AdminShell
      activeSection={config.section}
      onLogout={onLogout}
      profile={profileQuery.data}
      subtitle={config.subtitle}
      title={config.title}
      topActions={topActions}
    >
      <section className="space-y-8 pb-20 lg:pb-0">
        {/* Create form */}
        <form
          className="flex items-end gap-3"
          onSubmit={handleCreate}
        >
          <label className="flex-1 space-y-2">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-on-surface-variant">
              New Label
            </span>
            <input
              className="w-full rounded-xl border border-outline-variant/15 bg-surface-container-low px-4 py-3 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={`e.g. ${
                fieldType === "region"
                  ? "Kanto"
                  : fieldType === "country"
                    ? "Japan"
                    : fieldType === "category"
                      ? "Food"
                      : "Shibuya"
              }`}
            />
          </label>
          <button
            type="submit"
            disabled={createPending || !newLabel.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-bold text-on-primary shadow-[0_8px_16px_-4px_rgba(0,105,115,0.2)] transition-all hover:bg-primary-dim active:scale-95 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            {createPending ? "Creating..." : "Add"}
          </button>
        </form>

        {/* Canonical labels table */}
        <section className="overflow-hidden rounded-xl bg-surface-container-lowest shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
          <div className="border-b border-outline-variant/10 px-6 py-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-primary">
              Canonical Labels
            </h3>
            <p className="mt-1 text-xs text-on-surface-variant">
              {filteredCanonical.length} label{filteredCanonical.length !== 1 ? "s" : ""} defined
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface-container-low">
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-outline">
                    Label
                  </th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-widest text-outline">
                    Items
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-widest text-outline">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {taxonomyQuery.isLoading
                  ? Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i}>
                        <td className="px-6 py-4" colSpan={3}>
                          <div className="h-10 animate-pulse rounded-xl bg-surface-container-high" />
                        </td>
                      </tr>
                    ))
                  : filteredCanonical.length === 0
                    ? (
                        <tr>
                          <td className="px-6 py-8 text-center text-sm text-on-surface-variant" colSpan={3}>
                            No canonical labels defined yet. Create one above.
                          </td>
                        </tr>
                      )
                    : filteredCanonical.map((value) => (
                        <tr key={value.id} className="group transition-colors hover:bg-surface-container-low/50">
                          <td className="px-6 py-4">
                            {editingId === value.id ? (
                              <div className="flex items-center gap-2">
                                <input
                                  className="rounded-lg border border-primary bg-surface-container-low px-3 py-2 text-sm outline-none ring-2 ring-primary/15"
                                  value={editingLabel}
                                  onChange={(e) => setEditingLabel(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") handleRename(value.id);
                                    if (e.key === "Escape") { setEditingId(null); setEditingLabel(""); }
                                  }}
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-on-primary"
                                  onClick={() => handleRename(value.id)}
                                  disabled={actionPending}
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  className="rounded-lg border border-outline-variant px-3 py-2 text-xs font-semibold text-on-surface-variant"
                                  onClick={() => { setEditingId(null); setEditingLabel(""); }}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <span className="font-bold text-on-background">{value.label}</span>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex rounded-full bg-secondary-container px-3 py-1 text-xs font-bold text-on-secondary-container">
                              {value.item_count}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex justify-end gap-2 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                              <button
                                type="button"
                                className="rounded-lg p-2 text-primary transition-colors hover:bg-primary-container/30"
                                title="Rename"
                                onClick={() => {
                                  setEditingId(value.id);
                                  setEditingLabel(value.label);
                                }}
                              >
                                <span className="material-symbols-outlined">edit</span>
                              </button>
                              <button
                                type="button"
                                className="rounded-lg p-2 text-error transition-colors hover:bg-error-container/30 disabled:opacity-50"
                                title="Delete"
                                onClick={() => handleDelete(value)}
                                disabled={actionPending}
                              >
                                <span className="material-symbols-outlined">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Unmapped values table */}
        {filteredUnmapped.length > 0 && (
          <section className="overflow-hidden rounded-xl bg-surface-container-lowest shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
            <div className="border-b border-outline-variant/10 px-6 py-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-amber-600">
                Unmapped Values
              </h3>
              <p className="mt-1 text-xs text-on-surface-variant">
                {filteredUnmapped.length} raw value{filteredUnmapped.length !== 1 ? "s" : ""} not matching any canonical label
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-container-low">
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-outline">
                      Raw Value
                    </th>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-widest text-outline">
                      Items
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-widest text-outline">
                      Map To
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {filteredUnmapped.map((uv) => (
                    <UnmappedRow
                      key={uv.raw_value}
                      unmapped={uv}
                      canonicalLabels={canonicalValues}
                      onMap={(targetLabel) => handleMap(uv.raw_value, targetLabel)}
                      disabled={actionPending}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </section>
    </AdminShell>
  );
}

function UnmappedRow({
  unmapped,
  canonicalLabels,
  onMap,
  disabled,
}: {
  unmapped: UnmappedValue;
  canonicalLabels: TaxonomyValue[];
  onMap: (targetLabel: string) => void;
  disabled: boolean;
}) {
  const [selected, setSelected] = useState("");

  return (
    <tr className="group transition-colors hover:bg-surface-container-low/50">
      <td className="px-6 py-4">
        <span className="font-medium text-on-background">{unmapped.raw_value}</span>
      </td>
      <td className="px-5 py-4">
        <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
          {unmapped.count}
        </span>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center justify-end gap-2">
          <select
            className="rounded-lg border border-outline-variant/15 bg-surface-container-low px-3 py-2 text-sm outline-none focus:border-primary"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="">Select label...</option>
            {canonicalLabels.map((v) => (
              <option key={v.id} value={v.label}>
                {v.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-on-primary transition-all hover:bg-primary-dim disabled:opacity-50"
            onClick={() => { if (selected) onMap(selected); }}
            disabled={disabled || !selected}
          >
            Map
          </button>
        </div>
      </td>
    </tr>
  );
}
