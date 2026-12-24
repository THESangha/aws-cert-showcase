import json
import shutil
import subprocess
import tempfile
import tomllib
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[1]


class PageParser(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.link_attributes = []
        self.scripts = []
        self.canonical = None
        self.meta = {}
        self.headings = []
        self.heading_ids = set()
        self.sections = []
        self.images = []
        self.structured_data = []
        self._json_ld = None
        self.title = ""
        self._in_title = False
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "a" and "href" in attrs:
            self.links.append(attrs["href"])
            self.link_attributes.append(attrs)
        if tag == "script" and "src" in attrs:
            self.scripts.append(attrs["src"])
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self._json_ld = ""
        if tag == "title":
            self._in_title = True
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href")
        if tag == "meta":
            key = attrs.get("name", attrs.get("property"))
            if key:
                self.meta.setdefault(key, []).append(attrs.get("content", ""))
        if tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            self.headings.append(int(tag[1]))
            if "id" in attrs:
                self.heading_ids.add(attrs["id"])
        if tag == "section":
            self.sections.append(attrs)
        if tag == "img":
            self.images.append(attrs)

    def handle_data(self, data):
        if self._json_ld is not None:
            self._json_ld += data
        if self._in_title:
            self.title += data

    def handle_endtag(self, tag):
        if tag == "script" and self._json_ld is not None:
            self.structured_data.append(json.loads(self._json_ld))
            self._json_ld = None
        if tag == "title":
            self._in_title = False


class SiteRouteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.output = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.output.cleanup)
        output = Path(cls.output.name) / "site"
        cls.site_dir = output
        subprocess.run(
            ["zola", "build", "--output-dir", str(output)],
            cwd=ROOT,
            check=True,
        )
        cls.home = PageParser(output / "index.html")
        cls.home_alias = PageParser(output / "home" / "index.html")
        cls.profile = PageParser(output / "profile" / "index.html")

    def test_home_and_profile_have_distinct_content(self):
        for home in (self.home, self.home_alias):
            self.assertIn("explore", home.ids)
            self.assertNotIn("impact", home.ids)
        self.assertIn("impact", self.profile.ids)
        self.assertIn("case-studies", self.profile.ids)
        self.assertNotIn("explore", self.profile.ids)

    def test_profile_links_to_aws_badges(self):
        html = (self.site_dir / "profile" / "index.html").read_text(encoding="utf-8")
        for badge_id, title in (
            ("bf1538c8-0332-40fb-b4cd-d19df80526e1", "AWS Certified AI Practitioner (AIF-C01)"),
            ("40e2f6f2-5cc2-41dd-b6c2-d435649a5363", "AWS Certified Cloud Practitioner"),
        ):
            self.assertIn(
                f'<a href="https://www.credly.com/badges/{badge_id}/public_url" '
                f'target="_blank" rel="noopener noreferrer">{title}</a>',
                html,
            )

    def test_site_map_data_does_not_exceed_supported_depth(self):
        navigation = tomllib.loads((ROOT / "data" / "navigation.toml").read_text(encoding="utf-8"))
        for item in navigation["map"]:
            for child in item.get("children", []):
                for grandchild in child.get("children", []):
                    self.assertNotIn("children", grandchild, "Site map supports at most three levels")

    def test_shared_identity_uses_site_configuration(self):
        config = (ROOT / "zola.toml").read_text(encoding="utf-8")
        replacements = {
            'site_name = "Sangharsh Jadhav"': 'site_name = "Example Person"',
            'monogram = "SJ"': 'monogram = "EP"',
            'email = "smj.engg@icloud.com"': 'email = "example@example.org"',
            'linkedin = "https://www.linkedin.com/in/thesangha"': 'linkedin = "https://example.org/profile"',
            'substack_profile = "https://substack.com/@selfjournals"': 'substack_profile = "https://example.org/writing"',
            'locality = "Pune"': 'locality = "Example City"',
            'job_title = "Technical Account Manager, Customer Success Manager, and Implementation Lead"': 'job_title = "Example Role"',
        }
        for original, replacement in replacements.items():
            self.assertIn(original, config)
            config = config.replace(original, replacement, 1)
        with tempfile.TemporaryDirectory() as temporary:
            fixture = Path(temporary)
            shutil.copytree(ROOT / "content", fixture / "content")
            shutil.copytree(ROOT / "data", fixture / "data")
            shutil.copytree(ROOT / "i18n", fixture / "i18n")
            english = fixture / "i18n" / "site_en.toml"
            english.write_text(
                english.read_text(encoding="utf-8").replace(
                    'tagline = "Clarity in thought. Stillness in escalation. Care in every detail."',
                    'tagline = "Example site promise."',
                    1,
                ),
                encoding="utf-8",
            )
            navigation = fixture / "data" / "navigation.toml"
            navigation.write_text(
                navigation.read_text(encoding="utf-8").replace(
                    'key = "home"\nlabel = "Home"',
                    'key = "custom_home"\nlabel = "Custom home"',
                    1,
                ),
                encoding="utf-8",
            )
            for name in ("templates", "static", "themes", "assets", "sass"):
                (fixture / name).symlink_to(ROOT / name, target_is_directory=True)
            (fixture / "content" / "profile.hi.md").write_text(
                '+++\ntitle = "Hindi profile"\n+++\n\n# Overview\n',
                encoding="utf-8",
            )
            (fixture / "content" / "articles" / "alternate.md").write_text(
                '+++\ntitle = "Example article"\ndate = 2026-01-01\n'
                'template = "article.html"\n+++\n\nExample content.\n',
                encoding="utf-8",
            )
            config_path = fixture / "alternate.toml"
            config_path.write_text(config, encoding="utf-8")
            output = fixture / "site"
            subprocess.run(
                ["zola", "--config", str(config_path), "build", "--output-dir", str(output)],
                cwd=fixture,
                check=True,
            )
            html = (output / "index.html").read_text(encoding="utf-8")
            page = PageParser(output / "index.html")
            person = next(item for item in page.structured_data if item["@type"] == "Person")
            self.assertIn('aria-label="EP — Example Person, home"', html)
            self.assertIn(">Custom home</a>", html)
            self.assertIn(">Example site promise.</p>", html)
            self.assertIn("mailto:example@example.org", html)
            translated = PageParser(output / "hi" / "profile" / "index.html")
            self.assertIn("https://sangharshjadhav.com/hi/profile/#overview", translated.links)
            self.assertIn("https://sangharshjadhav.com/reading/", translated.links)
            self.assertIn(">परिचय</a>", (output / "hi" / "profile" / "index.html").read_text(encoding="utf-8"))
            self.assertEqual(person["name"], "Example Person")
            self.assertEqual(person["jobTitle"], "Example Role")
            self.assertEqual(person["homeLocation"]["address"]["addressLocality"], "Example City")
            self.assertEqual(person["sameAs"], ["https://example.org/profile", "https://example.org/writing"])
            article_path = output / "articles" / "alternate" / "index.html"
            article = article_path.read_text(encoding="utf-8")
            self.assertIn('aria-label="Continue with Example Person"', article)
            self.assertIn("https://example.org/profile", PageParser(article_path).links)
            self.assertIn("https://example.org/writing", PageParser(article_path).links)
            listing_path = output / "articles" / "index.html"
            listing = listing_path.read_text(encoding="utf-8")
            self.assertIn('class="article-thumbnail-mark">EP</span>', listing)
            self.assertIn("https://example.org/writing", PageParser(listing_path).links)

    def test_deployments_validate_before_syncing(self):
        workflows = ROOT / ".github" / "workflows"
        validation = (
            ROOT / ".github" / "actions" / "validate-site" / "action.yml"
        ).read_text(encoding="utf-8")
        self.assertIn("npm run check:layout", validation)
        self.assertIn("npm run check:navigation", validation)
        self.assertIn("npm run check:typography", validation)
        pr_workflow = (workflows / "validate-site.yml").read_text(encoding="utf-8")
        self.assertIn("uses: ./.github/actions/validate-site", pr_workflow)
        for name in ("deploy.yml", "publish-scheduled.yml"):
            with self.subTest(workflow=name):
                workflow = (workflows / name).read_text(encoding="utf-8")
                self.assertLess(
                    workflow.index("uses: ./.github/actions/validate-site"),
                    workflow.index("aws s3 sync"),
                )
        scheduled = (workflows / "publish-scheduled.yml").read_text(encoding="utf-8")
        self.assertIn("id: deploy_site", scheduled)
        self.assertIn("if: always() && steps.deploy_site.outcome == 'success'", scheduled)

    def test_profile_target_roles_appear_in_metadata_and_hero(self):
        roles = "Technical Account Manager | Customer Success Manager | Implementation Lead"
        self.assertIn(roles, self.profile.title)
        self.assertIn(roles, self.profile.meta["description"][0])
        self.assertIn(roles, self.profile.meta["og:title"][0])
        self.assertIn(roles, self.profile.meta["og:description"][0])
        html = (self.site_dir / "profile" / "index.html").read_text(encoding="utf-8")
        hero_html = html.split('<section class="segment layout-showcase impact"', 1)[0]
        self.assertIn('<section class="segment layout-showcase executive-hero profile-hero" id="overview"', hero_html)
        self.assertIn('<div class="hero-grid">', hero_html)
        self.assertIn(
            '<h1 class="hero-title" id="hero-title">Sangharsh Jadhav</h1>',
            hero_html,
        )
        self.assertIn(
            '<p class="hero-role"><span>Technical Account Manager</span>'
            '<span>Customer Success Manager</span><span>Implementation Lead</span></p>',
            hero_html,
        )
        self.assertIn(
            '<p class="location">Pune, India · Hybrid / On-Site &amp; Remote · US &amp; Global Time Zones</p>',
            hero_html,
        )
        self.assertIn(
            '<p class="hero-tagline"><strong><q>It all starts with asking the right questions.</q></strong>'
            '<span>Systems thinking, customer trust, and practical technology leadership.</span></p>',
            hero_html,
        )
        career_summary = (
            "I'm a technical account manager with six years in customer-facing technical roles. "
            "Most recently I led a 9-person team at Contextine, supporting Solink's enterprise clients, "
            "owning escalations, network troubleshooting, and client relationships. I've spent years fixing "
            "problems after they happen. Now I want to own the account, spot risk early, and protect renewals. "
            "Earlier, I closed high-ticket luxury sales and reconciled about $500K a month in AR/AP, so I'm "
            "comfortable with commercial conversations. I can talk credibly with IT and security buyers "
            "about networks, cloud, and firewalls."
        )
        self.assertIn(career_summary, hero_html)
        self.assertIn('class="hero-portrait profile-hero-portrait"', hero_html)
        self.assertIn('src="/photo-transparent.webp"', hero_html)
        self.assertEqual(hero_html.count('class="button primary"'), 1)
        self.assertIn('href="/profile/#case-studies"', hero_html)
        self.assertIn('href="/Sangharsh_Jadhav_TAM_Resume.pdf"', hero_html)
        about_html = html.split('<section class="segment layout-showcase" id="about-me"', 1)[1].split("</section>", 1)[0]
        self.assertIn("Outside work, I try to live as a spiritually grounded citizen of the world", about_html)
        self.assertNotIn(career_summary, about_html)
        home_html = (self.site_dir / "index.html").read_text(encoding="utf-8")
        self.assertIn('<h1 class="hero-title" id="hero-title">Practical knowledge for complex work.</h1>', home_html)
        self.assertIn('src="/photo-transparent.webp" alt="Sangharsh Jadhav"', home_html)
        self.assertIn('href="#explore">Explore the site</a>', home_html)
        self.assertIn('id="explore"', home_html)
        self.assertIn('<h2 id="network-title">Free Network Fundamentals.</h2>', home_html)
        for destination in ("/profile/", "/learning/", "/learning/networking/", "/articles/", "/learning/itsm/", "/learning/iso-27001/", "/reading/"):
            self.assertIn(f'href="{destination}"', home_html)
        self.assertNotIn("learning path", home_html.lower())
        self.assertEqual(home_html.count('class="button primary"'), 1)
        for metric in (
            "<strong>100%</strong>SLA adherence",
            "<strong>+18%</strong>CSAT",
            "<strong>-10%</strong>Ticket closure time",
            "<strong>20+</strong>Store rollouts",
            "<strong>9</strong>Person global team",
            "$500K",
        ):
            self.assertIn(
                metric,
                html.split('<section class="segment layout-showcase impact"', 1)[1].split("</section>", 1)[0],
            )
        for section in ("impact", "my-path", "case-studies", "stack"):
            self.assertIn(section, self.profile.ids)

    def test_mobile_viewport_includes_safe_areas_and_theme_values(self):
        html = (self.site_dir / "index.html").read_text(encoding="utf-8")
        self.assertIn(
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />',
            html,
        )
        self.assertRegex(html, r'href="[^"]*design-system\.css\?h=[^"]+"')
        self.assertIn(
            "--surface-primary: #ffffff;",
            (self.site_dir / "design-system.css").read_text(encoding="utf-8"),
        )
        self.assertLess(html.index("const savedTheme"), html.index("style.css"))

    def test_design_system_is_compiled_loaded_last_and_tokenized(self):
        html = (self.site_dir / "index.html").read_text(encoding="utf-8")
        style_links = ("style.css", "design-system.css")
        positions = [html.index(link) for link in style_links]
        self.assertEqual(positions, sorted(positions))
        self.assertRegex(html, r'href="[^"]*design-system\.css\?h=[^"]+"')
        self.assertNotIn("executive-portfolio.css", html)
        self.assertNotIn("css/bw-system.css", html)

        stylesheets = [
            *ROOT.joinpath("static").rglob("*.css"),
            *ROOT.joinpath("templates").rglob("*.html"),
            *(
                path for path in ROOT.joinpath("sass").rglob("*.scss")
                if path.name != "_tokens.scss"
            ),
        ]
        for path in stylesheets:
            with self.subTest(path=path.relative_to(ROOT)):
                self.assertNotRegex(path.read_text(encoding="utf-8"), r"#[0-9a-fA-F]{3,8}\b")

        compiled = (self.site_dir / "design-system.css").read_text(encoding="utf-8")
        self.assertRegex(compiled, r"--surface-primary:\s*#ffffff")
        self.assertRegex(compiled, r"backdrop-filter:\s*var\(--nav-backdrop-filter\)")
        self.assertIn("font-weight:var(--weight-semibold)", compiled)
        self.assertRegex(compiled, r"overflow-wrap:\s*anywhere\s*!important")
        self.assertIn("white-space:nowrap", compiled)
        self.assertRegex(
            compiled,
            r"#about-me \.about-grid\s*\{\s*grid-template-columns:\s*minmax\(0,\s*\.9fr\)\s+minmax\(0,\s*1\.1fr\)",
        )

    def test_learning_sections_omit_empty_sidebar_toc_layout(self):
        for route in (
            "learning",
            "learning/networking/appendix",
            "learning/itsm",
            "learning/iso-27001",
        ):
            with self.subTest(route=route):
                html = (self.site_dir / route / "index.html").read_text(encoding="utf-8")
                self.assertIn('class="segment learning-hub layout-docs"', html)
                self.assertNotIn('id="sidebar"', html)

    def test_networking_listing_omits_empty_sidebar_and_retains_license_notice(self):
        html = (self.site_dir / "learning" / "networking" / "index.html").read_text(
            encoding="utf-8"
        )
        notice = (self.site_dir / "third-party-notices.txt").read_text(encoding="utf-8")
        self.assertNotIn('id="sidebar"', html)
        self.assertNotIn("This learning path adapts", html)
        self.assertIn("Copyright (c) 2026 Matt Black", notice)
        self.assertIn("MIT License", notice)

    def test_spacing_and_type_tokens_are_shared_across_breakpoints(self):
        compiled = "".join(
            (self.site_dir / "design-system.css").read_text(encoding="utf-8").split()
        )
        for token in (
            "--space-9:96px",
            "--flow-tight:0.4em",
            "--flow:0.8em",
            "--flow-loose:1.6em",
            "--text-base:1.0625rem",
            "--text-xs:0.875rem",
            "--text-sm:0.875rem",
            "--text-h1:2rem",
            "--text-h1:2.5rem",
            "--text-h1:3rem",
        ):
            with self.subTest(token=token):
                self.assertIn(token, compiled)
        for rule in (
            "padding:var(--card-pad)!important",
            "min-height:0!important",
            "border-radius:var(--card-radius)!important",
            "learning-number+h2{margin-block-start:var(--space-2)!important}",
            ":where(h1,h2,h3,h4,h5,h6)a{font-weight:inherit!important}",
        ):
            with self.subTest(rule=rule):
                self.assertIn(rule, compiled)
        module = (self.site_dir / "learning" / "networking" / "01-layers" / "index.html").read_text(
            encoding="utf-8"
        )
        self.assertIn('class="editorial-content prose"', module)

    def test_networking_module_numbers_and_titles_render_separately(self):
        listing = (self.site_dir / "learning" / "networking" / "index.html").read_text(
            encoding="utf-8"
        )
        self.assertRegex(
            listing,
            r'<p class="learning-number">Module 01</p>\s*'
            r'<h2><a [^>]+>How Networks Are Layered</a></h2>',
        )
        self.assertIn(
            '<p class="learning-number">Module 13 (Optional)</p>',
            listing,
        )

        first_module = (
            self.site_dir
            / "learning"
            / "networking"
            / "01-layers"
            / "index.html"
        ).read_text(encoding="utf-8")
        self.assertIn('<span class="module-number">Module 01</span>', first_module)
        self.assertIn('<h1 id="page-title">How Networks Are Layered</h1>', first_module)
        self.assertNotIn("<span>Project</span>", first_module)

        optional_module = (
            self.site_dir
            / "learning"
            / "networking"
            / "13-proxies-load-balancers"
            / "index.html"
        ).read_text(encoding="utf-8")
        self.assertIn(
            '<span class="module-number">Module 13 (Optional)</span>',
            optional_module,
        )

    def test_interface_icons_use_shared_line_tokens(self):
        compiled = (self.site_dir / "design-system.css").read_text(encoding="utf-8")
        for token in (
            "--icon-arrow-right:",
            "--icon-arrow-up-right:",
            "--icon-arrow-down:",
            "--icon-arrow-up:",
            "--icon-system:",
            "--icon-sun:",
            "--icon-moon:",
            "--icon-size: 16px",
            "--icon-stroke-width: 1.75px",
        ):
            with self.subTest(token=token):
                self.assertIn(token, compiled)
        self.assertIn("stroke-width='1.75'", compiled)
        self.assertRegex(
            compiled,
            r"mask-image:var\(--ui-icon-image,\s*var\(--icon-arrow-right\)\)",
        )

        footer = (self.site_dir / "profile" / "index.html").read_text(encoding="utf-8")
        self.assertIn('class="ui-icon ui-icon--arrow-up-right" aria-hidden="true"', footer)
        self.assertIn('class="ui-icon ui-icon--arrow-down" aria-hidden="true"', footer)
        self.assertIn('class="ui-icon ui-icon--arrow-up" aria-hidden="true"', footer)
        self.assertIn('class="ui-icon" aria-hidden="true"', footer)
        self.assertNotIn("↗", footer)
        self.assertNotIn("↓", footer)
        self.assertNotIn("↑", footer)
        self.assertNotIn("›", footer)

        home = (self.site_dir / "index.html").read_text(encoding="utf-8")
        self.assertIn('href="/learning/networking/">Explore Network Fundamentals <span class="ui-icon"', home)
        self.assertIn('class="nav-tree-toggle"', home)

    def test_navigation_targets_existing_profile_sections(self):
        for page in (self.home, self.home_alias, self.profile):
            profile_fragments = {
                urlparse(link).fragment
                for link in page.links
                if urlparse(link).path == "/profile/" and urlparse(link).fragment
            }
            self.assertIn("overview", profile_fragments)
            self.assertIn("case-studies", profile_fragments)
            self.assertLessEqual(profile_fragments, self.profile.ids)

    def test_home_alias_uses_root_canonical(self):
        self.assertEqual(self.home.canonical.rstrip("/"), "https://sangharshjadhav.com")
        self.assertEqual(self.home_alias.canonical.rstrip("/"), self.home.canonical.rstrip("/"))
        self.assertEqual(self.profile.canonical, "https://sangharshjadhav.com/profile/")

    def test_design_lab_routes_and_script_are_published(self):
        lab = self.site_dir / "design-lab"
        routes = (
            "index.html",
            "color-generator/index.html",
            "css-tricks/index.html",
            "motion/index.html",
            "stacks/index.html",
            "ui-cards/index.html",
            "ui-colors/index.html",
        )
        for route in routes:
            self.assertTrue((lab / route).is_file(), route)

        self.assertTrue((self.site_dir / "design-lab.js").is_file())
        self.assertTrue(any(script.endswith("/design-lab.js") for script in self.home.scripts))

    def test_sitemap_and_robots_reference_canonical_pages(self):
        root = "https://sangharshjadhav.com/"
        robots = (self.site_dir / "robots.txt").read_text(encoding="utf-8")
        self.assertIn("User-agent: *", robots)
        self.assertIn("Allow: /", robots)
        self.assertIn(f"Sitemap: {root}sitemap.xml", robots)
        entries = ElementTree.parse(self.site_dir / "sitemap.xml").findall(
            ".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc"
        )
        urls = [entry.text for entry in entries]
        self.assertIn(root, urls)
        self.assertNotIn(f"{root}home/", urls)
        self.assertEqual(len(urls), len(set(urls)))
        titles = set()
        for url in urls:
            self.assertTrue(url.startswith(root), url)
            path = self.site_dir / urlparse(url).path.lstrip("/") / "index.html"
            self.assertTrue(path.is_file(), url)
            page = PageParser(path)
            self.assertEqual(page.canonical, url)
            self.assertTrue(page.title.strip(), url)
            self.assertNotIn(page.title, titles, url)
            titles.add(page.title)

    def test_metadata_and_semantics_on_all_pages(self):
        required = (
            "description", "og:title", "og:description", "og:type", "og:url",
            "og:image", "twitter:card", "twitter:title", "twitter:description",
            "twitter:image",
        )
        for path in self.site_dir.rglob("*.html"):
            with self.subTest(page=path.relative_to(self.site_dir)):
                page = PageParser(path)
                for key in required:
                    self.assertEqual(len(page.meta.get(key, [])), 1, key)
                    self.assertTrue(page.meta[key][0].strip(), key)
                self.assertEqual(page.meta["og:url"][0], page.canonical)
                self.assertEqual(page.meta["og:image"][0], page.meta["twitter:image"][0])
                self.assertTrue((self.site_dir / urlparse(page.meta["og:image"][0]).path.lstrip("/")).is_file())
                for key in ("robots", "googlebot"):
                    self.assertNotRegex(" ".join(page.meta.get(key, [])).lower(), r"\b(noindex|nofollow)\b")
                person = next(item for item in page.structured_data if item["@type"] == "Person")
                self.assertEqual(person["url"], "https://sangharshjadhav.com/")
                self.assertIn("https://www.linkedin.com/in/thesangha", person["sameAs"])
                self.assertEqual(person["homeLocation"]["address"]["addressLocality"], "Pune")
                self.assertEqual(
                    {item["name"] for item in person["hasCredential"]},
                    {"AWS Certified AI Practitioner", "AWS Certified Cloud Practitioner"},
                )
                self.assertEqual(page.headings.count(1), 1)
                self.assertTrue(all(b <= a + 1 for a, b in zip(page.headings, page.headings[1:])))
                self.assertTrue(all(image.get("alt", "").strip() for image in page.images))
                for section in page.sections:
                    self.assertIn("segment", set(section.get("class", "").split()))
                    labelled_by = section.get("aria-labelledby")
                    self.assertTrue(labelled_by)
                    self.assertIn(labelled_by, page.heading_ids)
        self.assertNotEqual(self.home.meta["description"], self.profile.meta["description"])
        self.assertEqual(self.home.meta["description"], self.home_alias.meta["description"])

    def test_generated_links_resolve_and_external_links_are_safe(self):
        pages = {path: PageParser(path) for path in self.site_dir.rglob("*.html")}
        for path, page in pages.items():
            for link in page.link_attributes:
                parsed = urlparse(link["href"])
                if parsed.scheme in {"http", "https"} and parsed.netloc != "sangharshjadhav.com":
                    self.assertEqual(link.get("target"), "_blank", link["href"])
                    self.assertTrue({"noopener", "noreferrer"} <= set(link.get("rel", "").split()), link["href"])
                elif parsed.scheme in {"", "http", "https"} and parsed.netloc in {"", "sangharshjadhav.com"}:
                    if parsed.netloc and not parsed.path:
                        target = self.site_dir / "index.html"
                    elif parsed.path.startswith("/"):
                        target = self.site_dir / unquote(parsed.path).lstrip("/")
                    elif parsed.path:
                        target = path.parent / unquote(parsed.path)
                    else:
                        target = path
                    if target.is_dir():
                        target /= "index.html"
                    target = target.resolve()
                    self.assertTrue(target.is_file(), f"{path}: {link['href']}")
                    if parsed.fragment and target in pages:
                        self.assertIn(unquote(parsed.fragment), pages[target].ids, f"{path}: {link['href']}")

    def test_dated_article_has_valid_article_and_person_data(self):
        with tempfile.TemporaryDirectory() as temp:
            fixture = Path(temp)
            shutil.copy(ROOT / "zola.toml", fixture / "zola.toml")
            shutil.copytree(ROOT / "content", fixture / "content")
            shutil.copytree(ROOT / "data", fixture / "data")
            shutil.copytree(ROOT / "i18n", fixture / "i18n")
            for name in ("templates", "static", "themes", "assets", "sass"):
                (fixture / name).symlink_to(ROOT / name, target_is_directory=True)
            (fixture / "content" / "seo-fixture.md").write_text(
                '+++\ntitle = "SEO fixture"\ndescription = "Fixture description."\n'
                'date = 2026-01-01\nupdated = 2026-01-02\n+++\n\nTest content.\n',
                encoding="utf-8",
            )
            (fixture / "content" / "shortcode-fixture.md").write_text(
                '+++\ntitle = "Shortcode fixture"\n+++\n\n'
                '{{ metrics_bar(value_1="100%", label_1="SLA", value_2="20+", label_2="Rollouts") }}\n\n'
                '{% bento_card(title="Card", eyebrow="Resource", href="/profile/") %}\n'
                'A reusable card body.\n{% end %}\n\n'
                '{% callout(title="Note") %}A reusable note body.{% end %}\n',
                encoding="utf-8",
            )
            subprocess.run(["zola", "build"], cwd=fixture, check=True)
            page = PageParser(fixture / "public" / "seo-fixture" / "index.html")
            self.assertEqual(page.meta["og:type"], ["article"])
            self.assertEqual(page.meta["description"], ["Fixture description."])
            data = {item["@type"]: item for item in page.structured_data}
            self.assertEqual(data["Article"]["headline"], "SEO fixture")
            self.assertEqual(data["Article"]["datePublished"], "2026-01-01")
            self.assertEqual(data["Article"]["author"]["url"], data["Person"]["url"])
            shortcode_html = (
                fixture / "public" / "shortcode-fixture" / "index.html"
            ).read_text(encoding="utf-8")
            for rendered in (
                'class="metrics-bar"',
                'class="bento-card"',
                'class="apple-callout"',
                "A reusable card body.",
                "A reusable note body.",
            ):
                self.assertIn(rendered, shortcode_html)
            entries = ElementTree.parse(fixture / "public" / "sitemap.xml").findall(
                ".//{http://www.sitemaps.org/schemas/sitemap/0.9}url"
            )
            article_entry = next(
                entry for entry in entries
                if entry.find("{http://www.sitemaps.org/schemas/sitemap/0.9}loc").text.endswith("/seo-fixture/")
            )
            self.assertTrue(article_entry.find("{http://www.sitemaps.org/schemas/sitemap/0.9}lastmod").text.startswith("2026-01-02"))


if __name__ == "__main__":
    unittest.main()
