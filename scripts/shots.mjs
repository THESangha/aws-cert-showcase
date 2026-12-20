import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const baseURL = new URL(process.env.SITE_URL ?? "http://127.0.0.1:1111");
const widths = process.env.SHOT_WIDTH ? [Number(process.env.SHOT_WIDTH)] : [390, 768, 1440];
const modes = ["light", "dark"];
const outputDirectory = process.env.SHOT_DIR ?? join(process.cwd(), "screenshots");
const captureTiles = process.env.CAPTURE_TILES === "1";
if (widths.some((width) => !Number.isInteger(width) || width < 1)) {
  throw new Error("SHOT_WIDTH must be a positive integer.");
}
const cardSelector = [
  ".bento-card",
  ".learning-card",
  ".learning-path-feature",
  ".platform-card",
  ".hub-card",
  ".resource-card",
  ".article-card",
  ".learning-callout",
  ".case-study",
  ".metric-grid > article",
  ".three-column > article",
].join(",");

function decodeXml(value) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)));
}

function pageName(pathname) {
  if (pathname === "/") {
    return "home";
  }
  if (pathname === "/home/") {
    return "home-alias";
  }
  const slug = pathname.replace(/^\/|\/$/g, "").replaceAll("/", "--");
  return slug.replace(/[^a-zA-Z0-9_-]/g, "-");
}

async function capturePage(page, name, width, mode) {
  const basename = `${name}-${width}-${mode}`;
  if (!captureTiles) {
    await page.screenshot({
      path: join(outputDirectory, `${basename}.png`),
      fullPage: true,
      animations: "disabled",
    });
    return;
  }

  const directory = join(outputDirectory, basename);
  await mkdir(directory, { recursive: true });
  let previousOffset = -1;
  for (let index = 0; ; index += 1) {
    const offset = await page.evaluate((position) => {
      window.scrollTo({ top: position, behavior: "instant" });
      return window.scrollY;
    }, index * 800);
    if (offset === previousOffset) break;
    previousOffset = offset;
    await page.evaluate(() => new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    }));
    await page.screenshot({
      path: join(directory, `${String(index + 1).padStart(3, "0")}.png`),
      animations: "disabled",
    });
  }
}

