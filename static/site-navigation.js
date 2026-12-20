(() => {
  const legacyProfileSections = new Set([
    "#overview", "#impact", "#my-path", "#how-i-operate", "#case-studies",
    "#case-studies-follow-up", "#what-changes", "#stack", "#about-me", "#contact",
  ]);
  const redirectLegacyProfileLink = () => {
    if (
      (window.location.pathname === "/" || window.location.pathname === "/home/") &&
      legacyProfileSections.has(window.location.hash)
    ) {
      window.location.replace(`/profile/${window.location.hash}`);
    }
  };
  redirectLegacyProfileLink();
  window.addEventListener("hashchange", redirectLegacyProfileLink);

  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("primary-navigation");
  const siteMapToggle = document.querySelector(".nav-tree-toggle");
  const siteMapPanel = document.getElementById("site-map-panel");
  if (!(toggle instanceof HTMLButtonElement) || !(menu instanceof HTMLElement)) {
    throw new Error("Primary navigation controls are missing.");
  }

  document.documentElement.classList.add("js-enabled");

  const setMenuOpen = (isOpen) => {
    toggle.setAttribute("aria-expanded", String(isOpen));
    menu.classList.toggle("is-open", isOpen);
    if (!isOpen) setSiteMapOpen(false);
  };

  const setSiteMapOpen = (isOpen) => {
    if (!(siteMapToggle instanceof HTMLButtonElement) || !(siteMapPanel instanceof HTMLElement)) return;
    siteMapToggle.setAttribute("aria-expanded", String(isOpen));
    siteMapPanel.hidden = !isOpen;
  };

  if (siteMapToggle instanceof HTMLButtonElement && siteMapPanel instanceof HTMLElement) {
    siteMapPanel.hidden = true;
    siteMapToggle.addEventListener("click", () => {
      const isOpen = siteMapToggle.getAttribute("aria-expanded") !== "true";
      setSiteMapOpen(isOpen);
      if (isOpen && window.matchMedia("(max-width: 1068px)").matches) {
        menu.scrollTop += siteMapToggle.getBoundingClientRect().top - menu.getBoundingClientRect().top - menu.clientTop;
      }
    });
  }

  const themeToggle = document.querySelector(".theme-switcher-toggle");
  const updateThemeToggle = () => {
    if (!(themeToggle instanceof HTMLButtonElement)) return;
    const current =
      document.documentElement.dataset.theme ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    themeToggle.setAttribute("aria-label", `Switch to ${next} theme`);
    themeToggle.setAttribute("title", `Switch to ${next} theme`);
    themeToggle.setAttribute("aria-pressed", String(current === "dark"));
  };
  if (themeToggle instanceof HTMLButtonElement) {
    updateThemeToggle();
    themeToggle.addEventListener("click", () => {
      const current =
        document.documentElement.dataset.theme ||
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = current === "dark" ? "light" : "dark";
      if (typeof window.switchTheme === "function") {
        window.switchTheme(next);
      } else {
        document.documentElement.dataset.theme = next;
      }
      updateThemeToggle();
    });
  }

  toggle.addEventListener("click", () => {
    setMenuOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  menu.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;

    const link = event.target.closest("a");
    if (!link) return;
    setSiteMapOpen(false);
    setMenuOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (siteMapToggle instanceof HTMLButtonElement && siteMapPanel instanceof HTMLElement) {
      if (
        event.target instanceof Node &&
        !siteMapToggle.contains(event.target) &&
        !siteMapPanel.contains(event.target)
      ) {
        setSiteMapOpen(false);
      }
    }
    if (
      menu.classList.contains("is-open") &&
      event.target instanceof Node &&
      !menu.contains(event.target) &&
      !toggle.contains(event.target)
    ) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const siteMapWasOpen = siteMapPanel instanceof HTMLElement && !siteMapPanel.hidden;
    setSiteMapOpen(false);

    if (menu.classList.contains("is-open")) {
      setMenuOpen(false);
      toggle.focus();
    } else if (siteMapWasOpen) {
      siteMapToggle?.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.matchMedia("(min-width: 1069px)").matches) {
      setMenuOpen(false);
    }
  });
})();
