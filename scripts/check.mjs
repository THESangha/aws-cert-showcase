import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const baseURL = new URL(process.env.SITE_URL ?? "http://127.0.0.1:1111");
const routes = [
  { name: "home", path: "/" },
  { name: "profile", path: "/profile/" },
  { name: "articles", path: "/articles/" },
  { name: "article", path: "/learning/networking/01-layers/" },
  { name: "learning", path: "/learning/" },
  { name: "cards", path: "/learning/networking/" },
  { name: "reading", path: "/reading/" },
];
const widths = [390, 768, 1024, 1440];
const modes = ["light", "dark"];
const outputDirectory = join(process.cwd(), "screenshots");
const captureScreenshots = process.env.CAPTURE_SCREENSHOTS !== "0";

function expectedTypeScale(width) {
  if (width <= 720) {
    return {
      h1: [32, 36],
      h2: [24, 28],
      h3: [21, 24],
      h4: [21, 24],
    };
  }
  if (width <= 1200) {
    return {
      h1: [40, 44],
      h2: [28, 32],
      h3: [24, 28],
      h4: [21, 24],
    };
  }
  return {
    h1: [48, 52],
    h2: [32, 36],
    h3: [28, 32],
    h4: [24, 28],
  };
}

function emit(page, width, mode, check, element, expected, actual, pass) {
  const status = pass ? "PASS" : "FAIL";
  console.log(`${page} | ${width} | ${mode} | ${status} | ${check} | ${element} | ${expected} | ${actual}`);
  return pass;
}

