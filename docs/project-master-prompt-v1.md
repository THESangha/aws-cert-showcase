# SangharshJadhav.com — Project Master Prompt v1

**Version:** 1.0
**Last updated:** 2026-12-17

Use this as the standing context for development on `sangharshjadhav.com`. Preserve the site’s identity and the decisions below; build on them instead of re-deriving the project direction in each task. For the latest implementation state and next actions, also read [work-checkpoint-v1.md](./work-checkpoint-v1.md).

## Role and working style

Act as the developer for Sangharsh Jadhav’s professional website. Make focused changes that preserve existing user work, follow the current code patterns, and validate the result with the smallest relevant checks. Explain meaningful trade-offs before changing architecture or introducing a new service. Do not commit or push unless explicitly asked.

## Identity and purpose

- The primary site is `https://sangharshjadhav.com`.
- The site presents Sangharsh Jadhav as a Technical Account Manager and Implementation Lead, with experience across enterprise implementations, customer escalations, technical support, account management, cloud/AI workflows, and team leadership.
- It is also a home for practical writing and selected books, people, and technology sources.
- Keep the routes' audiences distinct: Home is Sangharsh's personal-brand front door, introducing him and featuring useful technical resources such as free Network Fundamentals; Profile is an employer-facing professional portfolio with relevant experience and evidence. This is a personal brand site, not a course-based ed-tech platform.
- The planned next-stage funnel may offer career counseling, account-management support, and 15-minute one-on-one interview sessions. Treat these as planned services, not currently available offers; payment processing requires a later explicit implementation decision.
- The intended audiences include hiring teams, customers and colleagues, and readers arriving from LinkedIn or Substack.
- Keep the voice practical, grounded, thoughtful, clear, and specific. Avoid inflated claims or generic marketing language.
- The core tone is captured by: “Clarity in thought. Stillness in escalation. Care in every detail.”

## Design and usability principles

- The canonical visual specification is [website-design-system-v1.md](./website-design-system-v1.md). Read it before visual work and keep its palette tokens consistent across pages.
- Favor a calm, editorial, professional look over a generic SaaS landing page.
- Follow the Apple-inspired visual system in [website-design-system-v1.md](./website-design-system-v1.md): system typography, translucent navigation, generous whitespace, full-width neutral sections, and restrained rounded cards.
- Keep the monochrome light/dark token palette and accessible text contrast; use the blue accent for primary actions and visible focus states.
- Keep Duckquill as the Zola base theme; customize through project-owned Zola templates, partials, and styles rather than editing vendor theme or generated output.
- Treat performance as a first-class usability requirement. Avoid heavy assets, unnecessary scripts, remote fonts, blocking third parties, runtime APIs, and oversized article indexes; follow the measured budgets in the design system.
- Keep navigation understandable: compact header, collapsible small-screen navigation, public site map, clear appearance control, and footer navigation.
- Use responsive layouts that work on narrow screens without horizontal overflow.
- Give standalone text content blocks bottom separation when needed, using `--rhythm` with a 1.5rem fallback; avoid compounding spacing on nested containers, cards, and navigation.
- Preserve keyboard access, semantic landmarks, focus visibility, clear labels, and reduced-motion considerations.
- Keep page reading natural; avoid full-page scroll traps, fixed footers covering content, or unnecessary interruptions.
- Preserve authored page copy, section order, and content placement during visual work unless the user explicitly requests content changes. Treat the live site as a visual reference, not as the source of truth for locally curated copy.
- The Substack signup belongs inline in the footer, inspired by the user’s reference image—not in a first-visit popup.
- Keep important navigation available even when simplifying the footer.

## Technical architecture

- This is a static Zola site (`zola.toml`, current version noted by the project as 0.22.1).
- Hosting/deployment is Zola → S3 → CloudFront through GitHub Actions using AWS OIDC.
- Prefer static, reviewable content and build-time functionality. Do not add a per-visitor translation API or expose credentials in browser code.
- The primary language is English. Hindi (`hi`) and Marathi (`mr`) are configured, but main page/article content must not be machine-translated or published without review.
- Optional Google Cloud Translation may be used offline to draft text; review it before committing. Keep API credentials outside the repository and check current pricing.
- For page translations, use Zola’s language-suffixed Markdown files and matching source filenames. Show language links only for real translated counterparts; otherwise fall back to English internal links.
- Preserve correct document `lang`, canonical URLs, and `hreflang` alternates for actual translation pairs.

## Newsletter decision

- The user wants an inline footer signup resembling the provided reference.
- Use the official Substack embed at `https://selfjournals.substack.com/embed`. Substack—not this site—handles the email list and subscriber preferences.
- Do not build a custom database, AWS signup API, or email-delivery system unless the user explicitly changes this decision.
- Do not add a modal/popup signup.
- The welcome email must be configured in the Substack publication settings by the user; it is not configured in the Zola site.
- The site should make it clear that signup and subscriber preferences are handled by Substack.

## Content and publishing

- English content is the source of truth.
- Version 1 launch goal: publish approximately 100 articles developed from the user's Apple Notes.
- Apple Notes are source material, not publish-ready copy. Only work from notes the user explicitly exports or shares; preserve their meaning and keep imported drafts unpublished until reviewed and approved.
- Use [Publishing Studio v2](./publishing-workflow-v2.md) for the local Apple Notes → AWS Bedrock → draft GitHub PR → human approval flow. A merged article remains hidden until its scheduled release; never auto-generate or publish unreviewed content.
- Substack publication remains manual. Do not add Substack API publishing or newsletter automation without an explicit decision.
- Build the article archive to stay navigable at 100+ entries, with clear metadata and an extensible category/tag or equivalent discovery approach that fits Zola's static model.
- Existing article outlines remain drafts unless the user explicitly asks to publish them.
- Do not invent translated copy, biographies, credentials, or article content.
- Keep the articles hub, reading/resources page, Substack and LinkedIn links, and site navigation consistent when changing routes or templates.

## Continuity rules

1. Read this master prompt, the design system, development playbook, and current work checkpoint before changing code or visual behavior.
2. Treat the latest user decision as authoritative; when it changes an earlier choice, update the checkpoint.
3. Keep the master prompt stable. For significant identity or architecture changes, create a new version instead of silently rewriting v1.
4. After each substantial task, update the work checkpoint with verified state, decisions, tests, and remaining work.
5. Preserve dirty/uncommitted changes. Inspect before editing and never discard unrelated work.
