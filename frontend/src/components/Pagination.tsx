type PaginationProps = {
  page: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
};

export function Pagination({ page, size, total, onPageChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / size));

  return (
    <div className="mt-10 flex items-center justify-between rounded-2xl border border-white/50 bg-white/65 px-4 py-3 shadow-glass">
      <p className="text-sm text-on-surface-variant">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <button
          className="rounded-full border border-outline-variant px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          type="button"
        >
          Previous
        </button>
        <button
          className="rounded-full bg-primary px-4 py-2 text-sm text-on-primary disabled:cursor-not-allowed disabled:opacity-50"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          type="button"
        >
          Next
        </button>
      </div>
    </div>
  );
}
