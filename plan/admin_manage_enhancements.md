# Admin Manage Page Enhancements

Four features for the admin manage table at `/admin/manage`:

1. **Inline Thumbnail Upload** — "Upload Thumbnail" button in the Actions column
2. **Bulk Delete** — Checkboxes on each row + select-all for multi-delete
3. **Table Filter** — Keyword search to filter records (already partially exists, will verify/enhance)
4. **100-row Display** — Increase page size from 10 to 100

## Schema Assessment

> [!TIP]
> **The schema already supports everything.** No migration needed.

The `tp_travel_items` table already has `custom_thumbnail_path` (`String(512)`, nullable) for admin-uploaded custom thumbnails. The current implementation now also serves responsive `thumbnail_mobile_url` and `thumbnail_desktop_url` variants for public rendering, while preserving one logical stored `custom_thumbnail_path` in the database.

---

## Proposed Changes

### Feature 1: Inline Thumbnail Upload

#### Backend — Replace old GCS objects and generate responsive variants on upload

##### [MODIFY] [thumbnails.py](file:///Users/reedlam/Project/Travelpanel/backend/app/services/thumbnails.py)

Add a `delete_object(object_path)` method to `ThumbnailStorage`, and process custom uploads into responsive JPEG variants:

```python
def delete_object(self, object_path: str) -> None:
    """Delete a blob from GCS. Silently ignores if not found."""
    if not self.is_enabled or not object_path:
        return
    blob = self._get_client().bucket(self.bucket_name).blob(object_path)
    blob.delete(timeout=self.timeout)
```

Custom uploads should be normalized to a stable `4:3` crop and stored as:

- mobile variant: `640x480`
- desktop variant: `960x720`

The public frontend should receive both responsive URLs so mobile avoids downloading desktop-sized files.

##### [MODIFY] [admin_items.py](file:///Users/reedlam/Project/Travelpanel/backend/app/services/admin_items.py) (service)

Add `upload_item_thumbnail(item_id, content, filename, content_type)` method:

1. Fetch item by ID (404 if not found).
2. If `item.custom_thumbnail_path` exists → delete old GCS object via `delete_object()`.
3. Upload new file via `store_custom_thumbnail()`, which now creates mobile and desktop variants.
4. Set `item.custom_thumbnail_path = new_path`, commit, refresh.
5. Return serialized `TravelItemResponse`.

##### [MODIFY] [admin_items.py](file:///Users/reedlam/Project/Travelpanel/backend/app/api/routes/admin_items.py) (route)

New endpoint:

```
POST /api/admin/items/{item_id}/thumbnail
```

