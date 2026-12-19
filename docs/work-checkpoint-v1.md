# Work Checkpoint v1

**Updated:** 2026-12-20
**Related context:** [Project Master Prompt v1](./project-master-prompt-v1.md)

## Project baseline

- Primary domain: `sangharshjadhav.com`.
- Static Zola site, deployed to S3/CloudFront by GitHub Actions with AWS OIDC.
- Website and publishing-workflow changes were committed as `f06ebd5` and pushed to `main`. The deploy workflow succeeded and the live homepage returned HTTP 200 on 2026-12-17.
- Before making further changes, check the current Git status and preserve any new work; do not reset or discard unrelated changes.

## Current implementation state

- Apple’s Typography HIG review refined mobile hierarchy without changing the site font, palette, copy, or section order: at 375 px, page titles are about 30 px, section headings 22–24 px, body text 17 px/26.35 px, and compact labels 12 px/16 px. Role names remain separate blocks but can wrap at larger text sizes; mobile grids and gutters reflow to avoid horizontal scrolling. Browser checks passed on Home, Profile, Articles, Learning, and Reading in light and dark themes at 320, 375, 390, 700, and 1280 px, and at 200%/300% enlarged text at 375 px. `zola check`, `zola build`, nine route tests, and `git diff --check` passed. Deployed from commit `20ac186` in successful workflow run `50465902237`; the live Profile page serves both updated typography stylesheets with HTTP 200 after cache invalidation.
- Responsive navigation, site map, theme selection, homepage content hub, articles hub, reading/resources page, and sitewide footer are deployed. Mobile main text is left-aligned.
- Zola languages `hi` and `mr` are configured. Interface labels have Hindi and Marathi entries; main site copy has not been translated.
- Localized root sections currently use `render = false` so empty language homepages are not published. See [translations.md](./translations.md) for the authoring workflow.
- Internal links fall back to English where a locale-specific content file is missing. The language switcher only appears for actual page/section translations.
- The customized head template emits canonical URLs and `hreflang` alternates for actual translated counterparts. A temporary Hindi page verified the language switcher, language-aware links, `lang`, canonical, and alternate tags; the temporary page has been removed.
- The footer uses a Swiss-inspired editorial grid: a numbered identity column, a newsletter/signup column, and three aligned navigation groups beneath fine rules. It stacks cleanly on small screens without a card-like navigation panel.
- The newsletter privacy reassurance is emphasized with readable high-contrast text and a fine rule while preserving the footer grid at mobile widths.
- The site map is bounded and scrollable; it links to the articles archive instead of enumerating individual articles, and closes after link selection.
- Root cause of the broken site map: Duckquill applies absolute positioning, centering transforms, and an opening animation to nested lists in `details`, and renders `details` as a flex row. Project CSS now resets those behaviors for the map.
- [Development Playbook v1](./development-playbook-v1.md) records the investigation workflow and site-map failure lessons; `.github/copilot-instructions.md` directs future work to read it.
- Failure-memory rule: fix the root cause, rerun the failing check, and add reusable lessons to the playbook; record verified task state in this checkpoint.
- [Website Design System v1](./website-design-system-v1.md) is the canonical visual reference for palette, templates, archive, and the 300 KiB initial-transfer performance budget. CSS color roles, supporting accents, and Zola's graphite theme accent follow it.
- The footer includes contact/social links and the official Substack signup embed. The embed was verified in the browser; signup data is managed by Substack, not a local database.
- The homepage contact block no longer publishes a phone number. The downloadable resume PDF was not inspected or changed, so its contents remain unverified.
- No custom subscriber database or first-visit popup is part of the current plan. The user must configure the welcome email in Substack settings.
- Version 1 launch goal: approximately 100 reviewed articles developed from Apple Notes. No notes have been provided or imported yet; keep future drafts unpublished until approved.
- Current `public/` output is 3,686,070 bytes across 63 files, but most of that is not fetched on a normal homepage visit (for example, share-card, font, and KaTeX assets).
- At this size, S3 storage should be negligible; ongoing cost scales mainly with CloudFront data transfer/request volume. The site has no runtime database or AI inference.
- A local cold-load resource check measured about 238 KB of first-party bytes excluding Zola's development-only live-reload script and the lazy Substack iframe. It included HTML, two stylesheets, the hero image, and three small scripts; localhost timings are not production performance data.
- The Substack embed stays lazy until the footer is approached. Once loaded, it brings its own CSS, JavaScript, and font requests; cross-origin resource timing did not expose reliable byte totals.
- A request to the live CDN returned `style.css` at 89,555 bytes with no `Content-Encoding`. Compression is not configured in the repository workflow; verify/enable it in CloudFront.