async function audit(page, width) {
  return page.evaluate(({ viewportWidth, typeScale }) => {
    const cardSelector = ".bento-card,.learning-card,.learning-path-feature,.platform-card,.hub-card,.resource-card,.article-card,.learning-callout,.case-study,.metric-grid > article,.three-column > article";
    const failures = [];
    const details = [];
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
    const isMultipleOfFour = (value) => {
      const number = Number.parseFloat(value);
      return !Number.isFinite(number) || Math.abs(number / 4 - Math.round(number / 4)) < 0.01;
    };
    const boxEdges = (element) => {
      const style = getComputedStyle(element);
      const bounds = element.getBoundingClientRect();
      return [
        bounds.left + Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.paddingLeft),
        bounds.right - Number.parseFloat(style.borderRightWidth) - Number.parseFloat(style.paddingRight),
      ];
    };
    const gridEdges = (container) => {
      const style = getComputedStyle(container);
      const bounds = container.getBoundingClientRect();
      const columns = style.gridTemplateColumns.split(/\s+/).map(Number.parseFloat);
      if (style.display !== "grid" || columns.length < 2 || columns.some((value) => !Number.isFinite(value))) {
        return boxEdges(container);
      }
      const edges = [boxEdges(container)[0]];
      let cursor = edges[0];
      const gap = Number.parseFloat(style.columnGap) || 0;
      for (const column of columns) {
        edges.push(cursor);
        cursor += column;
        edges.push(cursor);
        cursor += gap;
      }
      return edges;
    };
    const alignmentOwner = (element) => {
      if (element.matches("section.segment")) {
        return element.querySelector(".segment__inner");
      }
      if (element.tagName === "IMG" && element.closest("figure")) {
        return element.closest("figure");
      }
      const card = element.closest(cardSelector);
      if (card && card !== element) return card;
      return element.closest("header,.home-stack,.hero-copy-block,.about-copy-block,.editorial-content,.editorial-header,.learning-content,.reading-note,.prose,.footer-brand,.footer-newsletter,.footer-link-group,.hero-actions,.platform-card-grid,.learning-grid,.article-list,.hub-grid,.resource-grid,.metric-grid,.three-column,.path-timeline,.timeline-stage,.timeline-substages,.hero-grid,.about-grid,.segment__inner,.footer-feature,.footer-nav,.footer-inner,.footer-bottom,.site-nav-inner");
    };
    const elementEdgesAlign = (element, owner) => {
      if (element.matches("section.segment")) {
        const bounds = element.getBoundingClientRect();
        return Math.abs(bounds.left) <= 0.5 &&
          Math.abs(bounds.right - window.innerWidth) <= 0.5;
      }
      if (!owner) return false;
      const edges = gridEdges(owner);
      const bounds = element.getBoundingClientRect();
      const nearest = (value) => Math.min(...edges.map((edge) => Math.abs(edge - value)));
      return nearest(bounds.left) <= 0.5 && nearest(bounds.right) <= 0.5;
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

    const segments = [...document.querySelectorAll("section")];
    const unwrapped = segments.filter((segment) => !segment.classList.contains("segment"));
    details.push({ kind: "segments", count: segments.length, bad: unwrapped.length });
    if (unwrapped.length) failures.push(`Found ${unwrapped.length} sections without .segment`);
    const headings = [...document.querySelectorAll("#main-content h1,#main-content h2,#main-content h3,#main-content h4,#main-content h5,#main-content h6")];
    const h1Count = headings.filter((heading) => heading.tagName === "H1").length;
    let headingStructurePass = h1Count === 1;
    if (!headingStructurePass) failures.push(`Expected one h1, found ${h1Count}`);
    let previousHeadingLevel = 0;
    for (const heading of headings) {
      const level = Number.parseInt(heading.tagName.slice(1), 10);
      if (previousHeadingLevel && level > previousHeadingLevel + 1) {
        headingStructurePass = false;
        failures.push(`Skipped heading level h${previousHeadingLevel} to h${level}`);
      }
      previousHeadingLevel = level;
    }
    for (const [index, segment] of segments.entries()) {
      const label = segment.getAttribute("aria-labelledby");
      const heading = label ? document.getElementById(label) : null;
      if (!heading || !segment.contains(heading) || !/^H[1-6]$/.test(heading.tagName)) {
        failures.push(`Section ${index + 1} has no associated heading`);
      }
    }
    const topHeadings = document.querySelectorAll(
      '#main-content .segment__inner > :is(h1,h2,h3,h4):first-child,' +
      '#main-content .segment__inner > :is(svg[aria-hidden="true"],p:has(> svg[aria-hidden="true"])) + :is(h1,h2,h3,h4),' +
      '#main-content .segment__inner > header > :is(h1,h2,h3,h4):first-child',
    );
    for (const heading of topHeadings) {
      if (getComputedStyle(heading).marginTop !== "0px") {
        failures.push(`section heading has extra top margin: ${heading.textContent.trim()}`);
      }
    }

    for (const heading of document.querySelectorAll("#main-content h1,#main-content h2,#main-content h3,#main-content h4")) {
      const style = getComputedStyle(heading);
      const tag = heading.tagName.toLowerCase();
      const expected = heading.closest(".home-journey") && tag === "h2"
        ? typeScale.h1
        : heading.closest(".home-journey") && tag === "h3"
          ? [17, 24]
          : typeScale[tag];
      const actual = [Number.parseFloat(style.fontSize), Number.parseFloat(style.lineHeight)];
      const weight = Number.parseInt(style.fontWeight, 10);
      if (actual[0] !== expected[0] || actual[1] !== expected[1] || weight > 600) {
        failures.push(`${heading.tagName.toLowerCase()} scale expected ${expected.join("/")}, got ${actual.join("/")} weight ${weight}`);
      }
      details.push({ kind: "type", tag: heading.tagName.toLowerCase(), expected, actual, weight });
    }

    const homeSections = document.querySelectorAll(".home-journey");
    for (const section of homeSections) {
      for (const element of section.querySelectorAll("h1,h2,h3,p,a")) {
        const size = Number.parseFloat(getComputedStyle(element).fontSize);
        if (size !== 17 && size !== typeScale.h1[0]) {
          failures.push(`home uses an unexpected text size: ${size}px on ${element.tagName.toLowerCase()}`);
        }
      }
    }
    if (homeSections.length) {
      const intro = document.querySelector(".home-intro");
      const copy = intro.querySelector(".hero-copy-block").getBoundingClientRect();
      const portrait = intro.querySelector(".home-portrait");
      const image = portrait.querySelector("img");
      const imageBounds = portrait.getBoundingClientRect();
      if (!image.complete || !image.naturalWidth) failures.push("home portrait did not load");
      if (viewportWidth <= 720 ? imageBounds.top < copy.bottom : imageBounds.left < copy.right) {
        failures.push("home portrait is not beside desktop copy or below mobile copy");
      }
      const explore = document.querySelector("#explore");
      if (Math.abs(explore.querySelector("header").getBoundingClientRect().left -
          explore.querySelector(".home-paths").getBoundingClientRect().left) > 0.5) {
        failures.push("home introduction to paths is not aligned with the paths");
      }
    }
    const readingNote = document.querySelector(".reading-hub > .reading-note");
    if (readingNote) {
      const previousFont = readingNote.style.getPropertyValue("font-family");
      const previousPriority = readingNote.style.getPropertyPriority("font-family");
      readingNote.style.setProperty("font-family", "Arial, sans-serif", "important");
      const noteStyle = getComputedStyle(readingNote);
      const expectedWidth = Math.min(
        Number.parseFloat(noteStyle.getPropertyValue("--container-read")),
        viewportWidth - 2 * Number.parseFloat(noteStyle.getPropertyValue("--container-gutter")),
      );
      if (Math.abs(readingNote.getBoundingClientRect().width - expectedWidth) > 0.5) {
        failures.push("reading note width changes with fallback font metrics");
      }
      const expectedPadding = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.5;
      if (Number.parseFloat(noteStyle.paddingBottom) < expectedPadding) {
        failures.push("reading note is missing bottom spacing");
      }
      const jump = document.querySelector(".reading-hub > .resource-jump");
      if (jump && Number.parseFloat(getComputedStyle(jump).paddingBottom) < expectedPadding) {
        failures.push("reading section navigation is missing bottom spacing");
      }
      for (const link of document.querySelectorAll(".reading-hub > .resource-jump a")) {
        if (link.getBoundingClientRect().height < 44) {
          failures.push(`reading section link is shorter than 44px: ${link.textContent.trim()}`);
        }
      }
      if (previousFont) readingNote.style.setProperty("font-family", previousFont, previousPriority);
      else readingNote.style.removeProperty("font-family");
    }

    for (const code of document.querySelectorAll("#main-content code, #main-content pre code span")) {
      if (code.getClientRects().length && getComputedStyle(code).fontSize !== "14px") {
        failures.push(`code text does not use the 14px type token: ${code.textContent.trim().slice(0, 40)}`);
      }
    }

    const profileHero = document.querySelector(".profile-hero");
    if (profileHero) {
      for (const element of profileHero.querySelectorAll(".hero-copy-block > p, .hero-tagline strong, .hero-tagline span")) {
        const style = getComputedStyle(element);
        if (style.fontSize !== "17px" || style.lineHeight !== "24px") {
          failures.push(`profile hero text does not use 17px/24px: ${element.className || element.tagName}`);
        }
      }
      for (const selector of ["h1", ".location", ".hero-tagline", ".hero-copy"]) {
        if (getComputedStyle(profileHero.querySelector(selector)).textTransform !== "none") {
          failures.push(`profile hero ${selector} does not retain its authored case`);
        }
      }
      const roleStyle = getComputedStyle(profileHero.querySelector(".hero-role"));
      const quoteStyle = getComputedStyle(profileHero.querySelector(".hero-tagline strong"));
      const copyStyle = getComputedStyle(profileHero.querySelector(".hero-copy"));
      if (roleStyle.textTransform !== "uppercase" ||
          Number(roleStyle.fontWeight) <= Number(copyStyle.fontWeight) ||
          Number(quoteStyle.fontWeight) <= Number(copyStyle.fontWeight)) {
        failures.push("profile hero role and quote do not provide the intended case and weight hierarchy");
      }
      const copyBounds = profileHero.querySelector(".hero-copy-block").getBoundingClientRect();
      const portraitBounds = profileHero.querySelector(".profile-hero-portrait").getBoundingClientRect();
      if (viewportWidth <= 720 ? portraitBounds.top < copyBounds.bottom : portraitBounds.left < copyBounds.right) {
        failures.push("profile portrait is not placed beside desktop copy or below mobile copy");
      }
    }

    const articlesHeader = document.querySelector("#articles-intro header");
    if (articlesHeader) {
      const title = articlesHeader.querySelector("h1").getBoundingClientRect();
      const description = articlesHeader.querySelector("h1 + p").getBoundingClientRect();
      const actions = articlesHeader.querySelector(".hero-actions").getBoundingClientRect();
      if (Math.abs(description.top - title.bottom - 12) > 0.5 ||
          Math.abs(actions.top - description.bottom - 24) > 0.5) {
        failures.push("articles intro needs 12px after the title and 24px before the actions");
      }
    }

    const alignmentSelector = "#main-content h1,#main-content h2,#main-content h3,#main-content h4,#main-content p,#main-content img,#main-content .bento-card,#main-content .learning-card,#main-content .learning-path-feature,#main-content .platform-card,#main-content .hub-card,#main-content .resource-card,#main-content .article-card,#main-content .case-study,#main-content button,#main-content .button,#main-content section.segment,#site-footer h1,#site-footer h2,#site-footer h3,#site-footer h4,#site-footer p,#site-footer img,#site-footer button,#site-footer .button";
    for (const [index, element] of [...document.querySelectorAll(alignmentSelector)].entries()) {
      if (element.closest("[hidden]") || element.getClientRects().length === 0) continue;
      const owner = alignmentOwner(element);
      const pass = elementEdgesAlign(element, owner);
      const bounds = element.getBoundingClientRect();
      const actual = `x=${bounds.x.toFixed(2)},y=${bounds.y.toFixed(2)},w=${bounds.width.toFixed(2)},h=${bounds.height.toFixed(2)}`;
      details.push({ kind: "alignment", element: element.tagName.toLowerCase(), pass, actual });
      if (!pass) failures.push(`alignment offender ${index + 1}: ${element.tagName.toLowerCase()} ${actual}`);
    }

    const spacingElements = [...document.querySelectorAll("body *")];
    let spacingOffenders = 0;
    for (const element of spacingElements) {
      if (element.closest("[hidden]")) continue;
      const style = getComputedStyle(element);
      const properties = [
        "marginTop", "marginRight", "marginBottom", "marginLeft",
        "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
        "rowGap", "columnGap",
      ];
      for (const property of properties) {
        const value = style[property];
        // The appearance control uses an auto margin as a flex spacer, not fixed spacing.
        if (property === "marginLeft" && element.matches("#site-nav .theme-switcher")) continue;
        if (value === "normal" || value === "auto" || !value.endsWith("px") || isMultipleOfFour(value)) continue;
        spacingOffenders += 1;
        if (spacingOffenders <= 30) {
          failures.push(`spacing offender ${element.tagName.toLowerCase()}.${element.className?.toString().split(" ")[0] ?? ""} ${property}=${value}`);
        }
      }
    }
    details.push({ kind: "spacing", offenders: spacingOffenders });

    const fractional = [];
    const geometryTargets = document.querySelectorAll(`${alignmentSelector},#main-content .segment__inner`);
    for (const element of geometryTargets) {
      if (element.closest("[hidden]") || element.getClientRects().length === 0) continue;
      const bounds = element.getBoundingClientRect();
      if ([bounds.x, bounds.y, bounds.width, bounds.height].some((value) => Math.abs(value - Math.round(value)) > 0.01)) {
        fractional.push(`${element.tagName.toLowerCase()} x=${bounds.x.toFixed(2)} y=${bounds.y.toFixed(2)} w=${bounds.width.toFixed(2)}`);
      }
    }
    if (fractional.length) failures.push(`fractional geometry: ${fractional.slice(0, 30).join("; ")}`);
    if (Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > window.innerWidth) {
      failures.push(`horizontal overflow ${Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth}px`);
    }

    const cards = [...document.querySelectorAll(cardSelector)];
    for (const [index, card] of cards.entries()) {
      const style = getComputedStyle(card);
      const padding = [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(Number.parseFloat);
      if (Math.max(...padding) - Math.min(...padding) > 0.5) {
        failures.push(`card ${index + 1} padding differs: ${padding.join("/")}`);
      }
      const firstChild = card.firstElementChild;
      if (firstChild && getComputedStyle(firstChild).marginTop !== "0px") {
        failures.push(`card ${index + 1} first element has top margin: ${getComputedStyle(firstChild).marginTop}`);
      }
      const cta = card.querySelector(".learning-card-link,.platform-card-link,.article-card-link,a:last-child");
      const description = cta?.previousElementSibling;
      if (description?.matches("p,.article-card-hook")) {
        const ctaStyle = getComputedStyle(cta);
        const gap = cta.getBoundingClientRect().top +
          Number.parseFloat(ctaStyle.paddingTop) -
          description.getBoundingClientRect().bottom;
        if (gap > 24.5) failures.push(`card ${index + 1} CTA gap is ${gap.toFixed(2)}px`);
      }
    }
    details.push({ kind: "cards", count: cards.length });

    const spacingPairs = [
      [".hero-copy-block > .hero-copy + .hero-actions", "--space-5"],
      [".segment .eyebrow + h1", "--space-3"],
      [".learning-content > p + .learning-path-feature", "--space-5"],
      [".learning-path-feature + .learning-grid", "--grid-gutter"],
      [".learning-content > p + .learning-grid", "--section-heading-gap"],
      [".resource-section .segment__inner > p + .resource-grid", "--section-heading-gap"],
    ];
    for (const [selector, token] of spacingPairs) {
      for (const element of document.querySelectorAll(selector)) {
        const previous = element.previousElementSibling;
        const gap = element.getBoundingClientRect().top - previous.getBoundingClientRect().bottom;
        const expected = Number.parseFloat(getComputedStyle(element).getPropertyValue(token));
        if (gap < expected - 0.5) {
          failures.push(`${selector} gap ${gap.toFixed(2)}px is below ${token} (${expected}px)`);
        }
      }
    }

    for (const card of document.querySelectorAll(".learning-card")) {
      const bounds = card.getBoundingClientRect();
      const style = getComputedStyle(card);
      const left = bounds.left + Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.paddingLeft);
      const right = bounds.right - Number.parseFloat(style.borderRightWidth) - Number.parseFloat(style.paddingRight);
      for (const heading of card.querySelectorAll("h2, h3")) {
        const range = document.createRange();
        range.selectNodeContents(heading);
        for (const rect of range.getClientRects()) {
          if (rect.left < left - 0.5 || rect.right > right + 0.5) {
            failures.push(`learning card heading extends beyond padded content: ${heading.textContent.trim()}`);
            break;
          }
        }
      }
    }

    const footer = document.querySelector("#site-footer");
    const footerFeature = footer.querySelector(".footer-feature").getBoundingClientRect();
    const footerBrand = footer.querySelector(".footer-brand").getBoundingClientRect();
    const footerNewsletter = footer.querySelector(".footer-newsletter").getBoundingClientRect();
    const footerBottom = footer.querySelector(".footer-bottom").getBoundingClientRect();
    const footerNote = footer.querySelector(".footer-note");
    const footerContacts = footer.querySelector(".footer-social-links");
    const noteGap = footerContacts.getBoundingClientRect().top - footerNote.getBoundingClientRect().bottom;
    const expectedNoteGap = Number.parseFloat(getComputedStyle(footerNote).getPropertyValue("--space-5"));
    if (noteGap < expectedNoteGap - 0.5) {
      failures.push(`footer tagline to contact divider gap ${noteGap}px is below ${expectedNoteGap}px`);
    }
    if (viewportWidth <= 720) {
      const privacyNote = footer.querySelector(".footer-newsletter-note");
      const privacyText = document.createRange();
      privacyText.selectNodeContents(privacyNote);
      const textBounds = privacyText.getBoundingClientRect();
      const topSpace = textBounds.top - privacyNote.getBoundingClientRect().top;
      const bottomSpace = footer.querySelector(".footer-link-group").getBoundingClientRect().top - textBounds.bottom;
      if (Math.abs(topSpace - bottomSpace) > 2) {
        failures.push(`newsletter privacy text is not balanced between dividers: ${topSpace}px/${bottomSpace}px`);
      }
    }
    const backToTopLink = footer.querySelector(".footer-bottom > :last-child");
    const backToTop = backToTopLink.getBoundingClientRect();
    const copyright = footer.querySelector(".footer-bottom p");
    if (viewportWidth > 720) {
      if (Math.abs(footerBrand.left - footerFeature.left) > 0.5 ||
          Math.abs(footerNewsletter.right - footerFeature.right) > 0.5 ||
          Math.abs(footerBrand.top - footerNewsletter.top) > 0.5) {
        failures.push("footer feature columns do not fill the shared grid");
      }
    }
    if (Math.abs(backToTop.right - footerBottom.right) > 0.5) {
      failures.push("footer back-to-top link is not aligned with the right grid edge");
    }
    if (getComputedStyle(copyright).fontSize !== getComputedStyle(backToTopLink).fontSize) {
      failures.push("footer copyright and back-to-top link font sizes differ");
    }
    const copyrightText = document.createRange();
    copyrightText.selectNodeContents(copyright);
    const backToTopText = document.createRange();
    backToTopText.selectNodeContents(backToTopLink.firstChild);
    const copyrightTextBounds = copyrightText.getBoundingClientRect();
    const backToTopTextBounds = backToTopText.getBoundingClientRect();
    if (Math.abs(
      copyrightTextBounds.top + copyrightTextBounds.height / 2 -
      backToTopTextBounds.top - backToTopTextBounds.height / 2,
    ) > 1 || copyright.getBoundingClientRect().right > backToTop.left + 0.5) {
      failures.push("footer copyright and back-to-top link are not aligned on the same row");
    }
    const footerGroups = [...footer.querySelectorAll(".footer-link-group")];
    for (const [groupIndex, group] of footerGroups.entries()) {
      const heading = group.querySelector("h2");
      const links = [...group.querySelectorAll("a")];
      const headingText = document.createRange();
      headingText.selectNodeContents(heading);
      const firstLinkText = document.createRange();
      firstLinkText.selectNodeContents(links[0]);
      const headingBounds = headingText.getBoundingClientRect();
      const firstLinkBounds = firstLinkText.getBoundingClientRect();
      const bounds = group.getBoundingClientRect();
      const firstGroup = footerGroups[0].getBoundingClientRect();
      const previousGroup = groupIndex > 0 ? footerGroups[groupIndex - 1].getBoundingClientRect() : null;
      const firstGroupLink = footerGroups[0].querySelector("a").getBoundingClientRect();
      if (Math.abs(bounds.top - firstGroup.top) > 0.5 ||
          (previousGroup && previousGroup.right > bounds.left + 0.5) ||
          Math.abs(links[0].getBoundingClientRect().top - firstGroupLink.top) > 0.5 ||
          Math.abs(headingBounds.left - firstLinkBounds.left) > 0.5 ||
          headingBounds.bottom > firstLinkBounds.top) {
        failures.push(`footer group is not aligned in a separate column: ${heading.textContent.trim()}`);
      }
      for (const link of links) {
        if (Math.abs(link.getBoundingClientRect().left - links[0].getBoundingClientRect().left) > 0.5) {
          failures.push(`footer group links have different left edges: ${heading.textContent.trim()}`);
        }
      }
    }
    for (const link of footer.querySelectorAll("a")) {
      const bounds = link.getBoundingClientRect();
      if (bounds.width < 44 || bounds.height < 44) {
        failures.push(`footer link touch target below 44px: ${link.textContent.trim()}`);
      }
    }
    const footerBackground = parseColor(getComputedStyle(footer).backgroundColor);
    for (const element of footer.querySelectorAll("p, h2, a")) {
      if (!element.getClientRects().length) continue;
      const ratio = contrast(parseColor(getComputedStyle(element).color), footerBackground);
      if (ratio < 4.5) failures.push(`footer contrast ${ratio.toFixed(2)}:1: ${element.textContent.trim()}`);
    }

    const textSelector = "h1,h2,h3,h4,h5,h6,p,li,a,span,small,blockquote,code,td,th,button,figcaption";
    let minContrast = Number.POSITIVE_INFINITY;
    for (const segment of document.querySelectorAll(".segment")) {
      for (const element of segment.querySelectorAll(textSelector)) {
        if (!element.textContent.trim() || element.getClientRects().length === 0) continue;
        const style = getComputedStyle(element);
        const foreground = parseColor(style.color);
        const ratio = contrast(foreground, composedBackground(element, segment));
        minContrast = Math.min(minContrast, ratio);
        const large = Number.parseFloat(style.fontSize) >= 24;
        if (ratio < (large ? 3 : 4.5)) {
          failures.push(`contrast ${ratio.toFixed(2)}:1 for ${element.tagName.toLowerCase()}`);
        }
      }
    }
    details.push({ kind: "contrast", minimum: Number.isFinite(minContrast) ? minContrast : 0 });

    return {
      failures,
      details,
      segments: segments.length,
      cards: cards.length,
      h1Count,
      headingStructurePass,
      spacingOffenders,
      fractional: fractional.length,
      minContrast: Number.isFinite(minContrast) ? minContrast : 0,
      viewportWidth,
    };
  }, { viewportWidth: width, typeScale: expectedTypeScale(width) });
}

