"""Shared parsing and validation for scheduled Zola articles."""

from __future__ import annotations

import re
import tomllib
from datetime import datetime, timedelta, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ARTICLES_DIR = ROOT / "content" / "articles"
FRONTMATTER = re.compile(r"\A\+\+\+\r?\n(.*?)\r?\n\+\+\+", re.DOTALL)
PUBLISH_TIMEZONE = timezone(timedelta(hours=5, minutes=30))
PUBLISH_TIME = (9, 0)


def scheduled_articles() -> list[dict]:
    articles = []
    for path in sorted(ARTICLES_DIR.glob("*/index.md")):
        text = path.read_text(encoding="utf-8")
        match = FRONTMATTER.match(text)
        if match is None:
            raise ValueError(f"{path.relative_to(ROOT)} has no valid TOML front matter")
        metadata = tomllib.loads(match.group(1))

        if "scheduled_publish" not in metadata:
            continue
        if not isinstance(metadata["scheduled_publish"], bool):
            raise ValueError(
                f"{path.relative_to(ROOT)}: scheduled_publish must be true or false"
            )
        if metadata["scheduled_publish"] is False:
            continue

        schedule = metadata.get("date")
        if (
            not isinstance(schedule, datetime)
            or schedule.tzinfo is None
            or schedule.utcoffset() is None
        ):
            raise ValueError(
                f"{path.relative_to(ROOT)}: scheduled articles require a timezone-aware "
                "date, e.g. date = 2027-01-15T09:00:00+05:30"
            )
        local_schedule = schedule.astimezone(PUBLISH_TIMEZONE)
        if (
            (local_schedule.hour, local_schedule.minute) != PUBLISH_TIME
            or local_schedule.second
            or local_schedule.microsecond
        ):
            raise ValueError(
                f"{path.relative_to(ROOT)}: schedule articles for "
                "09:00 Asia/Kolkata; this workflow runs once daily."
            )
        if not isinstance(metadata.get("draft"), bool):
            raise ValueError(f"{path.relative_to(ROOT)}: scheduled articles require draft = true/false")
        if not isinstance(metadata.get("linkedin_text"), str) or not metadata["linkedin_text"].strip():
            raise ValueError(
                f"{path.relative_to(ROOT)}: scheduled articles require reviewed linkedin_text"
            )

        articles.append(
            {
                "path": path,
                "text": text,
                "frontmatter": match.group(1),
                "metadata": metadata,
                "schedule": schedule,
            }
        )
    return articles


def ensure_no_future_publications(articles: list[dict], now: datetime) -> None:
    for article in articles:
        if not article["metadata"]["draft"] and article["schedule"] > now.astimezone(
            article["schedule"].tzinfo
        ):
            raise ValueError(
                f"{article['path'].relative_to(ROOT)} is scheduled for a future date "
                "but draft is false. Keep it as a draft until its release time."
            )
