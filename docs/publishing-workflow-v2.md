# Apple Notes Publishing Studio v2

**Updated:** 2026-12-17

The Publishing Studio is a local-first workflow for turning selected Apple Notes into reviewed article drafts. The user starts it from VS Code on the Mac Mini. AWS Bedrock drafts the copy locally; a **separate private GitHub repository** is the review queue. Only a merged article PR is approved for the public site. The public release workflow publishes the article and LinkedIn post on schedule; Substack remains manual.

## End-to-end flow

1. Create a private repository named `THESangha/aws-cert-publishing-studio` with a `main` branch. The generated articles must never be reviewed in the public website repository.
2. On the Mac Mini, open the public website repository in VS Code and run **Terminal → Run Task → Create Apple Notes review PR**.
3. Before exporting Notes or calling Bedrock, the tool checks through GitHub CLI that the selected review repository is private. On the first run, it creates a setup PR containing the review workflows and sync script, but no Notes content. Merge this setup PR and add the `PUBLIC_REPO_TOKEN` Actions secret as described below, then rerun the task. The tool checks that the secret name is present (never reads its value) before processing Notes.
4. In Apple Notes, create a folder named **Blog Publishing** in the **iCloud** account. Move or copy only notes intended for possible public writing into this folder. The exporter reads no other folder or account.
5. After setup is complete, the exporter writes a temporary local copy of the selected folder's note text. The tool blocks notes matching common sensitive-data patterns, displays the remaining note titles, and asks for confirmation before sending text to AWS Bedrock.
6. The tool creates up to five Markdown article drafts per run, on an isolated Git worktree, and opens a **draft PR in the private review repository**. Original note bodies are not committed. A small local state file stores note hashes and PR links to avoid reprocessing unchanged notes.
7. Review the private PR and its automated checks. Verify facts, anonymization, tone, article quality, LinkedIn copy, and release dates. Edit or close drafts as needed. **Merging the article PR is the explicit approval.**
8. Closing an article PR as **merged** in the private repository syncs its approved article files to the public website repository. Direct pushes and closed-unmerged PRs do not trigger the sync. The public article remains `draft = true` until its scheduled date; the daily publisher then deploys it and posts its reviewed LinkedIn copy.
9. Copy the approved article into Substack and publish it there manually.

The workflow is on-demand, not a background watcher: run the VS Code task when the Notes folder contains material to process. This avoids continuously scanning private notes or incurring Bedrock calls without an explicit request.

## Private repository setup

Create the private repository with GitHub CLI:

```sh
gh repo create THESangha/aws-cert-publishing-studio --private --add-readme
```

The local tool preserves a pre-existing README and installs the remaining template files in a one-time setup PR. Review and merge that PR before creating article drafts. Add `PUBLIC_REPO_TOKEN` before rerunning; the importer stops before Notes export if the secret name is missing.

In the private repository's **Settings → Secrets and variables → Actions**, add `PUBLIC_REPO_TOKEN`. Use a fine-grained personal access token restricted to `THESangha/aws-cert-showcase` with **Contents: Read and write** permission. Never put this token in repository files or the public repository. The private workflow uses it only to copy approved article files into the public site.

The local tool defaults to `THESangha/aws-cert-publishing-studio`. For another private repository, set `PUBLISHING_REVIEW_REPO=OWNER/REPOSITORY` or use `--review-repo OWNER/REPOSITORY`. The tool checks the repository's GitHub visibility and its cached Git remote before note export.

## Mac Mini setup

1. Ensure Python 3.11+ is installed, the public website repository is checked out on the Mac Mini, and GitHub CLI is installed and authenticated (`gh auth login`). The account must be able to create PRs in the private review repository. The local tool creates PRs from temporary worktrees, leaving the active checkout untouched.
2. Configure AWS IAM Identity Center/SSO for a profile with `bedrock:InvokeModel` permission, then sign in with `aws sso login`. Do not put AWS credentials in this repository. Use a Bedrock model enabled in the selected region.
3. In the repository root, create a publisher-only virtual environment and install its dependency:

   ```sh
   python3 -m venv .venv-publisher
   .venv-publisher/bin/pip install -r requirements-publisher.txt
   ```

4. Set `AWS_PROFILE`, `AWS_REGION`, and optionally `BEDROCK_MODEL_ID` in the Mac's shell environment. The default model ID is `amazon.nova-lite-v1:0`; change it if that model is unavailable or another approved model is preferred.
5. Allow VS Code/Terminal to control Notes when macOS asks. If the Notes folder lives under another account, change the account name at the top of `scripts/export_apple_notes.applescript`.
6. Run **Create Apple Notes review PR**. The first run may only create the private-repository setup PR; merge it, add the token secret, and run again to process notes.

Equivalent terminal command:

```sh
.venv-publisher/bin/python scripts/publishing_tool.py --limit 5
```

Use `--start-date YYYY-MM-DD` to choose the first 9:00 AM IST release date. Without it, the tool starts at the next available daily slot and assigns one successive date per generated article. The `scheduled_publish` flag, stable `publishing_id`, and timezone-aware date are written while the article remains a draft.

## Privacy and editorial safeguards

- Only notes deliberately placed in **Blog Publishing** are exported. Source exports live under `~/Library/Application Support/SangharshPublisher/runs/` and are removed after the tool finishes unless `--keep-export` is supplied.
- Before sending, the tool checks for common credential formats, email addresses, Indian phone numbers, and IP addresses; detected notes are blocked locally. This scan is not comprehensive. Review and remove sensitive or customer-confidential content before adding notes to the folder. The tool displays the remaining note titles and asks for confirmation before sending text to AWS Bedrock.
- The original note text is sent from the Mac to the selected AWS Bedrock model only after that confirmation. The AI prompt directs the model not to invent facts and to flag uncertainty, but human review remains required.
- Unapproved drafts and PRs stay in the private review repository. The public site repository receives article files only after their PR has been merged in the private repository.
- Unchanged notes are tracked locally by content hash. The tracking file contains hashes, note titles, and PR URLs—not note bodies—and stays outside the repository.
- Bedrock-generated content is never merged or published automatically. A draft PR must be reviewed and manually merged.
- If Bedrock says a note lacks enough material, the tool records a local `needs-more-source` status and does not create an article PR for it. Edit the note to try again.
- Apple Notes attachments are not imported; the PR flags their presence for review.
- There is no public admin page or visitor-side AI/runtime code. The review UI is private GitHub PRs; site visitors continue to receive the static Zola site.
- Bedrock usage is metered per generated note. There is no scheduled Bedrock polling; charges occur only when the VS Code task is run.

## Publishing prerequisites and limits

- For LinkedIn, configure GitHub Actions secret `LINKEDIN_ACCESS_TOKEN`, secret `LINKEDIN_AUTHOR_URN`, and repository variable `LINKEDIN_VERSION`. The workflow also needs permission to save release/post state to `main`.
- GitHub Actions runs the website/LinkedIn release at **9:00 AM Asia/Kolkata** daily, best-effort; GitHub may delay a scheduled run.
- Zola 0.22.1 includes future-dated pages when `draft = false`. Generated PRs therefore keep `draft = true`; the scheduled publisher releases them only after their time arrives, and the normal deploy validates that future scheduled articles are not already non-drafts.
- The private sync uses each generated `publishing_id` to make retries safe and avoid overwriting existing public articles. Slug collisions or duplicate IDs stop the sync for human resolution.
- The LinkedIn API supports text posts with the article URL here; image uploads and custom preview cards are outside this first version.
- No Apple Notes content was available in this workspace, so the first real AppleScript export and Bedrock call must be verified by running the task on the Mac Mini.
