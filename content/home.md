+++
title = "Home"
description = "Field notes, free technical fundamentals, and practical ideas for technology, customer work, and thoughtful growth."
template = "home.html"
+++

{% segment(section_id="home", heading_id="hero-title", segment_class="layout-showcase executive-hero home-hero") %}
  <div class="hero-copy-block">
    <p class="eyebrow">Field Notes · Technical Resources · Ideas</p>
    <h1 class="hero-title" id="hero-title">Practical knowledge for complex work.</h1>
    <p class="hero-copy">Explore field notes, free technical fundamentals, and ideas for technology, customer work, and thoughtful growth.</p>
    <div class="hero-actions">
      <a class="button primary" href="#explore">Explore the site</a>
      <a class="button secondary" href="/profile/">Meet Sangharsh</a>
    </div>
  </div>
{% end %}

{% segment(section_id="explore", heading_id="explore-title", segment_class="layout-showcase platform-grid") %}
  <header>
    <p class="eyebrow">Explore</p>
    <h2 id="explore-title">Practical systems for technical and customer work.</h2>
    <p>Start with free Network Fundamentals, then explore field notes, practical resources, and ideas grounded in real work.</p>
  </header>
  <div class="platform-card-grid">
    <a class="platform-card" href="/learning/networking/">
      <span class="platform-card-index">01</span>
      <h3>Free Network Fundamentals</h3>
      <p>Vendor-neutral lessons for supporting systems and troubleshooting common connectivity problems.</p>
      <span class="platform-card-link">Explore fundamentals <span class="ui-icon" aria-hidden="true"></span></span>
    </a>
    <a class="platform-card" href="/articles/">
      <span class="platform-card-index">02</span>
      <h3>Field Notes</h3>
      <p>Practical lessons from implementation, support, troubleshooting, leadership, and career growth.</p>
      <span class="platform-card-link">Read articles <span class="ui-icon" aria-hidden="true"></span></span>
    </a>
    <a class="platform-card" href="/learning/itsm/">
      <span class="platform-card-index">03</span>
      <h3>ITSM &amp; Incidents</h3>
      <p>Build predictable requests, incident response, change, knowledge, and continual improvement.</p>
      <span class="platform-card-link">Explore the topic <span class="ui-icon" aria-hidden="true"></span></span>
    </a>
    <a class="platform-card" href="/learning/iso-27001/">
      <span class="platform-card-index">04</span>
      <h3>Information Security</h3>
      <p>Understand risk, controls, evidence, audit, and ISO/IEC 27001 certification readiness.</p>
      <span class="platform-card-link">Explore the topic <span class="ui-icon" aria-hidden="true"></span></span>
    </a>
    <a class="platform-card" href="/learning/">
      <span class="platform-card-index">05</span>
      <h3>Cloud &amp; Tech</h3>
      <p>Explore official cloud, DevOps, security, observability, and data resources.</p>
      <span class="platform-card-link">Browse resources <span class="ui-icon" aria-hidden="true"></span></span>
    </a>
    <a class="platform-card" href="/reading/">
      <span class="platform-card-index">06</span>
      <h3>Reading &amp; Ideas</h3>
      <p>A living shelf of books, people, and technology sources for clearer thinking and growth.</p>
      <span class="platform-card-link">Browse reading <span class="ui-icon" aria-hidden="true"></span></span>
    </a>
  </div>
{% end %}
