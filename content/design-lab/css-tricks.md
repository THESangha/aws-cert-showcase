+++
title = "CSS Tricks"
description = "Small, reusable CSS patterns for cards, shadows, grids, hover states, and typography."
+++

## Concentric radius

<pre><code>.card {
  border-radius: 20px;
  padding: 16px;
}
.card img {
  border-radius: max(8px, calc(20px - 16px));
}</code></pre>

## Three state colors

<pre><code>.control {
  background: var(--bg);
  border: 1px solid var(--rule);
}
.control:hover { background: var(--surface); }
.control:active { background: var(--selected); }</code></pre>

## Balanced card grid

<pre><code>.cards {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(min(25rem, 100%), 1fr));
  gap: 1rem;
}</code></pre>
