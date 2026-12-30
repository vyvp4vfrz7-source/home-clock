/* 🛹 滑板街 Skate Street: pick who rides (爸爸 媽媽 仔仔 女女 or 波波), pick London or 香港,
   then skate down a colourful street. Swipe (or tap a side) to change lane and dodge cars,
   swipe up or tap the middle to jump over cones, collect coins. Pseudo-3D on a plain 2D canvas,
   so it stays smooth on an old iPad. */
GAMES.skate = function () {
  var RIDERS = [
    { id: 'dad', n: '爸爸', e: '👨', shirt: '#2f6fd6', pants: '#2b3245', hair: '#1b1b1b', hat: '#e9edf3', style: 'short' },
    { id: 'mum', n: '媽媽', e: '👩', shirt: '#ff7aa2', pants: '#4a3b6b', hair: '#5a3520', hat: '#ffffff', style: 'long' },
    { id: 'boy', n: '仔仔', e: '👦', shirt: '#ff6a2b', pants: '#2c4a7a', hair: '#2a1c14', hat: '#f4f4f4', style: 'bag' },
    { id: 'girl', n: '女女', e: '👧', shirt: '#ffcf3a', pants: '#7a4ad6', hair: '#3a2416', hat: '#c86bff', style: 'tails' },
    { id: 'dog', n: '波波', e: '🐶', dog: 1 }
  ];
  var CITY = {
    ldn: { n: '🇬🇧 London', sky: ['#8ec9ff', '#fde9c8'], walls: ['#f6c86b', '#f29e7a', '#f7d9a8', '#9fd3c7', '#f4b6c2', '#c9e3a1', '#fff1c1'], hi: [2.6, 3.6],
      cars: [{ c: '#d62b2b', h: 1.55, w: .95, bus: 1 }, { c: '#1d1d1d', h: .7, w: .8 }, { c: '#e8e8e8', h: .62, w: .78 }, { c: '#3a6fd8', h: .6, w: .78 }, { c: '#8a8f99', h: .6, w: .8 }] },
    hk: { n: '🇭🇰 香港', sky: ['#7fb8f0', '#ffd9b8'], walls: ['#d9d4c7', '#a7c7c9', '#e8c9a7', '#c4cbd6', '#f0e0b0', '#b9d8b0', '#e6b8b8'], hi: [6, 10],
      cars: [{ c: '#e2232a', h: .68, w: .8, taxi: 1 }, { c: '#e2232a', h: .68, w: .8, taxi: 1 }, { c: '#2e9b4a', h: .95, w: .85, mini: 1 }, { c: '#f2f2f2', h: 1.55, w: .95, bus: 1 }, { c: '#2a2a2a', h: .62, w: .8 }] }
  };
  var rider = RIDERS[0], city = CITY[localStorage['skate-city'] || 'ldn'] ? localStorage['skate-city'] || 'ldn' : 'ldn';
  RIDERS.forEach(function (r) { if (r.id == localStorage['skate-rider']) rider = r });

  /* ---- start card: who rides + which city ---- */
  var pk = document.createElement('div');
  pk.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3vmin;background:linear-gradient(#8ec9ff,#ffe9c8);color:#223;z-index:4';
  function card() {
    var h = '<div style="font:800 5.5vmin -apple-system,sans-serif">🛹 邊個踩? Who rides?</div><div style="display:flex;gap:2.4vmin;flex-wrap:wrap;justify-content:center">';
    RIDERS.forEach(function (r, i) {
      h += '<button data-r="' + i + '" style="border:0;border-radius:3vmin;padding:2vmin 2.6vmin;background:' + (r == rider ? '#ffd34d' : '#fff') + ';box-shadow:0 .8vmin 0 #0002;font:700 3.6vmin -apple-system,sans-serif;color:#223;min-width:16vmin">' +
        '<span style="display:block;font-size:11vmin;line-height:1.15">' + r.e + '</span>' + r.n + '</button>';
    });
    h += '</div><div style="display:flex;gap:2vmin">';
    for (var k in CITY) h += '<button data-c="' + k + '" style="border:0;border-radius:2.4vmin;padding:1.6vmin 3.6vmin;font:700 3.6vmin -apple-system,sans-serif;background:' + (k == city ? '#223' : '#fff9') + ';color:' + (k == city ? '#fff' : '#223') + '">' + CITY[k].n + '</button>';
    h += '</div><div style="font-size:2.8vmin;opacity:.7;text-align:center">撳人物開始 Tap a rider to start<br>左右掃轉線避車 · 向上掃或撳中間跳 · 食金幣<br>Swipe left/right to dodge · swipe up or tap the middle to jump</div>';
    pk.innerHTML = h;
    pk.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { city = b.dataset.c; localStorage['skate-city'] = city; SFX('move'); card() } });
    pk.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { rider = RIDERS[+b.dataset.r]; localStorage['skate-rider'] = rider.id; pk.remove(); go() } });
  }
  card(); stage.appendChild(pk);
  $('#time').textContent = '⏱ 45';

  function go() {
    var C = CITY[city], c = document.createElement('canvas'); stage.appendChild(c);
    var x = c.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), w = W(), h = H();
    c.width = w * dpr; c.height = h * dpr; x.scale(dpr, dpr);
    var F = 6, yH = h * .36, S = Math.min(w * .26, h * .42), ZR = 2.4, FAR = 70, camX = 0;
    var lane = 0, rx = 0, jh = 0, jv = 0, hurt = 0, msg = '', msgT = 0, dist = 0, nextSpawn = 12, last = 0, t = 0, side = [[], []], lamp = 0;
    var objs = [];
    function k(z) { return F / (F + Math.max(z, -F + .5)) }
    function sy(z, y) { var kk = k(z); return yH + (h * 1.02 - yH) * kk - (y || 0) * kk * S }
    function sx(z, X) { return w / 2 + (X - camX) * k(z) * S }
    /* houses along both sides */
    function addHouse(s, z0) {
      var len = city == 'hk' ? rnd(4, 7) : rnd(2.4, 3.4);
      side[s].push({ z0: z0, z1: z0 + len, H: rnd(C.hi[0], C.hi[1]), c: pick(C.walls), sign: city == 'hk' && Math.random() < .6 ? pick(['#ff3b6b', '#ffd23f', '#3bd1ff', '#7dff6b']) : 0, sy: rnd(1.6, 4), door: pick(['#2d5aa8', '#c0392b', '#1e7d4f', '#2b2b2b', '#f2f2f2']) });
    }
    for (var s = 0; s < 2; s++) { var z = -2; while (z < FAR + 10) { addHouse(s, z); z = side[s][side[s].length - 1].z1 } }
    function quad(a, b, cc, d, col) { x.fillStyle = col; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(cc[0], cc[1]); x.lineTo(d[0], d[1]); x.closePath(); x.fill() }
    function P(X, z, y) { return [sx(z, X), sy(z, y)] }
    function face(X, z0, z1, y0, y1, col) { quad(P(X, z0, y0), P(X, z1, y0), P(X, z1, y1), P(X, z0, y1), col) }
    function drawHouse(hs, s) {
      var X = s ? 2.4 : -2.4, z0 = Math.max(hs.z0, -1), z1 = hs.z1;
      face(X, z0, z1, 0, hs.H, hs.c);
      x.globalAlpha = .18; face(X, z0, z1, 0, hs.H, '#000'); x.globalAlpha = 1;   /* side walls are a bit darker */
      face(X, z0, z1, hs.H - .18, hs.H, '#ffffffaa');                       /* white trim on top */
      var L = hs.z1 - hs.z0, cols = Math.max(2, Math.round(L / 1.1)), rows = Math.floor((hs.H - .6) / 1.0);
      for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) {
        var a = hs.z0 + L * (q + .3) / cols, b = hs.z0 + L * (q + .7) / cols; if (a < -1) continue;
        face(X, a, b, 1 + r * 1.0, 1.55 + r * 1.0, (r + q + Math.floor(hs.z0)) % 5 ? '#3b5c7a' : '#ffe9a6');
      }
      var dz = hs.z0 + L * .45; if (dz > -1) face(X, dz, dz + .45, 0, .85, hs.door);
      if (hs.sign && hs.z0 > 0) { var X2 = s ? X - .05 : X + .05; quad(P(X2, hs.z0 + .4, 2.2), P(X2 - (s ? .5 : -.5), hs.z0 + .4, hs.sy), P(X2 - (s ? .5 : -.5), hs.z0 + .4, hs.sy + 1.3), P(X2, hs.z0 + .4, hs.sy + 1.3), hs.sign) }
      /* front edge of the next block (only shows when it is taller) */
      quad(P(X, z0, 0), P(X + (s ? 3 : -3), z0, 0), P(X + (s ? 3 : -3), z0, hs.H), P(X, z0, hs.H), hs.c);
    }
    function drawCar(o) {
      var kk = k(o.z), cx = sx(o.z, o.X), by = sy(o.z), u = kk * S, cw = o.t.w * u, ch = o.t.h * u, col = o.hit ? '#999' : o.t.c;
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(cx - cw * .55, by - u * .04, cw * 1.1, u * .08);
      x.fillStyle = '#222'; x.fillRect(cx - cw * .45, by - u * .16, cw * .2, u * .16); x.fillRect(cx + cw * .25, by - u * .16, cw * .2, u * .16);
      if (o.t.bus) {
        x.fillStyle = col; x.fillRect(cx - cw / 2, by - ch - u * .1, cw, ch);
        x.fillStyle = '#2b3d52'; x.fillRect(cx - cw * .42, by - ch + u * .1, cw * .84, ch * .22); x.fillRect(cx - cw * .42, by - ch * .55, cw * .84, ch * .2);
        x.fillStyle = '#ffcc33'; x.fillRect(cx - cw * .3, by - u * .32, cw * .6, u * .1);
      } else {
        x.fillStyle = col; roundRect(cx - cw / 2, by - ch * .62 - u * .1, cw, ch * .62, u * .08);
        x.fillRect(cx - cw * .38, by - ch - u * .05, cw * .76, ch * .45);
        x.fillStyle = '#2b3d52'; x.fillRect(cx - cw * .32, by - ch + u * .02, cw * .64, ch * .3);
        if (o.t.taxi) { x.fillStyle = '#fff'; x.fillRect(cx - cw * .12, by - ch - u * .14, cw * .24, u * .1) }
        if (o.t.mini) { x.fillStyle = '#fff'; x.fillRect(cx - cw * .5, by - ch * .25, cw, ch * .08) }
      }
      x.fillStyle = '#ff2a2a'; x.fillRect(cx - cw * .46, by - ch * .45, cw * .12, u * .07); x.fillRect(cx + cw * .34, by - ch * .45, cw * .12, u * .07);
    }
    function roundRect(a, b, cw, ch, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + cw, b, a + cw, b + ch, r); x.arcTo(a + cw, b + ch, a, b + ch, r); x.arcTo(a, b + ch, a, b, r); x.arcTo(a, b, a + cw, b, r); x.fill() }
    function drawCone(o) { var u = k(o.z) * S, cx = sx(o.z, o.X), by = sy(o.z);
      x.fillStyle = '#ff7a1a'; x.beginPath(); x.moveTo(cx - u * .17, by); x.lineTo(cx + u * .17, by); x.lineTo(cx, by - u * .42); x.fill();
      x.fillStyle = '#fff'; x.fillRect(cx - u * .09, by - u * .24, u * .18, u * .06); x.fillStyle = '#ff7a1a'; x.fillRect(cx - u * .24, by - u * .03, u * .48, u * .05) }
    function drawCoin(o) { var u = k(o.z) * S, cx = sx(o.z, o.X), by = sy(o.z, .35 + Math.sin(t * .1 + o.z) * .05), r = u * (o.v > 1 ? .2 : .13), sq = Math.abs(Math.cos(t * .08 + o.z));
      if (o.v > 1) { x.font = (r * 2.4) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⭐', cx, by); return }
      x.fillStyle = '#e0a800'; x.beginPath(); x.ellipse(cx, by, r * Math.max(.25, sq), r, 0, 0, 7); x.fill();
      x.fillStyle = '#ffd84a'; x.beginPath(); x.ellipse(cx, by, r * .72 * Math.max(.25, sq), r * .72, 0, 0, 7); x.fill() }
    function drawRider() {
      var u = k(ZR) * S, cx = sx(ZR, rx), gy0 = sy(ZR), by = sy(ZR, jh), lean = (lane - rx) * -.35;
      x.fillStyle = 'rgba(0,0,0,' + (.3 - Math.min(.2, jh * .2)) + ')'; x.beginPath(); x.ellipse(cx, gy0, u * .3 * (1 - jh * .2), u * .06, 0, 0, 7); x.fill();
      if (hurt > 0 && t % 8 < 4) return;
      x.save(); x.translate(cx, by); x.rotate(lean);
      x.fillStyle = '#f2c14e'; roundRect(-u * .26, -u * .07, u * .52, u * .06, u * .03);   /* board */
      x.fillStyle = '#333'; x.beginPath(); x.arc(-u * .18, -u * .005, u * .035, 0, 7); x.arc(u * .18, -u * .005, u * .035, 0, 7); x.fill();
      if (rider.dog) {
        var o = -u * .08;
        x.fillStyle = '#e39a5c'; x.beginPath(); x.ellipse(0, o - u * .2, u * .2, u * .17, 0, 0, 7); x.fill();
        x.fillStyle = '#f8cf9f'; x.beginPath(); x.arc(0, o - u * .42, u * .15, 0, 7); x.fill();
        x.fillStyle = '#e39a5c'; x.beginPath(); x.moveTo(-u * .14, o - u * .48); x.lineTo(-u * .1, o - u * .64); x.lineTo(-u * .02, o - u * .53); x.fill();
        x.beginPath(); x.moveTo(u * .14, o - u * .48); x.lineTo(u * .1, o - u * .64); x.lineTo(u * .02, o - u * .53); x.fill();
        x.fillStyle = '#fdf1de'; x.beginPath(); x.arc(Math.sin(t * .3) * u * .05, o - u * .32, u * .08, 0, 7); x.fill();   /* fluffy tail */
        x.fillStyle = '#c97c43'; x.fillRect(-u * .14, o - u * .06, u * .07, u * .06); x.fillRect(u * .07, o - u * .06, u * .07, u * .06);
      } else {
        var crouch = jh > .05 ? .82 : .9 + Math.sin(t * .15) * .02, R = rider;
        x.fillStyle = R.pants; x.fillRect(-u * .12, -u * .5 * crouch, u * .09, u * .44 * crouch); x.fillRect(u * .03, -u * .5 * crouch, u * .09, u * .44 * crouch);
        x.fillStyle = '#fff'; x.fillRect(-u * .14, -u * .1, u * .11, u * .05); x.fillRect(u * .03, -u * .1, u * .11, u * .05);
        var ty = -u * .5 * crouch;
        x.fillStyle = R.shirt; roundRect(-u * .16, ty - u * .38, u * .32, u * .42, u * .06);
        x.save(); x.translate(-u * .15, ty - u * .3); x.rotate(.9 + Math.sin(t * .1) * .1); x.fillRect(0, -u * .04, u * .26, u * .08); x.restore();
        x.save(); x.translate(u * .15, ty - u * .3); x.rotate(-.9 - Math.sin(t * .1) * .1); x.fillRect(-u * .26, -u * .04, u * .26, u * .08); x.restore();
        if (R.style == 'bag') { x.fillStyle = '#3a3f4a'; roundRect(-u * .11, ty - u * .33, u * .22, u * .26, u * .04) }
        var hy = ty - u * .5;
        if (R.style == 'long') { x.fillStyle = R.hair; x.fillRect(-u * .1, hy, u * .2, u * .2) }
        if (R.style == 'tails') { x.fillStyle = R.hair; x.beginPath(); x.arc(-u * .13, hy + u * .06, u * .05, 0, 7); x.arc(u * .13, hy + u * .06, u * .05, 0, 7); x.fill() }
        x.fillStyle = '#f1c7a0'; x.fillRect(-u * .04, hy + u * .05, u * .08, u * .06);
        x.fillStyle = R.hair; x.beginPath(); x.arc(0, hy, u * .11, 0, 7); x.fill();
        x.fillStyle = R.hat; x.beginPath(); x.arc(0, hy - u * .015, u * .12, Math.PI, 0); x.fill();   /* helmet */
      }
      x.restore();
      x.font = 'bold ' + (u * .13) + 'px -apple-system,sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff';
      x.fillText(rider.n, cx, by - u * (rider.dog ? .82 : 1.16));
    }
    function spawn() {
      var lv0 = D, r = Math.random(), lanes = [-1, 0, 1].sort(function () { return Math.random() - .5 }), z = FAR;
      if (r < lv(.45, .6)) { var tt = pick(C.cars); objs.push({ k: 'car', X: lanes[0], z: z, v: rnd(2, 6), t: tt });
        if (Math.random() < lv(.05, .35)) objs.push({ k: 'car', X: lanes[1], z: z + 3, v: rnd(2, 6), t: pick(C.cars) }) }
      else if (r < .7) objs.push({ k: 'cone', X: lanes[0], z: z });
      for (var i = 0; i < 3; i++) objs.push({ k: 'coin', X: lanes[2], z: z + i * 2.2, v: 1 });
      if (Math.random() < .15) objs.push({ k: 'coin', X: lanes[2], z: z + 7, v: 5 });
    }
    function say(m) { msg = m; msgT = 35 }
    /* controls */
    var t0 = null;
    function down(e) { e.preventDefault(); var p = e.touches ? e.touches[0] : e; t0 = [p.clientX, p.clientY] }
    function up(e) {
      if (!t0) return; e.preventDefault(); var p = e.changedTouches ? e.changedTouches[0] : e, dx = p.clientX - t0[0], dy = p.clientY - t0[1]; t0 = null;
      if (Math.abs(dx) > 25 && Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 1 : -1);
      else if (dy < -25) hop();
      else { var r = c.getBoundingClientRect(), fx = (p.clientX - r.left) / r.width; if (fx < .3) steer(-1); else if (fx > .7) steer(1); else hop() }
    }
    function steer(d) { var n = Math.max(-1, Math.min(1, lane + d)); if (n != lane) { lane = n; SFX('move') } }
    function hop() { if (jh <= 0.001) { jv = 4.6; SFX('jump') } }
    function key(e) { if (e.key == 'ArrowLeft') steer(-1); else if (e.key == 'ArrowRight') steer(1); else if (e.key == 'ArrowUp' || e.key == ' ') hop() }
    c.addEventListener('touchstart', down); c.addEventListener('touchend', up); c.addEventListener('touchmove', function (e) { e.preventDefault() });
    c.addEventListener('mousedown', down); c.addEventListener('mouseup', up); document.addEventListener('keydown', key);
    cleanup = function () { document.removeEventListener('keydown', key) };

    function frame(now) {
      var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; t++;
      var v = lv(13, 22) * (1 + el() / 70), dz = v * dt; dist += dz;
      rx += (lane - rx) * Math.min(1, dt * 12); camX = rx * .45;
      if (jh > 0 || jv > 0) { jv -= 13 * dt; jh = Math.max(0, jh + jv * dt); if (jh == 0) { jv = 0; SFX('land') } }
      if (hurt > 0) hurt--;
      if (dist > nextSpawn) { spawn(); nextSpawn = dist + lv(10, 6.5) }
      /* sky + road */
      var g = x.createLinearGradient(0, 0, 0, yH); g.addColorStop(0, C.sky[0]); g.addColorStop(1, C.sky[1]); x.fillStyle = g; x.fillRect(0, 0, w, yH + 2); x.fillStyle = city == 'hk' ? '#c5cfd8' : '#e4d6c3'; x.fillRect(0, yH, w, h - yH);
      if (city == 'hk') { x.fillStyle = '#7aa58a'; x.beginPath(); x.moveTo(0, yH); x.quadraticCurveTo(w * .2, yH - h * .14, w * .45, yH - h * .05); x.quadraticCurveTo(w * .7, yH - h * .16, w, yH); x.fill() }
      else { x.fillStyle = '#b9c7d6'; x.fillRect(w * .44, yH - h * .09, w * .03, h * .09); x.fillRect(w * .5, yH - h * .06, w * .05, h * .06); x.beginPath(); x.arc(w * .58, yH, h * .04, Math.PI, 0); x.fill() }
      quad(P(-2.4, -2, 0), P(2.4, -2, 0), P(2.4, 400, 0), P(-2.4, 400, 0), '#c9c4bb');
      quad(P(-1.6, -2, 0), P(1.6, -2, 0), P(1.6, 400, 0), P(-1.6, 400, 0), '#55595f');
      var off = dist % 4;
      for (var i = 0; i < 18; i++) { var za = i * 4 - off; if (za < -1.5) continue; [-.5, .5].forEach(function (lx) { quad(P(lx - .03, za, 0), P(lx + .03, za, 0), P(lx + .03, za + 1.6, 0), P(lx - .03, za + 1.6, 0), '#f4f1e6') }) }
      /* houses, far first */
      for (var s = 0; s < 2; s++) {
        var arr = side[s]; arr.forEach(function (hs) { hs.z0 -= dz; hs.z1 -= dz });
        while (arr.length && arr[0].z1 < -1) arr.shift();
        while (arr[arr.length - 1].z1 < FAR + 10) addHouse(s, arr[arr.length - 1].z1);
        for (var j = arr.length - 1; j >= 0; j--) if (arr[j].z0 < FAR) drawHouse(arr[j], s);
      }
      lamp = (lamp + dz) % 8;
      for (var q = 0; q < 9; q++) { var lz = q * 8 - lamp; if (lz < -1) continue; [-1.9, 1.9].forEach(function (lx) { var a = P(lx, lz, 0), b = P(lx, lz, 2.6); x.strokeStyle = '#3a3f48'; x.lineWidth = Math.max(1, k(lz) * S * .05); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.fillStyle = '#ffe9a6'; x.beginPath(); x.arc(b[0], b[1], k(lz) * S * .07, 0, 7); x.fill() }) }
      /* objects: move, hit test, draw far → near with the rider in between */
      objs.forEach(function (o) { o.z -= dz - (o.k == 'car' ? o.v * dt : 0);
        if (!o.hit && Math.abs(o.z - ZR) < (o.k == 'car' ? .7 : .45) && Math.abs(o.X - rx) < .55) {
          if (o.k == 'coin') { o.hit = 1; o.gone = 1; setScore(score + o.v); SFX(o.v > 1 ? 'star' : 'coin'); if (o.v > 1) say('+5 ⭐') }
          else if (o.k == 'cone' && jh > .3) { o.hit = 1; setScore(score + 1); say('好跳! +1') }
          else if (hurt <= 0) { o.hit = 1; hurt = 50; SFX('ouch'); setScore(Math.max(0, score - 3)); say('哎呀! −3') }
        } });
      objs = objs.filter(function (o) { return o.z > -2 && !o.gone });
      objs.sort(function (a, b) { return b.z - a.z });
      var drawn = false;
      objs.forEach(function (o) { if (!drawn && o.z < ZR) { drawRider(); drawn = true } if (o.z > FAR) return; o.k == 'car' ? drawCar(o) : o.k == 'cone' ? drawCone(o) : drawCoin(o) });
      if (!drawn) drawRider();
      if (msgT > 0) { msgT--; x.fillStyle = '#fff'; x.strokeStyle = '#0006'; x.lineWidth = 4; x.font = 'bold ' + (h * .06) + 'px -apple-system,sans-serif'; x.textAlign = 'center'; x.strokeText(msg, w / 2, h * .3); x.fillText(msg, w / 2, h * .3) }
      if (el() < 4) { x.fillStyle = '#223'; x.font = (h * .035) + 'px -apple-system,sans-serif'; x.textAlign = 'center'; x.fillText('⬅️ ➡️ 掃轉線避車  ·  ⬆️ 掃上 / 撳中間 跳過雪糕筒  ·  食金幣 🪙', w / 2, h * .08) }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame); clock(45);
  }
};
