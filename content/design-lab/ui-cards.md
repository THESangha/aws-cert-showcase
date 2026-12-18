+++
title = "UI Cards"
description = "A practical card anatomy for hierarchy, radius, padding, and interaction."
+++

## Start with the decision

A card should organize a single decision or object. If the layout still needs a box to make its parts coherent, improve the spacing and hierarchy first.

<div class="design-lab-grid">
  <article class="live-card">
    <p class="design-lab-kicker">Most interactive element</p>
    <h2>Implementation Review</h2>
    <p>Confirm scope, owner, risk, and the next decision.</p>
    <button type="button" class="button primary">Review now</button>
  </article>
  <div class="design-lab-controls">
    <label for="card-radius">Outer radius: <output id="card-radius-value">12px</output></label>
    <input id="card-radius" type="range" min="0" max="32" value="12">
  </div>
</div>

## Card rules

1. Give the card one clear purpose.
2. Emphasize the element that carries the main decision.
3. Keep padding and radius related.
4. Use a strong title, short description, and one next step.
5. Use rows for comparisons and cards for choices.
6. Protect real-content edge cases: missing images, short text, long text, and unknown status.

<pre><code>.card {
  --card-inset: 1rem;
  --card-radius: 1.5rem;
  padding: var(--card-inset);
  border-radius: var(--card-radius);
}
.card__media {
  border-radius: max(0px, calc(var(--card-radius) - var(--card-inset)));
}</code></pre>
