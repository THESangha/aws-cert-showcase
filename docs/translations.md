# Adding Hindi and Marathi content

English remains the default language. Hindi (`hi`) and Marathi (`mr`) are configured, and the navigation/interface labels are localized, but translated page copy is not published yet.

## Add a translated page

Create a language-suffixed file beside its English source, preserving the filename and template:

- `content/reading.md` → `content/reading.hi.md` and/or `content/reading.mr.md`
- `content/articles/_index.md` → `content/articles/_index.hi.md` and/or `content/articles/_index.mr.md`

Translate the title, description, and page content. Zola builds translated routes under `/hi/` and `/mr/`. The language menu only links to a translated counterpart that exists; other navigation links fall back to English. Canonical and `hreflang` metadata are generated for actual translation pairs.

## Publish a translated homepage

The localized root sections in `content/_index.hi.md` and `content/_index.mr.md` currently have `render = false`, so empty language homepages are not published or added to the sitemap. When a reviewed homepage translation is ready:

1. Add `content/home.hi.md` and/or `content/home.mr.md`, preserving the English page's front matter and `template = "home.html"`.
2. Set `render = true` in the matching localized `_index` file.
3. Run `zola check` and `zola build`, then review the generated locale route and language links.

The home template displays a translated homepage when its matching file exists and otherwise shows a short availability notice.

## Translation workflow

Static, reviewed Markdown translations are the default: they are indexable, incur no translation cost per visitor, and do not send page content to a third party at runtime.

Google Cloud Translation can optionally produce an offline first draft. It is a metered service with a free allowance subject to current Google pricing. Review every draft for tone, terminology, names, and technical accuracy before committing it. Keep API credentials outside the repository and never call the translation API from browser code.
