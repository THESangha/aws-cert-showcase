# SangharshJadhav.com Development Playbook v1

**Version:** 1.0
**Updated:** 2026-12-20

Use this playbook with the [Project Master Prompt](./project-master-prompt-v1.md), [Website Design System](./website-design-system-v1.md), and [Work Checkpoint](./work-checkpoint-v1.md). It captures the repeatable workflow and the site-map failure discovered during browser verification.

## Efficient task workflow

1. **Load context first.** Read the master prompt, design system, and latest checkpoint. Preserve existing uncommitted changes.
2. **Reproduce the user-visible issue.** Confirm the route, viewport, input method, expected behavior, and actual behavior in the browser. Do not infer the cause from a screenshot alone.
3. **Trace the complete path.** For a UI issue, inspect the Zola template, project CSS, theme CSS, and relevant JavaScript. Check computed styles, element bounds, and `elementFromPoint()` when clicks are intercepted.
4. **Fix the cause, not the symptom.** Make the smallest change that prevents recurrence across desktop, mobile, keyboard, and touch use.
5. **Verify before cleanup.** Run `git diff --check`, `zola check`, and `zola build`. Use one browser page sequentially for interaction tests; do not run competing actions against the same page or stop its preview server before verification is complete.
6. **Test actual behavior.** Check navigation at 1280, 700, 390, and 320 px; include a short mobile viewport. Verify links, fragments, open/close behavior, keyboard Escape, outside click, panel scroll limits, and horizontal overflow.
7. **Measure performance correctly.** Separate Zola's development-only live-reload traffic from production requests. Distinguish total build-folder size from the assets fetched on a page view. Check the deployed CDN's compression and caching headers; localhost is not field-performance data.
8. **Record durable outcomes.** Update the work checkpoint with the cause, fix, tests, and remaining work. Add recurring rules here only when they help future tasks.

## Failure-learning rule

When a command, build, test, or browser interaction fails, keep the exact error and conditions long enough to diagnose it. Fix the underlying cause and rerun the failing check; do not hide failures with forced interactions, broad catches, or success-shaped fallbacks. If the failure reveals reusable behavior or a repeatable pitfall, add that lesson to this playbook and update the checkpoint with the fix and verification. Do not preserve one-off tool or network noise as a project rule.

## Scheduled-content release rule

Zola 0.22.1 includes future-dated pages in its output when `draft = false`; a future `date` does not defer publication. Keep scheduled articles as drafts until the scheduled workflow flips `draft` to `false` at release time. Validate this with a generated-output check whenever changing the publishing workflow; do not assume future dates are private.

## Private publishing preflight

- Verify the review repository is private and the public-sync secret is configured before exporting private source notes or sending text to Bedrock. Check only the secret name; never retrieve or log its value.
- Test each sensitive-data pattern against realistic assignment forms such as `token=value`. A test exposed that a scanner can look comprehensive while missing a generic credential name; make the regression fixture match the exact input form.
- Keep generated drafts in the private review repository until a human merges their PR. Test the public sync for draft-state validation, duplicate IDs, slug collisions, and idempotent retries.
- Trigger public sync from a merged pull request, not from any push to the private repository's main branch; a direct push must not count as review approval.

## Site-map implementation rules

- The map is a hierarchical navigation aid, not a second article archive. Link to the articles hub and feed; do not render every article in the header. The launch archive is expected to reach about 100 articles.
- Keep the panel bounded with internal scrolling, readable tap targets, and safe viewport width. At mobile sizes, the panel must flow beneath its summary rather than sit beside it.
- Close the map after a link is chosen, including same-page fragment links. On mobile, also collapse the navigation menu.
- Verify every internal fragment against the generated target page, not just against the homepage.

## Root cause: inherited Duckquill dropdown styles

Duckquill applies dropdown rules to all `ul` elements inside open `details`, including absolute positioning, horizontal centering transforms, and an opening animation. Those rules caused the site-map panel to collapse to its border, shift links outside the panel, and let page content intercept clicks. Duckquill also makes `details` a flex row, which placed the mobile panel beside its summary.

The site-map overrides therefore explicitly set its `details` to `display: block` and its tree lists to `position: static`, `transform: none`, `animation: none`, and full opacity. Keep these resets when changing the map's markup or styles, and retest after theme/CSS changes.

## Tool-use lessons
- When restoring an existing section, align route regressions with the preservation requirement: assert that its generated pages and required assets exist instead of retaining a test that asserts the section is absent.
- Parse generated sitemap XML with an XML parser rather than matching raw `<loc>` strings; escaped URL slashes can make every route appear to be `/`.
- If a local preview serves stale CSS after a rebuild, compare its cache-busted stylesheet URL with the generated asset hash and restart only the known preview process before capturing.

- Footer navigation inherits theme and global `nav`/list styles: explicitly check computed grid alignment, link padding, list margins, hover, and foreground contrast rather than assuming a project grid resets them.
- Wide Markdown tables can exceed the mobile page even when code blocks scroll correctly. Check the page width and verify that the table itself can scroll to its last column.
- Long full-page browser captures can composite incorrectly; capture successive viewport-sized segments with instant scrolling and verify the actual viewport width and scroll position.
- Before deploying newly added files, run `git diff --cached --check`; an unstaged diff check does not inspect staged or untracked content.
- When browser automation reports that a target is visible but another element intercepts it, inspect the target and hit-tested element bounds. Do not use forced clicks to hide a real layout bug.
- Do not parallelize actions on the same browser page. Keep one sequence of open, inspect, interact, and verify.
- Keep a preview server alive until all browser checks are done, then stop only the specific server process.
- In PowerShell, avoid assigning to reserved automatic variables such as `$HOME`; use descriptive alternatives such as `$homeHtml`.
- For accessibility typography checks, inspect the final matching responsive CSS rule and verify narrow-page overflow at enlarged text sizes; later media-query overrides can mask earlier changes.
- A `ch` reading measure can resolve to a fractional CSS pixel and shift downstream grid geometry. Round the shared measure to the baseline grid, then check computed bounds at tablet and desktop widths rather than weakening the geometry assertion.
- Build screenshot filenames from the full route path with an unambiguous segment delimiter, and fail before capture if sanitized names collide; nested routes can otherwise silently overwrite evidence.
