import { AppShell } from "../components/AppShell";
import { EmptyState } from "../components/EmptyState";
import { ErrorState } from "../components/ErrorState";
import { ExperienceCard } from "../components/ExperienceCard";
import { Footer } from "../components/Footer";
import { LoadingState } from "../components/LoadingState";
import { TopNav } from "../components/TopNav";
import { useTravelItem } from "../hooks/useTravelItems";

type ItemDetailPageProps = {
  itemId: number;
};

export function ItemDetailPage({ itemId }: ItemDetailPageProps) {
  const itemQuery = useTravelItem(itemId);

  return (
    <AppShell
      bottomNav={null}
      topNav={<TopNav />}
      footer={<Footer />}
    >
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <a
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-primary hover:text-primary"
            href="/"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Back to Explore
          </a>
        </div>

        {itemQuery.isLoading ? <LoadingState /> : null}

        {itemQuery.isError ? (
          <ErrorState message="We couldn't load this item right now." />
        ) : null}

        {!itemQuery.isLoading && !itemQuery.isError && !itemQuery.data ? (
          <EmptyState
            title="Item not found"
            description="This shared item may have been removed or the link may be invalid."
          />
        ) : null}

        {itemQuery.data ? (
          <ExperienceCard item={itemQuery.data} />
        ) : null}
      </div>
    </AppShell>
  );
}
