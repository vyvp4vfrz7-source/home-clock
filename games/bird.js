/* 🦉 嚇嚇鳥 Scary Bird: our own slingshot game. Pull the spooky owl-bat back, let go,
   knock over the block towers and pop the naughty ghosts. Tap while flying = SCREECH (speed boost).
   Light physics: blocks stand still until hit or left with nothing under them, then fly and tumble. */
GAMES.bird = function () {
  var c = document.createElement('canvas'); stage.appendChild(c);
  var x = c.getContext('2d'), dpr = window.devicePixelRatio || 1, w = W(), h = H();
  c.width = w * dpr; c.height = h * dpr; x.scale(dpr, dpr);
  var U = Math.min(w, h) / 85, gy = h * .88, G = .055 * U, BR = 3.2 * U;
  var sx = Math.max(w * .14, 14 * U), sy = gy - 20 * U, MAXP = 15 * U, K = .19;
  var blocks = [], ghosts = [], bits = [], pops = [], bird = null, aim = null, shots = 0, steps = 0, last = 0, acc = 0, done = 0, idle = 0;
  /* 15 levels: the same towers every time for a level (seeded), more towers, floors and stone as levels go up */
  var L = LV, seed = L * 9973 + 7, BIRDS = [3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5][L - 1];
  function sr() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
  function birdsLeft() { $('#time').textContent = '🦉 × ' + Math.max(0, BIRDS - shots) }
  var MAT = { wood: { k: 1.0, p: 1, c: '#b5793f', d: '#7d4f24' }, stone: { k: 1.7, p: 2, c: '#8d939e', d: '#5d626b' }, ice: { k: .45, p: 1, c: 'rgba(175,225,255,.85)', d: '#6fb6e6' } };
  var stars = []; for (var i = 0; i < 60; i++) stars.push([Math.random() * w, Math.random() * gy * .7, Math.random() * 1.6 + .4]);

  function block(x0, y0, bw, bh, m) { blocks.push({ x: x0, y: y0, w: bw, h: bh, m: m, dyn: false, vx: 0, vy: 0, a: 0, va: 0, rest: 0 }) }
  /* a tower = floors of two pillars + a plank, a ghost inside each floor, sometimes one on top */
  function build() {
    blocks = []; ghosts = []; shots = 0;
    var room = w - sx - 30 * U, n = L <= 3 ? 1 : L <= 9 ? 2 : (room > 75 * U ? 3 : 2), span = 20 * U, gap = (room - n * span) / n;
    var maxF = L <= 2 ? 1 : L <= 5 ? 2 : 3;
    for (var t = 0; t < n; t++) {
      var x0 = sx + 30 * U + gap * (t + .5) + t * span, y = gy, floors = Math.max(L >= 12 ? 2 : 1, 1 + Math.floor(sr() * maxF));
      if (L == 1 && n == 1) x0 = sx + 30 * U + room * .35;
      for (var f = 0; f < floors; f++) {
        var m = sr() < (L - 3) * .05 ? 'stone' : sr() < .25 ? 'ice' : 'wood', ph = 13 * U;
        block(x0, y - ph, 3 * U, ph, m); block(x0 + span - 3 * U, y - ph, 3 * U, ph, m);
        ghosts.push({ x: x0 + span / 2, y: y - 3.6 * U, r: 3.6 * U, vy: 0, fall: false, t: Math.random() * 6 });
        y -= ph; block(x0 - U, y - 3 * U, span + 2 * U, 3 * U, sr() < .5 ? 'wood' : m); y -= 3 * U;
      }
      if (sr() < .25 + L * .04) ghosts.push({ x: x0 + span / 2, y: y - 3.6 * U, r: 3.6 * U, vy: 0, fall: false, t: Math.random() * 6 });
    }
    load();
  }
  function load() { bird = { x: sx, y: sy, vx: 0, vy: 0, fly: false, screech: 0, used: false, life: 0, a: 0 } }
  function txt(s, X, Y, col) { pops.push({ s: s, x: X, y: Y, t: 50, c: col || '#fff' }) }
  function puff(X, Y, col, n) { for (var i = 0; i < n; i++) bits.push({ x: X, y: Y, vx: rnd(-1, 1) * U * .6, vy: rnd(-1.2, .3) * U * .6, t: 40, c: col }) }
  function knock(b, vx, vy) { if (b.dyn) return; b.dyn = true; b.vx = vx; b.vy = vy; b.va = rnd(-.08, .08); SFX('crash'); setScore(score + MAT[b.m].p) }
  function popGhost(g) { if (g.dead) return; g.dead = true; SFX('boo'); setScore(score + 5); puff(g.x, g.y, '#fff', 14); txt('Boo! +5', g.x, g.y - g.r * 2, '#ffe66b') }
  function hitBox(px, py, r, b) { var cx = Math.max(b.x, Math.min(px, b.x + b.w)), cy = Math.max(b.y, Math.min(py, b.y + b.h)); return (px - cx) * (px - cx) + (py - cy) * (py - cy) < r * r }
  function over(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y }
  function under(X, bottom, half) {   /* is something standing under this spot? */
    if (bottom >= gy - 1.5) return true;
    return blocks.some(function (o) { return !o.dyn && Math.abs(o.y - bottom) < 1.5 && o.x < X + half && o.x + o.w > X - half });
  }

  function step() {
    steps++;
    /* the bird */
    if (bird.fly) {
      bird.vy += G; bird.x += bird.vx; bird.y += bird.vy; bird.life++; bird.a += bird.vx * .02; if (bird.screech > 0) bird.screech--;
      var sp = Math.hypot(bird.vx, bird.vy);
      blocks.forEach(function (b) {
        if (!hitBox(bird.x, bird.y, BR, b)) return;
        var M = MAT[b.m];
        if (b.m == 'ice' && sp > .5 * U) { b.dead = true; SFX('shatter'); setScore(score + 1); puff(b.x + b.w / 2, b.y + b.h / 2, '#bfe6ff', 10); bird.vx *= .8; bird.vy *= .8; return }
        if (!b.dyn && sp > M.k * U) { knock(b, bird.vx * .7 / M.k, bird.vy * .7 / M.k - .3 * U); bird.vx *= b.m == 'stone' ? -.3 : .5; bird.vy *= .5 }
        else if (!b.dyn) {   /* too slow: bounce off */
          var dx = bird.x - (b.x + b.w / 2), dy = bird.y - (b.y + b.h / 2);
          if (Math.abs(dx) / b.w > Math.abs(dy) / b.h) { bird.vx = -bird.vx * .35; bird.x = dx < 0 ? b.x - BR : b.x + b.w + BR } else { bird.vy = -bird.vy * .35; bird.vx *= .8; bird.y = dy < 0 ? b.y - BR : b.y + b.h + BR }
        }
      });
      ghosts.forEach(function (g) { if (!g.dead && Math.hypot(g.x - bird.x, g.y - bird.y) < g.r + BR) popGhost(g) });
      if (bird.y > gy - BR) { bird.y = gy - BR; bird.vy *= -.35; bird.vx *= .75 }
      if (bird.x > w + 40 || bird.x < -40 || bird.life > 300 || (bird.y >= gy - BR - 1 && sp < .15 * U)) { puff(bird.x, bird.y, '#9b7bc4', 8); load(); birdsLeft() }
    }
    /* flying and falling blocks */
    blocks.forEach(function (b) {
      if (!b.dyn) return;
      b.vy += G; b.x += b.vx; b.y += b.vy; b.a += b.va; b.va *= .99;
      var sp = Math.hypot(b.vx, b.vy);
      blocks.forEach(function (o) {
        if (o === b || o.dyn || o.dead || !over(b, o)) return;
        if (sp > MAT[o.m].k * U * 1.2) { knock(o, b.vx * .6, b.vy * .6); b.vx *= .5; b.vy *= .5 }
        else if (b.vy > 0 && b.y + b.h - b.vy <= o.y + 2) { b.y = o.y - b.h; b.vy *= -.2; b.vx *= .7; b.va *= .5; b.rest++ }
        else { b.vx *= -.3 }
      });
      ghosts.forEach(function (g) { if (!g.dead && sp > .3 * U && hitBox(g.x, g.y, g.r, b)) popGhost(g) });
      if (b.y + b.h > gy) { b.y = gy - b.h; b.vy *= -.25; b.vx *= .8; b.va *= .6; if (Math.abs(b.vy) < G * 3) b.rest++ }
      if (b.rest > 90 || b.x > w + 100 || b.x < -100) { b.dead = true; if (b.rest > 90) puff(b.x + b.w / 2, b.y + b.h / 2, MAT[b.m].d, 5) }
    });
    blocks = blocks.filter(function (b) { return !b.dead });
    /* anything left with nothing underneath starts to fall */
    blocks.forEach(function (b) { if (!b.dyn && !under(b.x + b.w / 2, b.y + b.h, b.w / 2)) { b.dyn = true; b.va = rnd(-.03, .03) } });
    ghosts.forEach(function (g) {
      if (g.dead) return; g.t += .05;
      if (!g.fall && !under(g.x, g.y + g.r, g.r * .5)) { g.fall = true; g.vy = 0 }
      if (g.fall) { g.vy += G; g.y += g.vy; if (under(g.x, g.y + g.r, g.r * .5) || g.y + g.r > gy) { if (g.vy > .5 * U) popGhost(g); else { g.fall = false; g.vy = 0 } } }
    });
    ghosts = ghosts.filter(function (g) { return !g.dead });
    bits = bits.filter(function (p) { p.vy += G * .5; p.x += p.vx; p.y += p.vy; return --p.t > 0 });
    pops = pops.filter(function (p) { p.y -= .3 * U; return --p.t > 0 });
    /* level ends when every ghost is gone (win) or the birds run out and everything has stopped (try again) */
    var moving = bird.fly || blocks.some(function (b) { return b.dyn }) || ghosts.some(function (g) { return g.fall });
    idle = moving ? 0 : idle + 1;
    if (!done && !ghosts.length) { done = steps + 70; var extra = (BIRDS - shots) * 10; SFX('star'); setScore(score + 10 + extra); txt('全清! Cleared! +' + (10 + extra), w * .6, h * .3, '#7dffb0') }
    if (!done && shots >= BIRDS && idle > 60) done = steps + 30;
    if (done && steps >= done) { done = -1; setTimeout(function () { end(ghosts.length ? '鬼仔仲有 ' + ghosts.length + ' 隻 · ' + ghosts.length + ' ghost(s) left' : '全部鬼仔趕走晒! All ghosts gone!', !ghosts.length) }, 0) }
  }

  /* drawing */
  function drawBird(X, Y, r, ang, scream) {
    x.save(); x.translate(X, Y); x.rotate(ang);
    x.fillStyle = '#2e1a45';   /* bat wings */
    [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(s * r * .6, -r * .1); x.lineTo(s * r * 1.7, -r * .9); x.lineTo(s * r * 1.45, -r * .25); x.lineTo(s * r * 1.75, r * .15); x.lineTo(s * r * 1.3, r * .2); x.lineTo(s * r * .6, r * .5); x.fill() });
    x.fillStyle = '#5b3486'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();   /* body */
    x.beginPath(); x.moveTo(-r * .75, -r * .5); x.lineTo(-r * .55, -r * 1.35); x.lineTo(-r * .2, -r * .8); x.moveTo(r * .75, -r * .5); x.lineTo(r * .55, -r * 1.35); x.lineTo(r * .2, -r * .8); x.fill();   /* horn tufts */
    x.fillStyle = '#7d55ad'; x.beginPath(); x.ellipse(0, r * .45, r * .55, r * .42, 0, 0, 7); x.fill();
    [-1, 1].forEach(function (s) {   /* glowing eyes */
      x.fillStyle = '#ffe14d'; x.beginPath(); x.arc(s * r * .38, -r * .15, r * .32, 0, 7); x.fill();
      x.fillStyle = '#c2181f'; x.beginPath(); x.arc(s * r * .33, -r * .1, r * .15, 0, 7); x.fill();
      x.strokeStyle = '#1a0d29'; x.lineWidth = r * .14; x.beginPath(); x.moveTo(s * r * .1, -r * .4); x.lineTo(s * r * .7, -r * .58); x.stroke();
    });
    x.fillStyle = '#ff9a2e'; x.beginPath(); x.moveTo(-r * .16, r * .12); x.lineTo(r * .16, r * .12); x.lineTo(0, scream ? r * .62 : r * .4); x.fill();
    if (scream) { x.fillStyle = '#300'; x.beginPath(); x.moveTo(-r * .12, r * .2); x.lineTo(r * .12, r * .2); x.lineTo(0, r * .5); x.fill() }
    x.restore();
  }
  function drawGhost(g) {
    var r = g.r, X = g.x, Y = g.y + Math.sin(g.t) * r * .06;
    x.fillStyle = 'rgba(245,250,255,.95)'; x.beginPath(); x.arc(X, Y - r * .2, r, Math.PI, 0);
    x.lineTo(X + r, Y + r * .8); for (var i = 0; i < 4; i++) x.quadraticCurveTo(X + r - (i + .5) * r / 2, Y + r * (i % 2 ? 1.05 : .55), X + r - (i + 1) * r / 2, Y + r * .8); x.fill();
    x.fillStyle = '#222'; x.beginPath(); x.ellipse(X - r * .35, Y - r * .3, r * .14, r * .22, 0, 0, 7); x.ellipse(X + r * .35, Y - r * .3, r * .14, r * .22, 0, 0, 7); x.fill();
    x.fillStyle = '#ff7aa2'; x.beginPath(); x.arc(X + r * .1, Y + r * .1, r * .16, 0, Math.PI); x.fill();   /* cheeky tongue */
  }
  function drawBlock(b) {
    var M = MAT[b.m]; x.save(); x.translate(b.x + b.w / 2, b.y + b.h / 2); x.rotate(b.a);
    x.fillStyle = M.c; x.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); x.strokeStyle = M.d; x.lineWidth = U * .35; x.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
    if (b.m == 'wood') { x.beginPath(); if (b.w > b.h) { x.moveTo(-b.w * .4, 0); x.lineTo(b.w * .4, 0) } else { x.moveTo(0, -b.h * .4); x.lineTo(0, b.h * .4) } x.stroke() }
    x.restore();
  }
  function draw() {
    var g = x.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#120c2e'); g.addColorStop(1, '#4a2c6e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; stars.forEach(function (s) { x.globalAlpha = .4 + .4 * Math.sin(steps * .03 + s[0]); x.fillRect(s[0], s[1], s[2], s[2]) }); x.globalAlpha = 1;
    x.fillStyle = '#fff4c2'; x.beginPath(); x.arc(w * .88, h * .16, 7 * U, 0, 7); x.fill(); x.fillStyle = '#2a1a4a'; x.beginPath(); x.arc(w * .88 + 2.5 * U, h * .16 - 1.5 * U, 6 * U, 0, 7); x.fill();
    x.fillStyle = '#21183d'; x.beginPath(); x.moveTo(0, gy); for (var i = 0; i <= 8; i++) x.lineTo(i * w / 8, gy - (i % 2 ? 9 : 4) * U); x.lineTo(w, gy); x.fill();
    x.fillStyle = '#1f3a2a'; x.fillRect(0, gy, w, h - gy); x.fillStyle = '#2f5d3c'; x.fillRect(0, gy, w, U);
    /* slingshot back post + band */
    x.strokeStyle = '#6b4424'; x.lineWidth = 2.2 * U; x.lineCap = 'round';
    x.beginPath(); x.moveTo(sx, gy); x.lineTo(sx, sy + 6 * U); x.lineTo(sx + 3 * U, sy - 2 * U); x.stroke();
    var held = !bird.fly && shots < BIRDS;
    if (held) { x.strokeStyle = '#3b1f12'; x.lineWidth = U; x.beginPath(); x.moveTo(sx + 3 * U, sy - 2 * U); x.lineTo(bird.x, bird.y); x.stroke() }
    /* aim dots */
    if (aim && aim.p > 2 * U) { var px = bird.x, py = bird.y, vx = (sx - bird.x) * K, vy = (sy - bird.y) * K; x.fillStyle = 'rgba(255,255,255,.6)';
      for (var k = 1; k < 90; k++) { vy += G; px += vx; py += vy; if (py > gy) break; if (k % 5 == 0) { x.beginPath(); x.arc(px, py, U * .45, 0, 7); x.fill() } } }
    blocks.forEach(drawBlock); ghosts.forEach(drawGhost);
    if (bird.fly || shots < BIRDS) drawBird(bird.x, bird.y, BR, bird.fly ? bird.a : 0, bird.screech > 0);
    for (var b2 = 0; b2 < BIRDS - shots - (bird.fly ? 0 : 1); b2++) drawBird(sx - (6 + b2 * 5) * U, gy - 2 * U, 2 * U, 0, false);   /* birds waiting their turn */
    if (held) { x.strokeStyle = '#6b4424'; x.lineWidth = 2.2 * U; x.beginPath(); x.moveTo(sx, sy + 6 * U); x.lineTo(sx - 3 * U, sy - 2 * U); x.stroke();
      x.strokeStyle = '#3b1f12'; x.lineWidth = U; x.beginPath(); x.moveTo(sx - 3 * U, sy - 2 * U); x.lineTo(bird.x, bird.y); x.stroke() }
    bits.forEach(function (p) { x.globalAlpha = p.t / 40; x.fillStyle = p.c; x.fillRect(p.x, p.y, U * .9, U * .9) }); x.globalAlpha = 1;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    pops.forEach(function (p) { x.globalAlpha = Math.min(1, p.t / 20); x.fillStyle = p.c; x.font = 'bold ' + 4.5 * U + 'px sans-serif'; x.fillText(p.s, p.x, p.y) }); x.globalAlpha = 1;
    if (bird.screech > 0) { x.fillStyle = '#ffe14d'; x.font = 'bold ' + 4 * U + 'px sans-serif'; x.fillText('SCREEEECH!', bird.x, bird.y - 6 * U) }
    if (steps < 300 && L <= 2) { x.fillStyle = '#fff'; x.font = 3.4 * U + 'px sans-serif'; x.fillText('向後拉再放手 Pull back & let go', w / 2, h * .1); x.fillText('飛緊撳一下 = 尖叫加速 Tap in flight to SCREECH', w / 2, h * .1 + 5 * U) }
  }
  function frame(t) {
    if (!last) last = t; acc = Math.min(acc + (t - last), 70); last = t;
    while (acc >= 16.6) { step(); acc -= 16.6 }
    draw(); raf = requestAnimationFrame(frame);
  }

  /* touch: drag the bird back from the slingshot, let go to fire; tap while it flies to screech */
  function pos(e) { var p = e.changedTouches ? e.changedTouches[0] : e, r = c.getBoundingClientRect(); return [p.clientX - r.left, p.clientY - r.top] }
  function down(e) {
    e.preventDefault(); var p = pos(e);
    if (bird.fly) { if (!bird.used) { bird.used = true; bird.screech = 40; SFX('screech'); var s = Math.hypot(bird.vx, bird.vy) || 1; bird.vx = bird.vx / s * Math.max(s * 1.6, 2.5 * U); bird.vy = bird.vy / s * Math.max(s * 1.6, 2.5 * U) } return }
    if (shots < BIRDS && !done && Math.hypot(p[0] - sx, p[1] - sy) < 16 * U) { aim = { p: 0 }; SFX('stretch'); move(e) }
  }
  function move(e) {
    if (!aim) return; e.preventDefault(); var p = pos(e), dx = p[0] - sx, dy = p[1] - sy, d = Math.hypot(dx, dy) || 1, k = Math.min(d, MAXP) / d;
    bird.x = sx + dx * k; bird.y = Math.min(sy + dy * k, gy - BR); aim.p = Math.min(d, MAXP);
  }
  function up(e) {
    if (!aim) return; e.preventDefault(); var p = aim.p; aim = null;
    if (p < 2 * U) { bird.x = sx; bird.y = sy; return }
    bird.vx = (sx - bird.x) * K; bird.vy = (sy - bird.y) * K; bird.fly = true; shots++; birdsLeft(); SFX('launch');
  }
  c.addEventListener('touchstart', down); c.addEventListener('touchmove', move); c.addEventListener('touchend', up); c.addEventListener('touchcancel', up);
  c.addEventListener('mousedown', down); c.addEventListener('mousemove', move); c.addEventListener('mouseup', up);
  build(); birdsLeft(); raf = requestAnimationFrame(frame);
};
