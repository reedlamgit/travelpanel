import { startTransition, useDeferredValue, useEffect, useRef, useState } from "react";

import { AppShell } from "./components/AppShell";
import { EmptyState } from "./components/EmptyState";
import { ErrorState } from "./components/ErrorState";
import { ExperienceCard } from "./components/ExperienceCard";
import {
  FloatingCategoryPanel,
  FloatingFilterBar,
  MobileFilterSheet,
} from "./components/FloatingFilters";
import { Footer } from "./components/Footer";
import { HeroSection } from "./components/HeroSection";
import { LoadingState } from "./components/LoadingState";
import { Pagination } from "./components/Pagination";
import { ResultsSummary } from "./components/ResultsSummary";
import { SearchBar } from "./components/SearchBar";
import { ThumbnailGrid } from "./components/ThumbnailGrid";
import { TopNav } from "./components/TopNav";
import { useInfiniteItems } from "./hooks/useInfiniteItems";
import { useScrollTrigger } from "./hooks/useScrollTrigger";
import { useFilterMetadata, useTravelItems } from "./hooks/useTravelItems";

const PAGE_SIZE = 12;

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return isMobile;
}

export function App() {
  const [query, setQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [shop, setShop] = useState("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [page, setPage] = useState(1);
  const [thumbnailOnly, setThumbnailOnly] = useState(false);
  const [isCategoryPanelOpen, setIsCategoryPanelOpen] = useState(false);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [pendingAnchorItemId, setPendingAnchorItemId] = useState<number | null>(null);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);

  const deferredQuery = useDeferredValue(query);
  const deferredShop = useDeferredValue(shop);
  const deferredCountry = useDeferredValue(country);
  const deferredRegion = useDeferredValue(region);
  const deferredDistrict = useDeferredValue(district);

  const filtersQuery = useFilterMetadata();
  const isMobile = useIsMobile();

  const queryParamsRaw = {
    q: deferredQuery || undefined,
    categories: selectedCategories.length > 0 ? selectedCategories : undefined,
    category: selectedCategories[0] || undefined,
    shop: deferredShop || undefined,
    country: deferredCountry || undefined,
    region: deferredRegion || undefined,
    district: deferredDistrict || undefined,
  };

  const itemsQuery = useTravelItems({ ...queryParamsRaw, page, size: PAGE_SIZE });
  const infiniteQuery = useInfiniteItems({ ...queryParamsRaw, size: PAGE_SIZE });

  const sentinelRef = useScrollTrigger(() => {
    if (infiniteQuery.hasNextPage && !infiniteQuery.isFetchingNextPage) {
      infiniteQuery.fetchNextPage();
    }
  }, Boolean(isMobile && infiniteQuery.hasNextPage));

  const availableCategories = filtersQuery.data?.categories ?? [];
  const countries = filtersQuery.data?.countries ?? [];
  const regions = filtersQuery.data?.regions ?? [];
  const districts = filtersQuery.data?.districts ?? [];

  const activeCategories = availableCategories.filter((option) =>
    queryParamsRaw.categories?.includes(option.slug),
  );
  const activeCountry = countries.find((option) => option.slug === country);
  const activeRegion = regions.find((option) => option.slug === region);
  const activeDistrict = districts.find((option) => option.slug === district);
  const categoryLabelBySlug = new Map(availableCategories.map((option) => [option.slug, option.label]));

  const flatItems = infiniteQuery.data?.pages.flatMap((currentPage) => currentPage.items) ?? [];
  const itemsToRender = isMobile ? flatItems : (itemsQuery.data?.items ?? []);
  const totalItems = isMobile
    ? (infiniteQuery.data?.pages[0]?.total ?? 0)
    : (itemsQuery.data?.total ?? 0);

  const isLoading = isMobile ? infiniteQuery.isLoading : itemsQuery.isLoading;
  const isError = isMobile ? infiniteQuery.isError : itemsQuery.isError;
  const isFetching = isMobile ? infiniteQuery.isFetching : itemsQuery.isFetching;
  const pending = isFetching && !isLoading;

  function findVisibleItemId() {
    const nodes = Array.from(
      resultsContainerRef.current?.querySelectorAll<HTMLElement>("[data-item-id]") ?? [],
    );

    if (nodes.length === 0) {
      return null;
    }

    const viewportCenter = window.innerHeight / 2;
    let bestItemId: number | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
        continue;
      }

      const itemId = Number(node.dataset.itemId);
      if (Number.isNaN(itemId)) {
        continue;
      }

      const center = rect.top + rect.height / 2;
      const distance = Math.abs(center - viewportCenter);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestItemId = itemId;
      }
    }

    return bestItemId;
  }

  useEffect(() => {
    if (!isMobile || pendingAnchorItemId === null) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const target = resultsContainerRef.current?.querySelector<HTMLElement>(
        `[data-item-id="${pendingAnchorItemId}"]`,
      );
      target?.scrollIntoView({ block: "center" });
      setPendingAnchorItemId(null);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isMobile, pendingAnchorItemId, thumbnailOnly, itemsToRender.length]);

  function resetPage() {
    startTransition(() => {
      setPage(1);
    });
  }

  function resetFilters() {
    setCountry("");
    setRegion("");
    setDistrict("");
    setShop("");
    setSelectedCategories([]);
    resetPage();
  }

  function toggleCategory(slug: string) {
    setSelectedCategories((current) => {
      const next = current.includes(slug)
        ? current.filter((value) => value !== slug)
        : [...current, slug];
      return next;
    });
    resetPage();
  }

  function clearCategories() {
    setSelectedCategories([]);
    resetPage();
  }

  function handleMobileSearchClick() {
    const section = document.getElementById("search");
    const input = document.getElementById("mobile-search-input") as HTMLInputElement | null;
    section?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => input?.focus(), 250);
  }

  return (
    <AppShell
      bottomNav={null}
      topNav={
        <TopNav
          onMobileSearchClick={handleMobileSearchClick}
          searchSlot={
            <SearchBar
              className="hidden lg:flex"
              query={query}
              onQueryChange={(value) => {
                setQuery(value);
                resetPage();
              }}
              placeholder="Search names, sources, shops, and remarks..."
            />
          }
        />
      }
      footer={<Footer />}
    >
      <div className="px-4 sm:px-6 md:px-0">
        <HeroSection
          sectionLabel="Filtered Discovery"
          activeLocation={
            activeDistrict?.label ??
            activeRegion?.label ??
            activeCountry?.label ??
            "All destinations"
          }
        />

        <section id="search" className="mb-4">
          <SearchBar
            className="lg:hidden"
            inputId="mobile-search-input"
            query={query}
            onQueryChange={(value) => {
              setQuery(value);
              resetPage();
            }}
            placeholder="Search names, sources, shops, and remarks..."
          />
        </section>

        <FloatingFilterBar
          country={country}
          region={region}
          district={district}
          shop={shop}
          countries={countries}
          regions={regions}
          districts={districts}
          onCountryChange={(value) => {
            setCountry(value);
            resetPage();
          }}
          onRegionChange={(value) => {
            setRegion(value);
            resetPage();
          }}
          onDistrictChange={(value) => {
            setDistrict(value);
            resetPage();
          }}
          onShopChange={(value) => {
            setShop(value);
            resetPage();
          }}
          onOpenMobileFilters={() => setIsMobileFiltersOpen(true)}
          onReset={resetFilters}
        />

        <ResultsSummary
          total={totalItems}
          query={deferredQuery}
          categoryLabels={activeCategories.map((option) => option.label)}
          shop={deferredShop}
          countryLabel={activeCountry?.label}
          regionLabel={activeRegion?.label}
          districtLabel={activeDistrict?.label}
        />

        {pending ? <p className="mb-4 text-sm text-on-surface-variant">Refreshing results…</p> : null}

        {isLoading ? <LoadingState /> : null}

        {isError ? (
          <ErrorState message="Check that the backend is running and VITE_API_BASE_URL points to it." />
        ) : null}

        {!isLoading && !isError && itemsToRender.length === 0 ? (
          <EmptyState
            title="No matches yet"
            description="Try another keyword or switch to a broader category to explore more recommendations."
          />
        ) : null}
      </div>

      {!isLoading && !isError && itemsToRender.length > 0 ? (
        <>
          <div ref={resultsContainerRef}>
            {thumbnailOnly ? (
              <div className="px-4 sm:px-6 md:px-0">
                <ThumbnailGrid items={itemsToRender} categoryMap={categoryLabelBySlug} />
              </div>
            ) : (
              <section id="results" className="grid gap-0 md:gap-8 md:grid-cols-2 md:px-0 xl:grid-cols-3">
                {itemsToRender.map((item) => (
                  <ExperienceCard
                    key={item.id}
                    item={item}
                    categoryLabel={categoryLabelBySlug.get(item.category_normalized)}
                  />
                ))}
              </section>
            )}
          </div>

          {isMobile ? (
            <div ref={sentinelRef} className="mt-4 flex h-8 w-full items-center justify-center">
              {infiniteQuery.isFetchingNextPage ? (
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              ) : null}
            </div>
          ) : itemsQuery.data ? (
            <div className="px-4 sm:px-6 md:px-0">
              <Pagination
                page={itemsQuery.data.page}
                size={itemsQuery.data.size}
                total={itemsQuery.data.total}
                onPageChange={setPage}
              />
            </div>
          ) : null}
        </>
      ) : null}

      <button
        type="button"
        className="fixed bottom-6 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white shadow-xl lg:right-24"
        onClick={() => {
          if (isMobile) {
            setPendingAnchorItemId(findVisibleItemId());
          }
          setThumbnailOnly((prev) => !prev);
        }}
        aria-label="Toggle thumbnail grid view"
      >
        <span className="material-symbols-outlined">{thumbnailOnly ? "view_list" : "grid_view"}</span>
      </button>

      <FloatingCategoryPanel
        isOpen={isCategoryPanelOpen}
        onToggle={() => setIsCategoryPanelOpen((prev) => !prev)}
        onClose={() => setIsCategoryPanelOpen(false)}
        options={availableCategories}
        selectedValues={queryParamsRaw.categories ?? []}
        onSelectOption={toggleCategory}
        onClearAll={clearCategories}
      />

      <MobileFilterSheet
        isOpen={isMobileFiltersOpen}
        onClose={() => setIsMobileFiltersOpen(false)}
        country={country}
        region={region}
        district={district}
        shop={shop}
        countries={countries}
        regions={regions}
        districts={districts}
        onCountryChange={(value) => {
          setCountry(value);
          resetPage();
        }}
        onRegionChange={(value) => {
          setRegion(value);
          resetPage();
        }}
        onDistrictChange={(value) => {
          setDistrict(value);
          resetPage();
        }}
        onShopChange={(value) => {
          setShop(value);
          resetPage();
        }}
        onReset={resetFilters}
      />
    </AppShell>
  );
}
