import argparse
import asyncio
from pathlib import Path

from app.importers.travel_items import InvalidRowPolicy, SeedMode, seed_travel_items


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Seed travel items from the project CSV into PostgreSQL.",
    )
    parser.add_argument(
        "--csv",
        type=Path,
        default=Path(__file__).resolve().parents[3]
        / "imports"
        / "Travel Content farm 332c8f319e9380d7b6e9f90e7ccddc05_all.csv",
        help="Path to the source CSV file.",
    )
    parser.add_argument(
        "--normalization",
        type=Path,
        default=Path(__file__).resolve().parents[3]
        / "config"
        / "category_normalization.v1.json",
        help="Path to the category normalization config.",
    )
    parser.add_argument(
        "--mode",
        choices=[mode.value for mode in SeedMode],
        default=SeedMode.REPLACE.value,
        help="Seeding behavior. 'replace' deletes existing records before insert.",
    )
    parser.add_argument(
        "--invalid-row-policy",
        choices=[policy.value for policy in InvalidRowPolicy],
        default=InvalidRowPolicy.FAIL_FAST.value,
        help=(
            "How malformed CSV rows are handled. 'fail-fast' aborts the import on the "
            "first invalid row, while 'skip' continues and reports skipped rows."
        ),
    )
    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    summary = asyncio.run(
        seed_travel_items(
            csv_path=args.csv,
            normalization_path=args.normalization,
            mode=SeedMode(args.mode),
            invalid_row_policy=InvalidRowPolicy(args.invalid_row_policy),
        )
    )
    print(summary.to_json())


if __name__ == "__main__":
    main()
