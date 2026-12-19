(() => {
  if (!["localhost", "127.0.0.1"].includes(window.location.hostname)) return;

  const overlay = document.createElement("div");
  overlay.id = "dev-grid-overlay";
  overlay.setAttribute("aria-hidden", "true");

  const columns = document.createElement("div");
  columns.className = "dev-grid-overlay__columns";
  for (let index = 0; index < 12; index += 1) {
    columns.append(document.createElement("span"));
  }
  overlay.append(columns);
  document.body.append(overlay);

  const setVisible = (visible) => {
    document.documentElement.classList.toggle("dev-grid-on", visible);
  };
  setVisible(new URLSearchParams(window.location.search).get("grid") === "1");

  document.addEventListener("keydown", (event) => {
    if (
      event.key.toLowerCase() !== "g" ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement ||
      event.target?.isContentEditable
    ) {
      return;
    }
    setVisible(!document.documentElement.classList.contains("dev-grid-on"));
  });
})();
