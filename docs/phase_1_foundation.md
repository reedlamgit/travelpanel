# Phase 1 Foundation Decisions

## Status
Phase 1 discovery and data modeling decisions are locked for the MVP baseline.

Related artifacts:
- `docs/implementation_plan.md`
- `docs/api_contract_v1.md`
- `config/category_normalization.v1.json`

## Dataset Profile

Source file:
- `imports/Travel Content farm 332c8f319e9380d7b6e9f90e7ccddc05_all.csv`

Confirmed facts from the current CSV:
- 62 data rows
- 7 source columns
- UTF-8 with BOM encoding
- No blank required fields in the current dataset
- 50 distinct raw category values
- All `ytlink` values currently yield a valid YouTube video ID

Source columns:
- `Name`
- `Category`
- `Price`
- `Remark`
- `ShopName`
- `Source`
- `ytlink`

## Locked MVP Decisions

### 1. Storage Model
Keep source fidelity and store both raw and normalized category values.

Persisted fields:
- `id`
- `name`
- `category_raw`
- `category_normalized`
- `price`
- `remark`
- `shop_name`
- `source`
- `ytlink`
- `youtube_video_id`
- `created_at`
- `updated_at`

Not stored initially:
- `thumbnail_url`

Reason:
- `thumbnail_url` is deterministic and can be derived from `youtube_video_id`

### 2. Category Strategy
The raw source taxonomy is too fragmented for direct frontend filtering.

MVP behavior:
- preserve the raw value in `category_raw`
- map every raw category to a stable normalized bucket in `category_normalized`
- use the normalized bucket for frontend filtering and filter metadata APIs

The canonical mapping lives in:
- `config/category_normalization.v1.json`

### 3. Thumbnail Strategy
Derive the card image from the parsed YouTube video ID.

Rule:
```text
thumbnail_url = https://img.youtube.com/vi/<youtube_video_id>/hqdefault.jpg
```

Why `hqdefault.jpg`:
- stable and widely available
- avoids depending on optional higher-resolution variants

### 4. Search Scope
MVP search should be simple and predictable rather than clever.

Search field scope:
- `name`
- `shop_name`
- `remark`
- `source`

MVP behavior:
- case-insensitive substring matching
- no stemming, synonym expansion, or multilingual ranking logic in Phase 1

### 5. Default Ordering
Unless a later phase adds explicit sorting controls, list results should default to import order.

Implementation note:
- use ascending `id` as the stable default order

## Proposed Database Schema

| Column | Type | Constraint | Notes |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key | Surrogate key |
| `name` | String(255) | Not Null | From `Name` |
| `category_raw` | String(255) | Not Null | Original source label |
| `category_normalized` | String(64) | Not Null | Bucket slug from config |
| `price` | String(255) | Not Null | Free-form text |
| `remark` | Text | Not Null | Long description |
| `shop_name` | String(255) | Not Null | From `ShopName` |
| `source` | String(255) | Not Null | Source label |
| `ytlink` | String(512) | Not Null | Original YouTube URL |
| `youtube_video_id` | String(16) | Not Null | Parsed 11-char video ID |
| `created_at` | Timestamptz | Not Null | Audit field |
| `updated_at` | Timestamptz | Not Null | Audit field |

Recommended Phase 2 indexes:
- btree on `category_normalized`
- btree on `shop_name`
- optional text-search optimization later if `q` performance becomes an issue

## Import Validation Rules

The importer should enforce these rules:
- trim leading and trailing whitespace from all source fields
- fail the row if any required source column is blank after trimming
- fail the row if `ytlink` does not yield a valid YouTube video ID
- fail the import if a raw category is missing from `config/category_normalization.v1.json`
- preserve one database row per CSV row; no deduplication in MVP
- preserve CSV row order so `id` reflects import order
- parse UTF-8 with BOM safely

## Normalized Category Set

The current normalization plan uses these buckets:
- `food-dining`
- `snacks-souvenirs`
- `fashion-apparel`
- `accessories-bags`
- `beauty-wellness`
- `home-lifestyle`
- `shopping-spots`
- `attractions-experiences`
- `accommodation`

This keeps the UI filter manageable while preserving raw labels for display and future remapping.

## Phase 1 Exit Check

Phase 1 is considered complete when:
- the schema above is accepted as the implementation baseline
- the API contract in `docs/api_contract_v1.md` is used for backend work
- the normalization map in `config/category_normalization.v1.json` is treated as the canonical taxonomy input
- later phases do not bypass the import validation rules documented here
