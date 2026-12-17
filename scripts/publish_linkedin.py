#!/usr/bin/env python3
"""Publish due, approved Zola articles to LinkedIn."""

from __future__ import annotations

import json
import os
import re
import sys
import tempfile
import tomllib
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from scheduled_articles import ROOT, ensure_no_future_publications, scheduled_articles

STATE_PATH = ROOT / ".github" / "publishing-state.json"
LINKEDIN_POSTS_URL = "https://api.linkedin.com/rest/posts"


def load_state() -> dict:
    if not STATE_PATH.exists():
        return {"linkedin": {}}
    state = json.loads(STATE_PATH.read_text(encoding="utf-8"))
    if not isinstance(state, dict) or not isinstance(state.get("linkedin"), dict):
        raise ValueError(f"{STATE_PATH.relative_to(ROOT)} must contain a 'linkedin' object")
    return state


def save_state(state: dict) -> None:
    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        "w", encoding="utf-8", dir=STATE_PATH.parent, delete=False
    ) as temporary:
        json.dump(state, temporary, ensure_ascii=False, indent=2)
        temporary.write("\n")
        temporary_path = Path(temporary.name)
    temporary_path.replace(STATE_PATH)


def article_url(article_path: Path, metadata: dict, base_url: str) -> str:
    slug = metadata.get("slug", article_path.parent.name)
    if not isinstance(slug, str) or not slug.strip("/"):
        raise ValueError(f"{article_path.relative_to(ROOT)}: slug must be a non-empty string")
    return f"{base_url.rstrip('/')}/articles/{slug.strip('/')}/"


def due_articles(now: datetime, base_url: str) -> list[dict]:
    state = load_state()
    posted = state["linkedin"]
    due = []
    scheduled = scheduled_articles()
    ensure_no_future_publications(scheduled, now)

    for article in scheduled:
        path = article["path"]
        metadata = article["metadata"]
        schedule = article["schedule"]
        if metadata["draft"]:
            continue
        if schedule > now.astimezone(schedule.tzinfo):
            continue

        key = path.relative_to(ROOT).as_posix()
        if key in posted:
            continue

        commentary = metadata["linkedin_text"].strip()
        url = article_url(path, metadata, base_url)
        if url not in commentary:
            commentary = f"{commentary}\n\n{url}"
        if len(commentary) > 3000:
            raise ValueError(
                f"{path.relative_to(ROOT)}: LinkedIn copy plus article URL exceeds 3000 characters"
            )

        due.append(
            {
                "key": key,
                "title": metadata.get("title", path.parent.name),
                "url": url,
                "commentary": commentary,
            }
        )

    return due


def publish_articles(
    articles: list[dict], token: str, author_urn: str, version: str, state: dict
) -> None:
    for article in articles:
        post_id = create_linkedin_post(article, token, author_urn, version)
        state["linkedin"][article["key"]] = {
            "posted_at": datetime.now(timezone.utc).isoformat(),
            "post_id": post_id,
            "url": article["url"],
        }
        save_state(state)
        print(f"Published LinkedIn post for {article['title']} ({article['url']}).")
        if not post_id:
            print(
                "LinkedIn accepted the post without returning x-restli-id; "
                "the publication is still recorded to prevent an automatic duplicate.",
                file=sys.stderr,
            )


def create_linkedin_post(article: dict, token: str, author_urn: str, version: str) -> str | None:
    payload = {
        "author": author_urn,
        "commentary": article["commentary"],
        "visibility": "PUBLIC",
        "distribution": {
            "feedDistribution": "MAIN_FEED",
            "targetEntities": [],
            "thirdPartyDistributionChannels": [],
        },
        "lifecycleState": "PUBLISHED",
        "isReshareDisabledByAuthor": False,
    }
    request = Request(
        LINKEDIN_POSTS_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "LinkedIn-Version": version,
            "X-Restli-Protocol-Version": "2.0.0",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=30) as response:
            if response.status != 201:
                raise RuntimeError(f"LinkedIn returned unexpected HTTP status {response.status}")
            return response.headers.get("x-restli-id")
    except HTTPError as error:
        details = error.read(1000).decode("utf-8", errors="replace")
        raise RuntimeError(f"LinkedIn returned HTTP {error.code}: {details}") from error
    except URLError as error:
        raise RuntimeError(f"Could not reach LinkedIn: {error.reason}") from error


def main() -> int:
    config = tomllib.loads((ROOT / "zola.toml").read_text(encoding="utf-8"))
    base_url = config["base_url"]
    now = datetime.now(timezone.utc)
    articles = due_articles(now, base_url)
    if not articles:
        print("No approved LinkedIn posts are due.")
        return 0

    credentials = {
        "LINKEDIN_ACCESS_TOKEN": os.environ.get("LINKEDIN_ACCESS_TOKEN", "").strip(),
        "LINKEDIN_AUTHOR_URN": os.environ.get("LINKEDIN_AUTHOR_URN", "").strip(),
        "LINKEDIN_VERSION": os.environ.get("LINKEDIN_VERSION", "").strip(),
    }
    missing = [name for name, value in credentials.items() if not value]
    if missing:
        raise RuntimeError(
            "Due LinkedIn posts exist, but required GitHub Actions secrets/variables "
            f"are missing: {', '.join(missing)}"
        )
    if not re.fullmatch(r"\d{6}", credentials["LINKEDIN_VERSION"]):
        raise RuntimeError("LINKEDIN_VERSION must use the YYYYMM format.")

    publish_articles(
        articles,
        credentials["LINKEDIN_ACCESS_TOKEN"],
        credentials["LINKEDIN_AUTHOR_URN"],
        credentials["LINKEDIN_VERSION"],
        load_state(),
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, RuntimeError, json.JSONDecodeError) as error:
        print(f"Scheduled LinkedIn publishing failed: {error}", file=sys.stderr)
        raise SystemExit(1) from error
