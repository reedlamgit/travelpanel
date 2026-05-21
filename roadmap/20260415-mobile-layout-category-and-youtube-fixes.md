# 20260415 Mobile Layout, Category, and YouTube Fixes

## Summary

This record captures the major frontend and deployment work completed on April 15, 2026.

## Problem

Three major issues were addressed:

1. Experience cards and thumbnails overflowed on mobile and appeared oversized after initial render.
2. Public category chips were not following the admin-managed category labels.
3. iPhone playback behavior for the card play button differed from desktop browser mobile emulation.

## Changes

### Mobile layout fix

- Fixed a flexbox shell overflow issue in `frontend/src/components/AppShell.tsx`
- Added `min-w-0` through the flex chain
- Added `overflow-x-hidden` on the main content shell
- Removed a risky negative-margin mobile results layout in `frontend/src/App.tsx`
- Updated `frontend/src/components/ExperienceCard.tsx` to use a more stable mobile-first card layout

### Category tag source fix

- Updated `backend/app/services/travel_items.py`
- Public category filter metadata now uses admin-managed categories from `tp_categories`
- Category filtering resolves category slugs through the admin taxonomy table
- Added fallback to old normalized-category filtering for compatibility

### iPhone YouTube playback fix

- Updated `frontend/src/components/ExperienceCard.tsx`
- YouTube embed now uses `autoplay=1&playsinline=1&rel=0`
- Play button handler now explicitly prevents default and stops propagation before swapping to the iframe

## Finished

- Mobile experience card layout is fixed in production
- Shell-level width blowout root cause was identified and fixed
- Public category chips now follow admin taxonomy in production
- iPhone-specific YouTube inline playback fix has been deployed

## Unfinished

- Real-device iPhone verification should still be confirmed after the latest YouTube playback deploy
- No permanent automated regression test was added yet for the shell overflow issue
- No permanent automated regression test was added yet for admin-category/public-filter consistency

## Deployment

These Cloud Run revisions were deployed during this work:

- `travelpanel-00021-m9d` for final clean mobile layout fix
- `travelpanel-00022-2gp` for admin-managed category tags
- `travelpanel-00023-gsx` for iPhone YouTube inline playback fix
