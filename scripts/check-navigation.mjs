import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const baseURL = process.env.SITE_URL ?? "http://127.0.0.1:1118";
const outputDirectory = join(process.cwd(), "screenshots", "navigation-review");
const routes = ["/", "/profile/", "/reading/", "/learning/", "/learning/networking/01-layers/"];
const widths = [320, 390, 768, 1000, 1024, 1068, 1069, 1440];
const modes = ["light", "dark"];
const captureScreenshots = process.env.CAPTURE_SCREENSHOTS !== "0";
if (captureScreenshots) await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch();
let failures = 0;
try {
  for (const route of routes) {
    for (const width of widths) {
      for (const mode of modes) {
        const context = await browser.newContext({
          viewport: { width, height: 600 },
          colorScheme: mode,
          reducedMotion: "reduce",
        });
        await context.addInitScript((theme) => {
          if (localStorage.getItem("theme") === null) localStorage.setItem("theme", theme);
        }, mode);
        const page = await context.newPage();
        const label = `${route} ${width}px ${mode}`;
        try {
          const response = await page.goto(new URL(route, baseURL).toString());
          assert(response?.ok(), `page returned ${response?.status()}`);
          const menuButton = page.locator(".nav-toggle");
          const menu = page.locator(".nav-menu");
          const mapButton = page.locator(".nav-tree-toggle");
          const map = page.locator("#site-map-panel");
          const theme = page.locator(".theme-switcher-toggle");
          const mobile = await menuButton.isVisible();

          assert.equal(mobile, width <= 1068, "navigation breakpoint");
          if (mobile) {
            await menuButton.click();
            assert.equal(await menuButton.getAttribute("aria-expanded"), "true");
            const menuGeometry = await menu.evaluate((element) => {
              const rect = element.getBoundingClientRect();
              return {
                top: rect.top,
                bottom: rect.bottom,
                background: getComputedStyle(element).backgroundColor,
                justify: getComputedStyle(element).justifyContent,
              };
            });
            assert(menuGeometry.top >= 0 && menuGeometry.bottom <= 600, "menu extends outside viewport");
            assert.notEqual(menuGeometry.background, "rgba(0, 0, 0, 0)", "transparent menu");
            assert.match(menuGeometry.justify, /start/, "menu content aligned to end");
            if (route === "/" && captureScreenshots) {
              await page.screenshot({ path: join(outputDirectory, `menu-${width}-${mode}.png`) });
            }
          }

          await mapButton.click();
          assert.equal(await mapButton.getAttribute("aria-expanded"), "true");
          assert(await map.isVisible(), "site map is hidden");
          const bounds = await mapButton.boundingBox();
          assert(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 600, "site map toggle is offscreen");
          if (route === "/" && captureScreenshots) {
            await page.screenshot({ path: join(outputDirectory, `map-${width}-${mode}.png`) });
          }
          const lastLink = map.getByRole("link", { name: "Email and professional profiles" });
          await lastLink.scrollIntoViewIfNeeded();
          const target = await lastLink.boundingBox();
          assert(target && target.y >= 0 && target.y + target.height <= 600, "last site-map link is unreachable");
          await page.keyboard.press("Escape");
          assert.equal(await mapButton.getAttribute("aria-expanded"), "false");
          assert.equal(await map.isHidden(), true);
          if (mobile) {
            assert.equal(await menuButton.getAttribute("aria-expanded"), "false");
            assert.equal(await menuButton.evaluate((element) => document.activeElement === element), true);
          } else {
            assert.equal(await mapButton.evaluate((element) => document.activeElement === element), true);
          }

          await theme.click();
          const next = mode === "light" ? "dark" : "light";
          assert.equal(await page.locator("html").getAttribute("data-theme"), next);
          await page.reload();
          assert.equal(await page.locator("html").getAttribute("data-theme"), next, "theme did not persist");
          assert.equal(await page.locator("#site-footer .footer-social-links").isVisible(), true, "footer contacts hidden");

          if (route === "/") {
            if (mobile) await menuButton.click();
            await mapButton.click();
            await page.mouse.click(5, 550);
            assert.equal(await mapButton.getAttribute("aria-expanded"), "false", "outside click did not close map");
            if (mobile) {
              assert.equal(await menuButton.getAttribute("aria-expanded"), "false", "outside click did not close menu");
              await menuButton.click();
              await mapButton.click();
              await map.locator('a[href$="#explore"]').click();
              assert.equal(new URL(page.url()).hash, "#explore");
              assert.equal(await menuButton.getAttribute("aria-expanded"), "false", "link did not close menu");
              assert.equal(await mapButton.getAttribute("aria-expanded"), "false", "link did not close map");
              await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
              await menuButton.click();
              await mapButton.click();
              await page.setViewportSize({ width: 1069, height: 600 });
              await page.waitForFunction(() => document.querySelector("#site-map-panel").hidden);
              assert.equal(await map.isHidden(), true, "map stayed open after desktop resize");
              assert.equal(await menuButton.getAttribute("aria-expanded"), "false", "menu stayed open after resize");
            }
            await page.setViewportSize({ width, height: 600 });
            await theme.click();
            assert.equal(await page.locator("html").getAttribute("data-theme"), mode);
            await page.mouse.move(1, 1);
            await page.locator("#site-footer").evaluate((element) => {
              window.scrollTo({ top: element.offsetTop - 48, behavior: "instant" });
            });
            await page.evaluate(() => new Promise((resolve) => {
              requestAnimationFrame(() => requestAnimationFrame(resolve));
            }));
            if (captureScreenshots) await page.screenshot({ path: join(outputDirectory, `footer-top-${width}-${mode}.png`) });
            await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
            await page.evaluate(() => new Promise((resolve) => {
              requestAnimationFrame(() => requestAnimationFrame(resolve));
            }));
            if (captureScreenshots) await page.screenshot({ path: join(outputDirectory, `footer-bottom-${width}-${mode}.png`) });
          }
          console.log(`PASS ${label}`);
        } catch (error) {
          failures += 1;
          console.error(`FAIL ${label}: ${error.message}`);
        } finally {
          await context.close();
        }
      }
    }
  }
  for (const mode of modes) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 400 },
      colorScheme: mode,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    try {
      await page.goto(baseURL);
      await page.locator(".nav-toggle").click();
      await page.locator(".nav-tree-toggle").click();
      const bounds = await page.locator(".nav-menu").boundingBox();
      assert(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 400, "short viewport menu overflow");
      const toggleBounds = await page.locator(".nav-tree-toggle").boundingBox();
      assert(toggleBounds && toggleBounds.y >= 0 && toggleBounds.y + toggleBounds.height <= 400, "short viewport map toggle offscreen");
      if (captureScreenshots) await page.screenshot({ path: join(outputDirectory, `map-390x400-${mode}.png`) });
      const lastLink = page.locator("#site-map-panel").getByRole("link", { name: "Email and professional profiles" });
      await lastLink.scrollIntoViewIfNeeded();
      const lastBounds = await lastLink.boundingBox();
      assert(lastBounds && lastBounds.y >= 0 && lastBounds.y + lastBounds.height <= 400, "short viewport map end unreachable");
      console.log(`PASS / 390x400 ${mode}`);
    } catch (error) {
      failures += 1;
      console.error(`FAIL / 390x400 ${mode}: ${error.message}`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}

console.log(`Navigation audit: ${routes.length * widths.length * modes.length + modes.length} cases, ${failures} failures.`);
if (failures) process.exitCode = 1;
