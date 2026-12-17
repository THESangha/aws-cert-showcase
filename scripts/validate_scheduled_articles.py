#!/usr/bin/env python3
"""Prevent future scheduled articles from being published early."""

from datetime import datetime, timezone

from scheduled_articles import ensure_no_future_publications, scheduled_articles


def main() -> int:
    ensure_no_future_publications(scheduled_articles(), datetime.now(timezone.utc))
    print("Scheduled article metadata is valid.")
    return 0


if __name__ == "__main__":
    main()
