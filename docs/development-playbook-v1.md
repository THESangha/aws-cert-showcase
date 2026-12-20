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
- A sticky mobile header can exceed the viewport even when its nested map has its own height limit. Constrain and scroll the menu itself, reset inherited flex-end alignment, and verify the last map link is reachable on a short viewport with wheel/touch and keyboard.
- Close the map after a link is chosen, including same-page fragment links. On mobile, also collapse the navigation menu.
- Verify every internal fragment against the generated target page, not just against the homepage.

## Root cause: inherited Duckquill dropdown styles

Duckquill applies dropdown rules to all `ul` elements inside open `details`, including absolute positioning, horizontal centering transforms, and an opening animation. Those rules caused the site-map panel to collapse to its border, shift links outside the panel, and let page content intercept clicks. Duckquill also makes `details` a flex row, which placed the mobile panel beside its summary.

The site-map overrides therefore explicitly set its `details` to `display: block` and its tree lists to `position: static`, `transform: none`, `animation: none`, and full opacity. Keep these resets when changing the map's markup or styles, and retest after theme/CSS changes.

## Tool-use lessons

- A `ch`-based inherited `max-width` can override a pixel-based width differently on macOS and Linux because font metrics differ. Explicitly apply the shared reading-width token to the Reading note and exercise a fallback font in the browser audit.
- In a centered grid, an odd difference between sibling heights can place text or images on half pixels. Where the design requires integral geometry, use shared start alignment and token-based spacing; test the rendered bounds at intermediate widths.
- When changing Home's composition, update generated-route and icon assertions to follow the new semantic links rather than obsolete card classes, while still checking every destination and the shared icon markup.
- Global heading margins can add unintended space above card titles and section-leading headings. Check computed first-child margins and rendered offsets against the shared padding; Zola may wrap decorative SVGs in a paragraph before the heading.
- The scheduled publishing workflow deploys independently of the ordinary deploy workflow. Keep the shared site-validation action before AWS deployment in both paths, and validate scheduled content after releasing due drafts. Run browser checks against an isolated local preview, then make the production build separately.
- For behavior-preserving Sass module moves, compare the compiled CSS before and after the move, in addition to browser checks. A file split alone does not remove overlapping legacy rules or make the site a reusable starter.
- When Sass must parse a plain CSS `saturate()` filter, reuse the existing CSS custom-property token instead of letting Sass interpret it as its own color function. After bundling styles, compare rendered screenshots as well as running interaction checks; bundling alone does not eliminate cascade debt.
- Parse Sass with an SCSS-aware parser when auditing declarations: a plain CSS parser rejects interpolation such as `#{unquote(...)}`. Only remove exact duplicates when selectors, at-rule conditions, values, and importance match, then verify the compiled result and interaction states.
- In this Zola/Tera version, a macro namespace imported only inside an included navigation partial was not available when the parent `base.html` rendered it. A nested link partial using the existing parent translation macro works; test actual builds rather than assuming include-local imports are visible.
- Zola's `load_data` rejects a data-file symlink resolving outside the fixture's site root. Copy fixture data into the temporary site instead of symlinking it, and exercise both translated destinations and English fallbacks.
- Root-relative font scaling can expose long headings and compact grids that fit at the default font size. Test enlarged text at narrow widths, including text bounds and overlaps, and allow long words to break when necessary; ordinary-width screenshots do not detect this.
- Zola may reject a config-triggered reload when `serve` uses an existing custom output directory. For an isolated disposable preview directory, use `--force` and wait for the rebuild to settle before auditing. Parse generated HTML attributes instead of matching raw URLs: Tera may encode slashes as entities.
- Footer navigation inherits theme and global `nav`/list styles: explicitly check computed grid alignment, link padding, list margins, hover, and foreground contrast rather than assuming a project grid resets them.
- Markdown tables can silently compress even when the page has no horizontal overflow. At narrow widths, make the table itself horizontally scrollable and verify `table.scrollWidth > table.clientWidth` while the document remains within the viewport.
- Long full-page browser captures can composite incorrectly; capture successive viewport-sized segments with instant scrolling and verify the actual viewport width and scroll position.
- After scrolling a capture tile or navigating from a long page, wait for two animation frames before taking a viewport screenshot; otherwise sticky navigation or page content may be missing while the browser is still painting.
- When a mobile menu scrolls beyond its viewport, check its flex justification as well as `max-height`: end alignment can place controls above the scrollable area. Verify an opaque menu surface in both themes and test breakpoint changes against the CSS breakpoint.
- Seed a theme preference only when storage is empty in browser tests, or reloads will overwrite the changed preference and produce false persistence failures. Wait for the browser's resize event before asserting responsive menu state.
- Nested card grids must use the full shared grid rather than a prose-width parent; check the rendered text bounds inside the padded card, since page-level overflow alone misses overlapping headings.
- When a stretched footer grid produces fractional text positions, check implicit grid tracks and `align-content`; also verify the desktop six-column and tablet four-column spans in the final override layer.
- For mobile footer rows, compare the rendered heading text center with the first link's text center rather than just their outer boxes. Check both sides of the inherited 700px breakpoint and the design system's 720px breakpoint.
- For the bottom footer row, checking the action's right edge alone does not establish alignment: compare the copyright and action text centers, verify that their boxes do not overlap at 320px, and retain the 44px action target.
- For a three-column footer, check text bounds at 320px and align the first links across columns; inherited grid rules can silently leave a fourth track or stretch shorter groups.
- New external links must follow the site's `target="_blank"` and `rel="noopener noreferrer"` convention; run the generated-link test after adding them.
- For a card CTA gap, measure from the description immediately preceding the action, not the first paragraph, which may be an eyebrow or category label.
- ImageMagick may have no registered font aliases even when macOS fonts are installed. Pass an existing font file before the labeled images, and make batch commands stop on failure rather than letting a later status message hide it.
- Some integrated-browser screenshot calls reset the viewport or composite a desktop layout into a mobile-sized image. Check the rendered screenshot itself; use an isolated headless Chrome session with explicit device metrics when captures are inconsistent.
- With `zola serve --port`, pass a base URL without a port: Zola appends the preview port itself, otherwise generated links contain the port twice.
- Zola sitemap templates receive `entries`, not `config`; use `get_url(path="home/", trailing_slash=true)` when comparing an entry with the Home alias. Plain `get_url` removes the trailing slash.
- Tera does not accept a filter directly after a parenthesized concatenation in this project's Zola version. Assign the concatenated value first, then apply `json_encode` to the variable.
- For isolated Zola test builds, use a not-yet-existing output directory inside the temporary directory; Zola refuses to overwrite an existing custom output directory by default.
- Before deploying newly added files, run `git diff --cached --check`; an unstaged diff check does not inspect staged or untracked content.
- A private-sync checkout can succeed while the later public Git push fails with HTTP 403. Verify that the configured token is authorized to write the selected public repository; do not assume secret-name presence proves write access.
- When browser automation reports that a target is visible but another element intercepts it, inspect the target and hit-tested element bounds. Do not use forced clicks to hide a real layout bug.
- Do not parallelize actions on the same browser page. Keep one sequence of open, inspect, interact, and verify.
- The integrated browser's Playwright request context may lack the `Storage.getCookies` protocol method. For same-origin response checks, use page `fetch` or `curl` instead.
- CloudFront invalidation does not clear a visitor's browser cache. Version the project stylesheet URL when changing it, and verify the newly generated URL and live response after deployment.
- Keep a preview server alive until all browser checks are done, then stop only the specific server process.
- In PowerShell, avoid assigning to reserved automatic variables such as `$HOME`; use descriptive alternatives such as `$homeHtml`.
- For typography checks, inspect the computed winning rule across all loaded stylesheets, including final layers and responsive overrides; verify narrow-page reflow because later declarations can mask earlier changes.
- A final design-system stylesheet can still miss a layout regression when a legacy selector has equal or greater specificity. Check actual desktop grid tracks and child bounds; a mobile single-column rule may hide a broken desktop grid.
- When restoring an existing section, align route regressions with the preservation requirement: assert that its generated pages and required assets exist instead of retaining a test that asserts the section is absent.
- Parse generated sitemap XML with an XML parser rather than matching raw `<loc>` strings; escaped URL slashes can make every route appear to be `/`.
- If a local preview serves stale CSS after a rebuild, compare its cache-busted stylesheet URL with the generated asset hash and restart only the known preview process before capturing.
- When auditing browser text contrast, account for alpha in translucent backgrounds before calculating ratios. A transparent overlay is not an opaque surface; use its composited background or continue to the nearest opaque ancestor to avoid false failures.
- In Zola section front matter, set theme extras such as `toc_sidebar` inside `[extra]`; unknown top-level section keys fail TOML deserialization.
- Sass `@use` modules have isolated variable scopes. Import the shared token module into each partial that uses its Sass variables; Zola's Sass compiler can also parse CSS functions such as `saturate()` as Sass functions, so keep CSS custom-property values such as the frosted-glass filter as one token.
- Zola paired shortcodes use `{% shortcode(...) %}...{% end %}`; `{{ shortcode(...) }}` is for self-closing shortcodes. Test each shortcode with a temporary rendered content fixture, not only a site build.
- When checking grid alignment, compare both edges of an element against both edges of each column track; checking only track ends can falsely mark correctly aligned elements as off-grid.
- Keep paragraph/list flow scoped to prose. A global `li + li` margin also affects list-based card and timeline grids, so use `.prose` or explicit grid/timeline exceptions.
- Avoid fractional `auto-fit` tracks when the design requires pixel-crisp bounds. Use the shared rounded grid tracks and test tablet widths, where fractional widths can become visible in text wrapping.
- Sass may evaluate CSS `round()` as a Sass function. Interpolate CSS custom-property values that must remain native CSS, and verify the compiled stylesheet before relying on browser geometry checks.
- A floated narrow callout can create fractional, unreadable text columns at tablet widths. Place learning callouts in the shared grid as full-width cards instead.
- A `ch` reading measure can resolve to a fractional CSS pixel and shift downstream grid geometry. Round the shared measure to the baseline grid, then check computed bounds at tablet and desktop widths rather than weakening the geometry assertion.
- Build screenshot filenames from the full route path with an unambiguous segment delimiter, and fail before capture if sanitized names collide; nested routes can otherwise silently overwrite evidence.
