# SangharshJadhav.com Design System v1

**Version:** 1.0<br>
**Updated:** 2026-12-17
**Status:** Canonical visual reference for the current site

Use this document with [Project Master Prompt v1](./project-master-prompt-v1.md) and [Work Checkpoint v1](./work-checkpoint-v1.md). Preserve this system when adding pages or components. Treat palette changes as intentional design decisions: update the CSS tokens and this document together.

## Design intent

The site is a calm, editorial home for a technical account management and implementation leader, as well as a readable home for essays and curated resources. It should feel thoughtful, precise, warm, and personal—not like a generic SaaS landing page or an AI-generated template.

Use Swiss-inspired composition: disciplined grids, visible alignment, strong type hierarchy, generous whitespace, numbered or indexed sections when useful, and thin rules instead of ornamental boxes. The portrait halo and personal motifs are the restrained expressive accents. Keep the interface recognizable across pages and screen sizes.

## Color palette

The CSS custom properties in `static/executive-portfolio.css` are the source of truth. Use semantic variables in component styles; do not introduce new one-off hex values for normal UI.

| Role | Light | Dark | Token |
|---|---|---|---|
| Page canvas | `#f5f5f7` | `#111214` | `--color-canvas` |
| Main surface | `#ffffff` | `#191a1d` | `--color-surface` |
| Raised surface | `#fbfbfd` | `#222327` | `--color-surface-raised` |
| Primary text | `#1d1d1f` | `#f2f2f4` | `--color-text` |
| Muted text | `#626267` | `#b7b8bd` | `--color-muted` |
| Fine rules | `#dedee2` | `#393a3f` | `--color-border` |
| Keyboard focus | `#0066cc` | `#8fc2ff` | `--color-focus` |
| Footer base | `#202023` | `#0c0d0f` | `--color-footer` |
| Footer border | `#45464a` | `#393a3f` | `--color-footer-border` |
| Footer muted text | `#c4c4c8` | `#b7b8bd` | `--color-footer-muted` |

## Editorial role colors

Use role colors only for small labels, thumbnails, diagrams, or category markers. Do not use them as large background surfaces or text on low-contrast backgrounds.

| Role | Light | Token |
|---|---|---|
| Learning / general field notes | `#3f5f72` | `--color-learning` |
| Cloud and infrastructure | `#4c6887` | `--color-cloud` |
| Security and compliance | `#7a4d57` | `--color-security` |
| ITSM and operations | `#5d6f55` | `--color-itsm` |
| Data and AI | `#6b5d7a` | `--color-data` |
| Warm personal perspective | `#8a6a45` | `--color-warm` |

## SJ monogram

- Use one graphite square with a warm-paper `SJ` monogram in the header and footer.
- Keep the monogram at 36–40 px in the header and 44–52 px in large identity treatments.
- Never place the monogram in a decorative rounded app icon. Use a plain square or restrained 1 px editorial rule.
- Article thumbnails may use the monogram with a role color and a short kicker.

Supporting colors are also named tokens: the contrast band, on-dark text, interaction hover, dark-control hover/text, warm portrait glow, motif stroke, timeline marker, reflection text, and RGB ink/shadow colors used for translucent borders and shadows. Keep these values in the token block and use the variables throughout the CSS. The theme-level accent in `zola.toml` is graphite (`#1d1d1f`).

Color guidance:

- Keep the base interface monochrome and high contrast; use the warm portrait glow sparingly.
- Use the focus color only for visible keyboard focus and other essential accessibility states.
- Preserve equivalent readability in light and dark themes. Do not rely on color alone to communicate state.
- If a new color is genuinely needed, define its semantic role, light and dark values, and update this table before using it.

## Typography

