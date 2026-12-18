import subprocess
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parents[1]


class PageParser(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.canonical = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "a" and "href" in attrs:
            self.links.append(attrs["href"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href")


class SiteRouteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.output = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.output.cleanup)
        output = Path(cls.output.name) / "site"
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


if __name__ == "__main__":
    unittest.main()
