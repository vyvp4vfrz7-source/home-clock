/* Magazines page (#magp) and UK front pages page (#frontp).
   mags.json / fronts.json are saved by GitHub (.github/workflows/mags.yml); the pictures load from each
   magazine's / Paperboy's own picture server. Tap a story for a short brief + "read" button,
   tap a cover or a front page to see it big (‹ › for the next one). */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var MAGS = [], FRONTS = null, WHERE = { HK: '香港 Hong Kong', UK: '英國 UK', US: '美國 US' };

  function pop(id) {   // pop-up layer inside a page's stage; touches on it don't swipe the pages
    var p = $(id);
    if (!p) {
      p = document.createElement('div'); p.id = id; p.className = 'mgPop'; p.hidden = true;
      ['touchstart', 'touchmove', 'touchend'].forEach(function (t) { p.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      p.addEventListener('click', function (e) { if (e.target === p || e.target.className === 'x') p.hidden = true; });
    }
    return p;
  }
  function busy() { if (window.pageAt !== undefined) window.pageAt = Date.now(); }   // looking at something: don't turn the page

  /* ---------- magazines ---------- */
  function issueText(m) {
    if (m.drawn) return '最新文章 Latest stories';
    var d = /(\d{4})-(\d\d)-(\d\d)/.exec(m.issue), s = /\/(\d{4})\/(\d\d)-\d\d\//.exec(m.issue);
    if (d) return '最新一期 ' + +d[3] + '/' + +d[2] + '/' + d[1] + ' issue';
    if (s) return '最新一期 ' + s[1] + '年' + +s[2] + '月 issue';
    return '最新一期 Latest issue';
  }
  function magDraw() {
    var g = $('mgGrid'); if (!g) return;
    if (!MAGS.length) { g.innerHTML = '<div class="mgmsg">載入中… Loading</div>'; return; }
    var h = '', last = '';
    var rows = [MAGS.filter(function (m) { return m.where === 'HK'; }), MAGS.filter(function (m) { return m.where !== 'HK'; })];
    rows.forEach(function (row, r) {
      if (!row.length) return;
      h += '<h3>' + (r ? '🌍 英美 UK &amp; US' : '🇭🇰 香港 Hong Kong') + '</h3>';
      row.forEach(function (m) {
        var i = MAGS.indexOf(m);
        h += '<div class="mg" style="--c:' + m.color + '"><div class="cv' + (m.drawn ? ' drawn' : '') + '" data-c="' + i + '">' +
          (m.cover ? '<img src="' + esc(m.cover) + '" referrerpolicy="no-referrer" alt="" onerror="this.remove()">' : '') +
          (m.drawn ? '<div class="mh">' + esc(m.name) + '<small>' + esc(m.zh) + '</small></div><span class="lt">NEW</span>' : '') +
          '</div><div class="tx"><div class="nm">' + esc(m.zh) + '<small>' + esc(m.name) + '</small></div><div class="iss">' + issueText(m) + '</div><ol>';
        (m.stories || []).forEach(function (s, j) { h += '<li data-m="' + i + '" data-s="' + j + '">' + esc(s.t) + '</li>'; });
        h += '</ol></div></div>';
      });
    });
    g.innerHTML = h;
  }
  function story(i, j) {
    var m = MAGS[i], s = m && m.stories[j]; if (!s) return;
    var p = pop('mgStory'); $('magp').appendChild(p); p.style.setProperty('--c', m.color);
    p.innerHTML = '<button class="x">關閉 Close</button><div class="story">' +
      (s.img ? '<img src="' + esc(s.img) + '" referrerpolicy="no-referrer" alt="" onerror="this.remove()">' : '') +
      '<i>' + esc(m.zh + ' · ' + m.name) + '</i><h2>' + esc(s.t) + '</h2>' + (s.d && s.d !== s.t ? '<p>' + esc(s.d) + '</p>' : '') +
      '<a class="go" href="' + esc(s.u || m.site) + '" target="_blank" rel="noopener">閱讀全文 Read ›</a></div>';
    p.hidden = false; busy();
  }
  function bigCover(i) {
    var m = MAGS[i]; if (!m || !m.cover) return;
    if (m.drawn) { story(i, 0); return; }
    var p = pop('mgCover'); $('magp').appendChild(p);
    p.innerHTML = '<button class="x">關閉 Close</button><img class="big" src="' + esc(m.cover) + '" referrerpolicy="no-referrer" alt="">' +
      '<div class="cap">' + esc(m.zh + ' · ' + m.name + ' · ' + issueText(m)) + '</div>';
    p.hidden = false; busy();
  }

  /* ---------- UK front pages ---------- */
  function frontDraw() {
    var g = $('fpGrid'); if (!g) return;
    if (!FRONTS) { g.innerHTML = '<div class="mgmsg">載入中… Loading</div>'; return; }
    var d = /(\d{4})-(\d\d)-(\d\d)/.exec(FRONTS.date || ''), when = $('fpDate');
    if (when && d) {
      var dt = new Date(+d[1], d[2] - 1, +d[3]), today = new Date();
      var wk = '日一二三四五六'[dt.getDay()];
      when.textContent = +d[3] + '/' + +d[2] + ' (星期' + wk + ')' + (dt.toDateString() === today.toDateString() ? ' · 今日 Today' : '');
    }
    var L = FRONTS.lead, ld = $('fpLead');
    if (ld) ld.innerHTML = L ? '<b>今日焦點 Today:</b> ' + esc(L.d) : '';
    g.innerHTML = FRONTS.papers.map(function (p, i) {
      return '<div class="fp" data-f="' + i + '"><div class="im"><img src="' + esc(p.img) + '" referrerpolicy="no-referrer" loading="lazy" alt="" onerror="this.closest(\'.fp\').classList.add(\'miss\')"></div>' +
        '<div class="tx"><div class="nm">' + esc(p.en) + '<small>' + esc(p.zh) + '</small></div>' +
        (p.head ? '<div class="hd">“' + esc(p.head) + '”</div>' : '') + (p.sum ? '<div class="sm">' + esc(p.sum) + '</div>' : '') +
        ((p.top || []).length ? '<div class="al">其他重點 ALSO TODAY</div><ul>' + p.top.slice(0, p.sum ? 3 : 6).map(function (t) { return '<li>' + esc(t.t) + '</li>'; }).join('') + '</ul>' : '') +
        '</div></div>';
    }).join('');
    setTimeout(trim, 300);
  }
  function trim() {   // drop story lines that don't fit in their card, so none shows half cut
    var c = document.querySelectorAll('#fpGrid .fp .tx');
    for (var i = 0; i < c.length; i++) {
      var b = c[i].getBoundingClientRect().bottom, li = c[i].querySelectorAll('li');
      for (var j = li.length - 1; j >= 0; j--) if (li[j].getBoundingClientRect().bottom > b + 1) li[j].parentNode.removeChild(li[j]);
    }
  }
  addEventListener('resize', function () { setTimeout(frontDraw, 400); });
  function bigFront(i) {
    var L = FRONTS.papers, n = L.length; i = (i + n) % n;
    var p = pop('fpBig'), f = L[i]; $('frontp').appendChild(p);
    p.innerHTML = '<button class="x">關閉 Close</button><button class="nav l" data-go="' + (i - 1) + '">‹</button>' +
      '<img class="big" src="' + esc(f.img) + '" referrerpolicy="no-referrer" alt="">' +
      '<div class="side"><h2>' + esc(f.en) + '<small>' + esc(f.zh) + ' · ' + (i + 1) + '/' + n + '</small></h2>' +
      (f.head ? '<div class="hd">“' + esc(f.head) + '”</div>' : '') + (f.sum ? '<p>' + esc(f.sum) + '</p>' : '') +
      ((f.top || []).length ? '<h3>其他重點 ALSO TODAY · 撳開原文 tap to read</h3>' + f.top.map(function (t) { return '<a href="' + esc(t.u) + '" target="_blank" rel="noopener">' + esc(t.t) + '</a>'; }).join('') : '') +
      (f.sum ? '<div class="src">Summary: BBC News “The Papers”</div>' : '') + '</div>' +
      '<button class="nav r" data-go="' + (i + 1) + '">›</button>';
    p.hidden = false; busy();
    var x0 = null;   // swipe inside the big view = next / previous paper
    p.ontouchstart = function (e) { x0 = e.touches[0].clientX; };
    p.ontouchend = function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) bigFront(i + (dx < 0 ? 1 : -1)); };
  }

  /* ---------- 明報 星期日生活 ---------- */
  var SUN = null;
  function sunDraw() {
    var g = $('suGrid'); if (!g) return;
    if (!SUN) { g.innerHTML = '<div class="mgmsg">載入中… Loading</div>'; return; }
    var d = /(\d{4})-(\d\d)-(\d\d)/.exec(SUN.date || '');
    if (d && $('suDate')) $('suDate').textContent = d[1] + '年' + +d[2] + '月' + +d[3] + '日 (星期日)';
    var all = $('suAll'); if (all) all.hidden = !SUN.section;
    g.innerHTML = SUN.items.map(function (it, i) {
      return '<a class="su" data-su="' + i + '" href="' + esc(it.mp || it.u) + '" target="_blank" rel="noopener">' + (it.col ? '<i>' + esc(it.col) + '</i>' : '') +
        '<b>' + esc(it.t) + '</b></a>';
    }).join('');
  }

  /* Reader: a Ming Pao page shown full-screen inside the dashboard. The iPad loads it straight from Ming Pao
     (nothing is copied). A+ makes it bigger; Safari ↗ opens the same page in Safari if it won't show here. */
  var RZ = [1, 1.25, 1.5], rz = 1, readerTimer = null;
  function reader(url, title) {
    var r = $('mpReader');
    if (!r) {
      r = document.createElement('div'); r.id = 'mpReader';
      r.innerHTML = '<div class="bar"><button class="x">✕ 關閉</button><b></b><button class="zz">A+</button><a class="sf" target="_blank" rel="noopener">Safari ↗</a></div><div class="fr"><iframe referrerpolicy="no-referrer"></iframe></div>';
      ['touchstart', 'touchmove', 'touchend'].forEach(function (t) { r.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      r.querySelector('.x').onclick = function () { r.hidden = true; r.querySelector('iframe').src = 'about:blank'; clearInterval(readerTimer); };
      r.querySelector('.zz').onclick = function () { rz = (rz + 1) % RZ.length; zoom(); };
      document.body.appendChild(r);
    }
    function zoom() {
      var f = r.querySelector('iframe'), z = RZ[rz];
      f.style.width = (100 / z) + '%'; f.style.height = (100 / z) + '%'; f.style.transform = 'scale(' + z + ')';
      r.querySelector('.zz').textContent = z === 1 ? 'A+' : 'A+ ' + Math.round(z * 100) + '%';
    }
    r.querySelector('b').textContent = title || '';
    r.querySelector('.sf').href = url;
    r.querySelector('iframe').src = url;
    zoom(); r.hidden = false; busy();
    clearInterval(readerTimer); readerTimer = setInterval(busy, 30000);   // reading: the pages don't turn
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var su = t.closest('#suGrid .su');
    if (su && SUN) { var it = SUN.items[+su.dataset.su]; if (it && it.mp) { e.preventDefault(); reader(it.mp, (it.col ? it.col + '：' : '') + it.t); } return; }
    if (t.closest('#suAll') && SUN && SUN.section) { e.preventDefault(); reader(SUN.section, '明報 星期日生活 全份'); return; }
    var li = t.closest('#mgGrid li'); if (li) { story(+li.dataset.m, +li.dataset.s); return; }
    var cv = t.closest('#mgGrid .cv'); if (cv) { bigCover(+cv.dataset.c); return; }
    var fp = t.closest('#fpGrid .fp'); if (fp) { bigFront(+fp.dataset.f); return; }
    var nv = t.closest('#fpBig .nav'); if (nv) bigFront(+nv.dataset.go);
  });

  function load() {
    var h = Math.floor(Date.now() / 1800000);
    fetch('mags.json?t=' + h).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { MAGS = d.mags || []; magDraw(); }).catch(function () {});
    fetch('sunlife.json?t=' + h).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { SUN = d; sunDraw(); }).catch(function () {});
    fetch('fronts.json?t=' + h).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { FRONTS = d; frontDraw(); }).catch(function () {});
  }
  magDraw(); frontDraw(); sunDraw(); load();
  setInterval(load, 30 * 60000);
  setInterval(function () {   // close pop-ups after 3 minutes untouched
    if (window.pageAt !== undefined && Date.now() - window.pageAt > 180000) ['mgStory', 'mgCover', 'fpBig'].forEach(function (id) { if ($(id)) $(id).hidden = true; });
  }, 30000);
})();
