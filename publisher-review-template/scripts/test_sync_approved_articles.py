import tempfile
import unittest
from pathlib import Path

import sync_approved_articles


PUBLISHING_ID = "0123456789abcdef0123456789abcdef"
OTHER_PUBLISHING_ID = "abcdef0123456789abcdef0123456789"


def write_article(root: Path, slug: str, publishing_id: str, draft: bool = True) -> Path:
    article_path = root / slug / "index.md"
    article_path.parent.mkdir(parents=True, exist_ok=True)
    article_path.write_text(
        "+++\n"
        'title = "A reviewed article"\n'
        'date = 2027-01-15T09:00:00+05:30\n'
        f"draft = {str(draft).lower()}\n"
        "scheduled_publish = true\n"
        f'publishing_id = "{publishing_id}"\n'
        'linkedin_text = "A short introduction."\n'
        "+++\n\n"
        "Article body.\n",
        encoding="utf-8",
    )
    return article_path


class ApprovedArticleSyncTests(unittest.TestCase):
    def test_valid_article_copies_once_and_is_idempotent(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            root = Path(temporary_directory)
            source = root / "private" / "content" / "articles"
            target = root / "public" / "content" / "articles"
            source_article = write_article(source, "reviewed-article", PUBLISHING_ID)

            copied = sync_approved_articles.sync_articles(source, target, False)
            repeated = sync_approved_articles.sync_articles(source, target, False)

            self.assertEqual(copied, [target / "reviewed-article" / "index.md"])
            self.assertEqual(repeated, [])
            self.assertEqual(
                (target / "reviewed-article" / "index.md").read_text(encoding="utf-8"),
                source_article.read_text(encoding="utf-8"),
            )

    def test_non_draft_article_is_rejected(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            source = Path(temporary_directory) / "articles"
            write_article(source, "not-a-private-draft", PUBLISHING_ID, draft=False)

            with self.assertRaisesRegex(ValueError, "must remain draft = true"):
                sync_approved_articles.sync_articles(source, source.parent / "public", True)

    def test_duplicate_private_publishing_ids_fail_validation(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            source = Path(temporary_directory) / "articles"
            write_article(source, "first-article", PUBLISHING_ID)
            write_article(source, "second-article", PUBLISHING_ID)

            with self.assertRaisesRegex(ValueError, "Duplicate publishing_id"):
                sync_approved_articles.sync_articles(source, source.parent / "public", True)

    def test_slug_collision_does_not_overwrite_existing_public_article(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            root = Path(temporary_directory)
            source = root / "private"
            target = root / "public"
            write_article(source, "same-slug", PUBLISHING_ID)
            existing = write_article(target, "same-slug", OTHER_PUBLISHING_ID)
            original = existing.read_text(encoding="utf-8")

            with self.assertRaisesRegex(ValueError, "different publishing_id"):
                sync_approved_articles.sync_articles(source, target, False)

            self.assertEqual(existing.read_text(encoding="utf-8"), original)

    def test_collision_preflight_prevents_partial_sync(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            root = Path(temporary_directory)
            source = root / "private"
            target = root / "public"
            write_article(source, "first-article", PUBLISHING_ID)
            write_article(source, "colliding-article", OTHER_PUBLISHING_ID)
            write_article(target, "colliding-article", "fedcba9876543210fedcba9876543210")

            with self.assertRaisesRegex(ValueError, "different publishing_id"):
                sync_approved_articles.sync_articles(source, target, False)

            self.assertFalse((target / "first-article" / "index.md").exists())

    def test_existing_publishing_id_cannot_be_reused_at_another_slug(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            root = Path(temporary_directory)
            source = root / "private"
            target = root / "public"
            write_article(source, "new-slug", PUBLISHING_ID)
            write_article(target, "existing-slug", PUBLISHING_ID)

            with self.assertRaisesRegex(ValueError, "different public slug"):
                sync_approved_articles.sync_articles(source, target, False)


if __name__ == "__main__":
    unittest.main()
