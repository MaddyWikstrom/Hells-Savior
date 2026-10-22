/* Footer ASCII logo: the flame rows above the letters glow and flicker softly. Letters stay as they are.
   Staging only. Runs after main.js has set the logo text. */
(function () {
  var pre = document.getElementById('ascii-logo');
  if (!pre || !pre.textContent.trim()) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var FLAME_ROWS = 4;            // rows 0-3 are flame; row 4 is the letter row whose ( _ ) pieces are the flame root
  var ROOT_ROW = 4;
  var LEVELS = 5;                // root (row 4) = level 0 ... tips (row 0) = level 4
  var lines = pre.textContent.split('\n');
  var frag = document.createDocumentFragment();
  var cells = [];
  lines.forEach(function (line, row) {
    var isFlame = row < FLAME_ROWS, isRoot = row === ROOT_ROW;
    if (isFlame || isRoot) {
      var run = '';
      var flush = function () { if (run) { frag.appendChild(document.createTextNode(run)); run = ''; } };
      for (var c = 0; c < line.length; c++) {
        var ch = line[c];
        var burn = ch !== ' ' && (isFlame || ch === '(' || ch === ')' || ch === '_');
        if (!burn) { run += ch; continue; }
        flush();
        var s = document.createElement('span');
        s.className = 'fl';
        s.textContent = ch;
        frag.appendChild(s);
        cells.push({ el: s, col: c, up: ROOT_ROW - row, spike: 0, seed: Math.random() * 1000, b: -1, ph: Math.random() * 6.283, sp: .7 + Math.random() * .9 });
      }
      flush();
    } else {
      frag.appendChild(document.createTextNode(line));
    }
    if (row < lines.length - 1) frag.appendChild(document.createTextNode('\n'));
  });
  pre.textContent = '';
  pre.appendChild(frag);
  pre.classList.add('ascii-flame');

  // Smooth 2D value noise so the flicker travels upward as one body of flame instead of each character twinkling on its own.
  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  }
  // Palette: blue only. Near-black cobalt at the root, up to a bright electric blue at the tips. Never white.
  var P = [[14, 40, 130], [0, 102, 255], [70, 150, 255], [120, 185, 255]];
  function col(b) {
    var t = Math.max(0, Math.min(.999, b)) * (P.length - 1), i = Math.floor(t), f = t - i, A = P[i], B = P[i + 1];
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * f) + ',' + Math.round(A[1] + (B[1] - A[1]) * f) + ',' + Math.round(A[2] + (B[2] - A[2]) * f) + ')';
  }
  function paint(t) {
    for (var i = 0; i < cells.length; i++) {
      var k = cells[i];
      var f = k.up / (LEVELS - 1);                            // 0 at the root, 1 at the tips
      // one smooth ramp: dark at the root, brightening steadily toward the tips. Movement grows with height the same way.
      var level = .3 + .65 * f;
      var amp = .06 + .36 * f;
      // tongue height for this column: slow wander plus a quicker lick, coherent across neighbouring columns
      var h = 3.0 + 1.5 * (noise(k.col * .16, t * .7 + k.seed * .001) - .5) * 2 + .9 * (noise(k.col * .45 + 7, t * 2.3) - .5) * 2;
      var tongue = k.up < 2 ? 1 : Math.max(0, Math.min(1, (h - k.up + .9) / 1.6));   // the root rows never go out
      // heat rising through the body: a band of brightness that travels upward
      var rise = noise(k.col * .3 + 3, k.up * .7 - t * 2.1) * .5 + .5 * (Math.sin(t * 5.4 * k.sp + k.ph) * .5 + .5);
      var b = tongue * (level + amp * (rise * 2 - 1)) + (1 - tongue) * .08;
      if (k.up > 0) b += k.spike * .4 * tongue;             // crackles happen above the root
      if (Math.abs(b - k.b) < .012 && !k.spike) continue;
      k.b = b;
      var u = Math.max(0, Math.min(1, b));
      var glow = .15 + .85 * u;
      k.el.style.color = col(b);
      k.el.style.opacity = (0.8 + 0.2 * u).toFixed(3);
      k.el.style.textShadow = '0 0 ' + (3 + 9 * glow).toFixed(1) + 'px rgba(40,130,255,' + (glow * .85).toFixed(2) + '), 0 0 ' + (10 + 20 * glow).toFixed(1) + 'px rgba(0,102,255,' + (glow * .65).toFixed(2) + ')';
    }
  }
  if (reduce.matches) { paint(0); return; }

  var running = false, raf = 0, last = 0, acc = 0;
  var FRAME = 1000 / 30;                                     // 24 updates a second reads as fire, not as strobing
  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    var dt = last ? Math.min(100, now - last) : FRAME; last = now; acc += dt;
    for (var i = 0; i < cells.length; i++) if (cells[i].spike) cells[i].spike = Math.max(0, cells[i].spike - dt / 110);
    if (Math.random() < dt / 200) { var k = cells[(Math.random() * cells.length) | 0]; if (k.up > 0) k.spike = .4 + Math.random() * .6; }
    if (acc < FRAME) return;
    acc = 0;
    paint(now / 1000);
  }
  function start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(tick); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  var visible = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; (visible && !document.hidden) ? start() : stop(); }, { rootMargin: '80px' }).observe(pre);
  } else { visible = true; start(); }
  document.addEventListener('visibilitychange', function () { (visible && !document.hidden) ? start() : stop(); });
  reduce.addEventListener && reduce.addEventListener('change', function (e) { if (e.matches) { stop(); paint(0); } else if (visible) start(); });
  paint(0);
})();
