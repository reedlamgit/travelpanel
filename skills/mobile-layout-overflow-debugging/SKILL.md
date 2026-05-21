---
name: mobile-layout-overflow-debugging
description: Use this skill when a mobile web UI looks correct at first paint but then snaps wider, overflows horizontally, or makes cards and thumbnails appear oversized after hydration, data loading, font loading, or viewport-state updates.
---

# Mobile Layout Overflow Debugging

This skill is for debugging mobile web layouts that:
- fit briefly and then rebound wider
- show horizontal overflow only after data or fonts load
- make cards, thumbnails, or whole sections appear oversized on narrow screens
- behave differently between CSS breakpoints and JavaScript viewport logic

## First Actions

1. Check whether the bug is truly in the component or in an ancestor layout.
2. Compare `viewportWidth` with `document.documentElement.scrollWidth` after first paint and after the delayed snap.
3. Inspect the flex ancestor chain for missing `min-w-0`, `overflow-x-hidden`, or fixed-width/max-content behavior.
4. Check whether JavaScript "mobile" detection uses the same breakpoint as Tailwind or CSS.
5. Look for late-loading triggers:
   - web fonts
   - async data
   - hydration or Strict Mode re-renders
   - resize listeners
   - toggled view states

## Fast Diagnosis Workflow

When the cause is not obvious, add temporary client-side logging gated behind a query param like `?debugLayout=1`.

Log at:
- mount
- `document.fonts.ready`
- `setTimeout(..., 500)`
- resize

For each pass, log:
- `window.innerWidth`
- `document.documentElement.scrollWidth`
- `document.body.scrollWidth`
- the first overflowing elements, including selector, rendered width, right edge, `scrollWidth`, and `clientWidth`

If the overflowing element is a large content wrapper rather than the card itself, fix the shell first.

## Common Root Causes

### Flex Child Max-Content Blowout

Symptoms:
- a child inside a flex row becomes thousands of pixels wide
- cards look oversized even though their own classes seem correct
- the bug appears after content loads

Fix pattern:
- add `min-w-0` to the flex container chain
- add `min-w-0` to the growing child
- add `overflow-x-hidden` at the main content shell when appropriate

Typical hotspots:
- app shells
- `main`
- content rails
- sidebar + content layouts
- top-nav/content wrappers

### Breakpoint Mismatch

Symptoms:
- JavaScript thinks the screen is mobile, but CSS switches to tablet or desktop layout
- the UI snaps after state updates or data refetches

Fix pattern:
- align JS viewport checks with the real CSS breakpoint
- avoid separate mobile logic unless necessary

### Decorative Overflow

Symptoms:
- the page width is technically correct at mount, but small elements report internal overflow
- icon text, pills, floating buttons, or chip rails create misleading overflow noise

Fix pattern:
- inspect real rendered width versus internal `scrollWidth`
- prioritize elements whose bounding box exceeds the viewport or forces ancestor growth
- ignore harmless internal overflow unless it propagates upward

### Negative Margin or Full-Bleed Tricks

Symptoms:
- mobile rails or cards overshoot the viewport
- overflow is worse near section edges

Fix pattern:
- remove negative horizontal margins while debugging
- reintroduce them only after shell width is stable

## Repair Order

Apply fixes in this order:
1. Shell and flex ancestors
2. Breakpoint consistency
3. Section rails and wrappers
4. Card internals
5. Cosmetic polish

Do not start by over-editing the card itself if the parent layout is already wider than the viewport.

## Stop Conditions

Do not call the issue fixed until:
- `documentWidth` matches `viewportWidth` in the delayed state
- the main content wrapper no longer expands beyond the viewport
- the card remains stable after fonts and data finish loading

## Output Expectations

When using this skill:
- explain whether the root cause was local to the component or inherited from an ancestor
- name the exact flex or overflow rule that caused the expansion
- keep temporary logging gated and remove it once the issue is confirmed
