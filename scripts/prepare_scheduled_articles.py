#!/usr/bin/env python3
"""Release approved scheduled articles whose date has arrived."""

from __future__ import annotations

import re
import sys
from datetime import datetime, timezone

from scheduled_articles import ROOT, ensure_no_future_publications, scheduled_articles


DRAFT_TRUE = re.compile(r"(?m)^([ \t]*draft[ \t]*=[ \t]*)true([ \t]*(?:#.*)?\r?)$")


def release_due_articles(now: datetime) -> list[str]:
    articles = scheduled_articles()
    ensure_no_future_publications(articles, now)
    due = []
    for article in articles:
        if not article["metadata"]["draft"]:
            continue
        if article["schedule"] > now.astimezone(article["schedule"].tzinfo):
            continue
        matches = list(DRAFT_TRUE.finditer(article["frontmatter"]))
        if len(matches) != 1:
            raise ValueError(
                f"{article['path'].relative_to(ROOT)} must contain exactly one "
                "'draft = true' line before scheduled release"
            )
        due.append(article)

    released = []
    for article in due:
        updated_frontmatter = DRAFT_TRUE.sub(r"\1false\2", article["frontmatter"], count=1)
        updated_text = article["text"].replace(
            article["frontmatter"], updated_frontmatter, 1
        )
        article["path"].write_text(updated_text, encoding="utf-8")
        released.append(article["path"].relative_to(ROOT).as_posix())
    return released


def main() -> int:
    released = release_due_articles(datetime.now(timezone.utc))
    if not released:
        print("No approved articles are due for release.")
        return 0
    for path in released:
        print(f"Released scheduled article: {path}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError) as error:
        print(f"Scheduled article release failed: {error}", file=sys.stderr)
        raise SystemExit(1) from error
