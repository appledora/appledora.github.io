---
layout: page
permalink: /map/
title: 🗺️ MAP
description: "How my papers and the things I do connect, by topic."
nav: true
nav_order: 3.5
---

{%- comment -%} Data comes from the `tags` / `mapid` fields in _bibliography/papers.bib and the `tags` / `papers` fields in _data/news.yml. {%- endcomment -%}
<div class="terminal-status wmap-terminal" id="wmap" data-sprite="{{ '/assets/img/nazia_sprite.png' | relative_url }}">
  <div class="status-header">map.log</div>
  <div class="status-content">
    <p class="wmap-hint">Click a topic, paper or event to see what it connects to. Drag nodes around.</p>
    <div class="wmap-controls">
      <div class="wmap-legend" id="wmap-legend"></div>
      <div class="wmap-toggles" id="wmap-toggles"></div>
    </div>
    <div class="wmap-viz-scroll">
    <div class="wmap-viz-wrap">
      <svg id="wmap-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Graph of papers and events grouped by topic"></svg>
      <div class="wmap-tip" id="wmap-tip" hidden></div>
    </div>
    </div>
    <div class="wmap-detail" id="wmap-detail"></div>
    <noscript>The interactive map needs JavaScript.</noscript>
  </div>
</div>

<div hidden>{% bibliography --group_by none -T bib_map %}</div>

<script type="application/json" id="wmap-events">
[
{%- assign first = true -%}
{%- for n in site.data.news -%}
  {%- if n.tags -%}
    {%- unless first %},{% endunless -%}{%- assign first = false -%}
    {"date": {{ n.date | date: "%Y-%m-%d" | jsonify }}, "text": {{ n.content | strip_html | strip | jsonify }}, "icon": {{ n.icon | jsonify }}, "tags": {{ n.tags | jsonify }}, "papers": {{ n.papers | jsonify }}}
  {%- endif -%}
{%- endfor -%}
]
</script>

<script src="https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js"></script>
<script src="{{ '/assets/js/map.js' | relative_url }}" defer></script>
