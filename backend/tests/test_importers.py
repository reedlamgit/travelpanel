import json
from pathlib import Path

import pytest

from app.importers.travel_items import (
    ImportValidationError,
    InvalidRowPolicy,
    load_category_normalization,
    load_travel_item_records,
    parse_youtube_video_id,
    prepare_travel_item_records,
)


def test_parse_youtube_video_id_from_watch_url() -> None:
    assert (
        parse_youtube_video_id("https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=312s")
        == "wNCOdyiJ_bE"
    )


def test_parse_youtube_video_id_from_short_url() -> None:
    assert parse_youtube_video_id("https://youtu.be/wNCOdyiJ_bE") == "wNCOdyiJ_bE"


def test_parse_youtube_video_id_rejects_invalid_url() -> None:
    with pytest.raises(ImportValidationError):
        parse_youtube_video_id("https://example.com/not-youtube")


def test_load_category_normalization_reads_metadata() -> None:
    path = Path(__file__).resolve().parents[2] / "config" / "category_normalization.v1.json"

    normalization = load_category_normalization(path)

    assert normalization.version == 1
    assert normalization.categories[0].slug == "food-dining"
    assert normalization.mapping["美食料理"] == "food-dining"


def test_load_travel_item_records_uses_project_csv() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    records = load_travel_item_records(
        repo_root / "imports" / "Travel Content farm 332c8f319e9380d7b6e9f90e7ccddc05_all.csv",
        repo_root / "config" / "category_normalization.v1.json",
    )

    assert len(records) == 62
    assert records[0].name == "醬油蟹醬 (Ganjang Gejang)"
    assert records[0].category_normalized == "food-dining"
    assert records[0].youtube_video_id == "wNCOdyiJ_bE"


def test_load_travel_item_records_rejects_missing_mapping(tmp_path: Path) -> None:
    csv_path = tmp_path / "sample.csv"
    csv_path.write_text(
        (
            "Name,Category,Price,Remark,ShopName,Source,ytlink\n"
            "Sample,Unknown Category,100,Remark,Shop,Source,https://youtu.be/wNCOdyiJ_bE\n"
        ),
        encoding="utf-8",
    )
    normalization_path = tmp_path / "normalization.json"
    normalization_path.write_text(
        json.dumps(
            {
                "version": 1,
                "categories": [
                    {
                        "slug": "food-dining",
                        "label": "Food & Dining",
                        "label_zh_hant": "美食餐飲",
                        "order": 1,
                    }
                ],
                "mapping": {"Known Category": "food-dining"},
            }
        ),
        encoding="utf-8",
    )

    with pytest.raises(ImportValidationError):
        load_travel_item_records(csv_path, normalization_path)


def test_prepare_travel_item_records_reports_skipped_rows(tmp_path: Path) -> None:
    csv_path = tmp_path / "sample.csv"
    csv_path.write_text(
        (
            "Name,Category,Price,Remark,ShopName,Source,ytlink\n"
            "Valid,Known Category,100,Remark,Shop,Source,https://youtu.be/wNCOdyiJ_bE\n"
            "Invalid,Unknown Category,100,Remark,Shop,Source,https://youtu.be/wNCOdyiJ_bE\n"
        ),
        encoding="utf-8",
    )
    normalization_path = tmp_path / "normalization.json"
    normalization_path.write_text(
        json.dumps(
            {
                "version": 1,
                "categories": [
                    {
                        "slug": "food-dining",
                        "label": "Food & Dining",
                        "label_zh_hant": "美食餐飲",
                        "order": 1,
                    }
                ],
                "mapping": {"Known Category": "food-dining"},
            }
        ),
        encoding="utf-8",
    )

    result = prepare_travel_item_records(
        csv_path,
        normalization_path,
        invalid_row_policy=InvalidRowPolicy.SKIP,
    )

    assert result.rows_read == 2
    assert len(result.records) == 1
    assert result.records[0].name == "Valid"
    assert len(result.skipped_rows) == 1
    assert result.skipped_rows[0].row_number == 3
    assert "missing from normalization mapping" in result.skipped_rows[0].reason
