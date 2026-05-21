from __future__ import annotations

from typing import Any

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.category import Category
from app.models.country import Country
from app.models.district import District
from app.models.region import Region
from app.models.travel_item import TravelItem
from app.schemas.admin import (
    TaxonomyCreateRequest,
    TaxonomyDeleteResponse,
    TaxonomyListResponse,
    TaxonomyMapResponse,
    TaxonomyRenameResponse,
    TaxonomyValue,
    UnmappedValue,
)

# Maps field_type string → (reference model class, item column attribute)
_FIELD_CONFIG: dict[str, dict[str, Any]] = {
    "region": {"model": Region, "item_column": TravelItem.region, "label_col": "label"},
    "category": {"model": Category, "item_column": TravelItem.category_raw, "label_col": "label"},
    "country": {"model": Country, "item_column": TravelItem.country, "label_col": "label"},
    "district": {"model": District, "item_column": TravelItem.district, "label_col": "label"},
}

VALID_FIELD_TYPES = set(_FIELD_CONFIG.keys())


class AdminTaxonomyService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    def _get_config(self, field_type: str) -> dict[str, Any]:
        if field_type not in _FIELD_CONFIG:
            raise ValueError(f"Invalid field_type: {field_type}")
        return _FIELD_CONFIG[field_type]

    async def list_values(self, field_type: str) -> TaxonomyListResponse:
        config = self._get_config(field_type)
        model = config["model"]
        item_col = config["item_column"]

        # Fetch canonical labels from reference table
        ref_result = await self.db.execute(select(model).order_by(model.label))
        ref_rows = ref_result.scalars().all()

        # Count items per canonical label
        count_result = await self.db.execute(
            select(item_col, func.count(TravelItem.id))
            .where(item_col.isnot(None))
            .group_by(item_col)
        )
        counts: dict[str, int] = dict(count_result.all())

        canonical_labels = {row.label for row in ref_rows}
        values = [
            TaxonomyValue(id=row.id, label=row.label, item_count=counts.get(row.label, 0))
            for row in ref_rows
        ]

        # Find unmapped values (raw item values that are not in the reference table)
        unmapped = [
            UnmappedValue(raw_value=raw_val, count=cnt)
            for raw_val, cnt in sorted(counts.items())
            if raw_val and raw_val not in canonical_labels
        ]

        return TaxonomyListResponse(
            field_type=field_type,
            values=values,
            unmapped=unmapped,
        )

    async def create_value(self, field_type: str, body: TaxonomyCreateRequest) -> TaxonomyValue:
        config = self._get_config(field_type)
        model = config["model"]
        label = body.label.strip()

        if field_type == "category":
            slug = label.lower().replace(" ", "-")
            new_row = model(label=label, slug=slug)
        else:
            new_row = model(label=label)

        self.db.add(new_row)
        await self.db.commit()
        await self.db.refresh(new_row)
        return TaxonomyValue(id=new_row.id, label=new_row.label, item_count=0)

    async def rename_value(
        self, field_type: str, value_id: int, new_label: str
    ) -> TaxonomyRenameResponse:
        config = self._get_config(field_type)
        model = config["model"]
        item_col = config["item_column"]

        ref_row = await self.db.get(model, value_id)
        if ref_row is None:
            raise ValueError("Not found")

        old_label = ref_row.label
        ref_row.label = new_label.strip()

        # Bulk-update items that used the old label
        result = await self.db.execute(
            update(TravelItem).where(item_col == old_label).values({item_col: new_label.strip()})
        )
        await self.db.commit()
        return TaxonomyRenameResponse(updated_count=result.rowcount)

    async def delete_value(self, field_type: str, value_id: int) -> TaxonomyDeleteResponse:
        config = self._get_config(field_type)
        model = config["model"]
        item_col = config["item_column"]

        ref_row = await self.db.get(model, value_id)
        if ref_row is None:
            raise ValueError("Not found")

        old_label = ref_row.label

        # Set items with this label to NULL
        result = await self.db.execute(
            update(TravelItem).where(item_col == old_label).values({item_col: None})
        )

        await self.db.delete(ref_row)
        await self.db.commit()
        return TaxonomyDeleteResponse(updated_count=result.rowcount)

    async def map_value(
        self, field_type: str, raw_value: str, target_label: str
    ) -> TaxonomyMapResponse:
        config = self._get_config(field_type)
        item_col = config["item_column"]

        result = await self.db.execute(
            update(TravelItem)
            .where(item_col == raw_value.strip())
            .values({item_col: target_label.strip()})
        )
        await self.db.commit()
        return TaxonomyMapResponse(updated_count=result.rowcount)
