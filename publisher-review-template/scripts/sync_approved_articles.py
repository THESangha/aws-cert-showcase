#!/usr/bin/env python3
"""Validate private approved drafts and copy new ones to the public site."""

from __future__ import annotations

import argparse
import re
import shutil
import sys
import tomllib
from datetime import datetime, timedelta, timezone
from pathlib import Path


FRONTMATTER = re.compile(r"\A\+\+\+\r?\n(.*?)\r?\n\+\+\+", re.DOTALL)
PUBLISH_TIMEZONE = timezone(timedelta(hours=5, minutes=30))


def article_files(source: Path) -> list[tuple[Path, dict]]:
    articles = []
    for path in sorted(source.glob("*/index.md")):
        match = FRONTMATTER.match(path.read_text(encoding="utf-8"))
        if match is None:
            raise ValueError(f"{path} has no valid TOML front matter.")
        metadata = tomllib.loads(match.group(1))
        if metadata.get("scheduled_publish") is not True:
            raise ValueError(f"{path} must set scheduled_publish = true.")
        if metadata.get("draft") is not True:
            raise ValueError(f"{path} must remain draft = true in the private review repository.")
        publish_id = metadata.get("publishing_id")
        if not isinstance(publish_id, str) or not publish_id:
            raise ValueError(f"{path} must contain a publishing_id.")
        if any(existing["publishing_id"] == publish_id for _, existing in articles):
            raise ValueError(f"Duplicate publishing_id in private drafts: {publish_id}")
        schedule = metadata.get("date")
        if not isinstance(schedule, datetime) or schedule.utcoffset() is None:
            raise ValueError(f"{path} must contain a timezone-aware date.")
        local_schedule = schedule.astimezone(PUBLISH_TIMEZONE)
        if (local_schedule.hour, local_schedule.minute, local_schedule.second) != (9, 0, 0):
            raise ValueError(f"{path} must be scheduled for 9:00 AM Asia/Kolkata.")
        linkedin_text = metadata.get("linkedin_text")
        if not isinstance(linkedin_text, str) or not linkedin_text.strip():
            raise ValueError(f"{path} must contain reviewed linkedin_text.")
        articles.append((path, metadata))
    return articles


def sync_articles(source: Path, target: Path, validate_only: bool) -> list[Path]:
    articles = article_files(source)
    if validate_only:
        return []

    target.mkdir(parents=True, exist_ok=True)
    existing_ids = {}
    for existing_path in sorted(target.glob("*/index.md")):
        existing_match = FRONTMATTER.match(existing_path.read_text(encoding="utf-8"))
        if existing_match is None:
            continue
        existing_metadata = tomllib.loads(existing_match.group(1))
        existing_id = existing_metadata.get("publishing_id")
        if isinstance(existing_id, str) and existing_id:
            if existing_id in existing_ids:
                raise ValueError(
                    f"Duplicate publishing_id in public articles: {existing_id}"
                )
            existing_ids[existing_id] = existing_path

    planned_copies = []
    copied = []
    for source_path, metadata in articles:
        publish_id = metadata["publishing_id"]
        destination = target / source_path.parent.name / "index.md"
        existing_id_path = existing_ids.get(publish_id)
        if existing_id_path:
            if existing_id_path == destination:
                continue
            raise ValueError(
                f"publishing_id already exists at a different public slug: {existing_id_path}"
            )
        if destination.exists():
            existing_match = FRONTMATTER.match(destination.read_text(encoding="utf-8"))
            if existing_match is None:
                raise ValueError(f"Existing public article {destination} has invalid front matter.")
            existing_metadata = tomllib.loads(existing_match.group(1))
            if existing_metadata.get("publishing_id") == publish_id:
                continue
            raise ValueError(
                f"Public article slug already exists with different publishing_id: {destination}"
            )
        planned_copies.append((source_path, destination))

    for source_path, destination in planned_copies:
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source_path, destination)
        copied.append(destination)
    return copied


def parse_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--target", type=Path, required=True)
    parser.add_argument("--validate-only", action="store_true")
    return parser.parse_args()


def main() -> int:
    arguments = parse_arguments()
    copied = sync_articles(arguments.source, arguments.target, arguments.validate_only)
    if arguments.validate_only:
        print("Private article drafts are valid.")
    elif copied:
        for path in copied:
            print(f"Copied approved article: {path}")
    else:
        print("No new approved articles to sync.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, tomllib.TOMLDecodeError) as error:
        print(f"Approved article sync failed: {error}", file=sys.stderr)
        raise SystemExit(1) from error
