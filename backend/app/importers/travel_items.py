from __future__ import annotations

import csv
import json
import logging
import re
from dataclasses import asdict, dataclass
from datetime import date
from enum import Enum
from pathlib import Path
from typing import Dict, Iterable, List
from urllib.parse import parse_qs, urlparse

YOUTUBE_ID_PATTERN = re.compile(r"(?:v=|youtu\.be/|/embed/)([A-Za-z0-9_-]{11})")
REQUIRED_COLUMNS = ("Name", "Category", "Price", "Remark", "ShopName", "Source", "ytlink")
logger = logging.getLogger(__name__)


class ImportValidationError(ValueError):
    """Raised when the source data fails validation."""


class SeedMode(str, Enum):
    REPLACE = "replace"


class InvalidRowPolicy(str, Enum):
    FAIL_FAST = "fail-fast"
    SKIP = "skip"


@dataclass(frozen=True)
class CategoryDefinition:
    slug: str
    label: str
    label_zh_hant: str
    order: int


@dataclass(frozen=True)
class CategoryNormalization:
    version: int
    categories: List[CategoryDefinition]
    mapping: Dict[str, str]


@dataclass(frozen=True)
class TravelItemRecord:
    name: str
    category_raw: str
    category_normalized: str
    price: str
    remark: str
    shop_name: str
    source: str
    ytlink: str
    youtube_video_id: str
    youtube_channel_name: str | None = None
    youtube_publish_date: date | None = None
    catchtable_url: str | None = None
    google_map_pin_url: str | None = None
    naver_map_pin_url: str | None = None
    local_shop_name: str | None = None


@dataclass(frozen=True)
class SkippedRow:
    row_number: int
    reason: str


@dataclass(frozen=True)
class TravelItemLoadResult:
    records: List[TravelItemRecord]
    rows_read: int
    skipped_rows: List[SkippedRow]


@dataclass(frozen=True)
class SeedSummary:
    csv_path: str
    normalization_path: str
    mode: str
    invalid_row_policy: str
    rows_read: int
    rows_inserted: int
    rows_deleted: int
    rows_skipped: int
    skipped_rows: List[SkippedRow]

    def to_json(self) -> str:
        return json.dumps(asdict(self), ensure_ascii=False, indent=2)


def parse_youtube_video_id(url: str) -> str:
    candidate = url.strip()
    match = YOUTUBE_ID_PATTERN.search(candidate)
    if match:
        return match.group(1)

    parsed = urlparse(candidate)
    query_video_id = parse_qs(parsed.query).get("v", [None])[0]
    if query_video_id and len(query_video_id) == 11:
        return query_video_id

    raise ImportValidationError(f"Invalid YouTube URL: {url}")


def load_category_normalization(path: Path) -> CategoryNormalization:
    payload = json.loads(path.read_text(encoding="utf-8"))
    categories = [
        CategoryDefinition(
            slug=item["slug"],
            label=item["label"],
            label_zh_hant=item["label_zh_hant"],
            order=item["order"],
        )
        for item in payload["categories"]
    ]
    mapping = payload["mapping"]
    return CategoryNormalization(
        version=payload["version"],
        categories=categories,
        mapping=mapping,
    )


def _trim_row(row: Dict[str, str]) -> Dict[str, str]:
    return {key: value.strip() for key, value in row.items()}


def _validate_columns(fieldnames: Iterable[str] | None) -> None:
    incoming = tuple(fieldnames or ())
    if incoming != REQUIRED_COLUMNS:
        logger.warning("travel_item_importer.unexpected_columns", extra={"outcome": "schema_mismatch"})
        raise ImportValidationError(
            f"Unexpected CSV columns: {incoming!r}. Expected: {REQUIRED_COLUMNS!r}"
        )


