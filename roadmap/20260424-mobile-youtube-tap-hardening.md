# 20260424 Mobile YouTube Tap Hardening

## Summary

This update hardens the public YouTube interactions on mobile by making external navigation an explicit action instead of an accidental full-card tap. The main card and thumbnail grid now separate inline playback from external opening more clearly.

## Problem

The thumbnail grid still used a full-card anchor, which meant a casual tap could jump straight to YouTube. That behavior was especially easy to trigger on mobile and worked against the goal of keeping play and external navigation as distinct actions.

## Changes

- Updated `frontend/src/components/ExperienceCard.tsx`
- Updated `frontend/src/components/ThumbnailGrid.tsx`
- Replaced external metadata links in the main card with explicit button-driven external actions
- Removed full-card anchor navigation from the thumbnail grid
- Added explicit YouTube action buttons in thumbnail view

## Finished

- External YouTube open is now explicit in the main card
- Thumbnail grid no longer opens YouTube when any part of the tile is tapped
- Play and external-open paths are more clearly separated in the public browsing UI

## Unfinished

- Real-device validation on mobile browsers is still recommended
- No automated UI regression test was added for the tap behavior yet

## Deployment

- Not deployed
