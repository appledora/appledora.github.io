// MAP tab: topics, papers and events as one hand-curated graph.
// Data: `tags` / `mapid` in _bibliography/papers.bib and `tags` / `papers` in _data/news.yml, collected by _pages/map.md. No network calls.
(function () {
  var root = document.getElementById('wmap');
  if (!root || !window.d3) return;

  var $ = function (id) { return document.getElementById(id); };

  // ---- read the data: papers (from papers.bib) and events (from news.yml) ----
  var papers = [].map.call(document.querySelectorAll('script.wmap-paper'), function (el) {
    try { return JSON.parse(el.textContent); } catch (e) { return null; }
  }).filter(Boolean);
  var events = [];
  try { events = JSON.parse($('wmap-events').textContent); } catch (e) { events = []; }

  var W = 900, H = 560;
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var prettyDate = function (d) {
    var p = d.split('-'), m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return m[+p[1] - 1] + ' ' + p[0];
  };
  var clip = function (s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  var asList = function (v) {
    if (v == null || v === '') return [];
    return (Array.isArray(v) ? v : String(v).split(',')).map(function (x) { return String(x).trim(); }).filter(Boolean);
  };

  // A tag is "topic" or "domain/topic". Topics are matched case-insensitively; the domain only sets colour and region.
  var topicInfo = {};   // slug -> { label, domain }
  var parseTag = function (raw) {
    var i = raw.indexOf('/'), domain = i > 0 ? raw.slice(0, i).trim().toLowerCase() : null, name = (i > 0 ? raw.slice(i + 1) : raw).trim();
    var slug = name.toLowerCase(), t = topicInfo[slug];
    if (!t) t = topicInfo[slug] = { label: name, domain: domain };
    if (!t.domain && domain) t.domain = domain;
    return slug;
  };
  papers.forEach(function (p) { p.topics = asList(p.tags).map(parseTag); });
  events.forEach(function (e) { e.topics = asList(e.tags).map(parseTag); e.papers = asList(e.papers); });

  var DOMAIN_COLOURS = { research: '#6c1fd4', languages: '#0e9f8e', applied: '#e8590c', life: '#6b7280' };
  var SPARE = ['#2b6cb0', '#b83280', '#b7791f', '#2f855a', '#5a67d8'];
  var domainList = [];
  Object.keys(topicInfo).forEach(function (k) {
    var d = topicInfo[k].domain || 'other';
    topicInfo[k].domain = d;
    if (domainList.indexOf(d) < 0) domainList.push(d);
  });
  var PREFERRED = ['research', 'languages', 'applied', 'life'];
  domainList.sort(function (a, b) {
    var x = PREFERRED.indexOf(a), y = PREFERRED.indexOf(b);
    return (x < 0 ? 99 : x) - (y < 0 ? 99 : y);
  });
  var spare = 0, domainColour = {};
  domainList.forEach(function (d) { domainColour[d] = DOMAIN_COLOURS[d] || (d === 'other' ? '#6b7280' : SPARE[spare++ % SPARE.length]); });
  var domainName = function (d) { return d.charAt(0).toUpperCase() + d.slice(1).replace(/-/g, ' '); };

  // ---- nodes and edges -------------------------------------------------
  var nodes = [], byId = {}, links = [];
  var add = function (n) { byId[n.id] = n; nodes.push(n); };

  Object.keys(topicInfo).forEach(function (k) {
    add({ id: 't:' + k, kind: 'topic', label: topicInfo[k].label, domain: topicInfo[k].domain });
  });
  var paperIds = {};
  papers.forEach(function (p) {
    paperIds[p.id] = true;
    add({ id: 'p:' + p.id, kind: 'paper', label: p.title, year: +p.year || 0, venue: [p.venue, p.year].filter(Boolean).join(' '), url: p.url, raw: p });
    p.topics.forEach(function (t) { links.push({ source: 'p:' + p.id, target: 't:' + t, rel: 'topic' }); });
  });
  events.forEach(function (e, i) {
    e.id = e.date + '#' + i;
    add({ id: 'e:' + e.id, kind: 'event', label: e.text || e.date, date: e.date, icon: e.icon, raw: e });
    e.topics.forEach(function (t) { links.push({ source: 'e:' + e.id, target: 't:' + t, rel: 'topic' }); });
    e.papers.forEach(function (p) { if (paperIds[p]) links.push({ source: 'e:' + e.id, target: 'p:' + p, rel: 'paper' }); });
  });
  links = links.filter(function (l) { return byId[l.source] && byId[l.target]; });

  // a node's domain: topics have one; papers/events take their first topic's
  nodes.forEach(function (n) {
    if (n.kind === 'topic') return;
    var t = (n.raw.topics || [])[0];
    n.domain = byId['t:' + t] ? byId['t:' + t].domain : 'other';
  });
  var colour = function (d) { return domainColour[d] || '#6b7280'; };

  var adj = {};
  nodes.forEach(function (n) { adj[n.id] = {}; });
  links.forEach(function (l) { adj[l.source][l.target] = 1; adj[l.target][l.source] = 1; });

  // ---- state ------------------------------------------------------------
  var state = { sel: null, show: { paper: true, event: true }, domain: null };

  // ---- controls ---------------------------------------------------------
  var legend = $('wmap-legend');
  domainList.forEach(function (k) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'wmap-chip'; b.dataset.domain = k;
    b.innerHTML = '<span class="wmap-dot" style="background:' + colour(k) + '"></span>' + esc(domainName(k));
    b.addEventListener('click', function () { state.domain = state.domain === k ? null : k; refresh(); });
    legend.appendChild(b);
  });
  var toggles = $('wmap-toggles');
  [['paper', 'papers'], ['event', 'events']].forEach(function (k) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'wmap-chip wmap-chip--toggle'; b.dataset.kind = k[0];
    b.innerHTML = '<span class="wmap-shape wmap-shape--' + k[0] + '"></span>' + k[1];
    b.addEventListener('click', function () {
      state.show[k[0]] = !state.show[k[0]];
      if (state.sel && byId[state.sel].kind === k[0] && !state.show[k[0]]) state.sel = null;
      refresh();
    });
    toggles.appendChild(b);
  });

  // ---- svg ----------------------------------------------------------------
  var svg = d3.select('#wmap-svg').attr('viewBox', '0 0 ' + W + ' ' + H);
  var linkG = svg.append('g'), nodeG = svg.append('g'), labelG = svg.append('g').attr('pointer-events', 'none');

  var R = { topic: 15, paper: 8, event: 5.5 };
  var spriteUrl, spriteG = null, walker = { x: 0, y: 0, at: null, moving: false, flip: 1 };
  var linkSel = linkG.selectAll('line').data(links).enter().append('line')
    .attr('class', function (d) { return 'wmap-edge wmap-edge--' + d.rel; });

  var nodeSel = nodeG.selectAll('g').data(nodes).enter().append('g')
    .attr('class', function (d) { return 'wmap-node wmap-node--' + d.kind; })
    .attr('tabindex', 0).attr('role', 'button')
    .attr('aria-label', function (d) { return d.kind + ': ' + clip(d.label, 80); });

  nodeSel.each(function (d) {
    var g = d3.select(this);
    if (d.kind === 'topic') g.append('circle').attr('r', R.topic).attr('fill', colour(d.domain));
    else if (d.kind === 'paper') g.append('rect').attr('x', -R.paper).attr('y', -R.paper).attr('width', R.paper * 2).attr('height', R.paper * 2)
      .attr('transform', 'rotate(45)').attr('fill', '#111').attr('stroke', colour(d.domain));
    else g.append('circle').attr('r', R.event).attr('fill', '#fff').attr('stroke', colour(d.domain));
  });

  var labelSel = labelG.selectAll('text').data(nodes.filter(function (n) { return n.kind === 'topic'; })).enter().append('text')
    .attr('class', 'wmap-label').attr('text-anchor', 'middle');
  // long topic names wrap onto two lines
  labelSel.each(function (d) {
    var words = d.label.split(' '), best = 0, lines = [d.label];
    if (d.label.length > 14 && words.length > 1) {
      var half = d.label.length / 2, run = 0, diff = 1e9;
      for (var k = 0; k < words.length - 1; k++) {
        run += words[k].length + (k ? 1 : 0);
        if (Math.abs(run - half) < diff) { diff = Math.abs(run - half); best = k; }
      }
      lines = [words.slice(0, best + 1).join(' '), words.slice(best + 1).join(' ')];
    }
    var t = d3.select(this);
    lines.forEach(function (ln, i) { t.append('tspan').attr('class', 'wmap-line').attr('dx', 0).attr('dy', i ? 14 : R.topic + 13).text(ln); });
  });

  // Topics are pinned in one region per domain, so the layout is stable; papers and events settle around them.
  // two columns of regions, one per domain
  var regionRows = Math.ceil(domainList.length / 2);
  domainList.forEach(function (dom, di) {
    var col = di % 2, row = Math.floor(di / 2);
    var r = [30 + col * 440, 30 + row * (500 / regionRows), 450 + col * 420, 30 + (row + 1) * (500 / regionRows) - 20];
    var ts = nodes.filter(function (n) { return n.kind === 'topic' && n.domain === dom; });
    var cols = Math.ceil(Math.sqrt(ts.length * 1.5)), rows = Math.ceil(ts.length / cols);
    ts.forEach(function (t, i) {
      var c = i % cols, rw = Math.floor(i / cols), inRow = Math.min(cols, ts.length - rw * cols);
      t.fx = r[0] + (r[2] - r[0]) * (c + 0.5 + (cols - inRow) / 2) / cols;
      t.fy = r[1] + (r[3] - r[1]) * (rw + 0.5) / rows - 8;
      t.x = t.fx; t.y = t.fy;
    });
  });

  var sim = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(function (d) { return d.id; })
      .distance(function (l) { return l.rel === 'paper' ? 36 : 58; }).strength(function (l) { return l.rel === 'paper' ? 0.5 : 0.8; }))
    .force('charge', d3.forceManyBody().strength(function (d) { return d.kind === 'topic' ? -120 : -50; }))
    .force('collide', d3.forceCollide().radius(function (d) { return R[d.kind] + (d.kind === 'topic' ? 30 : 6); }))
    .stop();
  for (var i = 0; i < 500; i++) sim.tick();
  clampAll();
  sim.alpha(0.02).on('tick', function () { clampAll(); position(); }).restart();
  sim.alphaTarget(0);

  function clampAll() {
    nodes.forEach(function (n) {
      var mx = n.kind === 'topic' ? 78 : 18, my = n.kind === 'topic' ? 24 : 14;
      n.x = Math.max(mx, Math.min(W - mx, n.x));
      n.y = Math.max(my, Math.min(H - (n.kind === 'topic' ? 38 : 14), n.y));
    });
  }
  function position() {
    linkSel.attr('x1', function (d) { return d.source.x; }).attr('y1', function (d) { return d.source.y; })
      .attr('x2', function (d) { return d.target.x; }).attr('y2', function (d) { return d.target.y; });
    nodeSel.attr('transform', function (d) { return 'translate(' + d.x + ',' + d.y + ')'; });
    placeWalker();
    labelSel.attr('x', function (d) { return d.x; }).attr('y', function (d) { return d.y; });
    labelSel.selectAll('tspan').attr('x', function () { return this.parentNode.getAttribute('x'); });
  }
  position();

  nodeSel.call(d3.drag()
    .on('start', function (ev, d) { if (!ev.active) sim.alphaTarget(0.2).restart(); d.fx = d.x; d.fy = d.y; })
    .on('drag', function (ev, d) { d.fx = ev.x; d.fy = ev.y; })
    .on('end', function (ev, d) { if (!ev.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }));

  // ---- walker: the sprite hops to the selected node ----
  spriteUrl = root.dataset.sprite;
  if (spriteUrl) {
    spriteG = svg.append('g').attr('class', 'wmap-sprite');
    spriteG.append('image').attr('href', spriteUrl).attr('width', 31).attr('height', 33).attr('x', -15.5).attr('y', -33);
    var home = byId['t:phd at bu'] || nodes.filter(function (n) { return n.kind === 'topic'; })[0];
    if (home) { walker.at = home.id; placeWalker(); }
  }
  function footOf(n) { return { x: n.x, y: n.y - (n.kind === 'topic' ? R.topic : n.kind === 'paper' ? R.paper * 1.4 : R.event) - 1 }; }
  function drawWalker() {
    if (!spriteG) return;
    spriteG.attr('transform', 'translate(' + walker.x + ',' + walker.y + ')');
    spriteG.select('image').attr('transform', 'scale(' + walker.flip + ',1)');
  }
  function placeWalker() {
    if (!walker || !spriteG) return;
    var n = byId[walker.at]; if (!n || walker.moving) return;
    var f = footOf(n); walker.x = f.x; walker.y = f.y; drawWalker();
  }
  function walkTo(id) {
    if (!spriteG || !byId[id] || id === walker.at || !visible(byId[id])) return;
    var from = { x: walker.x, y: walker.y }, n = byId[id], to = footOf(n);
    walker.at = id;
    walker.flip = to.x > from.x ? -1 : 1;        // the sprite faces left; flip it when heading right
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { placeWalker(); return; }
    walker.moving = true;
    spriteG.transition().duration(700).ease(d3.easeLinear).tween('hop', function () {
      return function (t) {
        var dst = footOf(n);
        walker.x = from.x + (dst.x - from.x) * t;
        walker.y = from.y + (dst.y - from.y) * t - Math.sin(Math.PI * t) * 28;
        drawWalker();
      };
    }).on('end interrupt', function () { walker.moving = false; placeWalker(); });
  }

  // ---- interaction -----------------------------------------------------
  var tip = $('wmap-tip'), wrap = root.querySelector('.wmap-viz-wrap');
  nodeSel
    .on('click', function (ev, d) { ev.stopPropagation(); state.sel = state.sel === d.id ? null : d.id; refresh(); })
    .on('keydown', function (ev, d) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); state.sel = state.sel === d.id ? null : d.id; refresh(); } })
    .on('mousemove', function (ev, d) {
      var r = wrap.getBoundingClientRect();
      tip.hidden = false;
      tip.innerHTML = tipHtml(d);
      var x = ev.clientX - r.left + 12, y = ev.clientY - r.top + 12;
      tip.style.left = Math.min(x, r.width - tip.offsetWidth - 6) + 'px';
      tip.style.top = Math.min(y, r.height - tip.offsetHeight - 6) + 'px';
    })
    .on('mouseleave', function () { tip.hidden = true; });
  svg.on('click', function () { if (state.sel) { state.sel = null; refresh(); } });

  function tipHtml(d) {
    if (d.kind === 'topic') return '<b>' + esc(d.label) + '</b>';
    if (d.kind === 'paper') return '<b>' + esc(clip(d.label, 90)) + '</b><br>' + esc(d.venue);
    return '<b>' + esc(prettyDate(d.date)) + '</b><br>' + esc(clip(d.label, 90));
  }

  var visible = function (n) {
    if (n.kind === 'paper' && !state.show.paper) return false;
    if (n.kind === 'event' && !state.show.event) return false;
    return true;
  };

  function refresh() {
    var sel = state.sel, near = sel ? adj[sel] : null;
    nodeSel.style('display', function (d) { return visible(d) ? null : 'none'; })
      .attr('class', function (d) {
        var c = 'wmap-node wmap-node--' + d.kind;
        if (d.id === sel) c += ' is-selected';
        var dim = (sel && d.id !== sel && !near[d.id]) || (state.domain && d.domain !== state.domain);
        if (dim) c += ' is-dim';
        return c;
      });
    linkSel.style('display', function (d) { return visible(d.source) && visible(d.target) ? null : 'none'; })
      .attr('class', function (d) {
        var c = 'wmap-edge wmap-edge--' + d.rel;
        var on = sel && (d.source.id === sel || d.target.id === sel);
        if (on) c += ' is-on';
        else if (sel || (state.domain && (d.source.domain !== state.domain || d.target.domain !== state.domain))) c += ' is-dim';
        return c;
      });
    labelSel.attr('class', function (d) {
      var c = 'wmap-label';
      if ((sel && d.id !== sel && !near[d.id]) || (state.domain && d.domain !== state.domain)) c += ' is-dim';
      return c;
    });
    legend.querySelectorAll('.wmap-chip').forEach(function (b) { b.setAttribute('aria-pressed', String(state.domain === b.dataset.domain)); });
    toggles.querySelectorAll('.wmap-chip').forEach(function (b) { b.setAttribute('aria-pressed', String(state.show[b.dataset.kind])); });
    if (sel) walkTo(sel);
    renderDetail();
  }

  // ---- detail panel -------------------------------------------------------
  function chips(ids) {
    return ids.map(function (id) {
      var n = byId[id];
      return '<button type="button" class="wmap-pill" data-go="' + esc(id) + '" style="border-color:' + colour(n.domain) + '">' + esc(clip(n.label, 38)) + '</button>';
    }).join('');
  }
  var neighbours = function (id, kind) { return Object.keys(adj[id]).filter(function (k) { return byId[k].kind === kind && visible(byId[k]); }); };
  var byYear = function (a, b) { return (byId[b].year || +byId[b].date.slice(0, 4)) - (byId[a].year || +byId[a].date.slice(0, 4)); };
  var byDate = function (a, b) { return byId[b].date < byId[a].date ? -1 : 1; };

  function renderDetail() {
    var el = $('wmap-detail'), n = state.sel && byId[state.sel];
    if (!n) {
      el.innerHTML = '<p class="wmap-empty">' + nodes.filter(function (x) { return x.kind === 'topic'; }).length + ' topics · ' +
        papers.length + ' papers · ' + events.length + ' events.</p>';
      return;
    }
    var h = '';
    if (n.kind === 'topic') {
      var ps = neighbours(n.id, 'paper').sort(byYear), es = neighbours(n.id, 'event').sort(byDate);
      h += '<h3 class="wmap-title"><span class="wmap-dot" style="background:' + colour(n.domain) + '"></span>' + esc(n.label) + '</h3>';
      var rt = neighbours(n.id, 'topic');
      if (rt.length) h += '<h4>Related topics</h4><div class="wmap-pills">' + chips(rt) + '</div>';
      if (ps.length) h += '<h4>Papers</h4><ul class="wmap-list">' + ps.map(function (id) {
        var p = byId[id];
        return '<li><a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.label) + '</a><span class="wmap-meta">' + esc(p.venue) + '</span></li>';
      }).join('') + '</ul>';
      if (es.length) h += '<h4>Events</h4><ul class="wmap-list">' + es.map(function (id) {
        var e = byId[id];
        return '<li>' + esc(e.icon || '') + ' ' + esc(e.label) + '<span class="wmap-meta">' + esc(prettyDate(e.date)) + '</span></li>';
      }).join('') + '</ul>';
    } else if (n.kind === 'paper') {
      h += '<h3 class="wmap-title">' + esc(n.label) + '</h3><p class="wmap-meta">' + esc(n.venue) + ' · <a href="' + esc(n.url) + '" target="_blank" rel="noopener noreferrer">open paper ↗</a></p>';
      h += '<h4>Topics</h4><div class="wmap-pills">' + chips(neighbours(n.id, 'topic')) + '</div>';
      var re = neighbours(n.id, 'event').sort(byDate);
      if (re.length) h += '<h4>Related events</h4><div class="wmap-pills">' + chips(re) + '</div>';
    } else {
      h += '<h3 class="wmap-title">' + esc(n.icon || '') + ' ' + esc(prettyDate(n.date)) + '</h3><p>' + esc(n.label) + '</p>';
      h += '<h4>Topics</h4><div class="wmap-pills">' + chips(neighbours(n.id, 'topic')) + '</div>';
      var rp = neighbours(n.id, 'paper');
      if (rp.length) h += '<h4>Papers</h4><div class="wmap-pills">' + chips(rp) + '</div>';
    }
    el.innerHTML = h;
  }
  $('wmap-detail').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-go]');
    if (b) { state.sel = b.dataset.go; refresh(); }
  });

  refresh();
})();
