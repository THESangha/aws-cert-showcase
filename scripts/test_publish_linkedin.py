import json
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

import publish_linkedin
import scheduled_articles
import prepare_scheduled_articles


class DueArticlesTests(unittest.TestCase):
    def setUp(self):
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary_directory.name)
        self.articles_dir = self.root / "content" / "articles"
        self.state_path = self.root / ".github" / "publishing-state.json"
        self.articles_dir.mkdir(parents=True)
        self.state_path.parent.mkdir(parents=True)
        self.state_path.write_text('{"linkedin": {}}\n', encoding="utf-8")
        self.original_root = publish_linkedin.ROOT
        self.original_schedule_root = scheduled_articles.ROOT
        self.original_prepare_root = prepare_scheduled_articles.ROOT
        self.original_articles_dir = scheduled_articles.ARTICLES_DIR
        self.original_state_path = publish_linkedin.STATE_PATH
        publish_linkedin.ROOT = self.root
        scheduled_articles.ROOT = self.root
        prepare_scheduled_articles.ROOT = self.root
        scheduled_articles.ARTICLES_DIR = self.articles_dir
        publish_linkedin.STATE_PATH = self.state_path

    def tearDown(self):
        publish_linkedin.ROOT = self.original_root
        scheduled_articles.ROOT = self.original_schedule_root
        prepare_scheduled_articles.ROOT = self.original_prepare_root
        scheduled_articles.ARTICLES_DIR = self.original_articles_dir
        publish_linkedin.STATE_PATH = self.original_state_path
        self.temporary_directory.cleanup()

    def write_article(self, slug, frontmatter):
        article_dir = self.articles_dir / slug
        article_dir.mkdir()
        article_path = article_dir / "index.md"
        article_path.write_text(
            f"+++\n{frontmatter}\n+++\n\nBody.\n", encoding="utf-8"
        )
        return article_path

    def test_only_due_approved_timezone_aware_articles_are_selected(self):
        self.write_article(
            "ready",
            'title = "Ready"\ndate = 2026-12-17T09:00:00+05:30\n'
            'draft = false\nscheduled_publish = true\nlinkedin_text = "A useful update."',
        )
        self.write_article(
            "draft",
            'title = "Draft"\ndate = 2026-12-17T09:00:00+05:30\n'
            'draft = true\nscheduled_publish = true\nlinkedin_text = "Not yet."',
        )
        self.write_article(
            "future",
            'title = "Future"\ndate = 2027-01-15T09:00:00+05:30\n'
            'draft = true\nscheduled_publish = true\nlinkedin_text = "Later."',
        )
        now = datetime(2026, 12, 17, 15, 0, tzinfo=timezone.utc)

        due = publish_linkedin.due_articles(now, "https://example.com")

        self.assertEqual(len(due), 1)
        self.assertEqual(due[0]["url"], "https://example.com/articles/ready/")
        self.assertTrue(due[0]["commentary"].endswith(due[0]["url"]))

    def test_successful_post_is_recorded_and_not_selected_again(self):
        self.write_article(
            "ready",
            'title = "Ready"\ndate = 2026-12-17T09:00:00+05:30\n'
            'draft = false\nscheduled_publish = true\nlinkedin_text = "A useful update."',
        )
        now = datetime(2026, 12, 17, 15, 0, tzinfo=timezone.utc)
        article = publish_linkedin.due_articles(now, "https://example.com")[0]

        class FakeResponse:
            status = 201
            headers = {"x-restli-id": "urn:li:share:123"}

            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

        def fake_urlopen(request, timeout):
            self.assertEqual(request.full_url, publish_linkedin.LINKEDIN_POSTS_URL)
            self.assertEqual(request.get_header("Authorization"), "Bearer token")
            self.assertEqual(request.get_header("Linkedin-version"), "202611")
            self.assertEqual(request.get_header("X-restli-protocol-version"), "2.0.0")
            payload = json.loads(request.data.decode("utf-8"))
            self.assertEqual(payload["author"], "urn:li:person:123")
            self.assertIn(article["url"], payload["commentary"])
            self.assertEqual(timeout, 30)
            return FakeResponse()

        with patch.object(publish_linkedin, "urlopen", side_effect=fake_urlopen):
            publish_linkedin.publish_articles(
                [article],
                "token",
                "urn:li:person:123",
                "202611",
                publish_linkedin.load_state(),
            )

        self.assertEqual(
            publish_linkedin.load_state()["linkedin"][article["key"]]["post_id"],
            "urn:li:share:123",
        )
        self.assertEqual(publish_linkedin.due_articles(now, "https://example.com"), [])

    def test_due_post_requires_timezone_aware_date(self):
        self.write_article(
            "no-timezone",
            'title = "No timezone"\ndate = 2026-12-17T09:00:00\n'
            'draft = true\nscheduled_publish = true\nlinkedin_text = "A useful update."',
        )

        with self.assertRaisesRegex(ValueError, "timezone-aware"):
            publish_linkedin.due_articles(
                datetime(2026, 12, 17, 15, 0, tzinfo=timezone.utc),
                "https://example.com",
            )

    def test_schedule_must_match_daily_publish_slot(self):
        self.write_article(
            "wrong-slot",
            'title = "Wrong slot"\ndate = 2026-12-17T09:30:00+05:30\n'
            'draft = true\nscheduled_publish = true\nlinkedin_text = "A useful update."',
        )

        with self.assertRaisesRegex(ValueError, "09:00 Asia/Kolkata"):
            publish_linkedin.due_articles(
                datetime(2026, 12, 17, 15, 0, tzinfo=timezone.utc),
                "https://example.com",
            )

    def test_due_article_is_released_only_when_schedule_arrives(self):
        article_path = self.write_article(
            "due",
            'title = "Due"\ndate = 2026-12-17T09:00:00+05:30\n'
            'draft = true\nscheduled_publish = true\nlinkedin_text = "Ready."',
        )
        now = datetime(2026, 12, 17, 15, 0, tzinfo=timezone.utc)

        released = prepare_scheduled_articles.release_due_articles(now)

        self.assertEqual(released, ["content/articles/due/index.md"])
        self.assertIn("draft = false", article_path.read_text(encoding="utf-8"))

    def test_future_article_stays_draft(self):
        article_path = self.write_article(
            "future",
            'title = "Future"\ndate = 2027-01-15T09:00:00+05:30\n'
            'draft = true\nscheduled_publish = true\nlinkedin_text = "Later."',
        )

        released = prepare_scheduled_articles.release_due_articles(
            datetime(2026, 12, 17, 15, 0, tzinfo=timezone.utc)
        )

        self.assertEqual(released, [])
        self.assertIn("draft = true", article_path.read_text(encoding="utf-8"))

    def test_future_article_cannot_be_published_early(self):
        self.write_article(
            "premature",
            'title = "Premature"\ndate = 2027-01-15T09:00:00+05:30\n'
            'draft = false\nscheduled_publish = true\nlinkedin_text = "Later."',
        )

        with self.assertRaisesRegex(ValueError, "future date"):
            publish_linkedin.due_articles(
                datetime(2026, 12, 17, 15, 0, tzinfo=timezone.utc),
                "https://example.com",
            )


if __name__ == "__main__":
    unittest.main()
