# SangharshJadhav.com Design System v1

**Version:** 1.0<br>
**Updated:** 2026-12-20
**Status:** Canonical visual reference for the current site

Use this document with [Project Master Prompt v1](./project-master-prompt-v1.md) and [Work Checkpoint v1](./work-checkpoint-v1.md). Preserve this system when adding pages or components. Treat palette changes as intentional design decisions: update the CSS tokens and this document together.

## Design intent

The site is a calm, editorial home for a technical account management and implementation leader, as well as a readable home for essays and curated resources. Use Apple's restrained visual language: clean system typography, translucent navigation, generous whitespace, clear links, and neutral full-width sections.

Keep the interface thoughtful, precise, and personal. Preserve the site's content and routes. Home introduces Sangharsh's personal brand and highlights useful technical resources, including free Network Fundamentals; Profile is employer-focused and uses a responsive two-column hero, with its portrait beside the text on desktop and below it on mobile.

## Design-reference principles

Use the supplied copies of Jan Tschichold's *The Principles of the New Typography* and *Composition Templates* as local visual references. Apply their broad lessons through clear reading order, function-led hierarchy, purposeful asymmetry, and disciplined proportion; adapt these ideas to the site's content, accessibility, and responsive layouts rather than reproducing any page or diagram.

On Home, keep the content hierarchy to two type sizes and use weight, color, alignment, and whitespace for emphasis: the responsive h1 token for major headings and the body token for supporting copy, labels, links, and smaller headings. Keep the free Network Fundamentals resource easy to discover. Do not copy either PDF into the repository or publish it as a site asset; the local files are references, not site content.

## Color palette

The custom properties in [`sass/_tokens.scss`](../sass/_tokens.scss), compiled by Zola to `design-system.css`, are the source of truth. Use semantic variables in component styles; do not introduce one-off colors for normal UI. `zola.toml` loads the compiled stylesheet after Duckquill and the existing project styles.

| Role | Light | Dark | Token |
|---|---|---|---|
| Page canvas | `#fff` | `#000` | `--surface-primary` |
| Alternate section/footer | `#f5f5f7` | `#1d1d1f` | `--surface-secondary` |
| Main text | `#1d1d1f` | `#f5f5f7` | `--ink-primary` |
| Secondary text | `#424245` | `#a1a1a6` | `--ink-secondary` |
| Fine rules | `#d2d2d7` | `#424245` | `--border-strong` |
| Links | `#0066cc` | `#2997ff` | `--accent-link` |
| Primary action | `#0071e3` | `#0071e3` | `--accent-btn` |
| Primary action hover | `#0077ed` | `#0077ed` | `--accent-btn-hover` |
| Cards | `#fff` | `#161617` | `--surface-elevated` |
| Translucent navigation | `rgba(255,255,255,.8)` | `rgba(29,29,31,.8)` | `--surface-header` |
| Contact section | `#000` | `#000` | `--surface-contact` |

On Learning hub pages, `.learning-card` and `.learning-path-feature` use `--surface-secondary` with a fine `--border-light` edge and restrained shadow so the cards remain distinct from the page canvas.

## SJ monogram

- Use one neutral square with a contrasting `SJ` monogram in the header and footer.
- Keep the monogram compact in the 52 px desktop / 48 px mobile navigation bar.
- Never place the monogram in a decorative rounded app icon. Use a plain square or restrained 1 px editorial rule.

Color guidance:

- Keep interface surfaces neutral; use only the primary and secondary text colors.
- Use the accent for primary actions and visible keyboard focus.
- Preserve equivalent readability in light and dark themes. Do not rely on color alone to communicate state.
- The Duckquill link accents in `zola.toml` are `#0066cc` in light mode and `#2997ff` in dark mode.

## Typography

