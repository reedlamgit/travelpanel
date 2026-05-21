import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { ErrorState } from "../components/ErrorState";
import {
  ApiError,
  bulkUploadAdmin,
  fetchAdminProfile,
} from "../lib/adminApi";
import type { BulkUploadDelimiter, BulkUploadResponse } from "../types/admin";
import { AdminShell } from "./AdminShell";

type AdminUploadPageProps = {
  token: string;
  onLogout: () => void;
};

const exampleUpload = [
  "Name,Category,Price,Remark,ShopName,LocalShopName,Source,ytlink,YouTube_Channel_Name,YouTube_Title,YouTube_Publish_Date,Script,CatchTable_URL,Google_Map_Pin_URL,Naver_Map_Pin_URL,Country,Region,District,Rating",
  "Eiffel Tower,觀光景點,€25,Iconic Paris landmark,Paris Center,巴黎中心,Admin Upload,https://youtu.be/wNCOdyiJ_bE,Travel Channel,Paris Walkthrough,2026-04-20,\"Opening narration for the stop.\",https://www.catchtable.net/demo,https://maps.google.com/?q=eiffel,https://map.naver.com/demo,france,ile-de-france,paris,4.9",
].join("\n");

export function AdminUploadPage({ token, onLogout }: AdminUploadPageProps) {
  const queryClient = useQueryClient();
  const [rawText, setRawText] = useState(exampleUpload);
  const [delimiter, setDelimiter] = useState<BulkUploadDelimiter>("auto");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [lastResult, setLastResult] = useState<BulkUploadResponse | null>(null);

  const profileQuery = useQuery({
    queryKey: ["admin", "profile", token],
    queryFn: () => fetchAdminProfile(token),
    retry: false,
  });

  useEffect(() => {
    if (profileQuery.error instanceof ApiError && profileQuery.error.status === 401) {
      onLogout();
    }
  }, [onLogout, profileQuery.error]);

  async function handleUpload() {
    setUploadError("");
    setIsUploading(true);

    try {
      const result = await bulkUploadAdmin(token, rawText, delimiter);
      setLastResult(result);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "items"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "stats"] }),
      ]);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
        return;
      }
      setUploadError(error instanceof Error ? error.message : "Unable to upload this dataset.");
    } finally {
      setIsUploading(false);
    }
  }

  const topActions = (
    <button
      className="inline-flex items-center gap-3 rounded-xl bg-gradient-to-br from-primary to-primary-dim px-6 py-3 font-bold text-on-primary shadow-[0_8px_16px_-4px_rgba(0,105,115,0.2)] transition-all hover:shadow-lg active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
      disabled={isUploading || !rawText.trim()}
      onClick={handleUpload}
      type="button"
    >
      <span className="material-symbols-outlined">cloud_upload</span>
      {isUploading ? "Uploading..." : "Upload to Database"}
    </button>
  );

  return (
    <AdminShell
      activeSection="upload"
      onLogout={onLogout}
      profile={profileQuery.data}
      subtitle="Paste raw structured data to populate the travel content engine."
      title="Synchronize Destination Data"
      topActions={topActions}
    >
      <section className="space-y-8 pb-20 lg:pb-0">
        <header className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
            Infrastructure / Ingestion
          </p>
          <h3 className="text-4xl font-extrabold tracking-tight text-on-surface">
            Upload curated travel content
          </h3>
          <p className="max-w-3xl text-lg leading-relaxed text-on-surface-variant">
            This control surface accepts CSV or TSV content, validates rows on the backend, and
            reports any row-level errors after the upload completes.
          </p>
        </header>

        <div className="grid gap-8 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
          <div className="space-y-6">
            <section className="rounded-xl border border-outline-variant/10 bg-surface-container-lowest p-8 shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[0.18em] text-on-surface">
                    Raw Data Entry
                  </p>
                  <p className="mt-2 text-sm text-on-surface-variant">
                    Header row required. The backend accepts CSV or TSV text.
                  </p>
                </div>
                <select
                  className="rounded-lg border border-outline-variant/15 bg-surface-container-low px-4 py-2.5 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15"
                  onChange={(event) => setDelimiter(event.target.value as BulkUploadDelimiter)}
                  value={delimiter}
                >
                  <option value="auto">Auto detect</option>
                  <option value="comma">Comma separated</option>
                  <option value="tab">Tab separated</option>
                </select>
              </div>

              <textarea
                className="min-h-[22rem] w-full resize-y rounded-xl border border-outline-variant/15 bg-surface-container-low p-5 font-mono text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15"
                onChange={(event) => setRawText(event.target.value)}
                placeholder="Paste CSV or TSV content here..."
                value={rawText}
              />

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                  <span className="material-symbols-outlined text-base">info</span>
                  <span>Uploads are committed in the backend and reported row by row.</span>
                </div>
                <button
                  className="inline-flex items-center gap-3 rounded-xl bg-primary px-6 py-3 font-bold text-on-primary transition-all hover:bg-primary-dim active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isUploading || !rawText.trim()}
                  onClick={handleUpload}
                  type="button"
                >
                  <span className="material-symbols-outlined">cloud_upload</span>
                  {isUploading ? "Uploading..." : "Upload to Database"}
                </button>
              </div>

              {uploadError ? (
                <div className="mt-5 rounded-lg bg-error-container/20 px-4 py-3 text-sm font-medium text-on-error-container">
                  {uploadError}
                </div>
              ) : null}
            </section>

            <section className="flex items-center justify-between rounded-xl border border-outline-variant/10 bg-surface-container-high/50 p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-sm">
                  <span className="material-symbols-outlined">sync</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-on-surface">
                    System Status: {isUploading ? "Uploading" : "Ready"}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    {lastResult
                      ? `Last upload inserted ${lastResult.success_count} row(s) with ${lastResult.error_count} error(s).`
                      : "No upload has been triggered in this browser session yet."}
                  </p>
                </div>
              </div>
              <div className="h-2 w-40 overflow-hidden rounded-full bg-surface-variant">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${isUploading ? 65 : lastResult ? 100 : 0}%` }}
                />
              </div>
            </section>

            {lastResult ? (
              <section className="rounded-xl border border-outline-variant/10 bg-surface-container-lowest p-6 shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
                <div className="mb-4 flex flex-wrap items-center gap-4">
                  <Metric label="Successful rows" value={String(lastResult.success_count)} />
                  <Metric label="Errored rows" value={String(lastResult.error_count)} />
                </div>

                {lastResult.errors.length > 0 ? (
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold uppercase tracking-[0.18em] text-on-surface">
                      Row Errors
                    </h4>
                    <div className="space-y-2">
                      {lastResult.errors.map((error) => (
                        <div
                          className="rounded-lg bg-error-container/15 px-4 py-3 text-sm text-on-error-container"
                          key={`${error.row}-${error.message}`}
                        >
                          <span className="font-semibold">Row {error.row}:</span> {error.message}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-on-surface-variant">
                    No row-level errors were reported for the last upload.
                  </p>
                )}
              </section>
            ) : null}
          </div>

          <div className="space-y-6">
            <section className="rounded-xl bg-surface-container-low p-8">
              <h4 className="flex items-center gap-2 font-bold text-on-surface">
                <span className="material-symbols-outlined text-primary">rule</span>
                Formatting Specs
              </h4>
              <ul className="mt-6 space-y-4 text-sm text-on-surface-variant">
                <li>
                  <span className="font-semibold text-on-surface">Header row required.</span> Use
                  field names such as `Name`, `Category`, `Price`, `Remark`, `ShopName`, `Source`,
                  `ytlink`, `LocalShopName`, `YouTube_Channel_Name`, `YouTube_Title`,
                  `YouTube_Publish_Date`, `Script`, `CatchTable_URL`, `Google_Map_Pin_URL`,
                  `Naver_Map_Pin_URL`, `Country`, `Region`, `District`, and `Rating`.
                </li>
                <li>
                  <span className="font-semibold text-on-surface">Delimiter support.</span> Use
                  comma-separated or tab-separated content. Auto-detect checks the first row.
                </li>
                <li>
                  <span className="font-semibold text-on-surface">Validation output.</span> The
                  backend reports row numbers and validation messages after upload.
                </li>
                <li>
                  <span className="font-semibold text-on-surface">Metadata rules.</span> Dates
                  must use `YYYY-MM-DD`; map and booking fields must be full `http://` or
                  `https://` URLs; blank optional fields are stored as empty metadata.
                </li>
              </ul>
            </section>

            <section className="overflow-hidden rounded-xl shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)]">
              <div className="bg-gradient-to-br from-primary/95 to-tertiary p-6 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
                  Example Record
                </p>
                <pre className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/90">
                  {exampleUpload}
                </pre>
              </div>
            </section>

            {profileQuery.isError && !(profileQuery.error instanceof ApiError && profileQuery.error.status === 401) ? (
              <ErrorState message="Unable to verify the current admin session." />
            ) : null}
          </div>
        </div>
      </section>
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
