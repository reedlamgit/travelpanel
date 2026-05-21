# Mobile UX Enhancements — Responsive Cards, Thumbnail-Only Mode, Infinite Scroll

## Background

The public-facing travel portal currently renders `ExperienceCard` components in a horizontal layout (image left, content right via `sm:flex-row`) which works well on desktop but doesn't let the thumbnail fill the screen width on mobile. Additionally, pagination requires tapping "Next" manually — there's no smooth infinite-scroll experience.

The user wants three enhancements, all **frontend-only** (no backend changes):

---

## Proposed Changes

### Feature 1 — Mobile-Responsive Card Layout

**Current state**: The card uses `flex-col` (mobile) / `flex-row` (sm+). On mobile the image container is `h-[220px] w-full` which is fine, but the card has `p-6` padding and `rounded-[2.5rem]` which reduces the image's visual width. The user wants the image to truly fill the screen width with content stacked below.

#### [MODIFY] [ExperienceCard.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/components/ExperienceCard.tsx)

**Mobile layout changes (below `sm` breakpoint):**
- Remove card padding on mobile so the thumbnail stretches edge-to-edge within the card
- Reduce the card's excessive border radius on mobile for a cleaner full-width look
- Keep `sm:flex-row` for tablets/desktop unchanged

```diff
- <article className="group relative flex flex-col gap-6 overflow-hidden rounded-[2.5rem] border ... p-6 ... sm:flex-row">
+ <article className="group relative flex flex-col overflow-hidden rounded-2xl border ... sm:flex-row sm:gap-6 sm:rounded-[2.5rem] sm:p-6">
```

Image container changes:
```diff
- <div className="isolate relative h-[220px] w-full shrink-0 overflow-hidden rounded-[2rem] sm:h-auto sm:w-[280px]">
+ <div className="isolate relative aspect-video w-full shrink-0 overflow-hidden sm:aspect-auto sm:h-auto sm:w-[280px] sm:rounded-[2rem]">
```

Content container:
```diff
- <div className="flex min-w-0 flex-1 flex-col py-2">
+ <div className="flex min-w-0 flex-1 flex-col px-5 py-4 sm:px-0 sm:py-2">
```

**Result**: On mobile, the thumbnail fills the card width with an `aspect-video` ratio. Content sits below with its own padding. On `sm+`, the current horizontal layout is preserved.

---

### Feature 2 — Floating "Thumbnail Only" Toggle Button

A floating action button (FAB) that toggles between the full card view and a compact **thumbnail grid** view. When active, only thumbnails are displayed in a dense grid — ideal for quick visual browsing.

#### [NEW] [ThumbnailGrid.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/components/ThumbnailGrid.tsx)

A compact grid component that renders items as clickable thumbnail tiles:
- 2 columns on mobile, 3 on `md`, 4 on `lg`
- Each tile shows thumbnail, item name overlay, and category badge
- Tapping a tile opens the YouTube link in a new tab
- Smooth scale-up hover animation

#### [MODIFY] [App.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/App.tsx)

- Add `thumbnailOnly` state: `const [thumbnailOnly, setThumbnailOnly] = useState(false)`
- Conditionally render `<ThumbnailGrid>` or the existing `<ExperienceCard>` grid based on this state
- Add a floating action button (FAB) anchored bottom-right (above the mobile bottom nav):

```tsx
<button
  className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white shadow-xl sm:bottom-6"
  onClick={() => setThumbnailOnly(prev => !prev)}
>
  <span className="material-symbols-outlined">
    {thumbnailOnly ? "view_list" : "grid_view"}
  </span>
</button>
```

The FAB sits above the mobile bottom nav (`bottom-20`) and uses standard positioning on desktop (`bottom-6`).

---

### Feature 3 — Infinite Scroll on Mobile

Replace manual pagination with automatic **infinite scroll** using `useInfiniteQuery` from TanStack Query. When the user scrolls near the bottom, the next page loads automatically and appends to the existing results.

#### [NEW] [useInfiniteItems.ts](file:///Users/reedlam/Project/Travelpanel/frontend/src/hooks/useInfiniteItems.ts)

A new hook wrapping `useInfiniteQuery`:

```typescript
export function useInfiniteItems(params: Omit<ItemQueryParams, "page">) {
  return useInfiniteQuery({
    queryKey: ["items-infinite", params],
    queryFn: ({ pageParam = 1 }) => fetchItems({ ...params, page: pageParam }),
    getNextPageParam: (lastPage) => {
      const totalPages = Math.ceil(lastPage.total / lastPage.size);
      return lastPage.page < totalPages ? lastPage.page + 1 : undefined;
    },
    initialPageParam: 1,
  });
}
```

#### [NEW] [useScrollTrigger.ts](file:///Users/reedlam/Project/Travelpanel/frontend/src/hooks/useScrollTrigger.ts)

A small utility hook using `IntersectionObserver` to detect when a sentinel element near the bottom of the list enters the viewport:

```typescript
export function useScrollTrigger(
  callback: () => void,
  enabled: boolean,
): React.RefObject<HTMLDivElement> {
  // Attaches IntersectionObserver to a sentinel div
  // Calls callback() when sentinel is visible
}
```

#### [MODIFY] [App.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/App.tsx)

- **Mobile**: Use `useInfiniteItems` + `useScrollTrigger`. All pages' items are flattened and rendered. A sentinel `<div ref={sentinelRef} />` is placed after the last card. When it enters the viewport, `fetchNextPage()` fires.
- **Desktop**: Keep the existing `useTravelItems` + `<Pagination>` experience. 
- Detection: Use a `useIsMobile()` hook or a simple media query check (`window.innerWidth < 768`) to decide which mode to use.
- Show a small loading spinner at the bottom while the next page loads.

---

## Summary of All Changes

| File | Action | Description |
|---|---|---|
| `ExperienceCard.tsx` | MODIFY | Full-width thumbnail on mobile, stacked layout, edge-to-edge image |
| `ThumbnailGrid.tsx` | **NEW** | Compact thumbnail-only grid component |
| `useInfiniteItems.ts` | **NEW** | `useInfiniteQuery` hook for infinite scroll |
| `useScrollTrigger.ts` | **NEW** | `IntersectionObserver`-based scroll trigger |
| `App.tsx` | MODIFY | Add thumbnail toggle FAB, infinite scroll integration, conditional rendering |

**Total: 3 new files, 2 modified files. Frontend-only — no backend changes, no migration, no deployment config changes.**

---

## Verification Plan

### Manual Verification
1. Open the site on a mobile viewport (Chrome DevTools responsive mode or real device)
2. Verify thumbnails stretch to full card width with content below
3. Scroll to the bottom — verify next page auto-loads seamlessly
4. Tap the floating grid button — verify cards switch to thumbnail-only grid
5. Tap grid button again — verify it returns to full card view
6. Resize to desktop — verify horizontal card layout and traditional pagination still work
7. Test with filters active — verify infinite scroll resets when filters change