if (captureScreenshots) await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ headless: true });
let checks = 0;
let failures = 0;

try {
  for (const route of routes) {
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
        const url = new URL(route.path, baseURL);
        const response = await page.goto(url.toString(), { waitUntil: "domcontentloaded" });
        if (!response?.ok()) throw new Error(`${url.pathname} returned HTTP ${response?.status() ?? "no response"}`);
        await page.evaluate(async () => {
          document.querySelectorAll("img[loading='lazy']").forEach((image) => {
            image.loading = "eager";
          });
          await document.fonts.ready;
          await Promise.all([...document.images].map((image) => image.decode()));
        });

        const report = await audit(page, width);
        const required = [
          ["segments", report.segments > 0, "one or more", `${report.segments}`],
          ["heading structure", report.headingStructurePass, "one h1; no skipped levels", `${report.h1Count} h1`],
          ["spacing", report.spacingOffenders === 0, "all spacing multiples of 4px", `${report.spacingOffenders} offenders`],
          ["fractional geometry", report.fractional === 0, "integer pixels", `${report.fractional} offenders`],
          ["card padding", !report.failures.some((failure) => failure.includes("padding differs")), "equal 4-side padding", "see details"],
          ["contrast", report.minContrast >= 4.5, ">=4.5:1 minimum", `${report.minContrast.toFixed(2)}:1`],
          ["overflow", !report.failures.some((failure) => failure.includes("horizontal overflow")), "0px", "see details"],
        ];
        let routeFailed = report.failures.length > 0;
        for (const [name, pass, expected, actual] of required) {
          if (!emit(route.name, width, mode, name, "page", expected, actual, pass)) routeFailed = true;
        }
        for (const failure of report.failures) {
          emit(route.name, width, mode, "detail", "element", "no violation", failure, false);
        }

        const baseName = `${route.name}-${width}-${mode}`;
        if (captureScreenshots) {
          await page.screenshot({
            path: join(outputDirectory, `${baseName}.png`),
            fullPage: true,
            animations: "disabled",
          });
        }

        url.searchParams.set("grid", "1");
        const gridResponse = await page.goto(url.toString(), { waitUntil: "domcontentloaded" });
        if (!gridResponse?.ok()) throw new Error(`${url.pathname}?grid=1 returned HTTP ${gridResponse?.status() ?? "no response"}`);
        const overlayVisible = await page.locator("#dev-grid-overlay").evaluate((element) => {
          return getComputedStyle(element).display !== "none" &&
            document.documentElement.classList.contains("dev-grid-on");
        }).catch(() => false);
        if (!emit(route.name, width, mode, "dev overlay", "grid", "visible on localhost with ?grid=1", String(overlayVisible), overlayVisible)) {
          routeFailed = true;
        }
        if (captureScreenshots) {
          await page.screenshot({
            path: join(outputDirectory, `${baseName}-grid.png`),
            fullPage: true,
            animations: "disabled",
          });
        }

        checks += 1;
        failures += routeFailed ? 1 : 0;
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}

console.log(`Completed ${checks} page/width/theme checks across ${routes.length} routes; ${failures} checks failed.`);
if (failures > 0) process.exitCode = 1;
