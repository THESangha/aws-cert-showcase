(() => {
  const radius = document.querySelector("#card-radius");
  const radiusValue = document.querySelector("#card-radius-value");
  const liveCard = document.querySelector(".live-card");
  if (radius instanceof HTMLInputElement && radiusValue && liveCard instanceof HTMLElement) {
    const updateRadius = () => {
      const value = `${radius.value}px`;
      radiusValue.textContent = value;
      liveCard.style.borderRadius = value;
    };
    radius.addEventListener("input", updateRadius);
    updateRadius();
  }

  const motionButton = document.querySelector("[data-motion-button]");
  const motionTarget = document.querySelector("[data-motion-target]");
  if (motionButton instanceof HTMLButtonElement && motionTarget instanceof HTMLElement) {
    motionButton.addEventListener("click", () => {
      motionTarget.classList.remove("is-moving");
      void motionTarget.offsetWidth;
      motionTarget.classList.add("is-moving");
    });
  }

  const hue = document.querySelector("#hue-slider");
  const hueValue = document.querySelector("#hue-value");
  const preview = document.querySelector(".palette-preview");
  if (hue instanceof HTMLInputElement && hueValue && preview instanceof HTMLElement) {
    const updatePalette = () => {
      const degrees = Number(hue.value);
      hueValue.textContent = `${degrees}°`;
      preview.style.setProperty("--palette-primary", `hsl(${degrees} 35% 38%)`);
      preview.style.setProperty("--palette-accent", `hsl(${(degrees + 35) % 360} 55% 72%)`);
      const primary = document.querySelector("#primary-swatch");
      const accent = document.querySelector("#accent-swatch");
      if (primary) primary.textContent = `hsl(${degrees} 35% 38%)`;
      if (accent) accent.textContent = `hsl(${(degrees + 35) % 360} 55% 72%)`;
    };
    hue.addEventListener("input", updatePalette);
    updatePalette();
  }
})();
