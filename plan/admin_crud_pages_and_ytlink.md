# Admin CRUD Pages (Region / Category / District) + Clickable YouTube Link

## Background

The admin dashboard needs three new reference-data management pages for Region, Category, and District. These pages manage **canonical labels** that serve as the source of truth. Raw item data (which may contain typos like "japanz") needs to be **mapped** to these canonical labels.

Additionally, item names on the Manage table should be clickable to open their YouTube link.

---

## Architecture — Reference Tables + Mapping Workflow

### Current State
- Region, category, and district are free-text `VARCHAR` columns on `tp_travel_items`
- Category already has a partial normalization system via `category_normalization.v1.json`
- Raw data often contains inconsistencies (e.g., "japanz" instead of "Japan")

### New Design
Each taxonomy type gets its own **reference table** storing canonical labels:

```
┌─────────────────────┐         ┌──────────────────────────┐
│  tp_regions         │         │  tp_travel_items         │
│─────────────────────│         │──────────────────────────│
│  id  │ label        │◄────────│  region (VARCHAR)        │
│  1   │ Japan        │         │  "Japan"  ← mapped       │
│  2   │ Korea        │         │  "japanz" ← unmapped     │
└─────────────────────┘         └──────────────────────────┘
```

**No FK constraints** — items keep their string columns. The reference tables define what **valid** values are. The admin uses a mapping action to fix raw values → canonical labels.

### CRUD Operations

| Action | What Happens |
|---|---|
| **Create** "Japan" | Adds row to `tp_regions` |
| **Rename** "Japan" → "日本" | Updates `tp_regions.label`, also bulk-updates all items where `region = 'Japan'` to `region = '日本'` |
| **Delete** "Japan" | Removes from `tp_regions`, sets `region = NULL` on all items where `region = 'Japan'` |
| **Map** "japanz" → "Japan" | Bulk-updates items: `SET region = 'Japan' WHERE region = 'japanz'` |

---

## Proposed Changes

### Feature 1 — Clickable YouTube Link on Item Name

**Scope**: Frontend-only, single file.

#### [MODIFY] [AdminManagePage.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/admin/AdminManagePage.tsx)

Wrap item name in an `<a>` tag that opens YouTube link in new tab. Only renders as link when `ytlink` is non-empty.

---

### Feature 2 — Reference Tables (Backend)

#### [NEW] Database Migration

Create three new tables (no FKs to items):

```sql
CREATE TABLE tp_regions (
    id SERIAL PRIMARY KEY,
    label VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tp_categories (
    id SERIAL PRIMARY KEY,
    label VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tp_districts (
    id SERIAL PRIMARY KEY,
    label VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

> [!NOTE]
> `tp_categories` has an extra `slug` column to preserve the existing `category_normalized` pattern. When a category is created, the slug is auto-derived from the label. Renaming a category updates both `label` AND the corresponding items' `category_raw`. The slug remains stable (Option A).

#### [NEW] [region.py](file:///Users/reedlam/Project/Travelpanel/backend/app/models/region.py)
#### [NEW] [category.py](file:///Users/reedlam/Project/Travelpanel/backend/app/models/category.py)
#### [NEW] [district.py](file:///Users/reedlam/Project/Travelpanel/backend/app/models/district.py)

SQLAlchemy models for each reference table.

#### [MODIFY] [admin.py (schemas)](file:///Users/reedlam/Project/Travelpanel/backend/app/schemas/admin.py)

New Pydantic models:

```python
class TaxonomyItem(BaseModel):
    id: int
    label: str
    item_count: int  # count of travel items using this label

class TaxonomyListResponse(BaseModel):
    values: list[TaxonomyItem]
    unmapped: list[UnmappedValue]  # raw values not matching any canonical label

class UnmappedValue(BaseModel):
    raw_value: str
    count: int

class TaxonomyCreateRequest(BaseModel):
    label: str

class TaxonomyRenameRequest(BaseModel):
    new_label: str

class TaxonomyMapRequest(BaseModel):
    raw_value: str       # the messy value, e.g., "japanz"
    target_label: str    # the canonical label, e.g., "Japan"
