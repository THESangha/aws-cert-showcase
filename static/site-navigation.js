(() => {
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("primary-navigation");
  if (!(toggle instanceof HTMLButtonElement) || !(menu instanceof HTMLElement)) {
    throw new Error("Primary navigation controls are missing.");
  }

  document.documentElement.classList.add("js-enabled");

  const setMenuOpen = (isOpen) => {
    toggle.setAttribute("aria-expanded", String(isOpen));
    menu.classList.toggle("is-open", isOpen);
  };

  toggle.addEventListener("click", () => {
    setMenuOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  menu.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;

    const link = event.target.closest("a");
    if (!link) return;

    const siteMap = link.closest(".nav-tree");
    if (siteMap instanceof HTMLDetailsElement) siteMap.open = false;
    setMenuOpen(false);
  });

  document.addEventListener("click", (event) => {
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

    const openDetails = Array.from(document.querySelectorAll("#site-nav details[open]"));
    openDetails.forEach((detail) => { detail.open = false; });

    if (menu.classList.contains("is-open")) {
      setMenuOpen(false);
      toggle.focus();
    } else if (openDetails.length > 0) {
      openDetails[0].querySelector("summary").focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.matchMedia("(min-width: 981px)").matches) {
      setMenuOpen(false);
    }
  });
})();