## Verified checks

- `git diff --check` passed.
- `zola check` passed.
- `zola build` passed.
- Browser verification confirmed the light and dark palette tokens resolve correctly, including the portrait glow.
- The emphasized newsletter privacy note remains within the 320 px layout with no horizontal overflow.
- Site-map checks passed at 1280, 700, and 320 px: panel bounds remain in the viewport, long lists scroll inside the panel, and selecting a same-page section closes both map and mobile menu.
- Escape closes the mobile menu/map and returns focus to the menu button; an outside click closes the desktop map. All generated home/reading section fragments resolve.
- The generated interface labels render ampersands correctly (for example `Read &amp; learn` in HTML, rather than a literal `&amp;` in the visible text).
- Browser checks at 1280, 700, 390, and 320 px confirmed the footer grid adapts and introduces no horizontal overflow; the Substack form remains visible at narrow widths.
- The temporary localized test page was removed, and local Zola preview servers were stopped after visual checks.
- Latest Home/About review applies a two-size Home hierarchy and purposeful asymmetry informed by the supplied local design references; the PDFs remain local references and were not copied into the site. The About grid keeps its portrait beside the copy on desktop and stacks cleanly on mobile.
- All 50 XML-parsed sitemap routes loaded successfully and were captured as full-page desktop/mobile screenshots in both themes (200 images, including the portrait and lazy-loaded About photo). Across those routes, 300 light/dark checks at 375, 768, and 1440 px found no horizontal overflow. Lighthouse accessibility scored 100 on local Home and Profile, matching the live Home baseline of 100. `zola check`, `zola build`, all 13 route tests, and staged/unstaged whitespace checks passed; route tests preserve the Design Lab pages and required script.
- The Learning hub's featured and regular cards use a secondary-surface fill, fine border, and restrained shadow for separation from the page canvas. Local light/dark browser checks at 375 px confirmed the distinction with no horizontal overflow and no content changes.

## Known follow-up items

1. The user needs to configure the Substack welcome email in the publication dashboard.
2. Actual Hindi/Marathi page translations remain future work and require review before publication.
3. If phone visibility must be guaranteed across every public asset, inspect and update the downloadable resume PDF through its editable source.
4. Complete and verify the Apple Notes workflow on the Mac Mini, then build out the 100-article archive without publishing unapproved drafts.
5. Verify and, if appropriate, enable CloudFront gzip/Brotli compression; remeasure deployed page transfer and Web Vitals. The current public CSS response was not compressed.

## Apple Notes Publishing Studio v2

- The user clarified the required flow: Apple Notes → article draft/rewrite → human review/approval → scheduled website and LinkedIn publication; Substack remains manual.
- [Publishing workflow v2](./publishing-workflow-v2.md) specifies that unapproved drafts and review PRs must remain in the separate private repository `THESangha/aws-cert-publishing-studio`; the public website repository must never be used as the review queue.
- `.vscode/tasks.json` adds the VS Code task, `scripts/export_apple_notes.applescript` exports the selected Notes folder, and `scripts/publishing_tool.py` verifies the review repository is private and the sync-secret name exists before it exports notes or calls Bedrock. Its first run creates a notes-free setup PR; article drafts are created in the private repository only after setup is merged.
- The private repository's `PUBLIC_REPO_TOKEN` Actions secret must be restricted to public repository contents read/write access. A merged article PR triggers the sync; direct pushes and unmerged PRs do not themselves trigger it. `publishing_id` makes retries safe and detects slug/ID collisions.
- Merged articles remain `draft = true` until their scheduled date. The daily publishing workflow deploys them to the website and posts to LinkedIn after release; Substack is still manual. Zola 0.22.1 publishes future-dated pages if `draft = false`, so the standard deployment validates that future scheduled articles remain drafts.
- Setup is pending on the Mac Mini: create the private repository, merge its setup PR, add `PUBLIC_REPO_TOKEN`, install Python 3.11+ and `boto3`, configure AWS CLI/SSO access with `bedrock:InvokeModel`, authenticate GitHub CLI, and configure LinkedIn Actions credentials/version. No Apple Notes content was available in this workspace; the macOS AppleScript and live Bedrock/LinkedIn calls have not been tested here.
- Validation status: Zola check/build, 18 site/publisher tests, and 6 private-sync tests pass. Browser checks at a 390 px viewport confirm left-aligned main headings/body text and no horizontal overflow. The Notes-to-private-PR flow remains unverified until its first Mac Mini run.

