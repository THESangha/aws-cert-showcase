# Scheduled Publishing Workflow v1

**Updated:** 2026-12-17

> Historical scheduler reference. The current Apple Notes intake, Bedrock drafting, and GitHub PR approval process is documented in [Publishing Studio v2](./publishing-workflow-v2.md). Use v2 as the authoring workflow.

This workflow schedules approved Zola articles for the website and LinkedIn. It uses GitHub Actions and the existing AWS deployment; it adds no website runtime service. Substack intentionally remains manual.

## Scheduling model

- The GitHub Actions workflow runs daily at **9:00 AM Asia/Kolkata** (03:30 UTC). GitHub may delay scheduled runs, so publication is best-effort rather than exact-to-the-minute.
- Schedule each article by setting its timezone-aware Zola `date` to 9:00 AM with the `+05:30` offset. The date controls when Zola includes the page and when the LinkedIn post becomes eligible.
- Add `scheduled_publish = true`, keep `draft = true`, and provide a reviewed `linkedin_text`. This is the explicit approval and scheduling opt-in. The workflow changes `draft` to `false` only after the release time has arrived.
- Zola includes future-dated pages whenever `draft = false`; a future `date` alone does not keep a page private. The normal deployment workflow validates that scheduled future articles remain drafts.
- The scheduled workflow releases due drafts, builds and deploys the site, then creates the LinkedIn post. The workflow commits the release flag and LinkedIn state to `main`. A failed LinkedIn request is shown as a failed Actions run; the post can be retried on the next daily run.
- Add the canonical article URL if it is not already in the LinkedIn copy.
- A manual workflow run defaults to website deployment only. Select **Publish due LinkedIn posts** only when you intend to post due articles immediately.
- Posts are recorded in `.github/publishing-state.json` so a successful post is not repeated on later runs. If LinkedIn accepts a post but the network times out before a success response, verify LinkedIn before manually retrying; no external API can guarantee exactly-once delivery for an ambiguous response.

Example front matter for a complete, approved article:

```toml
+++
title = "A reviewed article title"
description = "A clear, accurate summary."
date = 2027-01-15T09:00:00+05:30
draft = true
scheduled_publish = true
linkedin_text = """
A concise, reviewed LinkedIn introduction to this article.
"""
+++
```

Keep the full article in `content/articles/<slug>/index.md`. Existing outlines remain drafts and are not eligible. Avoid scheduling multiple posts for the same day unless intentionally publishing them together.

## One-time LinkedIn setup

1. Create/configure a LinkedIn Developer app and authorize a member access token with the `w_member_social` permission for the profile that should publish. LinkedIn may require app review or additional eligibility.
2. In the GitHub repository, open **Settings → Secrets and variables → Actions** and add:
   - Secret `LINKEDIN_ACCESS_TOKEN`: the OAuth access token. Do not put it in a file or workflow code.
   - Secret `LINKEDIN_AUTHOR_URN`: the posting member URN, such as `urn:li:person:...`.
   - Repository variable `LINKEDIN_VERSION`: a currently supported LinkedIn API version in `YYYYMM` format. LinkedIn versions sunset, so review and update this value regularly.
3. Ensure repository rules permit the workflow's `GITHUB_TOKEN` to push the updated publication state to `main`. The workflow requests only `contents: write` and the AWS OIDC permission needed for the existing deployment.
4. Monitor the first scheduled run in **Actions → Publish Scheduled Articles**. Confirm that the article is live and the LinkedIn post appears before relying on the schedule.

The LinkedIn integration uses the official [Posts API](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api?view=li-lms-2026-11). It creates a text post containing the supplied copy and article URL; image uploads and custom link-preview generation are not included. OAuth token expiry depends on the LinkedIn app/token grant; rotate or renew the GitHub secret before it expires.

## Keep Substack manual

After the website article is live, copy the approved article into the Substack editor, review its formatting and audience settings, then publish it manually. This workflow does not contact Substack, create a Substack draft, or manage its email list.

## Cost and operating limits

- The workflow starts about 30 scheduled GitHub Actions runs per month, rather than polling every few minutes. Actual billed minutes depend on build and deploy duration and the repository's Actions allowance.
- GitHub scheduling is best-effort and can run late. Use the same daily release slot for predictable publication; this is not a precision scheduler.
- Website visitors still receive static Zola output from S3/CloudFront. LinkedIn publishing and GitHub workflow code do not add JavaScript, API calls, or other work to reader page loads.
- The scheduler handles posts on the default `main` branch only. Workflow dispatch from other branches is skipped.
