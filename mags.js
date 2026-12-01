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
    var ym = /^(\d{4})-(\d\d)$/.exec(m.issue || '');
    if (ym) return '最新一期 ' + ym[1] + '年' + +ym[2] + '月 issue';
    if (s) return '最新一期 ' + s[1] + '年' + +s[2] + '月 issue';
    return '最新一期 Latest issue';
  }
  /* One magazine at a time: big cover on the left, its stories in big type on the right,
     small covers along the bottom to pick another. Moves on to the next one every 40 s when nobody touches it. */
  var MI = 0, FI = 0, touchAt = 0;
  function seen(id) { var r = $(id) && $(id).getBoundingClientRect(); return r && r.width && r.right > 0 && r.left < innerWidth; }
  function strip(list, on, kind) {
    return '<div class="spStrip">' + list.map(function (x, i) {
      return '<div class="th' + (i === on ? ' on' : '') + '" data-' + kind + '="' + i + '" style="--c:' + (x.color || '#f3c46b') + '">' +
        '<div class="ti">' + (x.thumb ? '<img src="' + esc(x.thumb) + '" referrerpolicy="no-referrer" loading="lazy" alt="" onerror="this.remove()">' : '') + '</div>' +
        '<span>' + esc(x.label) + '</span></div>';
    }).join('') + '</div>';
  }
  function magDraw() {
    var g = $('mgGrid'); if (!g) return;
    if (!MAGS.length) { g.innerHTML = '<div class="mgmsg">載入中… Loading</div>'; return; }
    var i = MI = (MI + MAGS.length) % MAGS.length, m = MAGS[i];
    g.innerHTML = '<div class="spot" style="--c:' + m.color + '"><div class="spCv' + (m.drawn ? ' drawn' : '') + '" data-c="' + i + '">' +
      (m.cover ? '<img src="' + esc(m.cover) + '" referrerpolicy="no-referrer" alt="" onerror="this.remove()">' : '') +
      (m.drawn ? '<div class="mh">' + esc(m.name) + '<small>' + esc(m.zh) + '</small></div><span class="lt">最新 NEW</span>' : '') +
      '</div><div class="spSide"><div class="nm">' + esc(m.zh) + '<small>' + esc(m.name) + ' · ' + (WHERE[m.where] || '') + '</small></div>' +
      '<div class="iss">' + issueText(m) + ' · 今期內容 In this issue</div><ol>' +
      (m.stories || []).map(function (s, j) { return '<li data-m="' + i + '" data-s="' + j + '"><b>' + (j + 1) + '</b><span>' + esc(s.t) + '</span></li>'; }).join('') +
      '</ol></div></div>' +
      strip(MAGS.map(function (x) { return { thumb: x.cover, label: x.zh, color: x.color }; }), i, 'mi');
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
    var P = FRONTS.papers, i = FI = (FI + P.length) % P.length, p = P[i];
    g.innerHTML = '<div class="spot fpSpot"><div class="spCv fpCv" data-f="' + i + '"><img src="' + esc(p.img) + '" referrerpolicy="no-referrer" alt="" onerror="this.remove()"></div>' +
      '<div class="spSide"><div class="nm">' + esc(p.en) + '<small>' + esc(p.zh) + '</small></div>' +
      (p.head ? '<div class="hd">“' + esc(p.head) + '”</div>' : '') + (p.sum ? '<p class="sm">' + esc(p.sum) + '</p>' : '') +
      ((p.top || []).length ? '<div class="al">其他重點 ALSO IN THE PAPER · 撳開原文 tap to read</div><ol>' + p.top.map(function (t, j) {
        return '<li><a href="' + esc(t.u) + '" target="_blank" rel="noopener"><b>' + (j + 1) + '</b><span>' + esc(t.t) + '</span></a></li>';
      }).join('') + '</ol>' : '') + (p.sum ? '<div class="src">Summary: BBC News “The Papers”</div>' : '') + '</div></div>' +
      strip(P.map(function (x) { return { thumb: x.img, label: x.en.replace(/^The /, ''), color: '#f3c46b' }; }), i, 'fi');
  }
  setInterval(function () {   // next magazine / paper every 40 s while nobody is touching
    if (Date.now() - touchAt < 40000 || ['mgStory', 'mgCover', 'fpBig'].some(function (id) { return $(id) && !$(id).hidden; })) return;
    if (seen('magp') && MAGS.length) { MI++; magDraw(); }
    if (seen('frontp') && FRONTS) { FI++; frontDraw(); }
  }, 40000);
  document.addEventListener('touchstart', function () { touchAt = Date.now(); }, { passive: true });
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
  var SUN = null, SUNCV = null, SUNTX = null;   // SUNTX: article text saved by the "Sunday Articles" Shortcut (suntext/)
  function sunId(it) { var m = /\/article\/\d{8}\/s\d+\/(\d+)/.exec((it && it.mp) || ''); return m ? m[1] : ''; }
  function hasTx(it) { var k = typeof getKey === 'function' ? getKey() : ''; return !!(k && SUNTX && SUN && SUNTX.date === SUN.date && SUNTX.ids.indexOf(sunId(it)) >= 0); }
  function sunDraw() {
    var g = $('suGrid'); if (!g) return;
    if (!SUN) { g.innerHTML = '<div class="mgmsg">載入中… Loading</div>'; return; }
    var d = /(\d{4})-(\d\d)-(\d\d)/.exec(SUN.date || '');
    if (d && $('suDate')) $('suDate').textContent = d[1] + '年' + +d[2] + '月' + +d[3] + '日 (星期日)';
    var all = $('suAll'); if (all) all.hidden = !SUN.section;
    var wd = d ? d[1] + '年' + +d[2] + '月' + +d[3] + '日' : '';
    // The cover photo comes from the "Sunday Cover" iPhone Shortcut (suncover.json); shown only for the same issue.
    var cv = SUNCV && SUNCV.date === SUN.date ? SUNCV : null;
    g.innerHTML = '<div class="spot" style="--c:#f3c46b"><div class="spCv drawn suCv' + (cv && cv.src ? ' hasPic' : '') + '" id="suCover">' +
      (cv && cv.src ? '<img src="' + cv.src + '" referrerpolicy="no-referrer" alt="" onerror="this.parentNode.classList.remove(\'hasPic\');this.remove()">' : '') +
      '<div class="mh">星期日生活<small>明報 Sunday Life</small></div>' +
      '<div class="suDay">' + wd + '<br>星期日</div><div class="suCols">' + SUN.items.map(function (it) { return it.col; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }).slice(0, 10).map(esc).join(' · ') + '</div>' +
      (cv && cv.title ? '<div class="suPicT"><small>封面 Cover · ' + wd + '</small>' + esc(cv.title) + '</div>' : '') +
      '<span class="lt">📖 撳睇全份 Whole issue</span></div>' +
      '<div class="spSide"><div class="nm">今期內容<small>' + SUN.items.length + ' 篇文章 articles · 撳文章睇全文 tap to read</small></div><ol>' +
      SUN.items.map(function (it, i) {
        return '<li class="su" data-su="' + i + '"><b>' + (i + 1) + '</b><span>' + (it.col ? '<i>' + esc(it.col) + '</i>' : '') + esc(it.t) + (hasTx(it) ? ' <em class="tx">全文</em>' : '') + '</span></li>';
      }).join('') + '</ol></div></div>';
  }

  /* Reader: a Ming Pao page shown full-screen inside the dashboard. The iPad loads it straight from Ming Pao
     (nothing is copied). A+ makes it bigger; Safari ↗ opens the same page in Safari if it won't show here. */
  var RZ = [1, 1.25, 1.5], rz = 1, readerTimer = null;
  function reader(url, title, text) {
    var r = $('mpReader');
    if (!r) {
      r = document.createElement('div'); r.id = 'mpReader';
      r.innerHTML = '<div class="bar"><button class="x">✕ 關閉</button><b></b><button class="zz">A+</button><a class="sf" target="_blank" rel="noopener">Safari ↗</a></div><div class="fr"><iframe referrerpolicy="no-referrer"></iframe></div><div class="txt" hidden></div>';
      ['touchstart', 'touchmove', 'touchend'].forEach(function (t) { r.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      r.querySelector('.x').onclick = function () { r.hidden = true; r.querySelector('iframe').src = 'about:blank'; clearInterval(readerTimer); };
      r.querySelector('.zz').onclick = function () { rz = (rz + 1) % RZ.length; zoom(); };
      document.body.appendChild(r);
    }
    function zoom() {
      var f = r.querySelector('iframe'), z = RZ[rz];
      r.querySelector('.txt').style.fontSize = (24 * z) + 'px';
      f.style.width = (100 / z) + '%'; f.style.height = (100 / z) + '%'; f.style.transform = 'scale(' + z + ')';
      r.querySelector('.zz').textContent = z === 1 ? 'A+' : 'A+ ' + Math.round(z * 100) + '%';
    }
    r.querySelector('b').textContent = title || '';
    r.querySelector('.sf').href = url;
    var tx = r.querySelector('.txt');
    tx.hidden = !text; r.querySelector('.fr').hidden = !!text;
    if (text) { tx.innerHTML = '<h2>' + esc(title || '') + '</h2>' + text.split(/\n+/).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<p class="end">— 明報 星期日生活 · 撳 Safari ↗ 睇原文同圖片 —</p>'; tx.scrollTop = 0; r.querySelector('iframe').src = 'about:blank'; }
    else r.querySelector('iframe').src = url;
    zoom(); r.hidden = false; busy();
    clearInterval(readerTimer); readerTimer = setInterval(busy, 30000);   // reading: the pages don't turn
  }

  // Saved text (locked with the calendar passcode); if it can't be opened, show Ming Pao's page instead.
  function sunText(it) {
    var title = (it.col ? it.col + '：' : '') + it.t, gone = function () { reader(it.mp, title); };
    fetch('suntext/' + sunId(it) + '.json?t=' + Math.floor(Date.now() / 600000)).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { return unscramble(d.enc, getKey()); })
      .then(function (o) { if (o && o.text) reader(it.mp, title, o.text); else gone(); }, gone);
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var su = t.closest('#suGrid .su');
    if (su && SUN) { var it = SUN.items[+su.dataset.su]; if (it && (it.mp || it.u)) { e.preventDefault(); if (hasTx(it)) sunText(it); else if (it.mp) reader(it.mp, (it.col ? it.col + '：' : '') + it.t); else open(it.u, '_blank'); } return; }
    if ((t.closest('#suAll') || t.closest('#suCover')) && SUN && SUN.section) { e.preventDefault(); reader(SUN.section, '明報 星期日生活 全份'); return; }
    var li = t.closest('#mgGrid li'); if (li) { story(+li.dataset.m, +li.dataset.s); return; }
    var th = t.closest('.spStrip .th');
    if (th) { touchAt = Date.now(); if (th.dataset.mi !== undefined) { MI = +th.dataset.mi; magDraw(); } else { FI = +th.dataset.fi; frontDraw(); } return; }
    var cv2 = t.closest('#mgGrid .spCv'); if (cv2) { bigCover(+cv2.dataset.c); return; }
    var fp = t.closest('#fpGrid .fpCv'); if (fp) { bigFront(+fp.dataset.f); return; }
    var nv = t.closest('#fpBig .nav'); if (nv) bigFront(+nv.dataset.go);
  });

  function load() {
    var h = Math.floor(Date.now() / 1800000);
    fetch('mags.json?t=' + h).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { MAGS = d.mags || []; magDraw(); }).catch(function () {});
    fetch('sunlife.json?t=' + h).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { SUN = d; sunDraw(); }).catch(function () {});
    fetch('suncover.json?t=' + h).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {   // the photo is locked with the calendar passcode the iPad already remembers
      SUNCV = d; sunDraw();
      var k = typeof getKey === 'function' ? getKey() : '';
      if (d.enc && k && typeof unscramble === 'function') unscramble(d.enc, k).then(function (o) { if (o && /^data:image\/jpeg;base64,/.test(o.img)) { d.src = o.img; sunDraw(); } }, function () {});
    }).catch(function () {});
    fetch('suntext/index.json?t=' + Math.floor(Date.now() / 600000)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { SUNTX = d; sunDraw(); }).catch(function () {});
    fetch('fronts.json?t=' + h).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { FRONTS = d; frontDraw(); }).catch(function () {});
  }
  magDraw(); frontDraw(); sunDraw(); load();
  setInterval(load, 30 * 60000);
  setInterval(function () {   // close pop-ups after 3 minutes untouched
    if (window.pageAt !== undefined && Date.now() - window.pageAt > 180000) ['mgStory', 'mgCover', 'fpBig'].forEach(function (id) { if ($(id)) $(id).hidden = true; });
  }, 30000);
})();
