import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.SITE_URL ?? "http://127.0.0.1:1118";
const routes = ["/", "/profile/", "/articles/", "/learning/", "/learning/networking/02-toolkit-and-lab/", "/reading/"];
const widths = [320, 390, 768, 1440];
const modes = ["light", "dark"];
const variations = ["default", "enlarged", "spacing"];
const browser = await chromium.launch();
let checks = 0;
try {
  for (const route of routes) {
    for (const width of widths) {
      for (const mode of modes) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: mode, reducedMotion: "reduce" });
        await page.addInitScript((theme) => localStorage.setItem("theme", theme), mode);
        const response = await page.goto(new URL(route, baseURL).toString());
        assert(response?.ok(), `${route}: HTTP ${response?.status()}`);
        for (const variation of variations) {
          await page.evaluate(() => {
            document.documentElement.style.removeProperty("font-size");
            document.querySelector("#typography-test-overrides")?.remove();
          });
          if (variation === "enlarged") {
            await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
          } else if (variation === "spacing") {
            await page.addStyleTag({
              content: "*,*::before,*::after{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}",
            }).then((style) => style.evaluate((element) => { element.id = "typography-test-overrides"; }));
          }
          const result = await page.evaluate(() => {
            const outside = [];
            const textBoxes = [];
            for (const element of document.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,a,button,code")) {
              if (!element.getClientRects().length || element.closest("[hidden]")) continue;
              if (element.closest("table,pre")) continue;
              for (const node of element.childNodes) {
                if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
                const range = document.createRange();
                range.selectNodeContents(node);
                for (const rect of range.getClientRects()) {
                  if (rect.left < -1 || rect.right > innerWidth + 1) {
                    outside.push(`${element.tagName}: ${node.textContent.trim().slice(0, 40)}`);
                  }
                  if (element.matches("#main-content h1,#main-content h2,#main-content h3,#main-content p,#site-footer a,#site-footer h2,#site-footer p")) {
                    textBoxes.push({ element, rect, text: node.textContent.trim().slice(0, 30) });
                  }
                }
              }
            }
            const overlaps = [];
            for (let i = 0; i < textBoxes.length; i += 1) {
              for (let j = i + 1; j < textBoxes.length; j += 1) {
                const first = textBoxes[i];
                const second = textBoxes[j];
                if (first.element.contains(second.element) || second.element.contains(first.element)) continue;
                const width = Math.min(first.rect.right, second.rect.right) - Math.max(first.rect.left, second.rect.left);
                const height = Math.min(first.rect.bottom, second.rect.bottom) - Math.max(first.rect.top, second.rect.top);
                if (width > 1 && height > 1) overlaps.push(`${first.text} / ${second.text}`);
              }
            }
            return {
              overflow: document.documentElement.scrollWidth - innerWidth,
              bodySize: getComputedStyle(document.body).fontSize,
              outside: outside.slice(0, 5),
              overlaps: overlaps.slice(0, 5),
            };
          });
          assert(result.overflow <= 0, `${route} ${width}px ${mode} ${variation}: page overflows by ${result.overflow}px`);
          assert.deepEqual(result.outside, [], `${route} ${width}px ${mode} ${variation}: text outside viewport`);
          assert.deepEqual(result.overlaps, [], `${route} ${width}px ${mode} ${variation}: overlapping text`);
          if (variation === "enlarged") assert.equal(result.bodySize, "34px", `${route} body did not scale`);
          checks += 1;
        }
        await page.close();
      }
    }
  }
  console.log(`Typography audit: ${checks} route/width/theme/variation cases passed.`);
} finally {
  await browser.close();
}
