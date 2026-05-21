# UI vs API Gap Analysis

This document analyzes the gaps between the required data for the supplied HTML UI design ("Japan: Integrated Tag Discovery") and the existing backend API contract (`api_contract_v1.md`).

## 1. Data Field Gaps (Item Level)

The discovery cards in the UI require several fields that are currently missing from the `GET /api/items` response:

| UI Element | Corresponding UI Field | Available in API? | API Field / Notes |
| :--- | :--- | :--- | :--- |
| **Title** | `Sukiyabashi Edomae` | ✅ Yes | `name` or `shop_name` |
| **Description** | `Authentic Michelin-starred...` | ✅ Yes | `remark` |
| **Category Tag** | `Restaurant`, `Shopping` | ✅ Yes | `category_normalized` |
| **Thumbnail** | `<img>` src | ✅ Yes | `thumbnail_url` |
| **Video Link** | Play button overlay | ✅ Yes | `ytlink` |
| **Rating** | `★ 4.9` | ❌ No | Missing rating points/stars. |
| **Location / Area** | `Ginza, Tokyo` | ❌ No | Missing city, district, or formatted location string. |
| **Favorite Status** | Heart button | ❌ No | Missing `is_favorited` boolean. |
| **Action Label** | `Reserve`, `Explore`, `See Brands` | ❌ No | Missing contextual call-to-action text. |
| **Action Link** | Button destination | ❌/⚠️ Partial | API has `ytlink`, but lacks booking or external website URLs. |

## 2. Filtering and Navigation Gaps

The UI features a hierarchical navigation and filtering system that the API does not currently support:

| UI Feature | Available in API? | API Limitations |
| :--- | :--- | :--- |
| **Global Regions Nav** | ❌ No | API has no concept of Continents (Asia, Europe). |
| **Country Context** | ❌ No | "Asia > Japan" breadcrumb implies country-level data and filtering, which is missing. |
| **Region Tags** | ❌ No | Filter by Region (e.g., `Kanto`, `Kansai`) is missing from `/api/items` and `/api/filters`. |
| **District Tags** | ❌ No | Filter by District (e.g., `Shinjuku`, `Shibuya`) is missing. |

Current API filters only support `q` (text search), `category`, and `shop`. 

## 3. Recommended API Contract Updates

To support the new UI, the following updates to `api_contract_v1.md` are recommended:

### Update `GET /api/items` (Response)
Add new properties to the item object:
```json
{
  "rating": 4.9,
  "location_summary": "Ginza, Tokyo",
  "is_favorited": false,
  "action_label": "Reserve",
  "action_url": "https://..."
}
```

### Update `GET /api/items` (Query Parameters)
Add location-based filtering parameters:
- `continent`: (e.g., `asia`)
- `country`: (e.g., `japan`)
- `region`: (e.g., `kanto`)
- `district`: (e.g., `shinjuku`)

### Update `GET /api/filters`
Add region and district metadata to populate the filter pills:
```json
{
  "categories": [...],
  "continents": [...],
  "countries": [...],
  "regions": [...],
  "districts": [...]
}
```

### New Endpoints
- **`POST /api/items/{id}/favorite`**: To toggle the favorite status of an item.
- **`DELETE /api/items/{id}/favorite`**: To remove a favorite.
