/* Birthday party theme across every page, for set days only (CONFIG.party).
   eve = countdown ("tomorrow"), day = full celebration. Switches itself off after the last day.
   Test with ?party=eve or ?party=day. */
(function () {
  var P = (window.CONFIG && CONFIG.party) || {};
  var q = new URLSearchParams(location.search).get('party');
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function mode() { if (q === 'eve' || q === 'day') return q; var t = ymd(new Date()); return t === P.day ? 'day' : t === P.eve ? 'eve' : ''; }
  var who = P.who || '媽媽', en = P.en || 'Mum';

  var css =
    '#party{position:fixed;inset:0;z-index:44;pointer-events:none;overflow:hidden}#party *{pointer-events:none}' +
    'body.night #party{display:none}' +
    '#party .bunt{position:absolute;left:0;right:0;top:0;height:34px;transform-origin:50% 0;animation:pySway 6s ease-in-out infinite alternate}' +
    '#party .pill{position:absolute;left:50%;top:44px;transform:translateX(-50%);white-space:nowrap;font:700 22px/1.2 -apple-system,"PingFang HK",sans-serif;color:#fff;' +
      'padding:6px 24px;border-radius:40px;background:linear-gradient(90deg,#d0467f,#f08bb3 50%,#f3b649);box-shadow:0 6px 22px rgba(208,70,127,.45);animation:pyBob 3s ease-in-out infinite alternate}' +
    '#party .pill small{font-weight:600;font-size:17px;opacity:.92;margin-left:10px}' +
    '#party .glow{position:absolute;inset:0;box-shadow:inset 0 0 60px 6px rgba(240,120,170,.35);animation:pyGlow 4s ease-in-out infinite alternate}' +
    '#party .cf{position:absolute;top:-20px;width:9px;height:14px;border-radius:2px;opacity:.85;animation:pyFall linear infinite}' +
    '#party .sp{position:absolute;font-size:22px;animation:pyTw 3s ease-in-out infinite}' +
    '#party .hello{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(40,10,30,.55);' +
      'color:#fff;text-align:center;font:800 120px/1.1 -apple-system,"PingFang HK",sans-serif;text-shadow:0 6px 30px rgba(240,100,160,.8);animation:pyHello 7s ease both}' +
    '#party .hello small{display:block;font-size:52px;font-weight:700;margin-top:18px}#party .hello .ck{font-size:150px;animation:pyBob 1s ease-in-out infinite alternate}' +
    'body.phone #party .pill{font-size:17px;padding:8px 16px;top:auto;bottom:calc(env(safe-area-inset-bottom) + 40px)}body.phone #party .pill small{display:block;margin:2px 0 0;font-size:13px;text-align:center}' +
    'body.phone #party .hello{font-size:64px}body.phone #party .hello small{font-size:28px}' +
    '@keyframes pySway{from{transform:rotate(-.6deg)}to{transform:rotate(.6deg)}}' +
    '@keyframes pyBob{from{transform:translate(-50%,0)}to{transform:translate(-50%,-6px)}}' +
    '#party .hello .ck{display:inline-block}@keyframes pyGlow{from{opacity:.5}to{opacity:1}}' +
    '@keyframes pyFall{0%{transform:translate3d(0,0,0) rotate(0)}100%{transform:translate3d(var(--dx),110vh,0) rotate(720deg)}}' +
    '@keyframes pyTw{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}' +
    '@keyframes pyHello{0%{opacity:0;transform:scale(.7)}12%{opacity:1;transform:scale(1)}85%{opacity:1}100%{opacity:0}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var layer = null, timer = null, cur = '';
  function rand(a, b) { return a + Math.random() * (b - a); }
  function add(tag, cls, html) { var e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; layer.appendChild(e); return e; }
  function bunting() {
    var cols = ['#e85d9b', '#f3b649', '#6ac3e8', '#9b7be8', '#7fd18b'], n = 24, s = '<svg viewBox="0 0 1200 34" preserveAspectRatio="none" width="100%" height="34"><path d="M0 4Q600 22 1200 4" stroke="#fff" stroke-opacity=".6" fill="none" stroke-width="2"/>';
    for (var i = 0; i < n; i++) { var x = i * 1200 / n + 6, w = 1200 / n - 12, y = 4 + 18 * (1 - Math.pow((x + w / 2 - 600) / 600, 2)) * 0.5;
      s += '<path d="M' + x + ' ' + y + 'h' + w + 'l' + (-w / 2) + ' 22z" fill="' + cols[i % cols.length] + '" opacity=".9"/>'; }
    return s + '</svg>';
  }
  function countdown() {
    var now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), m = Math.max(0, Math.round((mid - now) / 60000));
    return Math.floor(m / 60) + ' 小時 ' + (m % 60) + ' 分';
  }
  function build(m) {
    if (layer) layer.remove();
    layer = document.createElement('div'); layer.id = 'party'; document.body.appendChild(layer);
    add('div', 'bunt', bunting());
    if (m === 'day') {
      add('div', 'glow');
      var cols = ['#e85d9b', '#f3b649', '#6ac3e8', '#9b7be8', '#7fd18b', '#fff'];
      for (var i = 0; i < 26; i++) { var c = add('div', 'cf'); c.style.left = rand(0, 100) + 'vw'; c.style.background = cols[i % cols.length];
        c.style.setProperty('--dx', rand(-60, 60) + 'px'); c.style.animationDuration = rand(9, 16) + 's'; c.style.animationDelay = (-rand(0, 16)) + 's'; }
      add('div', 'pill', '🎂 ' + who + '生日快樂！<small>Happy Birthday ' + en + '! 🎉</small>');
      var h = add('div', 'hello', '<span class="ck">🎂</span>生日快樂！<small>Happy Birthday ' + en + ' 💕</small>');
      setTimeout(function () { h.remove(); }, 7200);
    } else {
      for (var j = 0; j < 8; j++) { var s = add('div', 'sp', '✨'); s.style.left = rand(3, 95) + 'vw'; s.style.top = rand(8, 85) + 'vh'; s.style.animationDelay = rand(0, 3) + 's'; }
      var p = add('div', 'pill', '');
      var tick = function () { p.innerHTML = '🎁 聽日係' + who + '生日！仲有 ' + countdown() + '<small>' + en + '’s birthday is tomorrow!</small>'; };
      tick(); timer = setInterval(tick, 30e3);
    }
  }
  /* balloons, fireworks and 波波 drop by (cute.js) */
  var lastFun = 0;
  function fun(m) {
    if (!window.Cute || !Cute.play || document.body.classList.contains('night')) return;
    var gap = (m === 'day' ? 8 : 25) * 60e3;
    if (Date.now() - lastFun < gap) return;
    lastFun = Date.now();
    var list = m === 'day' ? ['balloons', 'balloons', 'fireworks', 'pom'] : ['balloons', 'pom'];
    Cute.play(list[Math.floor(Math.random() * list.length)]);
  }
  function check() {
    var m = mode();
    if (m !== cur) { cur = m; clearInterval(timer); if (layer) { layer.remove(); layer = null; } if (m) { build(m); lastFun = Date.now() - 7.5 * 60e3; } }
    if (m) fun(m);
  }
  check(); setInterval(check, 30e3);
  window.Party = { build: build };
})();
