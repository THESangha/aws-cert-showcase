import tempfile
import tomllib
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

import publishing_tool


class PublishingToolTests(unittest.TestCase):
    def test_parse_exported_note_converts_html_and_hashes_source(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            note_directory = Path(temporary_directory) / "note-1"
            note_directory.mkdir()
            (note_directory / "title.txt").write_text("A note title", encoding="utf-8")
            (note_directory / "note-id.txt").write_text("note-id-1", encoding="utf-8")
            (note_directory / "body.html").write_text(
                "<div>First &amp; useful</div><p>Second paragraph</p>"
                '<img alt="diagram">',
                encoding="utf-8",
            )

            note = publishing_tool.parse_exported_note(note_directory)

        self.assertEqual(note["title"], "A note title")
        self.assertIn("First & useful", note["body"])
        self.assertIn("Second paragraph", note["body"])
        self.assertTrue(note["has_attachments"])
        self.assertEqual(len(note["fingerprint"]), 64)

    def test_article_frontmatter_is_hidden_and_scheduled(self):
        generated = {
            "title": "A Good Title",
            "description": "A short summary.",
            "linkedin_text": "A brief introduction.",
            "article_markdown": "## First idea\n\nA grounded explanation.",
        }
        publish_at = datetime(
            2027, 1, 15, 9, 0, tzinfo=timezone(timedelta(hours=5, minutes=30))
        )

        publishing_id = "0123456789abcdef0123456789abcdef"
        article = publishing_tool.render_article(generated, publish_at, publishing_id)

        frontmatter = article.split("+++\n", 2)[1]
        metadata = tomllib.loads(frontmatter)
        self.assertEqual(metadata["date"], publish_at)
        self.assertEqual(metadata["publishing_id"], publishing_id)
        self.assertIn("draft = true", frontmatter)
        self.assertIn("scheduled_publish = true", frontmatter)
        self.assertIn("linkedin_text", frontmatter)

    def test_public_review_repository_is_rejected_before_clone(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            review_repos_directory = Path(temporary_directory) / "review-repos"
            with (
                patch.object(publishing_tool, "REVIEW_REPOS_DIR", review_repos_directory),
                patch.object(publishing_tool, "run_command", return_value="PUBLIC") as run_command,
            ):
                with self.assertRaisesRegex(RuntimeError, "must be a private"):
                    publishing_tool.ensure_private_review_repo(
                        "THESangha/aws-cert-publishing-studio",
                        Path(temporary_directory),
                    )

        run_command.assert_called_once()
        self.assertFalse(review_repos_directory.exists())

    def test_cached_review_checkout_must_match_private_repository(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            review_repos_directory = Path(temporary_directory) / "review-repos"
            review_checkout = (
                review_repos_directory / "THESangha__aws-cert-publishing-studio"
            )
            (review_checkout / ".git").mkdir(parents=True)
            with (
                patch.object(publishing_tool, "REVIEW_REPOS_DIR", review_repos_directory),
                patch.object(
                    publishing_tool,
                    "run_command",
                    side_effect=["PRIVATE", "git@github.com:someone/other-repo.git"],
                ) as run_command,
            ):
                with self.assertRaisesRegex(RuntimeError, "does not match"):
                    publishing_tool.ensure_private_review_repo(
                        "THESangha/aws-cert-publishing-studio",
                        Path(temporary_directory),
                    )

        self.assertEqual(run_command.call_count, 2)

    def test_missing_public_sync_secret_blocks_note_processing(self):
        repository_root = Path("review-repository")
        with patch.object(
            publishing_tool, "run_command", return_value="LINKEDIN_ACCESS_TOKEN"
        ) as run_command:
            with self.assertRaisesRegex(RuntimeError, "No Apple Notes were exported"):
                publishing_tool.ensure_public_sync_secret(
                    "THESangha/aws-cert-publishing-studio",
                    repository_root,
                )
        self.assertIn("secret", run_command.call_args.args[0])

        with patch.object(
            publishing_tool, "run_command", return_value="PUBLIC_REPO_TOKEN"
        ):
            publishing_tool.ensure_public_sync_secret(
                "THESangha/aws-cert-publishing-studio",
                repository_root,
            )

    def test_generation_output_requires_reviewable_fields(self):
        payload = (
            '{"ready_for_review": true, "title": "A title", '
            '"description": "Summary", "article_markdown": "Body", '
            '"linkedin_text": "Post text", "review_notes": []}'
        )

        generated = publishing_tool.parse_generation(payload)

        self.assertTrue(generated["ready_for_review"])
        self.assertEqual(generated["title"], "A title")

    def test_unready_note_does_not_require_fake_article_fields(self):
        payload = (
            '{"ready_for_review": false, "review_notes": ["Need one more detail."]}'
        )

        generated = publishing_tool.parse_generation(payload)

        self.assertFalse(generated["ready_for_review"])
        self.assertIn("Need one more detail.", generated["review_notes"])

    def test_slug_is_sanitized(self):
        self.assertEqual(
            publishing_tool.slugify("A useful note: First steps!"),
            "a-useful-note-first-steps",
        )

    def test_sensitive_note_content_is_blocked_before_bedrock(self):
        note = {
            "title": "Support details",
            "body": "Contact the customer at reader@example.com; token=secret-value",
        }

        findings = publishing_tool.sensitive_findings(note)

        self.assertIn("email address", findings)
        self.assertIn("credential assignment", findings)

    def test_normal_editorial_note_is_not_blocked(self):
        note = {
            "title": "Useful handoffs",
            "body": "A clear owner and next step reduce confusion.",
        }

        self.assertEqual(publishing_tool.sensitive_findings(note), [])

    def test_start_date_must_be_future(self):
        with self.assertRaisesRegex(ValueError, "future date"):
            publishing_tool.scheduled_datetime(
                date(2026, 12, 16),
                0,
                datetime(
                    2026,
                    12,
                    17,
                    10,
                    0,
                    tzinfo=timezone(timedelta(hours=5, minutes=30)),
                ),
            )


if __name__ == "__main__":
    unittest.main()
