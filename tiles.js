/* 今日相框 · Today's frame (page id ptile)
   A warm wooden frame holding a row of little cartoon tiles, like a tile picture frame:
   - 4 family faces cut from our own photos (faces.json boxes), drawn as cartoons on a canvas
   - today's weather as a cute character, today's calendar events (or festival / bank holiday)
   - cute pictures picked by the weather, the season and the events, plus 波波
   Faces stay the same all day (picked by date); tap the wood for a new set, tap a face to see the real photo.
   Uses globals from index.html: PHOTOS, FACES, W, CAL, HOL, kindOf, kindByName, festOn, cuteWx, cuteKind, evDate, dayKey, pad.
   Test with ?tiles=rain|snow|sunny|night (weather) and ?tilesev=birthday|football|xmas (an event). */
(function () {
  var Q = new URLSearchParams(location.search);
  var css =
    '#tilep{overflow:hidden;background:radial-gradient(520px 420px at 12% 18%,rgba(255,226,170,.55),rgba(255,226,170,0) 70%),linear-gradient(180deg,#e9e0d3 0%,#ddd1c1 62%,#cdbfae 74%);font-family:-apple-system,"PingFang HK","Helvetica Neue",sans-serif;color:#4a3426}' +
    '#tilep .lamp{position:absolute;left:70px;top:40px;width:150px;height:76px;border-radius:150px 150px 10px 10px;background:linear-gradient(#f4ece0,#d9cdbb);box-shadow:0 30px 80px 30px rgba(255,220,150,.35)}' +
    '#tilep .lamp:after{content:"";position:absolute;left:72px;top:76px;width:6px;height:520px;background:#b9ab98}' +
    '#tilep .art{position:absolute;right:120px;top:60px;width:170px;height:130px;border:8px solid #3a2a20;background:linear-gradient(135deg,#efe9df,#cfc6b8);box-shadow:0 8px 18px rgba(0,0,0,.18)}' +
    '#tilep .art:after{content:"";position:absolute;left:40px;top:30px;width:60px;height:50px;background:#3a2a20;border-radius:30px 30px 0 0;opacity:.75}' +
    '#tilep .day{position:absolute;left:300px;right:330px;top:70px;text-align:center}' +
    '#tilep .day b{display:block;font:600 54px/1.1 "Songti TC","Noto Serif CJK TC",Georgia,serif;color:#5a3a26;letter-spacing:2px}' +
    '#tilep .day span{display:block;margin-top:10px;font-size:24px;color:#8a6c55;letter-spacing:1px}' +
    '#tilep .table{position:absolute;left:-40px;right:-40px;bottom:0;height:250px;border-radius:50% 50% 0 0/40px 40px 0 0;background:repeating-linear-gradient(178deg,rgba(0,0,0,0) 0 9px,rgba(80,40,10,.07) 9px 11px),linear-gradient(#c08a5a,#a06a3e 60%,#8a5a34)}' +
    '#tilep .frame{position:absolute;left:73px;top:205px;width:1220px;height:690px;box-sizing:border-box;padding:38px;border-radius:34px;cursor:pointer;' +
      'background:repeating-linear-gradient(92deg,rgba(255,255,255,0) 0 13px,rgba(255,220,180,.06) 13px 15px,rgba(0,0,0,.08) 15px 18px),linear-gradient(160deg,#6b3f28,#4a2817 45%,#5b3420 70%,#3b1f12);' +
      'box-shadow:0 34px 50px -10px rgba(50,25,10,.55),0 6px 10px rgba(0,0,0,.25),inset 0 2px 2px rgba(255,210,170,.35),inset 0 -3px 4px rgba(0,0,0,.4)}' +
    '#tilep .mat{position:relative;width:100%;height:100%;border-radius:12px;background:linear-gradient(#fbfaf7,#f1eee8);box-shadow:inset 0 5px 14px rgba(60,30,10,.28),inset 0 0 0 2px rgba(0,0,0,.05);display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:26px 44px;padding:20px 40px;box-sizing:border-box;cursor:default}' +
    '#tilep .tl{width:226px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#tilep .sq{position:relative;width:226px;height:226px;box-sizing:border-box;padding:10px;border-radius:8px;background:#fffdf8;box-shadow:0 2px 3px rgba(0,0,0,.12),0 10px 18px -6px rgba(60,30,10,.35),inset 0 0 0 1px rgba(0,0,0,.06);animation:tlIn .7s cubic-bezier(.2,1.4,.4,1) both}' +
    '#tilep .tl.lift .sq{animation:tlLift 1.6s ease-in-out}' +
    '#tilep .in{position:relative;width:100%;height:100%;border-radius:4px;overflow:hidden;display:flex;align-items:center;justify-content:center;flex-direction:column}' +
    '#tilep canvas,#tilep .real{width:100%;height:100%;display:block}' +
    '#tilep .real{position:absolute;left:0;top:0;object-fit:cover;opacity:0;transition:opacity .6s}#tilep .tl.show .real{opacity:1}' +
    '#tilep .emo{font-size:118px;line-height:1;font-family:"Apple Color Emoji","Noto Color Emoji",sans-serif}' +
    '#tilep .emo.sm{font-size:84px}' +
    '#tilep .stk{position:absolute;font-size:52px;line-height:1;font-family:"Apple Color Emoji","Noto Color Emoji",sans-serif;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25));animation:tlWig 3.5s ease-in-out infinite}' +
    '#tilep .tt{margin-top:7px;font-size:20px;line-height:1.25;color:#7a5f4c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#tilep .tt b{color:#4a3426}' +
    '#tilep .wx .wxi{transform:scale(1.5);margin:14px 0 18px}#tilep .wx svg{width:110px!important;height:110px!important}#tilep .wx .num{font:600 30px/1 -apple-system,sans-serif;color:#4a3426;margin-top:-6px}' +
    '#tilep .ev .t2{font:600 22px/1.2 -apple-system,sans-serif;color:#4a3426;margin-top:8px;padding:0 8px;max-height:54px;overflow:hidden}' +
    '#tilep .pom svg{width:190px;height:200px}' +
    '#tilep .hint{position:absolute;left:0;right:0;bottom:44px;text-align:center;font-size:19px;color:rgba(255,240,225,.85);letter-spacing:1px}' +
    '@keyframes tlIn{from{transform:translateY(24px) scale(.85);opacity:0}}' +
    '@keyframes tlLift{0%,100%{transform:none}40%{transform:translateY(-14px) rotate(-2deg)}70%{transform:translateY(-6px) rotate(1deg)}}' +
    '@keyframes tlWig{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var box = document.getElementById('tilep'); if (!box) return;
  var ZH_D = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var EN_D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var EN_M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WX_ZH = { sunny: '晴天', night: '晴朗夜', partly: '間中有陽光', nightcloud: '多雲夜', cloudy: '多雲', fog: '有霧', rain: '有雨', snow: '落雪', thunder: '雷暴', windy: '大風' };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rng(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
  var shuffleN = 0;   // taps on the wood

  /* ---------- today: weather kind, temperature, events ---------- */
  function weatherToday() {
    var f = Q.get('tiles');
    if (typeof W === 'undefined' || !W || !W.daily) return { k: f || 'cloudy', hi: null, lo: null, now: null };
    var c = W.current || {}, dl = W.daily;
    var k = f || cuteKind(c.weather_code, c.wind_speed_10m || 0, c.is_day);
    return { k: k, hi: Math.round(dl.temperature_2m_max[0]), lo: Math.round(dl.temperature_2m_min[0]), now: c.temperature_2m != null ? Math.round(c.temperature_2m) : null, pp: dl.precipitation_probability_max ? dl.precipitation_probability_max[0] : 0 };
  }
  function eventsToday() {
    var out = [], now = new Date(), tk = dayKey(now);
    var fe = Q.get('tilesev');
    if (fe) { var kb = kindByName(fe); out.push({ title: fe === 'birthday' ? '生日 Birthday' : fe === 'football' ? 'Football 踢波' : fe, time: '4:00pm', kind: kb }); }
    if (typeof CAL !== 'undefined' && CAL && CAL.events && !calSample) {
      CAL.events.forEach(function (e) {
        var s = evDate(e.start), en = e.end ? evDate(e.end) : s;
        var on = e.allDay ? dayKey(s) <= tk && dayKey(en) >= tk : dayKey(s) === tk;
        if (on) out.push({ title: e.title || '', time: e.allDay ? '全日' : s.getHours() % 12 + (s.getHours() % 12 === 0 ? 12 : 0) + ':' + pad(s.getMinutes()) + (s.getHours() < 12 ? 'am' : 'pm'), kind: kindOf(e.title || ''), at: e.allDay ? 0 : s.getTime() });
      });
      out.sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
    }
    var f = festOn(now);
    if (f) out.unshift({ title: f[1] + ' ' + f[2], time: '', kind: kindByName(f[0]) });
    var ds = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    if (typeof HOL !== 'undefined' && HOL.uk[ds] && !f) out.push({ title: HOL.uk[ds], time: 'Bank holiday', kind: kindByName('holiday') });
    if (typeof HOL !== 'undefined' && HOL.hk[ds] && !f) out.push({ title: '香港 ' + HOL.hk[ds], time: 'HK holiday', kind: null, emo: '🇭🇰' });
    return out;
  }

  /* ---------- cute pictures and face stickers that fit today ---------- */
  function cuteFor(wx, evs, month, temp) {
    var a = [];
    evs.forEach(function (e) {
      var k = e.kind && e.kind[0];
      if (k === 'birthday') a.push(['🎁', '生日禮物'], ['🎈', '氣球']);
      else if (k === 'xmas') a.push(['🎅', '聖誕老人'], ['🦌', '馴鹿']);
      else if (k === 'football') a.push(['🥅', '入波！']);
      else if (k === 'cny') a.push(['🧧', '利是'], ['🍊', '大桔大利']);
      else if (k === 'halloween') a.push(['🎃', '南瓜']);
      else if (k === 'swim') a.push(['🐬', '海豚']);
      else if (k === 'holiday') a.push(['🧳', '去旅行']);
    });
    var W2 = {
      rain: [['☔', '帶遮呀'], ['🐸', '青蛙仔'], ['🦆', '鴨仔踩水']], thunder: [['⚡', '行雷'], ['🐸', '青蛙仔']],
      snow: [['⛄', '雪人'], ['🐧', '企鵝']], fog: [['🐑', '綿羊'], ['🦉', '貓頭鷹']],
      sunny: [['🌻', '向日葵'], ['🐝', '蜜蜂'], ['🦋', '蝴蝶']], partly: [['🌷', '鬱金香'], ['🐞', '瓢蟲']],
      cloudy: [['🐑', '綿羊'], ['🫖', '飲杯茶']], windy: [['🪁', '放風箏'], ['🍃', '落葉']],
      night: [['🦉', '貓頭鷹'], ['🌙', '月亮']], nightcloud: [['🦉', '貓頭鷹'], ['🧸', '早唞']]
    };
    a = a.concat(W2[wx] || W2.cloudy);
    if (temp != null && temp <= 6) a.push(['🧣', '凍呀，戴頸巾'], ['☕', '熱朱古力']);
    if (month === 11) a.push(['🎄', '聖誕樹'], ['🍪', '薑餅']);
    if (month === 9) a.push(['🍂', '秋天']);
    if (month >= 2 && month <= 4) a.push(['🌸', '春天']);
    return a;
  }
  function stickerFor(wx, evs, month, temp) {
    var k = evs.length && evs[0].kind ? evs[0].kind[0] : '';
    if (k === 'birthday' || k === 'party') return '🥳';
    if (k === 'xmas' || (month === 11 && new Date().getDate() >= 1)) return '🎄';
    if (k === 'cny') return '🧧';
    if (k === 'football') return '⚽';
    if (wx === 'rain' || wx === 'thunder') return '☔';
    if (wx === 'snow') return '❄️';
    if (temp != null && temp <= 6) return '🧣';
    if (wx === 'sunny') return '😎';
    return '💛';
  }

  /* ---------- faces from our photos, as cartoons ---------- */
  function pickFaces(n, seed) {
    var list = [];
    (typeof PHOTOS !== 'undefined' ? PHOTOS : []).forEach(function (p) {
      var f = (typeof FACES !== 'undefined' && FACES[p.src.split('/').pop()]) || [];
      f.forEach(function (b) { if (b[2] - b[0] >= 0.05) list.push({ p: p, b: b, a: (b[2] - b[0]) * (b[3] - b[1]) }); });
    });
    var r = rng(seed), used = {}, out = [];
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
    for (var q = 0; q < list.length && out.length < n; q++) { if (used[list[q].p.src]) continue; used[list[q].p.src] = 1; out.push(list[q]); }
    return out;
  }
  var cartoonCache = {};
  function cartoon(face, cv, real) {
    var key = face.p.src + face.b.join(',');
    var img = new Image();
    img.onload = function () {
      var iw = img.naturalWidth, ih = img.naturalHeight, b = face.b;
      var fw = (b[2] - b[0]) * iw, fh = (b[3] - b[1]) * ih, side = Math.min(Math.max(fw, fh) * 2.1, iw, ih);
      var cx = (b[0] + b[2]) / 2 * iw, cy = (b[1] + b[3]) / 2 * ih + fh * 0.18;
      var sx = Math.max(0, Math.min(iw - side, cx - side / 2)), sy = Math.max(0, Math.min(ih - side, cy - side / 2));
      real.style.objectPosition = (sx / Math.max(1, iw - side) * 100) + '% ' + (sy / Math.max(1, ih - side) * 100) + '%';
      real.src = face.p.src;
      var S = 240; cv.width = cv.height = S;
      var ctx = cv.getContext('2d');
      if (cartoonCache[key]) { ctx.putImageData(cartoonCache[key], 0, 0); return; }
      // soften: draw small then big (smooths skin and background like a painted cartoon)
      var sm = document.createElement('canvas'); sm.width = sm.height = 80;
      sm.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, 80, 80);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(sm, 0, 0, S, S);
      var soft = ctx.getImageData(0, 0, S, S);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, S, S);
      var sharp = ctx.getImageData(0, 0, S, S), d = soft.data, s = sharp.data, L = new Float32Array(S * S), i, x, y;
      for (i = 0; i < S * S; i++) L[i] = s[i * 4] * 0.3 + s[i * 4 + 1] * 0.59 + s[i * 4 + 2] * 0.11;
      var lv = 6, step = 255 / (lv - 1);
      for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
        i = y * S + x;
        // mix soft + sharp, brighten, boost colour, then flatten into a few colour steps
        var r = d[i * 4] * 0.65 + s[i * 4] * 0.35, g = d[i * 4 + 1] * 0.65 + s[i * 4 + 1] * 0.35, bl = d[i * 4 + 2] * 0.65 + s[i * 4 + 2] * 0.35;
        var m = (r + g + bl) / 3; r = m + (r - m) * 1.45; g = m + (g - m) * 1.45; bl = m + (bl - m) * 1.45;
        r = r * 1.08 + 14; g = g * 1.08 + 14; bl = bl * 1.08 + 14;
        r = Math.round(r / step) * step; g = Math.round(g / step) * step; bl = Math.round(bl / step) * step;
        var e = 0;
        if (x > 0 && y > 0 && x < S - 1 && y < S - 1) {
          var gx = L[i - S + 1] + 2 * L[i + 1] + L[i + S + 1] - L[i - S - 1] - 2 * L[i - 1] - L[i + S - 1];
          var gy = L[i + S - 1] + 2 * L[i + S] + L[i + S + 1] - L[i - S - 1] - 2 * L[i - S] - L[i - S + 1];
          e = Math.sqrt(gx * gx + gy * gy);
        }
        var k = e > 200 ? 0.3 : e > 130 ? 0.65 : 1;   // dark outlines on strong edges
        d[i * 4] = Math.min(255, Math.max(0, r)) * k + (1 - k) * 60; d[i * 4 + 1] = Math.min(255, Math.max(0, g)) * k + (1 - k) * 38; d[i * 4 + 2] = Math.min(255, Math.max(0, bl)) * k + (1 - k) * 28;
      }
      ctx.putImageData(soft, 0, 0); cartoonCache[key] = soft;
    };
    img.src = face.p.src;
  }

  /* ---------- draw the frame ---------- */
  var lastKey = '', tiles = [];
  function render(force) {
    var now = new Date(), wx = weatherToday(), evs = eventsToday(), month = now.getMonth();
    var key = now.toDateString() + wx.k + wx.hi + evs.map(function (e) { return e.title; }).join('|') + shuffleN + (typeof PHOTOS !== 'undefined' ? PHOTOS.length : 0) + Object.keys(typeof FACES !== 'undefined' ? FACES : {}).length;
    if (key === lastKey && !force) return; lastKey = key;
    var temp = wx.now != null ? wx.now : wx.lo;
    var seed = (now.getFullYear() * 400 + month * 32 + now.getDate()) * 7 + shuffleN * 131;
    var faces = pickFaces(4, seed), stk = stickerFor(wx.k, evs, month, temp);
    var cute = cuteFor(wx.k, evs, month, temp), r = rng(seed + 3);
    for (var i = cute.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = cute[i]; cute[i] = cute[j]; cute[j] = t; }
    var seen = {}; cute = cute.filter(function (c) { if (seen[c[0]]) return false; seen[c[0]] = 1; return true; });

    var T = [];   // {html, cap, face}
    faces.forEach(function (f, n) {
      var corner = n % 2 ? 'right:-14px;top:-16px' : 'left:-14px;top:-16px';
      T.push({ face: f, html: '<canvas></canvas><img class="real" alt="">', stk: n === 0 || n === 2 ? '<i class="stk" style="' + corner + ';animation-delay:-' + n + 's">' + stk + '</i>' : '', cap: esc(f.p.when || '') + (f.p.place ? ' · ' + esc(f.p.place) : '') });
    });
    T.push({ cls: 'wx', html: '<div class="wxi">' + cuteWx(wx.k, 0, 110) + '</div>' + '<div class="num">' + (wx.hi != null ? wx.hi + '° / ' + wx.lo + '°' : '') + '</div>', cap: '<b>' + (WX_ZH[wx.k] || '') + '</b>' + (wx.pp >= 40 ? ' · 💧' + wx.pp + '%' : '') });
    evs.slice(0, 2).forEach(function (e) {
      var em = e.emo || (e.kind ? e.kind[2] : '📅');
      T.push({ cls: 'ev', html: '<div class="emo sm">' + em + '</div><div class="t2">' + esc(e.title) + '</div>', cap: e.time ? '<b>' + esc(e.time) + '</b>' : '今日' });
    });
    var need = 8 - T.length - 1;   // last tile is 波波
    for (var c = 0; c < need && c < cute.length; c++) T.push({ html: '<div class="emo">' + cute[c][0] + '</div>', cap: cute[c][1] });
    if (window.Cute && Cute.pomFront) T.push({ cls: 'pom', html: Cute.pomFront, cap: '波波' });
    T = T.slice(0, 8);

    var BG = ['#fde8e4', '#e5f1fb', '#fff3d6', '#e8f5e4', '#f1e8fb', '#fdeedd', '#e4f4f2', '#fbe5ef'];
    var h = '<div class="lamp"></div><div class="art"></div>' +
      '<div class="day"><b>' + (month + 1) + '月' + now.getDate() + '日 ' + ZH_D[now.getDay()] + '</b><span>' + EN_D[now.getDay()] + ' ' + now.getDate() + ' ' + EN_M[month] + (temp != null ? ' · Northwood ' + temp + '°' : '') + '</span></div>' +
      '<div class="table"></div><div class="frame" id="tlFrame"><div class="mat">';
    T.forEach(function (t, n) {
      var bg = t.face ? '#fff' : BG[(n + now.getDate()) % BG.length];
      h += '<div class="tl" data-n="' + n + '"><div class="sq" style="animation-delay:' + (n * 0.08).toFixed(2) + 's"><div class="in ' + (t.cls || '') + '" style="background:' + bg + '">' + t.html + '</div>' + (t.stk || '') + '</div><div class="tt">' + t.cap + '</div></div>';
    });
    h += '</div></div><div class="hint">撳木框換一批相 · Tap the wood for new faces</div>';
    box.innerHTML = h;
    tiles = box.querySelectorAll('.tl');
    T.forEach(function (t, n) { if (t.face) cartoon(t.face, tiles[n].querySelector('canvas'), tiles[n].querySelector('.real')); });
  }
  box.addEventListener('click', function (e) {
    var tl = e.target.closest('.tl');
    if (tl) { if (tl.querySelector('.real')) { tl.classList.toggle('show'); setTimeout(function () { tl.classList.remove('show'); }, 8000); } else { tl.classList.remove('lift'); void tl.offsetWidth; tl.classList.add('lift'); } return; }
    if (e.target.closest('#tlFrame') && !e.target.closest('.mat')) { shuffleN++; render(true); }
  });
  // one tile gives a little hop every few seconds, while the page is showing
  setInterval(function () {
    var pg = document.getElementById('ptile'); if (!tiles.length || !pg) return;
    var r = pg.getBoundingClientRect(); if (r.right <= 0 || r.left >= innerWidth) return;
    var t = tiles[Math.floor(Math.random() * tiles.length)]; t.classList.remove('lift'); void t.offsetWidth; t.classList.add('lift');
  }, 4500);
  // photos, faces, weather and the calendar load at different times: check every few seconds, redraw only when something changed
  setTimeout(function () { render(); }, 1500);
  setInterval(function () { render(); }, 5000);
})();
