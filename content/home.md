+++
title = "Home"
description = "Field notes, free technical fundamentals, and practical ideas for technology, customer work, and thoughtful growth."
template = "home.html"
+++

{% segment(section_id="home", heading_id="hero-title", segment_class="layout-showcase executive-hero home-hero home-journey") %}
  <div class="home-intro">
    <div class="hero-copy-block home-stack">
      <p class="eyebrow">Sangharsh Jadhav · Technical Account Manager</p>
      <h1 class="hero-title" id="hero-title">Practical knowledge for complex work.</h1>
      <p class="hero-copy">I'm Sangharsh. I bring systems thinking and customer care together, and share what I learn along the way.</p>
      <div class="hero-actions">
        <a class="button primary" href="#explore">Explore the site</a>
        <a class="button secondary" href="/profile/">Meet Sangharsh</a>
      </div>
    </div>
    <figure class="home-portrait"><img class="no-hover" src="/photo-transparent.webp" alt="Sangharsh Jadhav" width="646" height="1415" fetchpriority="high" /></figure>
  </div>
{% end %}

{% segment(section_id="explore", heading_id="explore-title", segment_class="layout-showcase home-journey") %}
  <header class="home-stack">
    <p class="eyebrow">Start here</p>
    <h2 id="explore-title">Explore what matters to you.</h2>
    <p>Get to know my work, build your technical foundations, or find a new idea to take with you.</p>
  </header>
  <div class="home-paths">
    <article class="home-path home-stack">
      <p class="eyebrow">01 / The person</p>
      <h3>Experience &amp; approach</h3>
      <p>See how I connect technical problem-solving, customer relationships, and implementation.</p>
      <a class="home-link" href="/profile/">Explore my profile <span class="ui-icon" aria-hidden="true"></span></a>
    </article>
    <article class="home-path home-stack">
      <p class="eyebrow">02 / The practice</p>
      <h3>Technical resources</h3>
      <p>Explore free fundamentals and practical resources for understanding the systems we work with.</p>
      <a class="home-link" href="/learning/">Browse learning resources <span class="ui-icon" aria-hidden="true"></span></a>
    </article>
    <article class="home-path home-stack">
      <p class="eyebrow">03 / The perspective</p>
      <h3>Field notes</h3>
      <p>Read ideas on technology, customer work, leadership, and thoughtful growth.</p>
      <a class="home-link" href="/articles/">Read articles <span class="ui-icon" aria-hidden="true"></span></a>
    </article>
  </div>
{% end %}

{% segment(section_id="network-fundamentals", heading_id="network-title", segment_class="layout-showcase home-journey") %}
  <div class="home-feature">
    <div class="home-feature-copy home-stack">
      <p class="eyebrow">A free place to begin</p>
      <h2 id="network-title">Free Network Fundamentals.</h2>
      <p>Build a vendor-neutral understanding of networks and learn to approach common connectivity problems with confidence.</p>
      <a class="home-link" href="/learning/networking/">Explore Network Fundamentals <span class="ui-icon" aria-hidden="true"></span></a>
    </div>
    <div class="home-feature-note home-stack">
      <p class="eyebrow">A practical foundation</p>
      <p>From how networks fit together to the tools and concepts behind troubleshooting.</p>
      <p>Made for curious people working with technology, one concept at a time.</p>
    </div>
  </div>
{% end %}

{% segment(section_id="more-to-explore", heading_id="more-title", segment_class="layout-showcase home-journey") %}
  <div class="home-more">
    <div class="home-more-intro home-stack">
      <p class="eyebrow">Keep exploring</p>
      <h2 id="more-title">Good questions lead further.</h2>
      <p>Follow your curiosity into service management, security, and ideas beyond the day-to-day.</p>
    </div>
    <div class="home-more-links home-stack">
      <h3>More resources</h3>
      <div class="home-link-list">
        <a class="home-link" href="/learning/itsm/">ITSM &amp; Incidents <span class="ui-icon" aria-hidden="true"></span></a>
        <a class="home-link" href="/learning/iso-27001/">Information Security <span class="ui-icon" aria-hidden="true"></span></a>
        <a class="home-link" href="/reading/">Reading &amp; Ideas <span class="ui-icon" aria-hidden="true"></span></a>
      </div>
    </div>
  </div>
{% end %}
