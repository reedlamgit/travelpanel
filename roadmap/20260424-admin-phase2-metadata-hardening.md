# 20260424 Admin Phase 2 Metadata Hardening

## Summary

This update finishes the admin-facing polish for the new item metadata fields added in Phase 1. It improves editor guidance, makes metadata easier to verify from the manage table, and adds targeted validation coverage for the new field rules.

## Problem

The raw field plumbing existed, but the admin experience still depended too much on backend-only validation and did not make the new metadata sufficiently visible for quick review. That left avoidable save mistakes and slower verification for editors.

## Changes

- Added client-side validation and field guidance in `frontend/src/admin/AdminManagePage.tsx`
- Added direct metadata action links in the manage table for CatchTable and map URLs
- Expanded admin upload guidance in `frontend/src/admin/AdminUploadPage.tsx`
- Added targeted backend tests for metadata normalization and URL validation in `backend/tests/test_admin_item_service.py`

## Finished

- Admin create/edit now warns earlier for invalid dates and bad URL schemes
- Editors can verify map and booking links directly from the manage table
- Upload instructions now document the metadata validation rules more clearly
- Backend test coverage exists for the core metadata normalization helpers

## Unfinished

- Full backend pytest execution still depends on a Python environment with `pytest` installed
- The public UI does not yet render these metadata links in the main experience
- Seed importer versioning remains intentionally deferred from the Phase 1/2 rollout

## Deployment

- Not deployed
