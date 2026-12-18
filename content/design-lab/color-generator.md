+++
title = "Color Generator"
description = "Generate a small neutral or hue-based interface palette."
+++

<div class="color-generator">
  <label for="hue-slider">Hue: <output id="hue-value">220°</output></label>
  <input id="hue-slider" type="range" min="0" max="360" value="220">
  <div class="palette-preview">
    <div><span>Primary</span><strong id="primary-swatch">#4c6887</strong></div>
    <div><span>Surface</span><strong id="surface-swatch">#f5f5f7</strong></div>
    <div><span>Text</span><strong id="text-swatch">#1d1d1f</strong></div>
    <div><span>Accent</span><strong id="accent-swatch">#8fc2ff</strong></div>
  </div>
</div>

Use no more than four role colors until a real interface state requires another semantic role.