- Use `-apple-system`, `BlinkMacSystemFont`, `"SF Pro Display"`, `"SF Pro Text"`, `"Helvetica Neue"`, Arial, and sans-serif fallbacks.
- Use the system monospace stack for code.
- Do not add a remote font dependency. `bundled_fonts = false` is intentional.
- At a 16px browser default, body copy is 17px/24px with `-.022em` tracking. Small text, captions, labels and code use 14px/20px. Font sizes and line heights use `rem` so they respond to browser font preferences.
- Use the responsive tokenized Sass scale (mobile / tablet / desktop): h1 32px/36px → 40px/44px → 48px/52px; h2 24px/28px → 28px/32px → 32px/36px; h3 21px/24px → 24px/28px → 28px/32px; h4 21px/24px → 21px/24px → 24px/28px. Home intentionally uses its two-size hierarchy instead. Keep headings at 600 weight or lighter.
- Keep every heading at 600 weight or lighter. Do not use italic taglines. The lede uses `--text-2` and a 640px maximum measure.
- Preserve balanced wrapping, allow text to reflow at browser zoom, and keep body/secondary text contrast at least 4.5:1.
- See [Typography research and site audit](./typography-research-v1.md) for the evidence, baseline, trade-offs, and accessibility checks.

## Layout, spacing, and shape

- When a standalone text content block needs separation below it, use `--rhythm` with a 1.5rem fallback. Avoid indiscriminate bottom padding on nested containers, cards, or navigation where spacing is already managed.
- Use a 4/8/12-column grid for mobile/tablet/desktop, with 16px mobile and 24px tablet/desktop gutters. Side margins are 32px/48px/76px; content is capped at 1280px. Editorial prose uses the shared 696px measure (the current 68ch measure rounded to the 4px baseline).
- Use full-width segments alternating `--surface-primary` and `--surface-secondary`; the contact segment uses `--surface-contact` with `--ink-on-contact` and the contact-specific secondary/link tokens. A 1px inset divider separates segments.
- Segment padding is 64px mobile, 80px tablet, and 96px desktop; heading-to-content spacing is 32px until desktop, then 48px. Cards use a 24px radius, equal padding of 24px mobile and 32px tablet/desktop, and 16px/24px grid gaps. Cards have no fixed height or heavy shadow.
- Home opens with a personal introduction and portrait side by side, stacking the portrait below the copy on mobile. Three editorial paths lead to Profile, Learning, and Articles; a separate feature highlights free Network Fundamentals, followed by a compact list of other resources. Use varied section compositions rather than a repeated card grid. Profile uses the existing employer-focused copy in a responsive side-by-side hero; stack the portrait below the text on mobile. Its hero text uses two type sizes, selective uppercase for role labels, and weight and spacing for hierarchy; retain natural case for the name and descriptive copy. Keep each hero to one primary action, with secondary actions as text links. Preserve copy during visual changes unless the user asks for an edit.
- Keep the navigation sticky at 52px on desktop and 48px on mobile, with a translucent background, backdrop blur, and a fine bottom rule.
- The footer uses an asymmetric identity/newsletter grid, then three aligned navigation columns for Explore, Read, and Learn at normal text sizes. At very large user-selected text sizes it may stack the columns to preserve readability. Use compact labels and readable, wrapping links with at least 44 px of height.
- The footer copyright and Back to top action share the caption size and sit on one aligned row; align Back to top to the right at every viewport width.
- Stack the footer identity and newsletter at tablet widths when the identity no longer fits its column. Keep their copy aligned to the same edge and readable against the footer surface.
- In editorial lessons, keep wide tables within the reading area and allow horizontal scrolling on narrower screens without clipping their columns.
- The site map links to page/section destinations and the articles archive; do not list all article pages inside the header menu.
- The Articles intro leaves 12px between its title and description and 24px before its actions.
- Treat the Substack privacy note as important reassurance: keep it readable, high-contrast, and aligned to the newsletter column without turning it into a large card.
- Duckquill's 720px and 1200px breakpoints are retained where they differ from the provisional 734px and 1068px values. Verify no horizontal overflow at 390px.
- Include safe-area padding for notched devices and honor reduced-motion preferences.

## Zola and component implementation