async function getRoutes() {
  const response = await fetch(new URL("/sitemap.xml", baseURL));
  if (!response.ok) {
    throw new Error(`Could not load sitemap: HTTP ${response.status}`);
  }
  const xml = await response.text();
  const routes = [...xml.matchAll(/<loc>([\s\S]*?)<\/loc>/g)]
    .map((match) => new URL(decodeXml(match[1].trim())))
    .map((url) => (url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`));
  const uniqueRoutes = [...new Set(routes)].sort((a, b) => a.localeCompare(b));
  if (uniqueRoutes.length === 0) {
    throw new Error("The sitemap contained no page routes.");
  }
  return uniqueRoutes;
}

function formatReport(report) {
  const status = report.failures.length === 0 ? "PASS" : "FAIL";
  const details = [
    `sections=${report.sections}/${report.segments}`,
    `bg=${report.backgrounds.join(">") || "none"}`,
    `cards=${report.cards}`,
    `minContrast=${report.minContrast.toFixed(2)}:1`,
    `overflow=${report.overflow}px`,
    ...report.failures.map((failure) => `FAIL:${failure}`),
  ];
  return `${status} ${report.page} ${report.width}px ${report.mode}: ${details.join(" | ")}`;
}

async function auditPage(page) {
  return page.evaluate((selector) => {
    const parseColor = (value) => {
      const channels = value.match(/rgba?\(([^)]+)\)/i)?.[1];
      if (!channels) return null;
      const [red, green, blue, alpha = "1"] = channels
        .replaceAll("/", " ")
        .split(/[,\s]+/)
        .filter(Boolean);
      return [Number(red), Number(green), Number(blue), Number(alpha)];
    };
    const composite = (foreground, background) => {
      if (!foreground || !background) return background;
      const alpha = foreground[3] ?? 1;
      return [
        foreground[0] * alpha + background[0] * (1 - alpha),
        foreground[1] * alpha + background[1] * (1 - alpha),
        foreground[2] * alpha + background[2] * (1 - alpha),
        1,
      ];
    };
    const luminance = ([red, green, blue]) => {
      const linear = (channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
    };
    const contrast = (foreground, background) => {
      if (!foreground || !background) return 0;
      const first = luminance(foreground);
      const second = luminance(background);
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    };
    const composedBackground = (element, segment) => {
      let background = parseColor(getComputedStyle(segment).backgroundColor);
      const ancestors = [];
      for (let node = element; node && node !== segment; node = node.parentElement) {
        ancestors.push(node);
      }
      for (const node of ancestors.reverse()) {
        background = composite(parseColor(getComputedStyle(node).backgroundColor), background);
      }
      return background;
    };
    const colorString = (color) => color.map((channel) => Math.round(channel)).join(",");
    const failures = [];
    const sections = [...document.querySelectorAll("section")];
    const segments = [...document.querySelectorAll("section.segment")];
    const backgrounds = segments.map((segment) => {
      const color = parseColor(getComputedStyle(segment).backgroundColor);
      return color ? `rgb(${colorString(color)})` : "unknown";
    });

    if (sections.length !== segments.length) {
      failures.push(`section count ${sections.length} differs from segment count ${segments.length}`);
    }

    for (const [index, section] of sections.entries()) {
      const classes = new Set(section.classList);
      if (!classes.has("segment")) {
        failures.push(`section ${index + 1} lacks .segment`);
        continue;
      }
      const sectionBounds = section.getBoundingClientRect();
      if (Math.abs(sectionBounds.left) > 0.5 || Math.abs(sectionBounds.right - innerWidth) > 0.5) {
        failures.push(
          `section ${index + 1} is not full-width (${sectionBounds.left.toFixed(2)}–${sectionBounds.right.toFixed(2)})`,
        );
      }
      const labelId = section.getAttribute("aria-labelledby");
      const label = labelId ? document.getElementById(labelId) : null;
      if (!label || !section.contains(label) || !/^H[1-6]$/.test(label.tagName)) {
        failures.push(`section ${index + 1} has no visible in-section heading label`);
      } else {
        const bounds = label.getBoundingClientRect();
        if (bounds.width === 0 || bounds.height === 0) {
          failures.push(`section ${index + 1} heading is not visible`);
        }
      }
    }

    for (let index = 1; index < segments.length; index += 1) {
      const previousColor = parseColor(getComputedStyle(segments[index - 1]).backgroundColor);
      const currentColor = parseColor(getComputedStyle(segments[index]).backgroundColor);
      if (!previousColor || !currentColor) continue;
      const difference = Math.max(
        ...previousColor.slice(0, 3).map((channel, index) =>
          Math.abs(channel - currentColor[index]),
        ),
      ) / 255;
      const topBorder = getComputedStyle(segments[index]).borderTopWidth;
      const hasDivider = Number.parseFloat(topBorder) >= 1;
      if (difference < 0.03 && !hasDivider) {
        failures.push(`neighboring segments ${index} and ${index + 1} share a surface without a divider`);
      }
    }

    const cards = [...document.querySelectorAll(selector)];
    for (const [index, card] of cards.entries()) {
      const style = getComputedStyle(card);
      const padding = [
        Number.parseFloat(style.paddingTop),
        Number.parseFloat(style.paddingRight),
        Number.parseFloat(style.paddingBottom),
        Number.parseFloat(style.paddingLeft),
      ];
      if (Math.max(...padding) - Math.min(...padding) > 1) {
        failures.push(`card ${index + 1} has unequal padding ${padding.join("/")}`);
      }
      const segment = card.closest(".segment");
      const inner = card.closest(".segment__inner");
      const cardBounds = card.getBoundingClientRect();
      const contentLeft = cardBounds.left + Number.parseFloat(style.borderLeftWidth) + padding[3];
      const contentRight = cardBounds.right - Number.parseFloat(style.borderRightWidth) - padding[1];
      for (const heading of card.querySelectorAll("h2, h3, h4")) {
        const range = document.createRange();
        range.selectNodeContents(heading);
        if ([...range.getClientRects()].some((rect) =>
          rect.left < contentLeft - 0.5 || rect.right > contentRight + 0.5)) {
          failures.push(`card ${index + 1} heading overflows its padded content: ${heading.textContent.trim()}`);
        }
      }
      if (!segment || !inner) {
        failures.push(`card ${index + 1} is not inside a segment container`);
      } else {
        const innerBounds = inner.getBoundingClientRect();
        if (cardBounds.left < innerBounds.left - 1 || cardBounds.right > innerBounds.right + 1) {
          failures.push(`card ${index + 1} touches or exceeds the segment inner bounds`);
        }
      }
    }

    const textSelector = "h1,h2,h3,h4,h5,h6,p,li,a,span,small,blockquote,code,td,th,button,figcaption";
    let minContrast = Number.POSITIVE_INFINITY;
    for (const segment of segments) {
      for (const element of segment.querySelectorAll(textSelector)) {
        if (!element.textContent.trim()) continue;
        const bounds = element.getBoundingClientRect();
        if (bounds.width === 0 || bounds.height === 0) continue;
        const style = getComputedStyle(element);
        const foreground = parseColor(style.color);
        const ratio = contrast(foreground, composedBackground(element, segment));
        minContrast = Math.min(minContrast, ratio);
        const largeText = Number.parseFloat(style.fontSize) >= 24;
        if (ratio < (largeText ? 3 : 4.5)) {
          const sample = element.textContent.trim().replace(/\s+/g, " ").slice(0, 80);
          failures.push(
            `text contrast ${ratio.toFixed(2)}:1 below ${largeText ? "3" : "4.5"}:1 ` +
            `for ${element.tagName.toLowerCase()} "${sample}" (${style.color})`,
          );
          break;
        }
      }
      if (failures.some((failure) => failure.startsWith("text contrast"))) break;
    }

    const overflow = Math.max(
      document.documentElement.scrollWidth,
      document.body.scrollWidth,
    ) - window.innerWidth;

    if (overflow > 0) {
      failures.push(`horizontal overflow ${overflow}px`);
    }

    return {
      sections: sections.length,
      segments: segments.length,
      backgrounds,
      cards: cards.length,
      minContrast: Number.isFinite(minContrast) ? minContrast : 0,
      overflow: Math.max(overflow, 0),
      failures,
    };
  }, cardSelector);
}

await mkdir(outputDirectory, { recursive: true });
const routes = await getRoutes();
const screenshotNames = routes.map((route) => pageName(new URL(route, baseURL).pathname));
if (new Set(screenshotNames).size !== screenshotNames.length) {
  throw new Error("Sitemap routes produce duplicate screenshot names.");
}
const browser = await chromium.launch({ headless: true });
let checks = 0;
let failures = 0;

try {
  for (const width of widths) {
    for (const mode of modes) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        colorScheme: mode,
        reducedMotion: "reduce",
      });
      await context.addInitScript((theme) => {
        localStorage.setItem("theme", theme);
      }, mode);
      const page = await context.newPage();

      for (const route of routes) {
        const url = new URL(route, baseURL);
        const response = await page.goto(url.toString(), { waitUntil: "domcontentloaded" });
        if (!response?.ok()) {
          throw new Error(`${url.pathname} returned HTTP ${response?.status() ?? "no response"}`);
        }
        await page.evaluate(async () => {
          document.querySelectorAll("img[loading='lazy']").forEach((image) => {
            image.loading = "eager";
          });
          await document.fonts.ready;
          await Promise.all(
            [...document.images].map((image) =>
              image.decode().catch((error) => {
                throw new Error(`Image failed to decode: ${image.currentSrc} (${error.message})`);
              }),
            ),
          );
        });
        await page.waitForTimeout(50);
        const report = await auditPage(page);
        const name = pageName(url.pathname);
        await capturePage(page, name, width, mode);

        checks += 1;
        failures += report.failures.length > 0 ? 1 : 0;
        console.log(formatReport({ ...report, page: name, width, mode }));
      }

      await context.close();
    }
  }
} finally {
  await browser.close();
}

console.log(`Completed ${checks} page/width/theme checks across ${routes.length} routes; ${failures} checks failed.`);
if (failures > 0) {
  process.exitCode = 1;
}