- Use the system sans stack: `-apple-system`, `BlinkMacSystemFont`, and `Segoe UI`.
- Use the system monospace stack for code.
- Do not add a remote font dependency. `bundled_fonts = false` is intentional.
- Keep headings compact, bold, and carefully tracked; body text should remain comfortable and easy to scan.
- Use `font-kerning: normal`, a 1.55 body line-height, and a 65ch reading measure. Balance headings at 1.12 line-height (`h3` at 1.25) and keep their top margin larger than their bottom margin.
- Use balanced headline wrapping and pretty paragraph/list wrapping; disable automatic hyphenation and keep text left-aligned.
- On mobile, keep primary page titles near 28–30px, section headings near 22–24px, and compact labels/captions at 12px with about 1.33 line-height. Use Apple Newsroom as a sizing reference, not as a source for the site's font, colors, or layout.
- Respect browser text zoom and user text-size settings: keep sizing relative, allow names and roles to wrap, avoid fixed-height text containers and truncation, and preserve the heading hierarchy. Apple’s [Typography HIG](https://developer.apple.com/design/human-interface-guidelines/typography) is guidance for legibility and reflow, not a requirement to copy native Dynamic Type styling.
- Use the existing scale: caption `.75rem`, small `.875rem`, body `1rem`, lead `1.125rem`, card title `1.25rem`, responsive section and hero sizes.

## Layout, spacing, and shape

- The content container is `1180px` (`--container`).
- Use the existing `--space-*` scale and `--section-inset`; avoid arbitrary spacing when a token fits.
- Prefer aligned columns, hairline dividers, and consistent page edges over floating, centered groups.
- At mobile widths, left-align page and section text for comfortable scanning; preserve desktop alignment and composition.
- Main content panels may use the established restrained radius and subtle shadow. Keep global navigation and the footer flat and editorial.
- The footer uses an asymmetric identity/newsletter grid, then three aligned link groups. At 700 px and below, stack the groups into ruled rows with headings on the left and links on the right. Keep links left-aligned with at least 44 px of height.
- Stack the footer identity and newsletter at tablet widths when the identity no longer fits its column. Keep their copy aligned to the same edge and readable against the footer surface.
- In editorial lessons, keep wide tables within the reading area and allow horizontal scrolling on narrower screens without clipping their columns.
- The site map links to page/section destinations and the articles archive; do not list all article pages inside the header menu.
- Treat the Substack privacy note as important reassurance: keep it readable, high-contrast, and aligned to the newsletter column without turning it into a large card.
- Preserve the established responsive breakpoints and verify no horizontal overflow at narrow widths.

## Zola and component implementation

- Keep `theme = "duckquill"` as the base and make the site distinctive through project-owned templates, partials, content, and CSS.
- Extend or override Zola templates under `templates/`; do not edit generated `public/` output or vendor theme files for site-specific design changes.
- Use the local Apple Notes/Bedrock workflow and GitHub PR review for article approval, followed by the daily GitHub Actions release to the website and LinkedIn. This does not add scripts, APIs, or runtime work to visitor page loads. Keep Substack publication manual.
- Keep global structure reusable in partials and presentation rules in `static/executive-portfolio.css`. Avoid duplicating header, footer, and language behavior across page templates.
- Use Markdown content for authored page/article content and the existing translation dictionaries/macros for interface labels.
- Preserve canonical URLs, language metadata, translation fallbacks, navigation, and the theme switcher when modifying templates.

## Article archive

- Version 1 is intended to launch with approximately 100 reviewed articles developed from the user's Apple Notes.
- Keep the archive scannable at that scale: prioritize clear titles, dates, short summaries, and useful categories or tags; avoid a single undifferentiated wall of links.
- Use Zola-native Markdown content and static archive navigation. Keep drafts out of public output until approved, and design any filtering or pagination to work without a per-visitor backend.
- Apple Notes are source material only. Do not access or publish notes unless the user provides an export or selected content and approves the resulting articles.

## Swiss neutral system

- Load `static/css/bw-system.css` after the project stylesheet as a neutral, black-and-white final layer.
- Hierarchy comes from the modular scale and text weight, not decorative hues.
- Use one sans-serif family, flush-left text, 65-character article measure, 1.55 body line-height, hairline rules, and 4px spacing tokens.
- Reserve role colors for category thumbnails, diagrams, and small status labels.
- Keep article and learning cards rectangular, rule-based, and free of shadows.

## Performance budget

Performance is a core usability requirement. Prefer simple static delivery and avoid adding work, delay, or network dependencies for visitors.

- Aim for no more than **300 KiB of first-party transfer on an initial page view**, excluding the lazy-loaded Substack iframe. Track this at the deployed CDN, not only on localhost.
- Target the Web Vitals “good” thresholds at the 75th percentile when real-user data is available: LCP under 2.5 seconds, INP under 200 milliseconds, and CLS under 0.1.
- Keep nonessential scripts deferred, below-the-fold imagery lazy-loaded, and image dimensions reserved to prevent layout shift.
- Keep the initial type stack system-native; do not load remote or bundled font files unless there is a measured, user-visible benefit.
- Use a native, compact Substack outbound action in the footer. Do not embed third-party signup panels that visually differ from the site.
- Keep the 100-article archive static and navigable; do not render all full article bodies or add a runtime search service to the index.
- Before adding analytics, video, a client-side library, a backend, or an AI API, identify its user benefit, payload, operating cost, and lower-cost alternative.
- Verify CloudFront compression and caching on deployed responses. Local Zola checks do not prove CDN behavior.

## Accessibility and interaction

- Keep semantic landmarks, useful heading order, visible focus, readable contrast, descriptive labels, and keyboard-operable controls.
- Honor reduced-motion preferences and do not introduce scroll traps or fixed elements that cover reading content.
- Keep motion subtle and purposeful; static layouts should remain clear without animation.
- Review light and dark appearances and test the footer and navigation at desktop and mobile widths after visual changes.

## Navigation and disclosure controls

- Use text-only `details` summaries for navbar controls. Do not add inherited theme chevrons or project pseudo-arrows.
- Open and close panels by content and border state only; do not add extra disclosure symbols to navbar controls.
- Internal navigation uses text and internal destination semantics. External destinations may use a separate outward-arrow affordance.
- Site map panels stay bounded to the viewport, use internal scrolling, and remain keyboard and Escape operable.
- At mobile widths, put the Site map inside the menu and let it span the menu width. Keep the Appearance control compact and understandable.
- Keep the navbar limited to primary destinations: Home, Profile, Articles, Learning, Design Lab, and Reading & Ideas. Do not repeat external social or document actions in the navbar.
- Home introduces the site's writing and learning paths; Profile holds the professional biography, experience, and case studies. Keep Explore on Home and link clearly between the two pages.
- Do not show translation controls unless a real translated article or page exists. Keep language configuration out of navigation until there is production copy.
- Use a 44 px icon-only Appearance control with a visible theme icon and text labels only in the open menu.
