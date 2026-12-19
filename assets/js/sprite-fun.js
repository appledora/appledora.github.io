// Sprite extras: the sleeping footer pet and the Konami-code runner.
// The sprite's URL comes from .footer-pet[data-sprite] (set in _includes/footer.html).
(function () {
  var pet = document.querySelector('.footer-pet');
  if (!pet) return;
  var src = pet.dataset.sprite;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- footer pet: asleep until you reach the bottom of the page ----
  var LINES = ['hi!', 'you made it to the end', 'still here?', 'zzz... oh, hi', 'the map is up there', 'press A to continue'];
  var bubble = document.createElement('span');
  bubble.className = 'footer-pet-bubble';
  bubble.hidden = true;
  pet.appendChild(bubble);
  var n = 0, hideTimer = null;
  function say(text) {
    bubble.textContent = text; bubble.hidden = false;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { bubble.hidden = true; }, 2200);
  }
  pet.classList.add('is-asleep');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var awake = e.isIntersecting;
        pet.classList.toggle('is-asleep', !awake);
        pet.classList.toggle('is-awake', awake);
        if (awake) say(LINES[0]); else bubble.hidden = true;
      });
    }, { threshold: 0.9 }).observe(pet);
  } else {
    pet.classList.remove('is-asleep');
  }
  pet.style.pointerEvents = 'auto';
  pet.addEventListener('click', function () {
    if (pet.classList.contains('is-asleep')) return;
    n = (n + 1) % LINES.length; say(LINES[n]);
  });

  // ---- Konami code: the sprite runs across the screen ----
  var code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var idx = 0;
  document.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === code[idx]) { idx += 1; if (idx === code.length) { idx = 0; run(); } }
    else idx = k === code[0] ? 1 : 0;
  });
  function run() {
    if (reduce) return;
    var el = document.createElement('img');
    el.src = src; el.alt = ''; el.className = 'konami-runner';
    el.addEventListener('animationend', function () { el.remove(); });
    document.body.appendChild(el);
  }
})();