def _normalize_row(
    row: Dict[str, str],
    *,
    row_number: int,
    normalization: CategoryNormalization,
) -> TravelItemRecord:
    cleaned = _trim_row(row)

    for column in REQUIRED_COLUMNS:
        if not cleaned[column]:
            raise ImportValidationError(
                f"Row {row_number}: required column '{column}' is blank."
            )

    category_raw = cleaned["Category"]
    if category_raw not in normalization.mapping:
        raise ImportValidationError(
            f"Row {row_number}: category '{category_raw}' is missing from normalization mapping."
        )

    return TravelItemRecord(
        name=cleaned["Name"],
        category_raw=category_raw,
        category_normalized=normalization.mapping[category_raw],
        price=cleaned["Price"],
        remark=cleaned["Remark"],
        shop_name=cleaned["ShopName"],
        source=cleaned["Source"],
        ytlink=cleaned["ytlink"],
        youtube_video_id=parse_youtube_video_id(cleaned["ytlink"]),
    )


def prepare_travel_item_records(
    csv_path: Path,
    normalization_path: Path,
    *,
    invalid_row_policy: InvalidRowPolicy = InvalidRowPolicy.FAIL_FAST,
) -> TravelItemLoadResult:
    normalization = load_category_normalization(normalization_path)
    records: List[TravelItemRecord] = []
    skipped_rows: List[SkippedRow] = []

    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        _validate_columns(reader.fieldnames)
        rows_read = 0

        for index, row in enumerate(reader, start=2):
            rows_read += 1
            try:
                records.append(
                    _normalize_row(row, row_number=index, normalization=normalization)
                )
            except ImportValidationError as exc:
                if invalid_row_policy is InvalidRowPolicy.FAIL_FAST:
                    raise

                skipped_row = SkippedRow(row_number=index, reason=str(exc))
                skipped_rows.append(skipped_row)
                logger.warning(
                    "Skipping malformed travel item row %s: %s",
                    skipped_row.row_number,
                    skipped_row.reason,
                )

    return TravelItemLoadResult(
        records=records,
        rows_read=rows_read,
        skipped_rows=skipped_rows,
    )


def load_travel_item_records(
    csv_path: Path,
    normalization_path: Path,
) -> List[TravelItemRecord]:
    result = prepare_travel_item_records(
        csv_path,
        normalization_path,
        invalid_row_policy=InvalidRowPolicy.FAIL_FAST,
    )
    return result.records


async def seed_travel_items(
    *,
    csv_path: Path,
    normalization_path: Path,
    mode: SeedMode = SeedMode.REPLACE,
    invalid_row_policy: InvalidRowPolicy = InvalidRowPolicy.FAIL_FAST,
) -> SeedSummary:
    from sqlalchemy import delete, func, select, text

    from app.db.session import AsyncSessionFactory
    from app.models.travel_item import TravelItem

    load_result = prepare_travel_item_records(
        csv_path,
        normalization_path,
        invalid_row_policy=invalid_row_policy,
    )
    records = load_result.records

    rows_deleted = 0
    async with AsyncSessionFactory() as session:
        if mode is SeedMode.REPLACE:
            rows_deleted = await session.scalar(select(func.count(TravelItem.id))) or 0
            dialect_name = session.bind.dialect.name if session.bind is not None else ""

            if dialect_name == "postgresql":
                await session.execute(text("TRUNCATE TABLE tp_travel_items RESTART IDENTITY"))
            else:
                await session.execute(delete(TravelItem))
                if dialect_name == "sqlite":
                    await session.execute(
                        text("DELETE FROM sqlite_sequence WHERE name = 'tp_travel_items'")
                    )

        session.add_all(
            [
                TravelItem(
                    name=record.name,
                    category_raw=record.category_raw,
                    category_normalized=record.category_normalized,
                    price=record.price,
                    remark=record.remark,
                    shop_name=record.shop_name,
                    source=record.source,
                    ytlink=record.ytlink,
                    youtube_video_id=record.youtube_video_id,
                )
                for record in records
            ]
        )
        await session.commit()

    return SeedSummary(
        csv_path=str(csv_path),
        normalization_path=str(normalization_path),
        mode=mode.value,
        invalid_row_policy=invalid_row_policy.value,
        rows_read=load_result.rows_read,
        rows_inserted=len(records),
        rows_deleted=rows_deleted,
        rows_skipped=len(load_result.skipped_rows),
        skipped_rows=load_result.skipped_rows,
    )