```

#### [NEW] [admin_taxonomy.py (service)](file:///Users/reedlam/Project/Travelpanel/backend/app/services/admin_taxonomy.py)

Service class `AdminTaxonomyService` with methods:

| Method | Description |
|---|---|
| `list_values(field_type)` | Returns canonical labels with item counts + unmapped raw values |
| `create_value(field_type, label)` | Insert into reference table |
| `rename_value(field_type, id, new_label)` | Update reference table + bulk-update items |
| `delete_value(field_type, id)` | Delete from reference table + set items to NULL |
| `map_value(field_type, raw_value, target_label)` | Bulk-update items' raw value to canonical label |

The `field_type` → model/column mapping:

| field_type | Reference Table | Item Column |
|---|---|---|
| `region` | `tp_regions` | `TravelItem.region` |
| `category` | `tp_categories` | `TravelItem.category_raw` |
| `district` | `tp_districts` | `TravelItem.district` |

#### [NEW] [admin_taxonomy.py (routes)](file:///Users/reedlam/Project/Travelpanel/backend/app/api/routes/admin_taxonomy.py)

| Method | Path | Description |
|---|---|---|
| `GET` | `/admin/taxonomy/{field_type}` | List canonical labels + unmapped values |
| `POST` | `/admin/taxonomy/{field_type}` | Create new canonical label |
| `PUT` | `/admin/taxonomy/{field_type}/{id}` | Rename a canonical label |
| `DELETE` | `/admin/taxonomy/{field_type}/{id}` | Delete a canonical label (items → NULL) |
| `POST` | `/admin/taxonomy/{field_type}/map` | Map a raw value to a canonical label |

All endpoints protected by `get_current_admin` dependency.

#### [MODIFY] [main.py](file:///Users/reedlam/Project/Travelpanel/backend/app/main.py)

Register the new `admin_taxonomy` router.

---

### Feature 3 — Frontend Taxonomy Pages

#### [NEW] [AdminTaxonomyPage.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/admin/AdminTaxonomyPage.tsx)

A single reusable page for all three taxonomy types. Accepts `fieldType` prop.

**UI Layout:**

```
┌─────────────────────────────────────────────────────┐
│  Region Management                    [+ Add Label] │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ── Canonical Labels ──────────────────────────────  │
│  ┌──────────┬───────┬──────────────────────────┐    │
│  │ Label    │ Items │ Actions                   │    │
│  ├──────────┼───────┼──────────────────────────┤    │
│  │ Japan    │  42   │ [Rename] [Delete]         │    │
│  │ Korea    │  18   │ [Rename] [Delete]         │    │
│  └──────────┴───────┴──────────────────────────┘    │
│                                                     │
│  ── Unmapped Values ───────────────────────────────  │
│  ┌──────────┬───────┬──────────────────────────┐    │
│  │ Raw Value│ Items │ Actions                   │    │
│  ├──────────┼───────┼──────────────────────────┤    │
│  │ japanz   │   3   │ [Map to ▾ Japan ]         │    │
│  │ korrea   │   1   │ [Map to ▾ Korea ]         │    │
│  └──────────┴───────┴──────────────────────────┘    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

Key UI features:
- **Top section**: Canonical labels with rename (inline edit) and delete (with confirm)
- **Bottom section**: Unmapped raw values with a dropdown to map to an existing canonical label
- **Search bar**: Client-side filter across both sections

#### [MODIFY] [AdminShell.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/admin/AdminShell.tsx)

Extend sidebar nav with three new items:

```typescript
type AdminSection = "manage" | "upload" | "regions" | "categories" | "districts";

const navItems = [
  // ...existing...
  { id: "regions",    href: "/admin/regions",    label: "Regions",    icon: "map" },
  { id: "categories", href: "/admin/categories", label: "Categories", icon: "category" },
  { id: "districts",  href: "/admin/districts",  label: "Districts",  icon: "location_city" },
];
```

#### [MODIFY] [AdminApp.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/admin/AdminApp.tsx)

Add route matching for the three new paths, all rendering `<AdminTaxonomyPage>` with different `fieldType` props.

#### [MODIFY] [adminApi.ts](file:///Users/reedlam/Project/Travelpanel/frontend/src/lib/adminApi.ts)

Add API client functions:
- `fetchTaxonomy(token, fieldType)`
- `createTaxonomyLabel(token, fieldType, label)`
- `renameTaxonomyLabel(token, fieldType, id, newLabel)`
- `deleteTaxonomyLabel(token, fieldType, id)`
- `mapTaxonomyValue(token, fieldType, rawValue, targetLabel)`

---

## Summary of All Changes

| File | Action | Description |
|---|---|---|
| Alembic migration | **NEW** | Create `tp_regions`, `tp_categories`, `tp_districts` |
| `models/region.py` | **NEW** | Region SQLAlchemy model |
| `models/category.py` | **NEW** | Category SQLAlchemy model |
| `models/district.py` | **NEW** | District SQLAlchemy model |
| `schemas/admin.py` | MODIFY | Add taxonomy Pydantic models |
| `services/admin_taxonomy.py` | **NEW** | Taxonomy CRUD + mapping service |
| `routes/admin_taxonomy.py` | **NEW** | Taxonomy API routes |
| `main.py` | MODIFY | Register taxonomy router |
| `AdminTaxonomyPage.tsx` | **NEW** | Reusable taxonomy CRUD page |
| `AdminShell.tsx` | MODIFY | Add 3 new sidebar nav items |
| `AdminApp.tsx` | MODIFY | Add 3 new route matches |
| `adminApi.ts` | MODIFY | Add taxonomy API functions |
| `AdminManagePage.tsx` | MODIFY | Clickable YouTube link on item name |

**Total: 7 new files, 6 modified files, 1 migration.**

---

## Verification Plan

### Manual Verification
1. Run migration → verify three new tables created
2. `/admin/regions` → Create "Japan", "Korea" → verify they appear with 0 item count
3. On Manage page, verify items with `region = "japanz"` exist
4. On Region page, use "Map" action to map "japanz" → "Japan" → verify item count updates
5. Rename "Japan" → "日本" → verify all mapped items updated
6. Delete "Korea" → verify items with `region = "Korea"` now show NULL
7. Click item name on Manage page → verify YouTube opens in new tab
8. Repeat flow for Categories and Districts
