/* Game sound effects, all made live with Web Audio (no sound files).
   SFX('coin') plays a sound. 🔊/🔇 button in the game bar turns them off (localStorage 'game-sfx').
   Safari only lets a page make sound after a tap, so the audio starts on the first touch. */
(function () {
  var AC = window.AudioContext || window.webkitAudioContext, ctx = null, out = null, last = {};
  function on() { return localStorage['game-sfx'] != 'off' }
  function init() {
    if (!AC) return null;
    if (!ctx) { ctx = new AC(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination) }
    if (ctx.state == 'suspended') ctx.resume();
    return ctx;
  }
  ['touchstart', 'touchend', 'mousedown'].forEach(function (ev) { document.addEventListener(ev, init, true) });

  /* one note: wave type, start freq, end freq, start time, length, volume */
  function tone(type, f1, f2, t, len, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f1, s); if (f2 != f1) o.frequency.exponentialRampToValueAtTime(f2, s + len);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .01); g.gain.exponentialRampToValueAtTime(0.0001, s + len);
    o.connect(g); g.connect(out); o.start(s); o.stop(s + len + .05);
  }
  /* a burst of noise (thuds, crashes, kicks): filter freq, start time, length, volume */
  function noise(freq, t, len, vol, hp) {
    var n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.currentTime + t;
    src.buffer = b; f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0001, s + len);
    src.connect(f); f.connect(g); g.connect(out); src.start(s);
  }
  function notes(type, list, gap, len, vol) { list.forEach(function (f, i) { tone(type, f, f, i * gap, len, vol) }) }

  var S = {
    start: function () { notes('square', [523, 659, 784], .08, .12, .12) },
    pop: function () { tone('sine', 300, 900, 0, .12, .35) },
    coin: function () { tone('square', 988, 988, 0, .07, .12); tone('square', 1319, 1319, .07, .18, .12) },
    star: function () { notes('triangle', [784, 988, 1175, 1568], .05, .14, .25) },
    ding: function () { tone('sine', 1047, 1047, 0, .35, .3); tone('sine', 1568, 1568, .06, .3, .15) },
    buzz: function () { tone('sawtooth', 160, 120, 0, .3, .18) },
    ouch: function () { tone('square', 420, 140, 0, .28, .16) },
    boom: function () { noise(500, 0, .5, .7); tone('sine', 120, 40, 0, .4, .5) },
    flip: function () { noise(3000, 0, .06, .25, 1) },
    match: function () { notes('triangle', [659, 880, 1319], .07, .2, .25) },
    nope: function () { notes('triangle', [392, 330], .1, .15, .2) },
    kick: function () { noise(900, 0, .12, .8); tone('sine', 180, 60, 0, .12, .5) },
    goal: function () { noise(1800, 0, 1.2, .25); notes('square', [523, 659, 784, 1047], .1, .18, .12) },
    move: function () { tone('square', 660, 660, 0, .03, .06) },
    turn: function () { tone('triangle', 500, 800, 0, .07, .18) },
    land: function () { noise(400, 0, .1, .5); tone('sine', 140, 80, 0, .1, .3) },
    clear: function () { notes('square', [659, 784, 988, 1319], .06, .12, .12); noise(5000, .2, .3, .12, 1) },
    jump: function () { tone('square', 300, 700, 0, .15, .1) },
    stretch: function () { tone('sawtooth', 120, 220, 0, .3, .05) },
    launch: function () { noise(1500, 0, .25, .4, 1); tone('triangle', 500, 200, 0, .25, .15) },
    screech: function () { tone('sawtooth', 1400, 2200, 0, .35, .12); tone('square', 1500, 2400, .02, .3, .06) },
    crash: function () { noise(700, 0, .2, .5) },
    shatter: function () { noise(6000, 0, .25, .35, 1); notes('sine', [2637, 3136, 2349], .03, .08, .08) },
    boo: function () { tone('sine', 600, 200, 0, .4, .3); tone('triangle', 900, 300, 0, .3, .1) },
    tick: function () { tone('sine', 1500, 1500, 0, .05, .15) },
    win: function () { notes('square', [523, 659, 784, 1047, 784, 1047], .11, .2, .13) },
    lose: function () { notes('triangle', [523, 494, 466, 392], .2, .3, .25) }
  };
  window.SFX = function (name) {
    if (!on() || !S[name] || !init() || ctx.state != 'running') return;
    var now = Date.now(); if (now - (last[name] || 0) < 45) return;   /* don't pile up the same sound */
    last[name] = now; try { S[name]() } catch (e) { }
  };
  /* 🔊 / 🔇 button in the game bar */
  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.getElementById('bar'); if (!bar) return;
    var b = document.createElement('button'); b.id = 'sfxBtn';
    function show() { b.textContent = on() ? '🔊' : '🔇' }
    function tap(e) { e.preventDefault(); e.stopPropagation(); localStorage['game-sfx'] = on() ? 'off' : 'on'; show(); SFX('coin') }
    b.addEventListener('touchend', tap); b.addEventListener('click', tap); show();
    bar.insertBefore(b, bar.children[1]);
  });
})();