- Keep `theme = "duckquill"` as the base and make the site distinctive through project-owned templates, partials, content, and CSS.
- Extend or override Zola templates under `templates/`; do not edit generated `public/` output or vendor theme files for site-specific design changes.
- Use the local Apple Notes/Bedrock workflow and GitHub PR review for article approval, followed by the daily GitHub Actions release to the website and LinkedIn. This does not add scripts, APIs, or runtime work to visitor page loads. Keep Substack publication manual.
- Keep global structure reusable in partials. Project-owned styles compile into one `design-system.css`, loaded after Duckquill through its `extra.styles` hook. The former stylesheets remain as `sass/_legacy-portfolio.scss` and `sass/_legacy-editorial.scss`, followed by the token and component modules, `sass/_normalization.scss`, and scoped Home composition rules in `sass/_home.scss`; their overlapping rules and specificity still need incremental cleanup. Preserve cascade order when migrating rules. Do not edit files inside `themes/duckquill/`.
- Store primary, site-map and footer navigation in `data/navigation.toml`; translate their labels through the existing dictionaries and preserve locale-specific destination fallbacks. The site-map template supports up to three levels, enforced by the route tests. Shared footer and article-follow copy lives in `i18n/site_en.toml`, with locale overrides where available.
- Use Markdown content for authored page/article content and the existing translation dictionaries/macros for interface labels.
- Preserve canonical URLs, language metadata, translation fallbacks, navigation, and the theme switcher when modifying templates.
- Use `.layout-showcase` for Home/Profile sections, `.layout-editorial` for Articles and Reading & Ideas, and `.layout-docs` for Learning/ITSM/ISO content. Section TOC sidebars are enabled with `extra.toc_sidebar = true` in their `_index.md` front matter.
- Networking module cards and lesson headers show the module number as a separate uppercase label above the clean title. Store module numbers in `[extra]`, retain the original page title for document metadata, and keep Module 13 marked optional.
- Build reusable `metrics_bar`, `bento_card`, and `callout` components with Zola shortcodes under `templates/shortcodes/`; keep their visual rules in the Sass design system.

## Article archive

- Version 1 is intended to launch with approximately 100 reviewed articles developed from the user's Apple Notes.
- Keep the archive scannable at that scale: prioritize clear titles, dates, short summaries, and useful categories or tags; avoid a single undifferentiated wall of links.
- Use Zola-native Markdown content and static archive navigation. Keep drafts out of public output until approved, and design any filtering or pagination to work without a per-visitor backend.
- Apple Notes are source material only. Do not access or publish notes unless the user provides an export or selected content and approves the resulting articles.

## Apple visual layer

- Load `design-system.css` after the Duckquill stylesheet.
- Keep cards and page surfaces neutral; preserve semantic reading order and route-specific content.
- Retain the current light/dark control and persist its choice through `data-theme="light|dark"` on `<html>`.
- Use Duckquill's 720px and 1200px breakpoints and disable transitions and smooth scrolling under reduced motion.

## Interface icons

- Use the shared icon tokens in `sass/_tokens.scss` and `.ui-icon` styles in `sass/_components.scss`; keep action glyphs simple and familiar.
- Keep icons on one 24px grid with rounded 1.75px strokes, displayed at 16px for inline actions and 18px for the menu control. Theme, menu, directional, and external-link icons share this stroke style.
- Use `aria-hidden="true"` for decorative glyph markup; keep the link or button text as its accessible name. Do not use Unicode arrows as interface icons. Decorative section artwork is not part of this icon set.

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
- At mobile widths, put the Site map inside the menu and let it span the menu width. Constrain the menu to the viewport and scroll it as one region; bring the map toggle into view when opened. Keep the Appearance control compact and understandable.
- Keep the navbar limited to primary destinations: Home, Profile, Articles, Learning, and Reading & Ideas. Do not repeat external social or document actions in the navbar.
- Home introduces the site's writing and learning paths; Profile holds the professional biography, experience, and case studies. Keep Explore on Home and link clearly between the two pages.
- Do not show translation controls unless a real translated article or page exists. Keep language configuration out of navigation until there is production copy.
- Use a 44 px icon-only Appearance control with a visible theme icon and text labels only in the open menu.