- Accepts `multipart/form-data` with `file` field (image/*).
- Validates content type.
- Returns full updated `TravelItemResponse`, including `thumbnail_mobile_url` and `thumbnail_desktop_url`.

##### [MODIFY] [adminApi.ts](file:///Users/reedlam/Project/Travelpanel/frontend/src/lib/adminApi.ts)

Add `uploadItemThumbnail(token, itemId, file)` function. The returned payload should preserve the responsive thumbnail fields for immediate UI refresh.

##### [MODIFY] [AdminManagePage.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/admin/AdminManagePage.tsx)

Add an upload icon button (`image` Material Symbol) in the Actions column between Edit and Delete. On click → opens file picker → uploads → refreshes row. Shows spinner while uploading.

---

### Feature 2: Bulk Delete with Checkboxes

#### Backend — Bulk delete endpoint

##### [MODIFY] [admin_items.py](file:///Users/reedlam/Project/Travelpanel/backend/app/services/admin_items.py) (service)

Add `bulk_delete(item_ids: list[int]) -> int` method:

```python
async def bulk_delete(self, item_ids: list[int]) -> int:
    result = await self.db.execute(
        delete(TravelItem).where(TravelItem.id.in_(item_ids))
    )
    await self.db.commit()
    return result.rowcount
```

##### [MODIFY] [admin.py](file:///Users/reedlam/Project/Travelpanel/backend/app/schemas/admin.py) (schema)

Add request and response schemas:

```python
class BulkDeleteRequest(BaseModel):
    item_ids: list[int]

class BulkDeleteResponse(BaseModel):
    deleted_count: int
```

##### [MODIFY] [admin_items.py](file:///Users/reedlam/Project/Travelpanel/backend/app/api/routes/admin_items.py) (route)

New endpoint:

```
POST /api/admin/items/bulk-delete
```

- Accepts `{ "item_ids": [1, 2, 3] }`.
- Returns `{ "deleted_count": 3 }`.
- Uses `POST` instead of `DELETE` to easily accept a JSON body.

##### [MODIFY] [adminApi.ts](file:///Users/reedlam/Project/Travelpanel/frontend/src/lib/adminApi.ts)

Add `bulkDeleteAdminItems(token, itemIds)` function.

##### [MODIFY] [AdminManagePage.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/admin/AdminManagePage.tsx)

UI changes in the table:

- **New checkbox column** on the far left of the table:
  - Header: "Select All" checkbox that toggles all visible rows.
  - Each row: individual checkbox bound to a `selectedIds: Set<number>` state.
- **Bulk action bar** appears above the table when `selectedIds.size > 0`:
  - Shows `"{n} items selected"` badge.
  - "Delete Selected" button (red/error color).
  - "Clear Selection" button.
- On "Delete Selected" → confirmation prompt → call `bulkDeleteAdminItems()` → invalidate queries → clear selection.

---

### Feature 3: Table Keyword Filter

> [!NOTE]
> The manage page **already has a search input** (lines 242-254 in `AdminManagePage.tsx`) that sends `q` to the backend's `GET /api/items` endpoint. This performs server-side search across `name`, `shop_name`, `remark`, and `source` fields.

**No new work needed** — the existing search/filter is already functional. The text input at the top of the page filters records as the admin types. The search is debounced via `useDeferredValue` and resets to page 1 on change.

I will verify this works correctly with the increased page size during testing.

---

### Feature 4: Increase Page Size to 100

##### [MODIFY] [AdminManagePage.tsx](file:///Users/reedlam/Project/Travelpanel/frontend/src/admin/AdminManagePage.tsx)

Change the constant:

```diff
-const PAGE_SIZE = 10;
+const PAGE_SIZE = 100;
```

The backend `GET /api/items` endpoint already supports arbitrary `size` values — no backend changes needed.

---

## Summary of Files Changed

| File | Changes |
|:---|:---|
| `backend/app/services/thumbnails.py` | Add delete support, responsive variant generation, and backfill helpers |
| `backend/app/services/admin_items.py` | Add `upload_item_thumbnail()` and `bulk_delete()` methods |
| `backend/app/schemas/admin.py` | Add `BulkDeleteRequest` and `BulkDeleteResponse` schemas, extend thumbnail upload response |
| `backend/app/api/routes/admin_items.py` | Add `POST /items/{item_id}/thumbnail` and `POST /items/bulk-delete` routes |
| `backend/app/services/travel_items.py` | Serialize responsive thumbnail URLs for the public app |
| `frontend/src/lib/adminApi.ts` | Add `uploadItemThumbnail()` and `bulkDeleteAdminItems()` functions |
| `frontend/src/admin/AdminManagePage.tsx` | Add inline upload button, checkbox column, bulk action bar, change `PAGE_SIZE` to 100 |
| `frontend/src/components/ExperienceCard.tsx` | Use responsive thumbnail `srcSet` and lazy loading |
| `frontend/src/components/ThumbnailGrid.tsx` | Use responsive thumbnail `srcSet` and lazy loading |

No new files. No migrations. No schema changes.

## Verification Plan

### Automated Tests
- `curl` the bulk-delete endpoint with a list of IDs → verify `deleted_count` matches.
- `curl` the thumbnail upload endpoint → verify response has updated `custom_thumbnail_url`, `thumbnail_mobile_url`, and `thumbnail_desktop_url`.
- Re-upload for the same item → verify old GCS path and generated variants are deleted.
- Regenerate responsive variants for existing uploads with `backfill-thumbnail-storage --custom --force`.

### Manual Verification
1. Open `/admin/manage` → confirm table loads up to 100 rows per page.
2. Type keyword in search box → confirm table filters live.
3. Click checkboxes on multiple rows → bulk action bar appears → click "Delete Selected" → confirm deletion.
4. Click "Select All" checkbox → all rows selected → verify count badge.
5. Click upload thumbnail icon on any row → file picker opens → select image → thumbnail updates in table.
6. Re-upload different image for same item → confirm old file replaced.
