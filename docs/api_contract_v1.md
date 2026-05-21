# API Contract v1

This document defines the Phase 1 approved REST contract for the MVP backend.

## Design Principles

- REST over GraphQL for a simpler, cache-friendly MVP
- small paginated responses rather than bulk export
- stable response shape before frontend integration
- raw source fidelity plus normalized fields for filtering

## Endpoints

### `GET /health`

Purpose:
- liveness/readiness check for local and deployed environments

Example response:
```json
{
  "status": "ok"
}
```

### `GET /api/items`

Purpose:
- return a paginated list of travel recommendations

Query parameters:
- `q`: optional search string across `name`, `shop_name`, `remark`, and `source`
- `category`: optional normalized category slug
- `shop`: optional exact or partial shop filter
- `continent`: optional normalized continent slug
- `country`: optional normalized country slug
- `region`: optional normalized region slug
- `district`: optional normalized district slug
- `page`: optional page number, default `1`
- `size`: optional page size, default `20`, max `50`

Response shape:
```json
{
  "total": 2,
  "page": 1,
  "size": 20,
  "items": [
    {
      "id": 1,
      "name": "醬油蟹醬 (Ganjang Gejang)",
      "category_raw": "美食料理",
      "category_normalized": "food-dining",
      "price": "約 30,000 - 50,000 韓元",
      "remark": "被譽為「偷飯賊」，口感細滑如海膽，無腥味，推薦配麻油與海苔捏碎的拳頭飯食用。",
      "shop_name": "花蟹世界 (Kkotge Segye)",
      "source": "一隻阿圓推薦第一餐",
      "ytlink": "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=312s",
      "thumbnail_url": "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      "thumbnail_mobile_url": "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      "thumbnail_desktop_url": "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      "rating": "NA",
      "location_summary": "NA",
      "continent": "NA",
      "country": "NA",
      "region": "NA",
      "district": "NA",
      "is_favorited": false
    }
  ]
}
```

Notes:
- `thumbnail_url` is the default image URL for the client, typically the desktop-sized responsive variant
- `thumbnail_mobile_url` and `thumbnail_desktop_url` allow the frontend to use `srcSet` and `sizes`
- YouTube-derived items may return the same URL for all three fields
- admin-uploaded custom thumbnails are normalized to responsive mobile and desktop variants during upload/backfill
- default sort is ascending `id`

### `GET /api/items/{id}`

Purpose:
- return one travel recommendation by internal ID

Success response:
```json
{
  "id": 1,
  "name": "醬油蟹醬 (Ganjang Gejang)",
  "category_raw": "美食料理",
  "category_normalized": "food-dining",
  "price": "約 30,000 - 50,000 韓元",
  "remark": "被譽為「偷飯賊」，口感細滑如海膽，無腥味，推薦配麻油與海苔捏碎的拳頭飯食用。",
  "shop_name": "花蟹世界 (Kkotge Segye)",
  "source": "一隻阿圓推薦第一餐",
  "ytlink": "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=312s",
  "thumbnail_url": "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
  "thumbnail_mobile_url": "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
  "thumbnail_desktop_url": "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
  "rating": "NA",
  "location_summary": "NA",
  "continent": "NA",
  "country": "NA",
  "region": "NA",
  "district": "NA",
  "is_favorited": false
}
```

Error behavior:
- return `404` if the ID is not found

### `GET /api/filters`

Purpose:
- return filter metadata needed by the frontend

Response shape:
```json
{
  "categories": [
    {
      "slug": "food-dining",
      "label": "Food & Dining",
      "label_zh_hant": "美食餐飲",
      "count": 14
    }
  ],
  "continents": [],
  "countries": [],
  "regions": [],
  "districts": []
}
```

Notes:
- category labels come from `config/category_normalization.v1.json`
- `count` values are computed from stored data, not hardcoded

### `POST /api/items/{id}/favorite`

Purpose:
- Toggle the favorite status of an item.

Success response:
```json
{
  "status": "success",
  "is_favorited": true
}
```

### `DELETE /api/items/{id}/favorite`

Purpose:
- Remove a favorite status of an item.

Success response:
```json
{
  "status": "success",
  "is_favorited": false
}
```

## Error Envelope

MVP error responses should stay simple and predictable.

Example:
```json
{
  "detail": "Item not found"
}
```

## Explicit Non-Goals for v1

Not included in this contract:
- GraphQL
- bulk export endpoints
- write endpoints
- authentication-specific response shapes
- personalized ranking
- advanced multilingual search behavior
