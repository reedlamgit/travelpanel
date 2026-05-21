# 20260424 Phase 3 Public Metadata Display

## Summary

This update starts the public-facing Phase 3 work by surfacing the new metadata fields in the main browsing experience. District is now more visible on cards and in thumbnail view, and the public cards can expose local shop naming plus direct booking and map actions.

## Problem

The backend and admin surfaces already carried the new metadata, but the public browsing UI still behaved as if those fields did not exist. That meant district remained easy to miss and useful map or booking links were unavailable in the user-facing experience.

## Changes

- Updated `frontend/src/components/ExperienceCard.tsx`
- Updated `frontend/src/components/ThumbnailGrid.tsx`
- Expanded mock fixtures in `frontend/src/lib/mockData.ts`
- Added district chips/tags to public card and thumbnail surfaces
- Added support for local shop names, YouTube channel/date badges, and public action links for CatchTable, Google Maps, and Naver Maps

## Finished

- District is visibly promoted in the public card UI
- Thumbnail grid view now shows district and local naming when available
- Public cards can render booking and map metadata links when present
- Mock data reflects the new metadata so the UI can be exercised in mock mode

## Unfinished

- The filter redesign and sticky floating filter UI are still not implemented
- The public results summary still does not expose separate district-specific filtering context
- Real backend test execution still depends on a Python environment with `pytest` installed

## Deployment

- Not deployed
