# Typography research and site audit

## What the evidence says

There is **no universal, evidence-backed number** of font sizes or typefaces that every website should use. A small, consistent set of roles makes a hierarchy easier to understand, but the appropriate count depends on content, devices, and readers. A typeface family is different from its weights and styles; a fallback stack is not a collection of simultaneously loaded fonts. A code face serves a distinct purpose and should be counted separately from the interface face.

- [WebAIM: Typefaces and Fonts](https://webaim.org/techniques/fonts/) recommends limiting typefaces and variations, using familiar, readable faces and appropriate weights, and avoiding extended all-caps text. WCAG does not prescribe a minimum font size or one universally best face.
- [Apple: Typography](https://developer.apple.com/design/human-interface-guidelines/typography.md) recommends a limited number of families and a clear hierarchy using size, weight, and other visual properties. Its native-platform measurements are not CSS requirements for the web.
- [GOV.UK's type scale](https://design-system.service.gov.uk/styles/type-scale/) is one tested system, not a universal formula. Its [accessibility review](https://designnotes.blog.gov.uk/2022/12/12/making-the-gov-uk-frontend-typography-scale-more-accessible/) advises avoiding sizes below 16px, including on mobile; this is design guidance rather than a WCAG minimum.
- [USWDS's font-size tokens](https://designsystem.digital.gov/design-tokens/typesetting/font-size/) provide nine default theme sizes from a larger configurable scale. Its [typesetting overview](https://designsystem.digital.gov/design-tokens/typesetting/overview/) notes that different faces have different apparent sizes and that relative units respond to user settings.
- WCAG 2.2 requires text to remain usable when [resized to 200%](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html), and content to [reflow at 320 CSS pixels](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) except where two-dimensional presentation is essential. Normal text needs [4.5:1 contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), subject to the criterion's exceptions.
- The [text-spacing criterion](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) requires no loss of content or functionality when users override line height to 1.5 times font size, paragraph spacing to 2 times font size, letter spacing to 0.12em, and word spacing to 0.16em. These are **user override tests**, not compulsory defaults.
- [WebAIM's text layout guidance](https://webaim.org/techniques/textlayout/) discusses the readability trade-offs of line length and alignment; left-aligned prose and comfortable measures are preferable to long centered or justified paragraphs.

## Recommendation for this site

Use one system sans-serif stack for ordinary content and a system monospace stack for code. Neither stack requires a downloaded font. Use 400–600 weights, reserve uppercase for short labels, and use weight and spacing before inventing new sizes. The Profile hero's two-size composition and selective uppercase remain a deliberate local rule, not a restriction on the whole site.

The project scale below gives five or six distinct text sizes per breakpoint, depending on which heading levels appear. This is a practical project choice, not a standard. Sizes and line heights are `rem`-based; the values below assume a 16px browser default. At other user defaults their computed pixel values change. Use 17px body text, 14px for compact secondary UI, and consider moving compact UI to 16px in a later layout review, consistent with the GOV.UK recommendation. Do not use 14px for long prose. Existing 24px body leading preserves the current composition; verify user-adjusted spacing rather than treating this default as a WCAG requirement.

| Role | Mobile ≤720px | Tablet 721–1200px | Desktop >1200px |
|---|---:|---:|---:|
| Compact labels, secondary text, code | 14/20px | 14/20px | 14/20px |
| Body | 17/24px | 17/24px | 17/24px |
| h4 / lead | 21/24px | 21/24px | 24/28px |
| h3 | 21/24px | 24/28px | 28/32px |
| h2 | 24/28px | 28/32px | 32/36px |
| h1 | 32/36px | 40/44px | 48/52px |

Use the system monospace size for inline and block code without multiplying the size again on nested syntax-highlighted spans. Code blocks may scroll horizontally where required to preserve meaningful formatting; ordinary page text should reflow.

## Baseline audit

Before these changes, a Playwright audit sampled visible text on all 50 sitemap routes at 390, 768 and 1440 CSS pixels in light mode. The **union across routes**, not the count on each page, was:

| Width | Computed text sizes observed |
|---|---|
| 390px | 11, 11.2, 12, 13.0156, 14, 14.875, 17, 21, 24, 32px |
| 768px | 11, 11.2, 12, 13.0156, 14, 14.875, 17, 24, 28, 40px |
| 1440px | 11, 11.2, 12, 13.0156, 14, 14.875, 17, 28, 31.68, 32, 48px |

The 11 and 11.2px values were monograms; 13.0156 and 14.875px came from compounded relative code sizing; 31.68px was a fluid footer title. The audit recorded CSS font-family stacks, not the actual face chosen by each device; an individual device may resolve a different installed fallback. Dark mode must be tested separately for contrast even though its intended type scale is the same.

After normalization, the same 50 routes in light mode, with reduced motion enabled, produced the following union of visible text sizes:

| Width | Computed text sizes observed |
|---|---|
| 390px | 14, 17, 21, 24, 32px |
| 768px | 14, 17, 24, 28, 40px |
| 1440px | 14, 17, 28, 32, 48px |

These are observed sizes at the default browser font setting, not a promise that every page uses every size or that other content cannot introduce a heading role. A local macOS Chromium inspection resolved the Profile heading and body to `.SF NS` and code to `Menlo`; other devices may choose other fallbacks.

## Verification when changing typography

Check rendered text at narrow, tablet and desktop widths and in both themes, including navigation, footer, editorial content, inline code and highlighted code blocks. Check actual resolved font metrics on representative devices, not just CSS declarations. Test browser default-font enlargement, 200% zoom, 320px reflow, keyboard and focus, and the WCAG text-spacing overrides. Inspect clipping and overlapping text and controls, not only document scroll width. Compare accessibility results against a reproducible baseline; automated checks do not replace manual review or establish full WCAG conformance.
