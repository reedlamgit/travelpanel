import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminYouTubeIntakePage } from "./AdminYouTubeIntakePage";

const mockImportYouTubeIntake = vi.fn();
const mockFetchYouTubeIntakeItems = vi.fn();
const mockUpdateYouTubeIntakeItem = vi.fn();
const mockDeleteYouTubeIntakeItem = vi.fn();

const intakeItem = {
  id: 1,
  youtube_video_id: "wNCOdyiJ_bE",
  url: "https://www.youtube.com/watch?v=wNCOdyiJ_bE",
  title: "Playlist Video",
  description: "Fetched description",
  channel_name: "Travel Channel",
  publish_date: "2026-05-19",
  playlist_id: "PL123",
  playlist_title: "Trip Playlist",
  source_url: "https://www.youtube.com/playlist?list=PL123",
  use_in_platform: false,
  created_at: "2026-05-19T00:00:00Z",
  updated_at: "2026-05-19T00:00:00Z",
};

vi.mock("../lib/adminApi", () => ({
  ApiError: class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
  fetchAdminProfile: vi.fn().mockResolvedValue({
    id: 1,
    email: "admin@example.com",
    is_active: true,
  }),
  importYouTubeIntake: (...args: unknown[]) => mockImportYouTubeIntake(...args),
  fetchYouTubeIntakeItems: (...args: unknown[]) => mockFetchYouTubeIntakeItems(...args),
  updateYouTubeIntakeItem: (...args: unknown[]) => mockUpdateYouTubeIntakeItem(...args),
  deleteYouTubeIntakeItem: (...args: unknown[]) => mockDeleteYouTubeIntakeItem(...args),
}));

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AdminYouTubeIntakePage token="token" onLogout={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe("AdminYouTubeIntakePage", () => {
  let confirmSpy: { mockRestore: () => void };

  beforeEach(() => {
    mockImportYouTubeIntake.mockResolvedValue({
      imported_count: 1,
      skipped_count: 0,
      error_count: 0,
      errors: [],
      items: [intakeItem],
      skipped_items: [],
    });
    mockFetchYouTubeIntakeItems.mockResolvedValue({
      total: 1,
      page: 1,
      size: 50,
      items: [intakeItem],
    });
    mockUpdateYouTubeIntakeItem.mockResolvedValue({ ...intakeItem, use_in_platform: true });
    mockDeleteYouTubeIntakeItem.mockResolvedValue(undefined);
    confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    confirmSpy.mockRestore();
    vi.clearAllMocks();
  });

  it("imports a YouTube URL and renders the summary", async () => {
    renderPage();

    fireEvent.change(screen.getByPlaceholderText("https://www.youtube.com/playlist?list=..."), {
      target: { value: "https://www.youtube.com/playlist?list=PL123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /download Import/i }));

    await waitFor(() => expect(mockImportYouTubeIntake).toHaveBeenCalled());
    expect(mockImportYouTubeIntake).toHaveBeenCalledWith(
      "token",
      "https://www.youtube.com/playlist?list=PL123",
      50,
    );
    expect(await screen.findByText("Imported")).toBeInTheDocument();
    expect(screen.getByText("Playlist Video")).toBeInTheDocument();
  });

  it("toggles platform candidate status", async () => {
    renderPage();

    const toggle = await screen.findByLabelText(/toggle platform candidate/i);
    fireEvent.click(toggle);

    await waitFor(() =>
      expect(mockUpdateYouTubeIntakeItem).toHaveBeenCalledWith("token", 1, {
        use_in_platform: true,
      }),
    );
  });

  it("edits and deletes an intake record", async () => {
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByDisplayValue("Playlist Video"), {
      target: { value: "Updated Video" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Record" }));

    await waitFor(() => expect(mockUpdateYouTubeIntakeItem).toHaveBeenCalled());

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(mockDeleteYouTubeIntakeItem).toHaveBeenCalledWith("token", 1));
  });
});