## Mac Mini handoff

1. Open a checkout of `THESangha/aws-cert-showcase` in VS Code. Check for local changes before updating to the latest `main`; read this checkpoint and [Publishing workflow v2](./publishing-workflow-v2.md).
2. With the user's participation, configure GitHub CLI, Python, the private review repository and its setup PR, `PUBLIC_REPO_TOKEN`, AWS authentication/Bedrock, and the Apple Notes `Blog Publishing` folder. Configure LinkedIn credentials separately before relying on scheduled posting.
3. Before any real content is exported or sent to AWS, explain the action and get the user's explicit approval. The importer asks for confirmation before Bedrock, but exports the selected Notes folder first; the assistant must ask separately before running it. Do not use `--yes`. Never ask the user to paste credentials into chat.
4. Test with one deliberately selected, non-sensitive note. Review the resulting private PR with the user, and do not merge it or publish anything without explicit approval. Substack remains manual.
5. Before relying on the approval boundary, inspect and test the private sync end to end. It currently scans all article files on private `main` when a merged article PR triggers it, so a prior direct push of an article could be synced by a later PR. Protect `main` against direct article pushes or fix and test the sync to copy only approved PR files. Avoid claiming this boundary is verified until tested.
6. Check the setup-PR rerun path: the tool fetches `origin/main` but checks template files in the cached checkout, which may remain stale after the setup PR is merged. Fix and test this before relying on onboarding.
7. No private review repository, Apple Notes export, Bedrock request, or live LinkedIn test was completed in this Windows session. Update this checkpoint with actual setup and verification results on the Mac.

## Continuation guidance

Start with the Mac Mini handoff above. Re-run `git diff --check`, `zola check`, and `zola build` after code changes. Do not add an email database, custom email service, or signup popup without a new explicit decision.

## Sitewide spacing, grid, and segment verification

- The sitewide spacing and segment update was deployed from commit `df8c5c0`; Deploy Site run `50525060730` completed successfully, including the CloudFront invalidation. Production Home, Profile, Reading & Ideas, and the versioned design-system stylesheet all returned HTTP 200.
- Verification passed: `zola build`, `zola check`, all 16 route/content tests, and `git diff --cached --check`; the representative Playwright audit passed all 48 cases across Home, Profile, Articles, an article, Learning, and Reading at 390/768/1024/1440px in light and dark themes. The sitemap screenshot audit passed all 300 cases across 50 routes at 390/768/1440px in both themes with zero failures.
- Full-page screenshots remain in the local `screenshots/` directory and are not part of the deployment commit. Representative Reading, Articles, and Profile captures were visually checked; Lighthouse accessibility scored 100 on production Home and Profile, matching the prior baseline.
- Duckquill's actual 720px and 1200px breakpoints remain in use. The editorial reading measure is rounded to the 4px baseline at 696px; the original Profile portrait and authored page content remain intact.
- Unrelated publisher and editorial-calendar changes remain unstaged and were excluded from the deployment commit.
- The sitemap screenshot runner now uses distinct nested-route filenames and rejects collisions before capture; the refreshed run produced all 300 route/width/theme captures with zero audit failures.
