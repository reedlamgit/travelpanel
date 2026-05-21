# Country Adoption Gap Analysis and Plan

## Summary

Adopt `country` as a first-class taxonomy alongside `region` and `district`, and expose it consistently across admin and existing frontend filter flows. The main work is not adding a new data field, because `TravelItem.country` already exists end-to-end; the real gap is that `country` is missing from taxonomy management, missing from the `/admin/manage` table, missing from `/admin/upload` guidance/schema hints, and has no dedicated `/admin/countries` admin route.

Default chosen: no user-facing `ExperienceCard` visual change. Country becomes an official admin taxonomy and filterable geo layer, but cards keep their current layout unless a later change explicitly asks to surface country there.

## Gap Analysis

### Existing schema and data model

- `TravelItem.country` already exists in the DB model, item schemas, admin create/update schemas, upload parsing, serialization, and filters metadata.
- The public items API already accepts `country` query params and already returns `country` in each item.
- The frontend types and mock data already support `country`.

### Admin UI

- `/admin/manage` edit form already includes a `Country` input.
- `/admin/manage` table does not render a `Country` column; current order jumps from `Category` to `Region`.
- Inline taxonomy dropdown support currently exists only for `Region` and `District`.
- Admin navigation and route handling only include `/admin/regions`, `/admin/categories`, and `/admin/districts`; `/admin/countries` does not exist.

### Upload UX

- `/admin/upload` example payload still uses header/schema text without `Country`.
- The formatting spec text currently tells admins to use `Name`, `Category`, `Price`, `Remark`, `ShopName`, `Source`, `ytlink`, `Region`, `District`, and `Rating`, which is now incomplete if country is adopted.
- The example record shown in the UI likewise omits `Country`, so upload guidance is out of sync with the existing backend schema.

### Taxonomy backend

- The generic taxonomy service and routes are already reusable, but `country` is not part of `VALID_FIELD_TYPES`.
- There is no `Country` reference model/table analogous to `Region` and `District`.
- Because there is no reference table, country CRUD and canonical/unmapped country reporting cannot work yet.

### Frontend browsing and experience card

- Frontend geo filters already support a country layer if backend metadata contains countries.
- `App.tsx` already knows how to switch to a country-based nav/filter mode.
- `ExperienceCard` currently does not display country directly; with the chosen default, this remains unchanged.

## Implementation Changes

### Backend taxonomy adoption

- Add a new `Country` model and backing table consistent with the existing taxonomy pattern (`label`, uniqueness, inclusion in model exports/imports).
- Extend admin taxonomy config so `country` is treated exactly like `region` and `district`: list canonical labels, detect unmapped raw country values from `TravelItem.country`, create/rename/delete/map labels, and bulk-update existing item rows on rename/map/delete.
- Extend validation so `/api/admin/taxonomy/country` is accepted by the existing taxonomy routes without introducing a separate API shape.

### Admin routes and UI

- Add `/admin/countries` to admin route handling and sidebar/mobile nav.
- Extend `AdminTaxonomyPage` to accept `country` as a valid `fieldType`, with page copy parallel to the existing region/district pages.
- Add a `Country` column to `/admin/manage` between `Category` and `Region`, matching the requested order.
- Make the `Country` cell an inline dropdown using existing canonical country values plus `Unassigned`, with immediate save behavior matching the current inline `Region` and `District` controls.
- Keep the create/edit form `Country` field, but switch it from free text to the same canonical-country dropdown for taxonomy consistency.

### Upload page alignment

- Update `/admin/upload` example CSV header to include `Country` in the canonical schema.
- Update the example data row to include a country value in the matching position.
- Update the formatting/spec text so the documented accepted fields include `Country`, keeping the UI hints aligned with the actual upload parser.
- Review any other upload helper text so the displayed schema order matches the intended adopted order across admin surfaces.

### Frontend browsing and experience card

- No `ExperienceCard` layout change.
- Keep existing country-aware filter support as-is; once country taxonomy is populated, the public frontend can continue using returned country metadata without additional card-level UI work.
- Verify that adopting canonical country labels does not break current geo summary text or filter selection logic.

### Interfaces and types

- Add `country` to admin taxonomy frontend unions and config types.
- Add a backend `Country` model export and include it in any metadata/bootstrap imports used for schema creation or migrations.
- No new public item API fields are required; `country` is already part of the existing contract.
- The admin taxonomy API surface remains the same, but expands accepted `field_type` values from `region | category | district` to `region | category | district | country`.

## Test Plan

- Backend taxonomy tests:
  - List canonical countries and unmapped raw country values.
  - Create a country label.
  - Rename a country label and verify matching `TravelItem.country` rows update.
  - Delete a country label and verify matching item rows become `NULL`.
  - Map an unmapped raw country value to a canonical label.
- Admin UI tests:
  - `/admin/manage` renders `Country` between `Category` and `Region`.
  - Inline country dropdown loads options and updates the item on selection.
  - `/admin/countries` renders, lists canonical countries, and supports create/rename/delete/map flows.
  - Sidebar and mobile nav include Countries and navigate correctly.
- Upload page tests:
  - `/admin/upload` example header and helper text include `Country`.
  - Example schema order shown in the UI matches the parser-supported field list.
- Regression checks:
  - Existing `Region`, `District`, and `Category` taxonomy pages still work unchanged.
  - Public items listing and filter metadata still serialize `country` correctly.
  - Frontend build passes and no existing geo filter behavior regresses.

## Assumptions and Defaults

- `country` should be adopted using the same taxonomy model as `region` and `district`, not as a lightweight display-only field.
- The `/admin/countries` page should be functionally identical to `/admin/regions` and `/admin/districts`.
- The `/admin/manage` country column should be inline-editable and auto-save to the database immediately after selection.
- `Country` column placement is fixed as: `Category`, `Country`, `Region`, `District`.
- `/admin/upload` should document `Country` as part of the required/accepted schema anywhere the schema is shown to admins.
- `ExperienceCard` does not change in this phase.
