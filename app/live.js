/* One local, silent video decoder. Release it whenever Home is not visible. */
(function () {
  'use strict';
  var video, scene = 'off', wanted = false, started = false, error = '', timer = 0, epoch = 0, trying = false;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function item(id) {
    var list = window.CLEANFRAME_LIVE || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function notify() { if (typeof window.FrameLive.onStatus === 'function') window.FrameLive.onStatus(); }
  function release() {
    epoch++; trying = false; started = false; clearTimeout(timer); timer = 0;
    if (!video) return;
    video.className = 'live-video'; video.pause();
    if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
  }
  function fail() {
    if (!wanted || scene === 'off' || error) return;
    error = 'Video unavailable. A still image is shown.';
    release(); notify();
  }
  function guard() {
    clearTimeout(timer);
    timer = setTimeout(function () { if (wanted && !started) fail(); }, 12000);
  }
  function init() {
    if (video) return;
    video = document.getElementById('liveVideo');
    video.muted = true; video.defaultMuted = true; video.loop = true; video.volume = 0;
    video.addEventListener('playing', function () {
      if (!wanted || !video.hasAttribute('src') || video.readyState < 2) { video.pause(); return; }
      started = true; trying = false; clearTimeout(timer); timer = 0;
      video.className = 'live-video is-playing'; notify();
    });
    video.addEventListener('error', function () { if (video.hasAttribute('src') && video.error) fail(); });
    video.addEventListener('waiting', function () { if (wanted && !error) { started = false; guard(); } });
  }
  function play() {
    var clip = item(scene), promise, token;
    if (!wanted || !clip || error || (reduced && reduced.matches)) return;
    init();
    if (trying || (!video.paused && started)) return;
    trying = true; token = ++epoch;
    if (!video.hasAttribute('src')) { video.src = clip.src; video.load(); }
    video.muted = true; video.volume = 0; guard();
    try {
      promise = video.play();
      if (promise && typeof promise.then === 'function') promise.then(function () {}, function () {
        if (token === epoch && wanted) fail();
      });
    } catch (e) { if (token === epoch) fail(); }
  }
  function setScene(id) {
    id = item(id) ? id : 'off';
    if (scene === id) return;
    release(); scene = id; error = '';
  }
  function setRunning(value) {
    value = !!value && scene !== 'off' && !(reduced && reduced.matches);
    if (!value) { if (wanted || (video && video.hasAttribute('src'))) release(); wanted = false; return; }
    wanted = true; play();
  }
  function retry() { error = ''; release(); play(); notify(); }
  window.FrameLive = { setScene: setScene, setRunning: setRunning, retry: retry, item: item, onStatus: null,
    state: function () { return { scene: scene, running: !!(wanted && started && video && !video.paused),
      requested: wanted, time: video && video.hasAttribute('src') ? video.currentTime : 0,
      source: video ? video.getAttribute('src') : null, error: error, reduced: !!(reduced && reduced.matches) }; } };
  if (reduced && reduced.addListener) reduced.addListener(function () {
    if (reduced.matches) release(); else play(); notify();
  });
}());
