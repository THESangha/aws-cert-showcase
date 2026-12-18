+++
title = "Motion Design"
description = "A restrained motion system for useful interface transitions."
+++

Motion should explain a state change, direct attention, or preserve spatial context. It should not decorate an otherwise static interface.

<div class="motion-demo">
  <button type="button" class="button primary" data-motion-button>Run transition</button>
  <div class="motion-target" data-motion-target>
    <span>State change</span>
  </div>
</div>

## Core principles

- Translate: move to a related position.
- Scale: show emphasis or expansion.
- Fade: show or hide a state without drawing extra attention.
- Use one timing curve consistently.
- Keep utility interaction below 250 ms.
- Honor reduced-motion preferences.

<pre><code>.control {
  transition:
    background-color 150ms ease,
    transform 150ms ease;
}
.control:active {
  transform: scale(.97);
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none; animation: none; }
}</code></pre>
