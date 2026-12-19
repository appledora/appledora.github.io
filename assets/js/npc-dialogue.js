// NPC-style dialogue box on /misc. The lines are plain text in the page (readable without JS);
// this script turns them into a typewriter dialogue. "Press A" / click / Enter / Space advances,
// "skip" shows everything. Reduced-motion users get the full text straight away.
(function () {
  var root = document.getElementById('npc');
  if (!root) return;
  var lines = [].slice.call(root.querySelectorAll('.npc-line'));
  var next = root.querySelector('.npc-next'), skip = root.querySelector('.npc-skip');
  if (!lines.length || !next || !skip) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var full = lines.map(function (l) { return l.textContent; });
  var cur = 0, timer = null, typing = false;

  function show(i) {
    lines.forEach(function (l, k) { l.hidden = k !== i; });
  }
  function finish() {
    clearInterval(timer); typing = false;
    lines[cur].textContent = full[cur];
    next.hidden = false;
    next.firstChild.nodeValue = cur === lines.length - 1 ? 'Again? ' : 'Press A ';
  }
  function type(i) {
    cur = i; show(i);
    if (reduce) { lines[i].textContent = full[i]; typing = false; next.hidden = false; return; }
    var n = 0; typing = true; lines[i].textContent = '';
    next.hidden = true;
    timer = setInterval(function () {
      n += 1; lines[i].textContent = full[i].slice(0, n);
      if (n >= full[i].length) finish();
    }, 28);
  }
  function advance() {
    if (typing) { finish(); return; }
    type(cur === lines.length - 1 ? 0 : cur + 1);
  }
  function skipAll() {
    clearInterval(timer); typing = false;
    lines.forEach(function (l, k) { l.hidden = false; l.textContent = full[k]; });
    root.classList.add('is-skipped');
    next.hidden = true; skip.hidden = true;
  }

  root.classList.add('is-live');
  skip.hidden = false;
  next.addEventListener('click', advance);
  skip.addEventListener('click', skipAll);
  // Clicking anywhere on the box advances (or finishes the current line); so does the A key.
  root.querySelector('.npc-box').addEventListener('click', function (e) {
    if (e.target.closest('.npc-skip') || e.target.closest('.npc-next') || root.classList.contains('is-skipped')) return;
    advance();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'a' && e.key !== 'A') return;
    if (e.metaKey || e.ctrlKey || e.altKey || root.classList.contains('is-skipped')) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    advance();
  });
  type(0);
})();
