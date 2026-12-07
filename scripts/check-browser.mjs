// Production UI checks. Mock only the public Tizen boundary; never contact a TV.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openPreview, root } from './browser.mjs';

const KEY = 'cleanframe.home.v1';
const PRIMARY = ['stremio', 'netflix', 'disneyplus', 'youtube', 'appletv', 'primevideo', 'abciview', 'sbs', 'applemusic'];
const IDS = ['IkWsFHtOY9.Stremio', 'org.tizen.netflix-app', 'MCmYXNxgcu.DisneyPlus', '9Ur5IzDKqV.TizenYouTube', 'com.samsung.tv.aria-video', 'org.tizen.primevideo', 'mWK87Xghap.ABCiview', 'OyE7OuxlUi.SBSOnDemand', 'org.tizen.apple.apple-music'];
const NAMES = ['Stremio', 'Netflix', 'Disney+', 'YouTube', 'Apple TV', 'Prime Video', 'ABC iview', 'SBS On Demand', 'Apple Music'];
const EXTRA = 'AbCdEf1234.FamilyApp', SPOTIFY = 'rJeHak5zRg.Spotify';
const UNSAFE_NAME = 'Family <img src=x onerror="window.__catalogXss=1"> & TV';
const CATALOG = IDS.map((id, i) => ({ id, name: NAMES[i], show: true, iconPath: '' })).concat([
  { id: EXTRA, name: UNSAFE_NAME, show: true, iconPath: '' },
  { id: SPOTIFY, name: 'Spotify', show: true, iconPath: '' },
  { id: '5b8c3eb16b.BeamCTVDev', name: 'HBO Max', show: true, iconPath: '' },
  { id: 'YxxkPd0OCG.CleanFrame', name: 'CleanFrame', show: true },
  { id: 'AbCdEf1234.worker', name: 'Background worker', show: true },
  { id: 'com.samsung.tv.cobalt-yt', name: 'YouTube', show: true }
]);
const liveClips = JSON.parse(readFileSync(root + 'app/assets/live/SOURCES.json', 'utf8')).assets;
const walls = JSON.parse(readFileSync(root + 'app/assets/wallpapers/SOURCES.json', 'utf8'));
const out = root + '.local/qa/';
mkdirSync(out, { recursive: true });
const sourceFiles = ['app/main.js', 'app/device.js', 'app/weather.js', 'app/live.js', 'app/assets/live/catalog.js', 'app/assets/live/SOURCES.json', 'app/index.html', 'app/style.css', 'app/config.xml', 'app/assets/wallpapers/SOURCES.json', 'app/assets/wallpapers/catalog.js', 'app/assets/adaptive-ink.js', 'app/assets/icons/metrics.js'];
const hashes = () => Object.fromEntries(sourceFiles.map(f => [f, createHash('sha256').update(readFileSync(root + f)).digest('hex')]));
const report = { scope: 'Production UI in Chromium; mock public Tizen API only; no TV contacted.', sourceBefore: hashes(), checks: [], failures: [], pageErrors: [], expectedNetworkFailures: [] };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const baseline = (patch = {}) => ({ dock: PRIMARY.slice(), wallpaper: walls[0].id, mode: 'fixed', lastApp: 'netflix', theme: 'shore', ...patch });
let preview, current, section = '';

function check(name, pass, detail) {
  const result = { section, name, passed: !!pass, ...(pass ? {} : { detail }) };
  report.checks.push(result);
  if (!pass) { report.failures.push(result); throw Error(name + (detail ? ': ' + JSON.stringify(detail).slice(0, 500) : '')); }
}
async function run(name, fn) {
  if (process.env.CHECK_SECTION && !name.toLowerCase().includes(process.env.CHECK_SECTION.toLowerCase())) return;
  section = name;
  try { await fn(); console.log(name + ': passed'); }
  catch (error) { if (!report.failures.some(f => f.section === name)) report.failures.push({ section: name, error: error.stack }); console.error(name + ': ' + error.message); }
  finally { await closePage(); }
}
async function closePage() { if (current) { current.__closing = true; await current.close(); current = null; } }

// Production still calls its unmodified device.js adapter.
function installHarness({ seed, legacy, mock, catalog, minuteMs, catalogFailure, noFontAPI, storageFailure }) {
  if (!sessionStorage.getItem('__cleanframe_seeded')) {
    if (seed !== undefined) localStorage.setItem('cleanframe.home.v1', typeof seed === 'string' ? seed : JSON.stringify(seed));
    if (legacy !== undefined) localStorage.setItem('cleanframe.shore.v1', typeof legacy === 'string' ? legacy : JSON.stringify(legacy));
    sessionStorage.setItem('__cleanframe_seeded', '1');
  }
  window.ShoreQA = { minuteMs };
  window.__failWrites = !!storageFailure;
  window.__storageAttempts = 0;
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (key === 'cleanframe.home.v1') window.__storageAttempts++;
    if (window.__failWrites && key === 'cleanframe.home.v1') throw new DOMException('QA storage failure', 'QuotaExceededError');
    return set.call(this, key, value);
  };
  window.__setHidden = value => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value ? 'hidden' : 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  };
  if (noFontAPI) Object.defineProperty(document, 'fonts', { configurable: true, value: undefined });
  if (!mock) return;
  window.__tv = { catalog, catalogFailure: !!catalogFailure, launchFailure: false, holdCatalog: false, pending: [], calls: [], catalogCalls: 0 };
  window.__tv.screenSaver = [];
  window.webapis = { appcommon: { AppCommonScreenSaverState: { SCREEN_SAVER_OFF: 0, SCREEN_SAVER_ON: 1 },
    setScreenSaver(value, ok) { window.__tv.screenSaver.push(value); ok(); } } };
  window.tizen = {
    systeminfo: {
      getPropertyValue(property, ok, fail) {
        const tv = window.__tv; tv.calls.push({ method: 'getPropertyValue', property });
        if (tv.holdSources) { tv.pendingSource = { ok, fail }; return; }
        setTimeout(() => tv.sourceFailure ? fail({ message: 'Inputs unavailable for QA' }) : ok(tv.sources || {
          connected: [{ type: 'TV', number: 0 }, { type: 'HDMI', number: 1 }], disconnected: [{ type: 'HDMI', number: 2 }]
        }), 0);
      }
    },
    tvwindow: {
      getSource() { return window.__tv.currentSource || { type: 'HDMI', number: 1 }; },
      setSource(source, ok, fail) {
        const tv = window.__tv; tv.calls.push({ method: 'setSource', source });
        if (tv.holdSwitch) { tv.pendingSwitch = { ok, fail }; return; }
        setTimeout(() => { if (tv.switchFailure) fail({ message: 'Input switch refused' }); else { tv.currentSource = source; ok(source); } }, 0);
      }
    },
    ApplicationControlData: function (key, value) { this.key = key; this.value = value; },
    ApplicationControl: function (operation, uri, mime, category, data) { Object.assign(this, { operation, uri, mime, category, data }); },
    application: {
      getAppsInfo(ok, fail) {
        const tv = window.__tv;
        tv.catalogCalls++;
        const finish = () => tv.catalogFailure ? fail({ name: 'UnknownError', message: 'Catalogue unavailable for QA' }) : ok(tv.catalog.map(a => ({ ...a })));
        if (tv.holdCatalog) tv.pending.push({ ok, fail }); else setTimeout(finish, 0);
      },
      launch(id, ok, fail) {
        const tv = window.__tv; tv.calls.push({ method: 'launch', id });
        setTimeout(() => tv.launchFailure ? fail({ name: 'NotFoundError', message: 'App unavailable for QA' }) : ok(), 0);
      },
      launchAppControl(control, id, ok, fail) {
        const tv = window.__tv; tv.calls.push({ method: 'launchAppControl', id, control });
        setTimeout(() => tv.launchFailure ? fail({ name: 'UnknownError', message: 'Screen unavailable for QA' }) : ok(), 0);
      }
    }
  };
}
async function page(options = {}) {
  current = await preview.browser.newPage({ viewport: { width: 1920, height: 1080 }, ...(options.timezoneId ? { timezoneId: options.timezoneId } : {}) });
  if (options.now) await current.clock.install({ time: options.now });
  const owner = current;
  current.setDefaultTimeout(10000);
  const expected = [];
  current.__expectedFailures = expected;
  current.__weather = { fail: false, searchFail: false, searches: [], calls: 0 };
  await current.route('https://api.open-meteo.com/**', route => {
    const weather = owner.__weather; weather.calls++;
    return route.fulfill({ json: weather.fail ? { error: true } : { current: { temperature_2m: 12.4, weather_code: 2, is_day: 1, time: Math.floor(Date.now() / 1000) } } });
  });
  await current.route('https://geocoding-api.open-meteo.com/**', route => {
    const query = new URL(route.request().url()).searchParams.get('name'); owner.__weather.searches.push(query);
    return route.fulfill({ json: owner.__weather.searchFail ? { error: true } : { results: query === 'Nowhere' ? [] : [
      { name: query, latitude: 48.2082, longitude: 16.3738, admin1: 'Vienna', country: 'Austria' },
      { name: query, latitude: 38.9, longitude: -77.3, admin1: 'Virginia', country: 'United States' }
    ] } });
  });
  current.on('pageerror', error => report.pageErrors.push({ section, error: error.message }));
  current.on('response', response => { if (response.status() >= 400 && !expected.some(s => response.url().includes(s))) report.pageErrors.push({ section, status: response.status(), url: response.url() }); });
  current.on('requestfailed', request => {
    if (owner.__closing) return;
    const failure = { section, url: request.url(), error: request.failure()?.errorText };
    if (expected.some(s => request.url().includes(s))) report.expectedNetworkFailures.push(failure);
    else if (failure.error !== 'net::ERR_ABORTED') report.pageErrors.push(failure);
  });
  await current.addInitScript(installHarness, { mock: true, catalog: CATALOG, minuteMs: 60000, seed: baseline(), ...options });
  await current.goto(preview.baseURL + '/home/');
  await ready();
  await current.waitForLoadState('networkidle');
  return current;
}
const state = () => current.evaluate(() => ShoreQA.state());
const stored = () => current.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
const call = (method, ...args) => current.evaluate(([m, a]) => ShoreQA[m](...a), [method, args]);
const ready = () => current.waitForFunction(() => window.ShoreQA && typeof ShoreQA.ready === 'function' && ShoreQA.ready(), null, { timeout: 15000 });
const nav = (...keys) => call('nav', keys);
async function act(action) { const result = await call('activate', action); if (result === null || result === false) throw Error('Action unavailable: ' + action); return result; }
async function skipSetup() { for (let i = 0; i < 7; i++) await act('setup.next'); await act('setup.finish'); await ready(); }
async function scene(name) { await call('scene', name); await current.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }
async function look(patch) { await call('look', patch); await ready(); }
async function group(name) {
  await scene('settings'); await act('settings.group.' + name);
  await current.waitForFunction(expected => ShoreQA.state().settingsGroup === expected, name);
}
const settingsSnapshot = () => current.evaluate(() => {
  const s = ShoreQA.state();
  const rendered = [...document.getElementById('stage').classList].filter(c => /^(bg|l|a|u|f|m|font)-/.test(c)).sort();
  return { stored: localStorage.getItem('cleanframe.home.v1'), committed: s.committed, shown: s.shown, rendered, writes: s.writes, storageAttempts: window.__storageAttempts };
});
const choice = (axis, value) => act('choice.' + axis + '.' + value);
const radios = () => current.evaluate(() => [...document.querySelectorAll('#stage [role="radio"]')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => ({ action: e.getAttribute('data-action'), checked: e.getAttribute('aria-checked'), disabled: e.getAttribute('aria-disabled') === 'true', focused: e.classList.contains('is-focus'), text: e.textContent.trim() })));
async function focusedChoice() {
  const action = (await state()).focusAction;
  return (await radios()).find(r => r.action === action);
}
async function unselectedChoice() {
  for (const direction of ['right', 'right', 'down', 'left', 'left', 'down', 'right', 'right', 'down']) {
    await nav(direction);
    const radio = await focusedChoice();
    if (radio && radio.checked === 'false' && !radio.disabled) return radio;
  }
  throw Error('Remote could not reach an unselected choice');
}
async function walkEnabledChoices() {
  const visited = [];
  for (const direction of ['down', 'down', 'right', 'right', 'up', 'left', 'left', 'down', 'down', 'up', 'up']) {
    await nav(direction);
    const focus = await current.evaluate(() => {
      const action = ShoreQA.state().focusAction;
      const el = [...document.querySelectorAll('#stage [data-action]')].find(e => e.getAttribute('data-action') === action && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
      return { action, exists: !!el, disabled: el?.getAttribute('aria-disabled') === 'true', count: ShoreQA.where().focusCount };
    });
    visited.push(focus.action);
    if (!focus.exists || focus.disabled || focus.count !== 1) throw Error('Remote ' + direction + ' focused an unavailable choice: ' + JSON.stringify(focus));
  }
  return visited;
}
async function wallpaper() {
  await group('background'); await act('background.wallpaper');
  await current.waitForFunction(() => ShoreQA.state().view === 'wallpaper' && ShoreQA.state().settingsGroup === 'wallpaper');
}
const wallpaperSettled = id => current.waitForFunction(expected => !ShoreQA.state().pending && ShoreQA.state().shown.wall === expected, id);
const wallpaperRowVisible = id => current.waitForFunction(expected => {
  const list = document.querySelector('.wallpaper-list'), row = document.querySelector('[data-action="wallpaper.choose.' + expected + '"]');
  if (!list || !row || getComputedStyle(row).visibility === 'hidden') return false;
  const bounds = list.getBoundingClientRect(), r = row.getBoundingClientRect();
  return r.top >= bounds.top - 1 && r.bottom <= bounds.bottom + 1;
}, id);
const wallpaperSaved = () => current.evaluate(() => {
  const s = ShoreQA.state(), bg = document.getElementById('sheetBg'), veil = document.querySelector('.sheet-veil');
  const bgStyle = getComputedStyle(bg), veilStyle = getComputedStyle(veil);
  return { stored: localStorage.getItem('cleanframe.home.v1'), committed: s.committed, writes: s.writes, attempts: window.__storageAttempts,
    backdrop: { src: bg.currentSrc || bg.src, opacity: bgStyle.opacity, filter: bgStyle.filter, veil: veilStyle.background, veilOpacity: veilStyle.opacity } };
});
const wallpaperApplied = () => current.locator('.wallpaper-choice[aria-checked="true"]').evaluateAll(elements => elements.map(e => e.getAttribute('data-action')));
const wallpaperBundle = () => current.evaluate(() => Object.fromEntries(['photo', 'matImg', 'phFieldImg', 'phFieldImgAlt', 'utFieldImg', 'utFieldImgAlt'].map(id => [id, document.getElementById(id).currentSrc || document.getElementById(id).src])));
const previewFrame = () => current.evaluate(() => {
  const e = document.getElementById('scene'), r = e.getBoundingClientRect(), css = getComputedStyle(e);
  return { x: r.x, y: r.y, width: r.width, height: r.height, radius: css.borderRadius, transform: css.transform };
});
const wallpaperListGeometry = () => current.evaluate(() => {
  const list = document.querySelector('.wallpaper-list'), bounds = list.getBoundingClientRect(), rows = [...list.querySelectorAll('.wallpaper-choice')];
  const fullyVisible = [], partlyVisible = [], clippedParts = [];
  rows.forEach(row => {
    const r = row.getBoundingClientRect(), action = row.getAttribute('data-action');
    const visible = getComputedStyle(row).visibility !== 'hidden';
    if (visible && r.bottom > bounds.top + 1 && r.top < bounds.bottom - 1) partlyVisible.push(action);
    if (visible && r.top >= bounds.top - 1 && r.bottom <= bounds.bottom + 1) fullyVisible.push(action);
    const parts = [...row.querySelectorAll('.setting-name, .setting-tick svg')].map(e => e.getBoundingClientRect());
    if (parts.some(p => p.x < r.x - 1 || p.right > r.right + 1 || p.y < r.y - 1 || p.bottom > r.bottom + 1)) clippedParts.push(action);
    const name = row.querySelector('.setting-name'), tick = row.querySelector('.setting-tick svg');
    if (name && tick && name.getBoundingClientRect().right > tick.getBoundingClientRect().left + 1) clippedParts.push(action);
  });
  return { fullyVisible, partlyVisible, clippedParts, focus: ShoreQA.state().focusAction, bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }, top: ShoreQA.state().wallpaperPicker.top };
});
async function editor() { await scene('settings'); await act('settings.editor'); await current.waitForFunction(() => document.querySelector('[data-action^="editor.move."]')); await current.waitForFunction(() => !ShoreQA.state().catalog.loading); }
async function remove(id) { await act('editor.move.' + id); await nav('back', 'right', 'ok'); }
async function library() { await scene('home'); await act('util.apps'); await current.waitForFunction(() => !ShoreQA.state().catalog.loading); }
async function noLiveFilters() {
  return current.evaluate(() => [...document.querySelectorAll('#stage, #stage *')].filter(e => e.getClientRects().length).map(e => {
    const s = getComputedStyle(e); return { tag: e.tagName, cls: e.className, filter: s.filter, backdrop: s.backdropFilter || s.webkitBackdropFilter || 'none' };
  }).filter(s => /blur|url\(/.test(s.filter) || s.backdrop !== 'none'));
}

try {
  preview = await openPreview();
  await run('Live winter wallpapers and lifecycle', async () => {
    const six = ['netflix', 'primevideo', 'wow', 'disneyplus', 'youtube', SPOTIFY];
    await page({ seed: baseline({ dock: six, controls: 'icons', appRecords: [{ id: SPOTIFY, appId: SPOTIFY, name: 'Spotify', brand: 'spotify' }] }) });
    const original = await state();
    check('Existing preferences default to live Off', original.live === 'off' && !original.liveAnimation.running && original.liveAnimation.source === null);
    await group('live'); const untouched = await settingsSnapshot();
    await nav('down');
    check('Browsing a live choice does not apply it', same(await settingsSnapshot(), untouched));
    await current.keyboard.press('Enter'); await ready();
    await current.waitForFunction(() => ShoreQA.state().liveAnimation.running);
    check('OK applies real snowfall and starts its preview', (await state()).live === 'pines' && (await state()).liveAnimation.running);
    for (const clip of liveClips) {
      const id = clip.id;
      await choice('live', id); await ready(); await nav('back', 'back');
      await current.waitForFunction(() => ShoreQA.state().liveAnimation.running);
      check(id + ' uses its matching poster and creator credit', await current.locator('#photo').evaluate((e, id) => e.src.endsWith('/live/library/' + id + '.jpg'), id) && (await current.locator('#locationCaption').innerText()).includes(clip.author));
      await current.screenshot({ path: out + 'live-' + id + '-home.jpg', quality: 92 });
      const before = (await state()).liveAnimation.time;
      await current.waitForFunction(n => ShoreQA.state().liveAnimation.time > n + .15, before);
      check(id + ' plays real silent video without live blur', (await noLiveFilters()).length === 0 && await current.locator('video').count() === 1 && await current.locator('#liveVideo').evaluate(v => v.muted && v.volume === 0 && v.loop && !v.controls && v.videoWidth > 0));
      await current.locator('#liveVideo').evaluate(v => { v.currentTime = v.duration - .3; });
      await current.waitForFunction(() => document.getElementById('liveVideo').currentTime < 2 && ShoreQA.state().liveAnimation.running);
      check(id + ' loops through the end without stopping', (await state()).liveAnimation.running);
      check(id + ' keeps the six apps in view', await current.locator('#shelf').evaluate(e => !e.classList.contains('fade-r') && !e.classList.contains('fade-l')));
      await scene('settings'); let paused = (await state()).liveAnimation.time;
      await current.waitForTimeout(180);
      check(id + ' stops while covered by Settings', !(await state()).liveAnimation.running && (await state()).liveAnimation.time === paused);
      await nav('back'); await current.evaluate(() => __setHidden(true)); paused = (await state()).liveAnimation.time;
      await current.waitForTimeout(180);
      check(id + ' stops when the TV hides the application', !(await state()).liveAnimation.running && (await state()).liveAnimation.time === paused);
      await current.evaluate(() => __setHidden(false));
      await current.waitForFunction(() => ShoreQA.state().liveAnimation.running);
      check(id + ' resumes on a warm return', (await state()).liveAnimation.running);
      await current.evaluate(() => window.dispatchEvent(new Event('blur')));
      check(id + ' also releases its decoder on loss of window focus', !(await state()).liveAnimation.running && (await state()).liveAnimation.source === null);
      await current.evaluate(() => window.dispatchEvent(new Event('focus')));
      await group('live');
      await current.screenshot({ path: out + 'live-' + id + '-settings.jpg', quality: 92 });
    }
    await current.reload(); await ready();
    await current.waitForFunction(() => ShoreQA.state().liveAnimation.running);
    check('Live selection and original photo survive reload', (await state()).live === liveClips.at(-1).id && (await state()).wall === original.wall && (await state()).liveAnimation.running);
    await group('background');
    check('Photo picker and rotation stay inactive during live playback', await current.locator('[data-action="background.wallpaper"],[data-action="background.rotation"]').evaluateAll(els => els.length === 2 && els.every(e => e.getAttribute('aria-disabled') === 'true')));
    await group('live'); await choice('live', 'off'); await ready(); await nav('back', 'back');
    check('Off restores the original photo and location', (await state()).wall === original.wall && !(await state()).liveAnimation.running && await current.locator('#locationCaption').isVisible() && await current.locator('#photo').evaluate((e, id) => e.src.endsWith('/wallpapers/' + id + '.jpg'), original.wall));
    check('Live changes preserve apps, clock, city and material', same((await state()).dock, original.dock) && (await state()).clockFormat === original.clockFormat && same((await state()).weatherLocation, original.weatherLocation) && (await state()).material === original.material);
    for (const width of [1920, 1280]) {
      await current.setViewportSize({ width, height: width * 9 / 16 }); await scene('settings');
      await current.waitForFunction(w => Math.abs(document.getElementById('stage').getBoundingClientRect().width - w) < 1, width);
      check('Ten Settings rows fit ' + width, await current.locator('.settings-group').evaluateAll(els => els.length === 10 && els.every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - 55 * innerWidth / 1920 && e.scrollWidth <= e.clientWidth + 1; })));
      await current.screenshot({ path: out + 'live-overview-' + width + '.jpg', quality: 90 });
    }
    await look({ live: 'pines' }); await look({ bg: 'dark' });
    check('Selecting a flat background explicitly turns live Off', (await state()).live === 'off' && !(await state()).liveAnimation.running);
  });
  await run('Live wallpapers atomic failure and cancellation', async () => {
    await page(); await group('live'); const before = await settingsSnapshot();
    current.__expectedFailures.push('/live/library/campfire.jpg');
    await current.route('**/live/library/campfire.jpg', route => route.fulfill({ status: 404, body: 'QA missing image' }));
    await choice('live', 'campfire'); await current.waitForFunction(() => ShoreQA.actions().includes('settings.retry'));
    check('Missing live image preserves photo and saved preferences', same(await settingsSnapshot(), before));
    await current.unroute('**/live/library/campfire.jpg'); await act('settings.retry'); await ready();
    check('Explicit retry loads the selected live scene', (await state()).live === 'campfire');
    await current.evaluate(() => { __failWrites = true; }); await choice('live', 'off'); await ready();
    check('Failed preference write keeps the live scene', (await state()).live === 'campfire' && (await stored()).live === 'campfire');
    await current.evaluate(() => { __failWrites = false; }); await act('settings.retry'); await ready();
    const restored = await settingsSnapshot(); let release;
    const blocked = new Promise(r => { release = r; });
    await current.route('**/live/library/pines.jpg', async route => { await blocked; await route.continue(); });
    try {
      await choice('live', 'pines'); await current.waitForFunction(() => !!ShoreQA.state().pending);
      await nav('back'); release(); await current.waitForLoadState('networkidle');
      check('Back cancels a pending live choice and its late callback', same(await settingsSnapshot(), restored) && !(await state()).pending);
    } finally { release(); await current.unroute('**/live/library/pines.jpg'); }
    await closePage();
    await page({ seed: baseline({ live: 'cabin', mode: 'open' }) });
    check('Cold startup preserves the photo selection during live mode', (await state()).wall === walls[0].id && (await state()).live === 'pines');
    await current.emulateMedia({ reducedMotion: 'reduce' }); await current.reload(); await ready();
    check('Reduced motion renders a still scene with no animation timer', (await state()).live === 'pines' && !(await state()).liveAnimation.running && (await state()).liveAnimation.reduced);
  });
  await run('Live video failure, decoder release and retry', async () => {
    await page();
    check('Off does not fetch video media', await current.evaluate(() => !performance.getEntriesByType('resource').some(r => r.name.endsWith('.mp4'))));
    await group('live');
    await current.route('**/live/library/pines.mp4', route => route.fulfill({ contentType: 'video/mp4', body: 'invalid video for QA' }));
    await choice('live', 'pines'); await ready();
    await current.waitForFunction(() => !!ShoreQA.state().liveAnimation.error);
    check('Invalid video keeps a visible poster with a reachable retry', await current.locator('#photo').isVisible() && await current.locator('#liveVideo').evaluate(v => getComputedStyle(v).opacity === '0' && !v.hasAttribute('src')) && (await call('actions')).includes('live.retry'));
    await current.unroute('**/live/library/pines.mp4'); await act('live.retry');
    await current.waitForFunction(() => ShoreQA.state().liveAnimation.running);
    check('Retry recovers real video playback', !(await state()).liveAnimation.error);
    await nav('back', 'back'); await act('home.app.netflix');
    check('Launching a streaming app releases the decoder before handoff', (await state()).liveAnimation.source === null && !(await state()).liveAnimation.running);
    await current.evaluate(() => window.dispatchEvent(new Event('focus')));
    await current.waitForFunction(() => ShoreQA.state().liveAnimation.running);
    check('Returning from a streaming app resumes its saved wallpaper', (await state()).live === 'pines');
    await current.emulateMedia({ reducedMotion: 'reduce' });
    await current.waitForFunction(() => ShoreQA.state().liveAnimation.source === null);
    check('Changing reduced-motion preference releases the decoder', !(await state()).liveAnimation.running);
    await current.emulateMedia({ reducedMotion: 'no-preference' });
    await current.waitForFunction(() => ShoreQA.state().liveAnimation.running);
    await group('live'); await choice('live', 'off'); await ready();
    check('Turning live Off releases the video source', (await state()).liveAnimation.source === null);
  });
  await run('Minimal Home controls and date', async () => {
    const browserId = 'org.tizen.browser';
    const six = ['netflix', 'primevideo', 'wow', 'disneyplus', 'youtube', SPOTIFY];
    await page({ seed: baseline({ dock: six, appRecords: [{ id: SPOTIFY, appId: SPOTIFY, name: 'Spotify', brand: 'spotify' }] }),
      catalog: CATALOG.concat([{ id: browserId, name: 'Internet', show: true }]) });
    const original = await stored();
    for (const layout of ['dock', 'list']) for (const width of [1920, 1280]) for (const controls of ['icons', 'both', 'text']) {
      await current.setViewportSize({ width, height: width * 9 / 16 });
      await look({ layout, controls });
      await current.waitForFunction(w => Math.abs(document.getElementById('stage').getBoundingClientRect().width - w) < 1, width);
      const actions = await current.locator('#utils [data-action]').evaluateAll(els => els.map(el => el.dataset.action));
      check('Four Home controls ' + layout + '/' + width + '/' + controls, same(actions, ['util.apps', 'util.video', 'util.audio', 'util.settings']));
      await nav(layout === 'dock' ? 'up' : 'right');
      await nav(...Array(4).fill(layout === 'dock' ? 'left' : 'up'));
      await nav(...Array(3).fill(layout === 'dock' ? 'right' : 'down'));
      check('Remote reaches Settings with one focus ' + layout + '/' + width + '/' + controls,
        (await state()).focusAction === 'util.settings' && (await call('where')).focusCount === 1);
      const boxes = await current.locator('#utils .u').evaluateAll(els => els.map(el => {
        const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom };
      }));
      check('Controls fit and do not overlap ' + layout + '/' + width + '/' + controls,
        boxes.every(b => b.x >= 0 && b.y >= 0 && b.right <= width + 1 && b.bottom <= width * 9 / 16 + 1) &&
        boxes.every((b, i) => !i || (layout === 'dock' ? boxes[i - 1].right <= b.x + 1 : boxes[i - 1].bottom <= b.y + 1)), boxes);
      const caption = await current.locator('#caption .clock-weather').boundingBox();
      check('Time, date and temperature fit ' + layout + '/' + width + '/' + controls,
        caption.x >= 0 && caption.y >= 0 && caption.x + caption.width <= width && caption.y + caption.height <= width * 9 / 16 &&
        (layout === 'list' || caption.x + caption.width < boxes[0].x));
      await nav('back');
      check('Back returns to selected app ' + layout + '/' + width + '/' + controls, (await state()).focusAction.indexOf('home.app.') === 0);
    }
    await current.setViewportSize({ width: 1920, height: 1080 });
    await look({ layout: 'dock', controls: 'icons' });
    await current.waitForFunction(() => Math.abs(document.getElementById('stage').getBoundingClientRect().width - 1920) < 1);
    await current.screenshot({ path: out + 'minimal-home-date-1920.png' });
    check('Control navigation preserves dock and last streaming app', same((await stored()).dock, original.dock) && (await stored()).lastApp === original.lastApp);
    await library();
    check('Samsung Internet appears in All apps', (await state()).catalog.ids.includes(browserId));
    await closePage();
    await page({ seed: baseline({ dock: six }), timezoneId: 'Europe/Berlin', now: new Date('2026-12-31T22:59:50Z') });
    check('Date sits between time and temperature with two subtle dividers',
      await current.locator('#caption .clock-weather').evaluate(e =>
        e.children[0].classList.contains('clock') && e.children[2].classList.contains('date') && e.children[4].classList.contains('weather-inline') &&
        [...e.querySelectorAll('.caption-divider')].length === 2 && [...e.querySelectorAll('.caption-divider')].every(d => d.getAttribute('aria-hidden') === 'true' && +getComputedStyle(d).opacity < .5)));
    check('Date and time use TV local time', await current.locator('#caption .clock').textContent() === '23:59' &&
      await current.locator('#caption .date').textContent() === '31.12.' && await current.locator('#caption .date').getAttribute('datetime') === '2026-12-31');
    await current.clock.runFor(10500);
    check('Midnight timer updates time, date and year together', await current.locator('#caption .clock').textContent() === '00:00' &&
      await current.locator('#caption .date').textContent() === '01.01.' && await current.locator('#caption .date').getAttribute('datetime') === '2027-01-01');
    await current.evaluate(() => __setHidden(true));
    await current.clock.setFixedTime(new Date('2028-02-29T11:00:00Z'));
    await current.evaluate(() => __setHidden(false));
    check('Return from standby refreshes the date including leap day', await current.locator('#caption .date').textContent() === '29.02.' &&
      await current.locator('#caption .date').getAttribute('aria-label') === '29.02.2028');
    await scene('settings'); await act('settings.group.weather'); await act('weather.format12'); await scene('home');
    check('Date is independent of the clock format', /12:00 PM/.test(await current.locator('#caption .clock').textContent()) &&
      await current.locator('#caption .date').textContent() === '29.02.');
  });
  await run('Personal Home and regional app IDs', async () => {
    const brands = ['netflix', 'primevideo', 'wow', 'disneyplus', 'youtube'];
    const regional = ['Netflix', 'Amazon Prime Video', 'WOW', 'Disney+', 'YouTube'].map((name, i) => ({
      id: 'RegionApp' + i + '.Streaming', name, show: true, iconPath: ''
    }));
    await page({ seed: undefined, catalog: regional });
    await skipSetup();
    check('Fresh Home has the five requested apps in order', same((await state()).dock, brands));
    for (let i = 0; i < brands.length; i++) {
      await act('home.app.' + brands[i]);
      await current.waitForFunction(count => __tv.calls.length === count, i + 1);
      check(brands[i] + ' launches its discovered regional ID', (await current.evaluate(() => __tv.calls.at(-1))).id === regional[i].id);
      await current.evaluate(() => window.dispatchEvent(new Event('focus')));
    }
    await library();
    check('WOW appears once in installed apps', (await current.locator('[data-action="apps.open.wow"]').count()) === 1);
    await scene('home'); await current.reload(); await ready();
    await current.waitForFunction(() => ShoreQA.state().catalog.loaded);
    check('Five-app order survives reload', same((await state()).dock, brands));
    await current.evaluate(() => { __tv.catalog = __tv.catalog.filter(a => a.name !== 'WOW'); });
    await act('home.app.wow');
    await current.waitForFunction(() => ShoreQA.where().view === 'message');
    check('Missing WOW gives an actionable error without a launch', /not installed/.test(await current.locator('#stage').innerText()) && (await current.evaluate(() => __tv.calls.length)) === 0);
    await closePage();
    await page({ seed: undefined, catalog: regional.concat([{ id: 'OtherWOW01.Streaming', name: 'WOW', show: true }]) });
    await skipSetup();
    await act('home.app.wow'); await current.waitForFunction(() => ShoreQA.where().view === 'message');
    check('Ambiguous WOW never guesses a launch ID', /More than one/.test(await current.locator('#stage').innerText()) && (await current.evaluate(() => __tv.calls.length)) === 0);
    await closePage();
    await page({ seed: undefined, catalog: regional });
    await skipSetup();
    await current.evaluate(() => { __tv.holdCatalog = true; });
    await act('home.app.wow'); await current.waitForFunction(() => ShoreQA.where().view === 'message', null, { timeout: 12000 });
    await current.evaluate(() => { __tv.pending.forEach(p => p.ok(__tv.catalog)); });
    check('Late discovery after timeout cannot launch an app', (await current.evaluate(() => __tv.calls.length)) === 0);
  });
  await run('Video and sound quick controls', async () => {
    await page({ seed: baseline({ dock: ['netflix', 'primevideo', 'wow', 'disneyplus', 'youtube', SPOTIFY] }) });
    const before = await stored();
    const openVideo = async () => { await act('util.video'); await current.waitForSelector('[data-action="quick.HDMI:1"]'); };
    await openVideo();
    check('Visual order matches remote order after asynchronous discovery', same(await current.locator('.quick-row').evaluateAll(rows => rows.map(row => row.dataset.id)), ['TV:0', 'HDMI:1', 'HDMI:2', 'refresh', 'back']));
    check('Video popup reads real source identifiers and marks current input', await current.locator('[data-action="quick.HDMI:1"]').textContent().then(s => /Current input/.test(s)));
    check('Disconnected inputs are labelled and disabled', await current.locator('[data-action="quick.HDMI:2"]').getAttribute('aria-disabled') === 'true');
    check('Popup keeps one focus and cached Home visible', (await call('where')).focusCount === 1 && await current.locator('#home').evaluate(e => getComputedStyle(e).visibility === 'visible'));
    await nav('down');
    check('Remote skips disconnected input', (await state()).focusAction === 'quick.refresh');
    check('Focus alone never switches input', !(await current.evaluate(() => __tv.calls.some(c => c.method === 'setSource'))));
    for (const bg of ['photo', 'light', 'dark']) for (const width of [1920, 1280]) {
      await nav('back'); await look({ bg }); await current.setViewportSize({ width, height: width * 9 / 16 }); await openVideo();
      await current.waitForFunction(w => Math.abs(document.getElementById('stage').getBoundingClientRect().width - w) < 1, width);
      const r = await current.locator('.quick-panel').boundingBox();
      check('Popup fits ' + bg + '/' + width, r.x >= 0 && r.y >= 0 && r.x + r.width <= width + 1 && r.y + r.height <= width * 9 / 16 + 1);
    }
    await nav('back'); await look({ bg: 'photo' }); await current.setViewportSize({ width: 1920, height: 1080 }); await openVideo();
    await current.screenshot({ path: out + 'video-source-popup-1920.png' });
    check('Popup has no live blur', (await noLiveFilters()).length === 0);
    await nav('back'); check('Back restores video icon focus', (await state()).focusAction === 'util.video');
    await openVideo(); await act('quick.TV:0'); await current.waitForFunction(() => __tv.calls.some(c => c.method === 'launch' && c.id === 'org.tizen.tv-viewer'));
    const calls = await current.evaluate(() => __tv.calls);
    check('Input is re-read, switched, then shown in native TV viewer', calls.at(-3).method === 'getPropertyValue' && calls.at(-2).method === 'setSource' && same(calls.at(-2).source, { type: 'TV', number: 0 }) && calls.at(-1).id === 'org.tizen.tv-viewer');
    await current.waitForFunction(() => ShoreQA.state().view === 'home');
    await openVideo(); await current.evaluate(() => { __tv.sources = { connected: [{ type: 'TV', number: 0 }], disconnected: [{ type: 'HDMI', number: 1 }] }; });
    const switchCount = await current.evaluate(() => __tv.calls.filter(c => c.method === 'setSource').length);
    await act('quick.HDMI:1'); await current.waitForFunction(() => document.querySelector('.quick-status').textContent.includes('no longer connected'));
    check('Unplugged input is caught before switching', await current.evaluate(() => __tv.calls.filter(c => c.method === 'setSource').length) === switchCount);
    await nav('back'); await current.evaluate(() => { delete __tv.sources; __tv.holdSources = true; });
    await act('util.video'); await nav('back'); await current.evaluate(() => { __tv.pendingSource.ok({ connected: [{ type: 'HDMI', number: 1 }], disconnected: [] }); __tv.holdSources = false; });
    check('Cancelled discovery cannot reopen popup', (await state()).view === 'home' && (await state()).focusAction === 'util.video');
    await current.evaluate(() => { __tv.switchFailure = true; }); await openVideo(); await act('quick.HDMI:1');
    await current.waitForFunction(() => document.querySelector('.quick-status').textContent.includes('Input switch refused'));
    check('Switch failure keeps retry and Back usable', (await state()).focusAction === 'quick.HDMI:1');
    await nav('back'); await current.evaluate(() => { __tv.switchFailure = false; __tv.holdSwitch = true; }); await openVideo();
    await act('quick.HDMI:1'); await current.waitForFunction(() => !!__tv.pendingSwitch); await nav('back');
    const count = await current.evaluate(() => __tv.calls.length); await current.evaluate(() => __tv.pendingSwitch.ok({ type: 'HDMI', number: 1 }));
    check('Cancelled switch completion cannot launch viewer or reopen menu', (await state()).view === 'home' && await current.evaluate(() => __tv.calls.length) === count);
    await act('util.audio'); await current.waitForFunction(() => __tv.calls.at(-1).method === 'launchAppControl');
    const sound = await current.evaluate(() => __tv.calls.at(-1));
    check('Audio directly opens verified Sound Output screen', sound.id === 'org.tizen.menu' && sound.control.operation === 'http://tizen.org/appcontrol/operation/default' && same(sound.control.data, [
      { key: 'type', value: ['menuitem'] }, { key: 'menuitem', value: ['soundoutput'] }, { key: 'launchoption', value: ['pressed'] }
    ]));
    await current.evaluate(() => window.dispatchEvent(new Event('focus')));
    check('Return from native audio keeps audio icon focus', (await state()).focusAction === 'util.audio');
    check('Source controls preserve app order and last streaming app', same((await stored()).dock, before.dock) && (await stored()).lastApp === before.lastApp);
    await current.evaluate(() => { __tv.launchFailure = true; }); await act('util.audio'); await current.waitForFunction(() => ShoreQA.state().view === 'message');
    await nav('back'); check('Audio launch failure returns safely to audio icon', (await state()).focusAction === 'util.audio');
    await closePage(); await page({ mock: false }); await act('util.video');
    check('Unconnected preview reports TV requirement', /Open CleanFrame on the TV/.test(await current.locator('.quick-status').textContent()));
    await nav('back'); await act('util.audio');
    check('Unconnected audio never simulates speaker selection', (await state()).view === 'message');
  });
  await run('Legacy preference migration', async () => {
    for (const theme of ['list', 'shore', 'grid']) {
      await page({ seed: baseline({ theme, dock: ['youtube', 'netflix'], wallpaper: walls[1].id, lastApp: 'youtube', mode: '15' }) });
      const s = await state();
      check(theme + ' preserves order, wallpaper and rotation', same(s.dock, ['youtube', 'netflix']) && s.wallpaper === walls[1].id && s.mode === '15' && s.lastApp === 'youtube', s);
      check(theme + ' maps to intended two-layout appearance', s.look.layout === (theme === 'list' ? 'list' : 'dock') && s.look.bg === (theme === 'list' ? 'dark' : 'photo'), s.look);
      await closePage();
    }
    await page({ seed: undefined, legacy: baseline({ theme: 'list', dock: ['netflix'], lastApp: 'netflix' }) });
    check('Old shore key is read', (await state()).dock.length === 1 && (await state()).look.layout === 'list');
    await look({ controls: 'text' });
    check('Next completed edit writes stable home key', (await stored()).dock[0] === 'netflix');
    await current.reload(); await ready();
    check('Migrated preferences survive reload', (await state()).look.controls === 'text' && (await state()).dock[0] === 'netflix');
  });
  await run('Invalid preferences and saved native pins', async () => {
    await page({ seed: '{broken', legacy: baseline({ dock: ['netflix'], lastApp: 'netflix' }) });
    check('Malformed primary recovers valid legacy key', same((await state()).dock, ['netflix']));
    await closePage();
    await page({ seed: { dock: [], wallpaper: 'missing', mode: 'constructor', theme: 'constructor' } });
    const s = await state();
    check('Invalid values recover usable bounded Home', s.dock.length >= 1 && s.dock.length <= 9 && walls.some(w => w.id === s.wallpaper) && ['fixed', 'open', '5', '15', '60'].includes(s.mode), s);
    await closePage();
    await page({ seed: baseline({ dock: [EXTRA, 'netflix'], lastApp: EXTRA }), catalogFailure: true });
    await library();
    check('Discovery failure preserves saved native pin', (await state()).dock.includes(EXTRA));
  });
  await run('Startup fallbacks remain usable', async () => {
    await page({ noFontAPI: true });
    check('Missing font-loading API has usable baseline Home', (await state()).look.font === 'manrope' && (await call('where')).focusCount === 1);
    await closePage();
    await page({ seed: baseline({ mode: 'open' }), storageFailure: true });
    check('Failed open-mode write retains prior photo', (await state()).wallpaper === walls[0].id && (await stored()).wallpaper === walls[0].id);
  });
  await run('Real catalogue and native launch boundary', async () => {
    await page(); await library();
    const names = await current.locator('[data-action^="apps.open."] .label').allTextContents();
    check('Consumer catalogue excludes services, self and duplicate YouTube', names.length === 12 && names.filter(n => n === 'YouTube').length === 1 && !names.includes('CleanFrame') && !names.includes('Background worker'), names);
    check('Installed names stay text, including HTML punctuation', names.includes(UNSAFE_NAME) && !(await current.evaluate(() => window.__catalogXss)));
    check('Exploration fixtures do not appear', !names.includes('Plex') && !names.includes('Jellyfin'));
    await act('apps.open.' + SPOTIFY); await current.waitForFunction(() => __tv.calls.length > 0);
    check('Extra-brand app launches native ID', (await current.evaluate(() => __tv.calls.at(-1))).id === SPOTIFY);
    await current.evaluate(() => window.dispatchEvent(new Event('focus')));
    await scene('home'); await act('home.app.netflix'); await current.waitForFunction(() => __tv.calls.length === 2);
    check('Primary app keeps verified target', (await current.evaluate(() => __tv.calls.at(-1))).id === IDS[1]);
    await current.evaluate(() => window.dispatchEvent(new Event('focus')));
    await current.evaluate(() => window.dispatchEvent(new Event('focus'))); await group('samsung'); await act('samsung.home');
    await current.waitForFunction(() => __tv.calls.length === 3);
    check('Samsung escape keeps CSFS target', (await current.evaluate(() => __tv.calls.at(-1))).id === 'com.samsung.tv.csfs');
    await current.evaluate(() => window.dispatchEvent(new Event('focus'))); await group('samsung'); await act('samsung.settings');
    await current.waitForFunction(() => __tv.calls.length === 4);
    check('TV settings keeps installed target', (await current.evaluate(() => __tv.calls.at(-1))).id === 'com.samsung.tv.coba.setting');
    await current.evaluate(() => { window.dispatchEvent(new Event('focus')); __tv.launchFailure = true; });
    await scene('home'); await act('home.app.netflix'); await current.waitForFunction(() => ShoreQA.where().view === 'message');
    check('Launch failure is shown', /could not|unavailable|try again/i.test(await current.locator('#stage').innerText()));
  });
  await run('Media shortcuts and vertical carousel', async () => {
    const jellyfin = 'rTn6ClEurC.Jellyfin', stashZen = 'stashzentv.StashZen';
    const catalog = CATALOG.concat([{ id: jellyfin, name: 'Jellyfin', show: true }, { id: stashZen, name: 'StashZen', show: true }]);
    const home = ['netflix', 'disneyplus', 'youtube'];
    await page({ catalog, seed: baseline({ dock: home, lastApp: 'youtube' }) });
    await current.waitForFunction(() => ShoreQA.state().look.layout === 'carousel');
    check('Media shortcuts append to the existing order', same((await state()).dock, home.concat(jellyfin, stashZen)));
    for (const width of [1920, 1280]) {
      await current.setViewportSize({ width, height: width * 9 / 16 });
      const active = current.locator('.is-carousel .ph-row.is-focus');
      await nav('down');
      await current.waitForFunction(() => Math.abs(document.querySelector('.is-carousel .ph-row.is-focus').getBoundingClientRect().top / document.getElementById('stage').getBoundingClientRect().height - 476 / 1080) < .02);
      check('Down selects Jellyfin at the center at ' + width, await active.getAttribute('aria-label') === 'Jellyfin');
      await nav('down', 'down');
      check('Down selects StashZen and stops at the last app at ' + width, await active.getAttribute('aria-label') === 'StashZen');
      check('StashZen uses the bundled transparent logo at ' + width, await active.locator('img').evaluate(img => img.complete && img.naturalWidth > 0 && img.getAttribute('src') === 'assets/icons/stashzen.png'));
      await current.screenshot({ path: out + 'carousel-' + width + '.png', animations: 'disabled' });
      await nav('up', 'up');
    }
    await nav('down', 'ok');
    await current.waitForFunction(() => __tv.calls.length === 1);
    check('OK launches the installed Jellyfin ID', (await current.evaluate(() => __tv.calls[0])).id === jellyfin);
    await current.evaluate(() => window.dispatchEvent(new Event('focus')));
    await nav('down', 'ok');
    await current.waitForFunction(() => __tv.calls.length === 2);
    check('OK launches the installed StashZen ID', (await current.evaluate(() => __tv.calls[1])).id === stashZen);
    await current.reload(); await ready();
    check('Reload preserves the layout and shortcuts without duplicates', (await state()).look.layout === 'carousel' && same((await state()).dock, home.concat(jellyfin, stashZen)));
  });
  await run('Catalogue failure and retry', async () => {
    await page({ catalogFailure: true }); await library();
    check('Catalogue failure leaves Home intact', same((await state()).dock, PRIMARY));
    await current.evaluate(() => { __tv.catalogFailure = false; }); await act('apps.retry');
    await current.waitForSelector('[data-action="apps.open.' + EXTRA + '"]');
    check('Retry displays real installed names', (await current.locator('[data-action^="apps.open."]').count()) === 12);
  });
  await run('Native icon and failed-image fallback', async () => {
    await page({ catalog: CATALOG.map(a => a.id === EXTRA ? { ...a, iconPath: '/home/assets/icons/netflix.svg' } : a) });
    await library();
    await current.waitForFunction(id => { const row = document.querySelector('[data-action="apps.open.' + id + '"]'); const img = row && row.querySelector('img'); return img && img.complete && img.naturalWidth > 0; }, EXTRA);
    check('Unbranded installed app uses its native icon', await current.evaluate(id => { const img = document.querySelector('[data-action="apps.open.' + id + '"] img'); return img && getComputedStyle(img).display !== 'none' && img.parentNode.classList.contains('has-native-icon'); }, EXTRA));
    current.__expectedFailures.push('/missing-native-icon.png');
    await current.evaluate(id => { __tv.catalog.find(a => a.id === id).iconPath = '/home/assets/icons/missing-native-icon.png'; }, EXTRA);
    await library();
    await current.waitForFunction(id => { const img = document.querySelector('[data-action="apps.open.' + id + '"] img'); return img && img.src.includes('/missing-native-icon.png') && img.complete; }, EXTRA);
    const fallback = await current.evaluate(id => {
      const row = document.querySelector('[data-action="apps.open.' + id + '"]'), mark = row.querySelector('.native-icon'), img = mark && mark.querySelector('img');
      return { html: row.innerHTML, src: img && img.src, imageDisplay: img && getComputedStyle(img).display, initialsVisibility: mark && getComputedStyle(mark.firstChild).visibility, complete: img && img.complete, width: img && img.naturalWidth, text: row.textContent };
    }, EXTRA);
    check('Failed native icon leaves readable initials and app name', fallback.imageDisplay === 'none' && fallback.initialsVisibility === 'visible' && fallback.text.includes('Family'), fallback);
  });
  await run('Catalogue response after closing and reopening', async () => {
    await page();
    await current.evaluate(() => { __tv.holdCatalog = true; });
    await act('util.apps'); await nav('back'); await act('util.apps');
    const count = await current.evaluate(() => __tv.pending.length);
    check('Concurrent catalogue entry is coalesced', count === 1, count);
    await current.evaluate(() => { __tv.holdCatalog = false; __tv.pending.shift().ok(__tv.catalog); });
    await current.waitForFunction(() => !ShoreQA.state().catalog.loading);
    check('Delayed catalogue safely fills reopened view', (await call('where')).view === 'apps' && (await state()).catalog.ids.includes(EXTRA) && (await call('where')).focusCount === 1);
  });
  await run('Immediate edits, undo, move cancellation and limits', async () => {
    await page(); await editor();
    const start = (await state()).dock;
    await remove('netflix');
    check('Remove persists membership and keeps installation', !(await stored()).dock.includes('netflix') && (await current.evaluate(() => __tv.catalog.some(a => a.id === 'org.tizen.netflix-app'))));
    check('Focus follows removal into addable apps', (await state()).focusAction === 'editor.add.netflix', (await state()).focusAction);
    await nav('ok'); check('Second OK restores same position', same((await stored()).dock, start));
    await remove('netflix'); await act('editor.undo'); check('Undo persists previous membership', same((await stored()).dock, start));
    await act('editor.move.netflix'); await nav('down'); check('Unfinished move does not write', same((await stored()).dock, start));
    await nav('back'); check('Back cancels unfinished move', same((await state()).dock, start));
    await act('editor.move.netflix'); await nav('down', 'ok');
    const moved = start.slice(); [moved[1], moved[2]] = [moved[2], moved[1]];
    check('Placed move persists immediately', same((await stored()).dock, moved));
    await act('editor.add.' + EXTRA); check('Nine-app cap prevents addition', (await state()).dock.length === 9 && !(await state()).dock.includes(EXTRA));
    await remove('stremio'); await act('editor.add.' + EXTRA);
    check('Native app can be pinned with stable ID', (await stored()).dock.includes(EXTRA) && (await state()).dock.length === 9);
    check('Native pin retains readable metadata for failed discovery', (await stored()).appRecords.some(a => a.id === EXTRA && a.name === UNSAFE_NAME));
    await current.reload(); await ready(); check('Native pin survives reload', (await state()).dock.includes(EXTRA));
    await editor(); const ids = (await state()).dock;
    for (const id of ids.slice(1)) await remove(id);
    await remove(ids[0]); check('Last Home app cannot be removed', same((await state()).dock, [ids[0]]) && same((await stored()).dock, [ids[0]]));
    check('Editor has no Save action', !(await current.locator('#stage').innerText()).match(/\bSave\b/));
  });
  await run('Actual storage failures are atomic', async () => {
    await page(); await editor(); const before = await stored();
    await current.evaluate(() => { window.__failWrites = true; }); await remove('netflix');
    check('Failed removal changes neither committed state nor storage', same((await state()).dock, before.dock) && same(await stored(), before));
    check('Failed write gives visible feedback', /not saved|couldn.t save|tries again/i.test(await current.locator('#stage').innerText()));
    await current.evaluate(() => { window.__failWrites = false; }); await nav('ok');
    check('Retry commits through same action', !(await stored()).dock.includes('netflix'));
    await scene('home'); const old = await state(), oldStored = await stored();
    await current.evaluate(() => { window.__failWrites = true; }); await call('look', { bg: old.look.bg === 'light' ? 'dark' : 'light' });
    await current.waitForFunction(() => !ShoreQA.state().pending);
    check('Failed appearance write keeps display and preferences', (await state()).look.bg === old.look.bg && same(await stored(), oldStored));
  });
  await run('Appearance axes, fonts, scaling and matching materials', async () => {
    await page();
    for (const bg of ['dark', 'light', 'photo']) for (const layout of ['list', 'dock']) for (const focus of ['type', 'glass']) {
      await look({ bg, layout, focus }); const s = await state();
      check('Independent axes ' + [bg, layout, focus].join('/'), s.look.bg === bg && s.look.layout === layout && s.look.focus === focus && s.shown.bg === bg, s.look);
    }
    for (const axis of ['apps', 'controls']) for (const value of ['icons', 'both', 'text']) { await look({ [axis]: value }); check(axis + ' ' + value + ' persists', (await state()).look[axis] === value); }
    await look({ bg: 'photo', layout: 'dock', focus: 'glass', apps: 'both', controls: 'icons' });
    for (const material of ['soft', 'frost', 'tint']) { await look({ material }); check(material + ' matches displayed bundle', (await state()).shown.material === material && (await state()).look.material === material); }
    const fonts = (await state()).fonts.available; check('Font catalogue includes default', fonts.includes('manrope'));
    for (const font of fonts) {
      await look({ font }); check('Font ' + font + ' settles', (await state()).look.font === font && (await state()).shown.font === font);
      if (font === 'newsreader') {
        for (const layout of ['list', 'dock']) for (const controls of ['icons', 'both', 'text']) {
          await look({ layout, controls });
          const wrong = await current.evaluate(() => [...document.querySelectorAll('.home .clock, .home .u, .home .u-label, .home .ph-name, .home .tile .label, .home .app-focus-name, .home .util-focus-label, .home .wall-keep')].filter(e => !/Newsreader/.test(getComputedStyle(e).fontFamily)).map(e => ({ cls: e.className, font: getComputedStyle(e).fontFamily })));
          check('Newsreader covers Home text ' + layout + '/' + controls, wrong.length === 0, wrong);
        }
      }
    }
    await look({ font: 'manrope' });
    for (const wall of walls) { await look({ wall: wall.id }); check('Wallpaper ' + wall.id + ' has matching bundle', (await state()).shown.wall === wall.id && (await state()).wallpaper === wall.id); }
    for (const layout of ['list', 'dock']) for (const width of [1920, 1280]) {
      await current.setViewportSize({ width, height: width * 9 / 16 }); await look({ layout });
      await current.waitForFunction(w => Math.abs(document.getElementById('stage').getBoundingClientRect().width - w) < 1, width);
      const g = await current.evaluate(() => { const b = document.getElementById('stage').getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height, focus: ShoreQA.where().focusCount }; });
      check(layout + ' fits ' + width + ' with one focus', Math.abs(g.x) < 1 && Math.abs(g.y) < 1 && Math.abs(g.width - width) < 1 && Math.abs(g.height - width * 9 / 16) < 1 && g.focus === 1, g);
      await current.screenshot({ path: out + 'production-' + layout + '-' + width + '.jpg', quality: 90 });
    }
    check('No live blur/backdrop filters', (await noLiveFilters()).length === 0, await noLiveFilters());
    check('No prototype lab controls in production', await current.evaluate(() => !document.querySelector('[data-lab], #lab, #side') && !document.querySelector('script[src*="prototype"]')));
    const before = (await state()).look; await current.reload(); await ready(); check('Appearance survives reload', same((await state()).look, before));
  });
  await run('Standby manual entry, wake and media lifecycle', async () => {
    await page(); await look({ bg: 'photo', live: 'pines', layout: 'dock' });
    await group('standby'); const saved = await stored();
    check('Standby explains five-minute automatic entry', /5 minutes/.test(await current.locator('#appearanceRows').textContent()));
    await act('standby.start');
    check('Start now returns to Home in standby', (await state()).view === 'home' && (await state()).standby.active);
    await current.waitForFunction(() => FrameLive.state().running);
    const quiet = await current.evaluate(() => ({
      visibleControls: [...document.querySelectorAll('#home [data-action]')].filter(e => getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length).length,
      caption: document.getElementById('caption').innerText,
      locationHidden: getComputedStyle(document.getElementById('locationCaption')).visibility === 'hidden',
      screenSaver: __tv.screenSaver.slice(-1)[0]
    }));
    check('Only information remains over the wallpaper', quiet.visibleControls === 0 && quiet.locationHidden && /\u00b0C/.test(quiet.caption) && /\d\d:\d\d/.test(quiet.caption), quiet);
    check('Standby keeps its live video and display session active', (await state()).liveAnimation.running && quiet.screenSaver === 0);
    check('Standby does not write preferences', same(saved, await stored()));
    await current.screenshot({ path: out + 'standby-live-1920.png' });
    const callsBefore = await current.evaluate(() => __tv.calls.filter(c => c.method === 'launch').length);
    await current.keyboard.down('Enter'); await current.keyboard.down('Enter');
    check('Held wake OK only restores controls', !(await state()).standby.active && await current.evaluate(() => __tv.calls.filter(c => c.method === 'launch').length) === callsBefore);
    await current.keyboard.up('Enter');
    for (const key of ['ArrowRight', 'Escape']) {
      await group('standby'); await act('standby.start'); const selection = (await state()).selected;
      await current.keyboard.down(key); await current.keyboard.down(key); await current.keyboard.up(key);
      check(key + ' wakes without moving focus or opening a panel', !(await state()).standby.active && (await state()).view === 'home' && (await state()).selected === selection);
    }
    await group('standby'); await act('standby.start');
    await current.mouse.click(500, 300);
    check('A pointer click wakes without activating a control', !(await state()).standby.active && (await state()).view === 'home');
    await group('standby'); await act('standby.start');
    await current.evaluate(() => __setHidden(true));
    check('Leaving Home clears standby and releases the video', !(await state()).standby.active && !(await state()).liveAnimation.running && (await state()).standby.deadline === 0);
    await current.evaluate(() => __setHidden(false));
    check('Returning shows the normal controls with a fresh timer', !(await state()).standby.active && (await state()).standby.deadline > 0);
    await group('standby'); await act('standby.start');
    await current.evaluate(() => window.dispatchEvent(new Event('appcontrol')));
    check('A Home relaunch exits standby', !(await state()).standby.active);
    await look({ live: 'off', layout: 'list' }); await group('standby'); await act('standby.start');
    for (const width of [1920, 1280]) {
      await current.setViewportSize({ width, height: width * 9 / 16 });
      const bounds = await current.locator('#caption').boundingBox();
      check('List standby information moves to top left at ' + width, bounds.x < width / 4 && bounds.y < width / 5);
    }
    await current.screenshot({ path: out + 'standby-photo-1280.png' });
  });
  await run('Standby five-minute inactivity and panel isolation', async () => {
    await page({ now: new Date('2026-11-23T12:00:00Z') });
    await current.clock.pauseAt(new Date('2026-11-23T12:00:10Z'));
    await nav('right');
    let remaining = await current.evaluate(() => ShoreQA.state().standby.deadline - Date.now());
    await current.clock.runFor(remaining - 1);
    check('Controls remain visible before five minutes', !(await state()).standby.active);
    await nav('left');
    check('Remote input restarts the full five-minute timer', await current.evaluate(() => ShoreQA.state().standby.deadline - Date.now()) === 300000);
    await current.clock.runFor(299999);
    check('Renewed deadline does not fire early', !(await state()).standby.active);
    const captionBefore = await current.locator('#caption').innerText();
    await current.clock.runFor(2);
    check('Five minutes of inactivity enters standby', (await state()).standby.active);
    await current.clock.runFor(60000);
    check('Clock keeps updating in standby', (await current.locator('#caption').innerText()) !== captionBefore);
    await nav('ok'); await call('scene', 'settings');
    await current.clock.runFor(360000);
    check('Automatic standby never closes an active panel', (await state()).view === 'settings' && !(await state()).standby.active && (await state()).standby.deadline === 0);
    await call('scene', 'home'); await current.evaluate(() => window.dispatchEvent(new Event('blur')));
    await current.clock.runFor(360000);
    check('Inactivity does not accumulate while Home lacks focus', !(await state()).standby.active && (await state()).standby.deadline === 0);
    await current.evaluate(() => window.dispatchEvent(new Event('focus')));
    check('Focus return starts a full new interval', await current.evaluate(() => ShoreQA.state().standby.deadline - Date.now()) === 300000);
  });
  await run('Settings overview and visible choices', async () => {
    await page(); await scene('settings');
    const expected = ['settings.group.background', 'settings.group.live', 'settings.group.standby', 'settings.group.layout', 'settings.group.typography', 'settings.group.focus', 'settings.editor', 'settings.group.weather', 'settings.group.samsung'];
    check('Overview has all nine settings groups', same((await call('actions')).filter(a => expected.includes(a)).sort(), expected.slice().sort()));
    const specs = {
      background: { bg: ['dark', 'light', 'photo'] },
      live: { live: ['off', ...liveClips.map(c => c.id)] },
      layout: { layout: ['list', 'dock', 'carousel'], apps: ['icons', 'both', 'text'], controls: ['icons', 'both', 'text'] },
      typography: { font: (await state()).fonts.available },
      focus: { focus: ['type', 'glass'], material: ['soft', 'frost', 'tint'] }
    };
    for (const [name, axes] of Object.entries(specs)) {
      await group(name);
      const options = await radios(), committed = (await state()).committed;
      for (const [axis, values] of Object.entries(axes)) {
        const rows = options.filter(r => r.action?.startsWith('choice.' + axis + '.'));
        check(name + ' shows every ' + axis + ' choice together', same(rows.map(r => r.action).sort(), values.map(v => 'choice.' + axis + '.' + v).sort()), rows);
        check(axis + ' checked state identifies only the applied choice', same(rows.filter(r => r.checked === 'true').map(r => r.action), ['choice.' + axis + '.' + committed[axis]]), rows);
      }
      check(name + ' detail has no persistent category rail', !(await call('actions')).some(a => a.startsWith('settings.group.')));
      await nav('back');
      check(name + ' Back restores overview category focus', (await state()).view === 'settings' && (await state()).focusAction === 'settings.group.' + name, await call('where'));
    }
    await group('background');
    const backgroundActions = await call('actions');
    check('Photo tools are reachable from Background', backgroundActions.includes('background.wallpaper') && backgroundActions.includes('background.rotation'), backgroundActions);
    await act('background.rotation');
    const rotationRows = await radios();
    check('All five rotation modes are visible together', same(rotationRows.map(r => r.action).sort(), ['fixed', 'open', '5', '15', '60'].map(v => 'rotation.' + v).sort()), rotationRows);
    await nav('back');
    check('Rotation Back restores its Background row', (await state()).settingsGroup === 'background' && (await state()).focusAction === 'background.rotation', await call('where'));
    await group('samsung');
    const samsungActions = await call('actions');
    check('Samsung group shows both native actions', samsungActions.includes('samsung.home') && samsungActions.includes('samsung.settings'));
  });
  await run('Expanded live library remote scrolling', async () => {
    await page();
    for (const width of [1920, 1280]) {
      await current.setViewportSize({ width, height: width * 9 / 16 });
      await group('live');
      await nav(...Array(liveClips.length + 2).fill('up'));
      await nav('down');
      const before = await stored();
      for (const clip of [null, ...liveClips]) {
        if (clip) await nav('down');
        const geometry = await current.evaluate(() => {
          const list = document.querySelector('.live-library'), bounds = list.getBoundingClientRect();
          const row = list.querySelector('.is-focus'), r = row.getBoundingClientRect();
          return { full: r.top >= bounds.top - 1 && r.bottom <= bounds.bottom + 1, focus: ShoreQA.state().focusAction, scroll: list.scrollTop };
        });
        check('Remote reveals ' + (clip?.id || 'off') + ' at ' + width, geometry.full && geometry.focus === 'choice.live.' + (clip?.id || 'off'), geometry);
      }
      check('Browsing the expanded library keeps preferences', same(await stored(), before));
      await current.screenshot({ path: out + 'live-library-bottom-' + width + '.jpg', quality: 90 });
      await nav('back');
      check('Back leaves the scrolled library at the correct Settings row', (await state()).focusAction === 'settings.group.live');
    }
  });
  await run('Settings focus never changes the applied Home', async () => {
    await page();
    for (const name of ['background', 'layout', 'typography', 'focus', 'samsung']) {
      await group(name); const before = await settingsSnapshot();
      const visited = new Set();
      for (const direction of ['right', 'right', 'down', 'left', 'left', 'down', 'right', 'right', 'down', 'left', 'up', 'up', 'up', 'right']) {
        await nav(direction); visited.add((await state()).focusAction);
        const after = await settingsSnapshot();
        if (!same(after, before)) throw Error(name + ' navigation changed committed state, Home preview or storage: ' + JSON.stringify({ before, after }));
        if ((await call('where')).focusCount !== 1) throw Error(name + ' navigation did not keep one focus');
      }
      check(name + ' arrows browse choices without preview or storage writes', visited.size > 1, [...visited]);
      const firstRadio = (await radios())[0];
      if (firstRadio) {
        await current.locator('[data-action="' + firstRadio.action + '"]').hover();
        check(name + ' pointer hover does not apply a choice', same(await settingsSnapshot(), before));
      }
      await nav('back');
      check(name + ' Back cancels the unconfirmed choice', same(await settingsSnapshot(), before) && (await state()).focusAction === 'settings.group.' + name);
    }
    check('Browsing Samsung does not launch a native app', (await current.evaluate(() => __tv.calls.length)) === 0);
    await group('background'); await act('background.rotation'); const before = await settingsSnapshot();
    await nav('down', 'down', 'up', 'right', 'left');
    check('Rotation arrows do not save a mode', same(await settingsSnapshot(), before));
    await nav('back'); check('Unconfirmed Rotation choice is cancelled', same(await settingsSnapshot(), before) && (await state()).settingsGroup === 'background');
  });
  await run('Settings on-screen Back preserves choice focus', async () => {
    await page(); await group('layout'); const before = await settingsSnapshot();
    const candidate = await unselectedChoice();
    await act('settings.back');
    check('On-screen Back returns to the matching overview category', (await state()).view === 'settings' && (await state()).focusAction === 'settings.group.layout');
    check('On-screen Back keeps unconfirmed choice unapplied', same(await settingsSnapshot(), before));
    await act('settings.group.layout');
    check('Reopening restores the last real choice after on-screen Back', (await state()).focusAction === candidate.action, { expected: candidate.action, actual: (await state()).focusAction });
    await nav('back'); await act('settings.group.layout');
    check('Physical Back also preserves the last real choice', (await state()).focusAction === candidate.action);
  });
  await run('Settings OK applies explicit choices atomically', async () => {
    await page();
    const specs = [
      ['background', 'bg', ['dark', 'light', 'photo']],
      ['layout', 'layout', ['list', 'dock']],
      ['layout', 'apps', ['icons', 'text', 'both']],
      ['layout', 'controls', ['text', 'both', 'icons']],
      ['typography', 'font', (await state()).fonts.available],
      ['focus', 'focus', ['type', 'glass']],
      ['focus', 'material', ['frost', 'tint', 'soft']]
    ];
    for (const [name, axis, values] of specs) {
      await group(name);
      const selected = await settingsSnapshot(); await choice(axis, selected.committed[axis]); await ready();
      check(axis + ' OK on applied choice does not write again', same(await settingsSnapshot(), selected));
      for (const value of values) {
        const before = await settingsSnapshot(); await choice(axis, value); await ready();
        const after = await settingsSnapshot(), rows = await radios();
        const expectedWrites = before.writes + (before.committed[axis] === value ? 0 : 1);
        const untouched = { ...after.committed, [axis]: before.committed[axis] };
        const prefix = { bg: 'bg', layout: 'l', apps: 'a', controls: 'u', focus: 'f', material: 'm', font: 'font' }[axis];
        const shown = !Object.hasOwn(after.shown, axis) || after.shown[axis] === value;
        check(axis + ' OK applies ' + value + ' once', after.committed[axis] === value && shown && after.rendered.includes(prefix + '-' + value) && same(untouched, before.committed) && expectedWrites === after.writes && after.storageAttempts - before.storageAttempts === expectedWrites - before.writes && rows.some(r => r.action === 'choice.' + axis + '.' + value && r.checked === 'true'), { before, after, rows });
      }
      const applied = await settingsSnapshot(); await nav('back');
      check(axis + ' applied choice survives Back', same(await settingsSnapshot(), applied) && (await state()).focusAction === 'settings.group.' + name);
    }
    await group('background'); await act('background.rotation');
    const selected = await settingsSnapshot(); await act('rotation.' + selected.committed.mode);
    check('Rotation OK on applied mode does not write again', same(await settingsSnapshot(), selected));
    for (const value of ['open', '5', '15', '60', 'fixed']) {
      const before = await settingsSnapshot(); await act('rotation.' + value);
      check('Rotation OK applies ' + value + ' once', (await state()).mode === value && (await stored()).mode === value && (await state()).writes === before.writes + 1 && (await radios()).some(r => r.action === 'rotation.' + value && r.checked === 'true'));
    }
    await group('layout'); const before = await settingsSnapshot(), candidate = await unselectedChoice();
    const [, axis, value] = candidate.action.split('.');
    await current.keyboard.down('Enter'); await current.keyboard.down('Enter'); await ready();
    check('Held physical OK applies the focused choice once', (await state()).committed[axis] === value && (await state()).writes === before.writes + 1);
    await current.keyboard.up('Enter');
    await current.keyboard.down('Escape'); await current.keyboard.down('Escape');
    check('Held physical Back closes one settings layer', (await state()).view === 'settings' && (await state()).focusAction === 'settings.group.layout');
    await current.keyboard.up('Escape');
  });
  await run('Settings inactive Material retains its choice', async () => {
    await page(); await look({ material: 'tint' });
    for (const patch of [{ bg: 'dark' }, { bg: 'light' }, { bg: 'photo', layout: 'list', focus: 'type' }]) {
      await look(patch); await group('focus'); const before = await settingsSnapshot();
      const materials = (await radios()).filter(r => r.action.startsWith('choice.material.'));
      check('Material stays visible but inactive for ' + JSON.stringify(patch), materials.length === 3 && materials.every(r => r.disabled) && materials.some(r => r.action === 'choice.material.tint' && r.checked === 'true'), materials);
      const focusBefore = (await state()).focusAction;
      await current.locator('[data-action="choice.material.frost"]').click({ force: true });
      check('Inactive Material ignores pointer focus and application', same(await settingsSnapshot(), before) && (await state()).focusAction === focusBefore);
      await walkEnabledChoices();
      check('Remote navigation skips inactive Material', same(await settingsSnapshot(), before));
      const reason = await current.locator('.setting-reason:visible').allTextContents();
      check('Inactive Material has a visible explanation', reason.some(text => /material/i.test(text) && text.length > 20), reason);
    }
    await look({ bg: 'photo', layout: 'dock', focus: 'glass' }); await group('focus');
    const materials = (await radios()).filter(r => r.action.startsWith('choice.material.'));
    check('Applicable Material restores the remembered selection', materials.every(r => !r.disabled) && materials.some(r => r.action === 'choice.material.tint' && r.checked === 'true'));
  });
  await run('Settings inactive photo tools retain wallpaper preferences', async () => {
    await page();
    for (const bg of ['dark', 'light']) {
      await look({ bg }); await group('background'); const before = await settingsSnapshot();
      for (const action of ['background.wallpaper', 'background.rotation']) {
        check(bg + ' marks ' + action + ' inactive', await current.locator('[data-action="' + action + '"]').getAttribute('aria-disabled') === 'true');
        const focusBefore = (await state()).focusAction;
        await current.locator('[data-action="' + action + '"]').click({ force: true });
        check('Inactive ' + action + ' ignores pointer focus and keeps preferences', same(await settingsSnapshot(), before) && (await state()).settingsGroup === 'background' && (await state()).focusAction === focusBefore);
      }
      await walkEnabledChoices();
      check(bg + ' remote navigation skips inactive photo tools', same(await settingsSnapshot(), before));
      const reason = await current.locator('.setting-reason:visible').allTextContents();
      check(bg + ' explains how to enable photo tools', reason.some(text => /photo/i.test(text) && /wallpaper|rotation/i.test(text)), reason);
    }
  });
  await run('Settings normalises remembered inactive focus', async () => {
    await page(); await group('focus'); await choice('material', 'tint'); await ready();
    await nav('back'); await act('settings.group.background'); await choice('bg', 'dark'); await ready();
    await nav('back'); await act('settings.group.focus');
    const focus = await focusedChoice();
    check('Inactive remembered Material returns to an enabled focus choice', focus && !focus.disabled && focus.action.startsWith('choice.focus.'), focus);
    check('Changing Background preserves remembered Material', (await state()).look.material === 'tint');
    await look({ bg: 'photo' }); await group('background'); await act('background.rotation'); await act('rotation.fixed');
    await look({ bg: 'dark' }); const before = await settingsSnapshot();
    check('All-inactive Rotation restores its enabled Back action', (await state()).focusAction === 'settings.back');
    const visited = await walkEnabledChoices();
    check('All-inactive Rotation traps focus on its enabled Back action', visited.every(a => a === 'settings.back') && same(await settingsSnapshot(), before), visited);
    await current.locator('[data-action="rotation.5"]').click({ force: true });
    check('Inactive Rotation ignores pointer clicks', (await state()).focusAction === 'settings.back' && same(await settingsSnapshot(), before));
    await nav('back');
    const returned = await focusedChoice();
    check('Rotation Back skips its now-inactive Background row', (await state()).settingsGroup === 'background' && returned && !returned.disabled && returned.action.startsWith('choice.bg.'), returned);
  });
  await run('Settings Back cancels pending assets and late callbacks', async () => {
    await page(); await group('focus'); const before = await settingsSnapshot();
    const held = [], pattern = '**/*-field-frost.jpg';
    let releaseImages;
    const blocked = new Promise(resolve => { releaseImages = resolve; });
    await current.route(pattern, async route => { held.push(route.request().url()); await blocked; await route.continue(); });
    try {
      await choice('material', 'frost'); await current.waitForFunction(() => !!ShoreQA.state().pending);
      check('Pending choice keeps the committed Home and storage', same(await settingsSnapshot(), before));
      await nav('back'); await ready();
      check('Back cancels pending choice and restores category focus', same(await settingsSnapshot(), before) && (await state()).view === 'settings' && (await state()).focusAction === 'settings.group.focus');
      releaseImages();
      await current.waitForLoadState('networkidle');
      check('Late image completion cannot commit a cancelled choice', held.length > 0 && same(await settingsSnapshot(), before) && !(await state()).pending);
    } finally { releaseImages(); await current.unroute(pattern); }
  });
  await run('Settings Back cancels a delayed font choice', async () => {
    await page(); await group('typography'); const before = await settingsSnapshot();
    const held = [], pattern = '**/fonts/newsreader/*';
    let releaseFont;
    const blocked = new Promise(resolve => { releaseFont = resolve; });
    await current.route(pattern, async route => { held.push(route.request().url()); await blocked; await route.continue(); });
    try {
      await choice('font', 'newsreader'); await current.waitForFunction(() => !!ShoreQA.state().pending);
      check('Loading a font keeps applied typography and its checked choice', same(await settingsSnapshot(), before) && (await radios()).some(r => r.action === 'choice.font.manrope' && r.checked === 'true'));
      await nav('back'); await ready();
      check('Back cancels the font choice and restores Typography focus', same(await settingsSnapshot(), before) && (await state()).focusAction === 'settings.group.typography');
      releaseFont(); await current.waitForLoadState('networkidle');
      check('Late font completion cannot apply the cancelled choice', held.length > 0 && same(await settingsSnapshot(), before) && !(await state()).pending);
      await group('typography'); await choice('font', 'newsreader'); await ready();
      check('Cancelled font remains available for a fresh explicit apply', (await state()).look.font === 'newsreader' && (await state()).shown.font === 'newsreader' && (await state()).writes === before.writes + 1);
    } finally { releaseFont(); await current.unroute(pattern); }
  });
  await run('Settings choice failure and explicit retry', async () => {
    await page(); await group('focus'); const original = await settingsSnapshot();
    current.__expectedFailures.push('-field-frost.jpg');
    await current.route('**/*-field-frost.jpg', route => route.abort('failed'));
    await choice('material', 'frost'); await current.waitForFunction(() => !ShoreQA.state().pending);
    check('Failed image keeps the applied radio and Home', same(await settingsSnapshot(), original) && (await radios()).some(r => r.action === 'choice.material.soft' && r.checked === 'true'));
    check('Failed explicit choice exposes Retry', (await call('actions')).includes('settings.retry'));
    await current.unroute('**/*-field-frost.jpg'); await act('settings.retry'); await ready();
    check('Retry applies the same failed choice', (await state()).look.material === 'frost' && (await state()).shown.material === 'frost' && (await state()).writes === original.writes + 1);
    await group('background'); const before = await settingsSnapshot();
    await current.evaluate(() => { __failWrites = true; }); await choice('bg', 'light');
    await current.waitForFunction(() => !ShoreQA.state().pending);
    const failed = await settingsSnapshot();
    check('Failed choice write keeps the committed radio and preview', same(failed.committed, before.committed) && same(failed.shown, before.shown) && failed.stored === before.stored && failed.writes === before.writes && (await radios()).some(r => r.action === 'choice.bg.photo' && r.checked === 'true'));
    await current.evaluate(() => { __failWrites = false; }); await act('settings.retry'); await ready();
    check('Storage Retry applies once through the explicit choice', (await state()).look.bg === 'light' && (await state()).shown.bg === 'light' && (await state()).writes === before.writes + 1);
  });
  await run('Settings choices fit both target viewports', async () => {
    await page();
    for (const width of [1920, 1280]) {
      await current.setViewportSize({ width, height: width * 9 / 16 });
      await current.waitForFunction(w => Math.abs(document.getElementById('stage').getBoundingClientRect().width - w) < 1, width);
      for (const name of ['background', 'live', 'layout', 'typography', 'focus', 'samsung', 'rotation']) {
        await group(name === 'rotation' ? 'background' : name);
        if (name === 'rotation') await act('background.rotation');
        const geometry = await current.evaluate(() => {
          const stage = document.getElementById('stage').getBoundingClientRect();
          const actions = ShoreQA.actions();
          return [...document.querySelectorAll('#stage [data-action]')].filter(e => actions.includes(e.getAttribute('data-action')) && e.getClientRects().length).map(e => {
            const r = e.getBoundingClientRect();
            const parts = [...e.querySelectorAll('.setting-name, .setting-tick svg')].map(part => part.getBoundingClientRect());
            const partsFit = parts.every(p => p.x >= r.x - 1 && p.y >= r.y - 1 && p.right <= r.right + 1 && p.bottom <= r.bottom + 1);
            const name = e.querySelector('.setting-name'), tick = e.querySelector('.setting-tick svg');
            const noOverlap = !name || !tick || name.getBoundingClientRect().right <= tick.getBoundingClientRect().left + 1;
            return { action: e.getAttribute('data-action'), inside: r.x >= stage.x - 1 && r.y >= stage.y - 1 && r.right <= stage.right + 1 && r.bottom <= stage.bottom + 1, fits: e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1 && partsFit && noOverlap, width: r.width, height: r.height };
          });
        });
        check(name + ' choices fit ' + width + ' without clipping', geometry.length > 0 && geometry.every(g => (name === 'live' || g.inside) && g.fits) && (await call('where')).focusCount === 1, geometry);
        await current.screenshot({ path: out + 'settings-' + name + '-' + width + '.jpg', quality: 90 });
      }
    }
    check('Settings retains pre-rendered materials without live blur', (await noLiveFilters()).length === 0, await noLiveFilters());
  });
  await run('Wallpaper failure, preview cancellation and lazy loading', async () => {
    await page();
    const resources = await current.evaluate(() => performance.getEntriesByType('resource').map(r => r.name));
    check('No wallpaper thumbnails loaded at startup', !resources.some(u => /-thumb\./.test(u)), resources.filter(u => /thumb/.test(u)));
    await wallpaper();
    const original = (await stored()).wallpaper;
    await nav('down'); await wallpaperSettled(walls[1].id);
    check('Preview leaves saved photo unchanged', (await stored()).wallpaper === original);
    await nav('back'); await ready(); check('Back restores committed photo', (await state()).shown.wall === original);
    check('Wallpaper Back returns to its Background row', (await state()).settingsGroup === 'background' && (await state()).focusAction === 'background.wallpaper');
    await scene('home'); const target = walls.find(w => w.id !== original && w.id !== walls[1].id).id;
    current.__expectedFailures.push('/' + target + '-');
    await current.route('**/*' + target + '-*.jpg', route => route.abort('failed'));
    const before = await stored(); await call('look', { wall: target });
    await current.waitForFunction(() => !ShoreQA.state().pending, null, { timeout: 15000 });
    check('Failed load keeps saved and displayed photo', same(await stored(), before) && (await state()).shown.wall === original);
    await current.unroute('**/*' + target + '-*.jpg'); await look({ wall: target });
    check('Material can recover after failure', (await state()).shown.wall === target);
  });
  await run('Wallpaper child keeps the Settings frame at both sizes', async () => {
    await page();
    for (const width of [1920, 1280]) for (const layout of ['list', 'dock']) {
      await scene('home'); await look({ layout });
      await current.setViewportSize({ width, height: width * 9 / 16 });
      await current.waitForFunction(w => Math.abs(document.getElementById('stage').getBoundingClientRect().width - w) < 1, width);
      await group('background'); const frame = await previewFrame(), before = await wallpaperSaved();
      await act('background.wallpaper');
      await current.waitForFunction(() => ShoreQA.state().view === 'wallpaper');
      const names = await current.locator('.wallpaper-choice .setting-name').allTextContents();
      check(layout + ' Wallpaper shows every named choice at ' + width, same(names, walls.map(w => w.name)), names);
      check('Wallpaper entry keeps the existing Home frame ' + layout + '/' + width, same(await previewFrame(), frame));
      const first = await wallpaperListGeometry();
      check('Wallpaper list shows about six rows with contained labels ' + layout + '/' + width, first.fullyVisible.length >= 5 && first.fullyVisible.length <= 6 && first.partlyVisible.length <= 7 && first.clippedParts.length === 0 && first.fullyVisible.includes(first.focus) && (await call('where')).focusCount === 1, first);
      await nav('down', 'down'); await wallpaperSettled(walls[2].id);
      check('Browsing preserves saved photo and Settings backdrop ' + layout + '/' + width, same(await wallpaperSaved(), before));
      check('Browsing stays in the same right Home frame ' + layout + '/' + width, same(await previewFrame(), frame));
      check('Applied tick stays separate from preview focus ' + layout + '/' + width, same(await wallpaperApplied(), ['wallpaper.choose.' + before.committed.wall]) && (await state()).focusAction === 'wallpaper.choose.' + walls[2].id && (await state()).shown.wall === walls[2].id && (await call('where')).focusCount === 1);
      await current.screenshot({ path: out + 'wallpaper-' + layout + '-' + width + '.jpg', quality: 90 });
      await nav('back'); await ready();
      check('Wallpaper Back restores its Background row ' + layout + '/' + width, (await state()).settingsGroup === 'background' && (await state()).focusAction === 'background.wallpaper' && (await state()).shown.wall === before.committed.wall && same(await previewFrame(), frame));
    }
  });
  await run('Wallpaper applies in place and Back keeps the latest applied photo', async () => {
    await page(); await wallpaper(); const before = await wallpaperSaved();
    check('Applied wallpaper omits the redundant Apply hint', !/apply.*photo/i.test(await current.locator('#appearanceDesc').innerText()));
    await nav('down'); await wallpaperSettled(walls[1].id);
    check('A browsed photo is not saved by focus', same(await wallpaperSaved(), before));
    check('Unsaved preview explains the OK action', /apply.*photo/i.test(await current.locator('#appearanceDesc').innerText()));
    await nav('ok'); await ready();
    const applied = await wallpaperSaved();
    check('OK applies once while staying inside Wallpaper', (await state()).view === 'wallpaper' && applied.committed.wall === walls[1].id && applied.writes === before.writes + 1 && applied.attempts === before.attempts + 1 && same(await wallpaperApplied(), ['wallpaper.choose.' + walls[1].id]));
    check('Successful apply clears its redundant Apply hint', !/apply.*photo/i.test(await current.locator('#appearanceDesc').innerText()));
    check('Applied photo updates the committed Settings backdrop', applied.backdrop.src.includes('/' + walls[1].id + '-panel.jpg'));
    await nav('ok'); await current.keyboard.down('Enter'); await current.keyboard.down('Enter'); await current.keyboard.up('Enter');
    check('Repeated OK on the applied photo is a no-op', same(await wallpaperSaved(), applied));
    await nav('down'); await wallpaperSettled(walls[2].id); await nav('back'); await ready();
    check('Back after apply restores the latest applied photo', (await state()).shown.wall === walls[1].id && same(await wallpaperSaved(), applied) && (await state()).focusAction === 'background.wallpaper');
    await act('background.wallpaper');
    check('Reopening starts at the applied photo', (await state()).focusAction === 'wallpaper.choose.' + walls[1].id && (await state()).wallpaperPicker.candidate === walls[1].id);
    await current.locator('[data-action="wallpaper.choose.' + walls[3].id + '"]').hover();
    check('Pointer hover does not apply or preview another photo', same(await wallpaperSaved(), applied) && (await state()).shown.wall === walls[1].id);
    await current.locator('[data-action="wallpaper.choose.' + walls[3].id + '"]').click(); await ready();
    check('A pointer row click applies that photo once', (await state()).committed.wall === walls[3].id && (await state()).writes === applied.writes + 1 && (await state()).view === 'wallpaper');
    await act('wallpaper.back'); await ready();
    check('On-screen Wallpaper Back restores Background focus', (await state()).settingsGroup === 'background' && (await state()).focusAction === 'background.wallpaper' && (await state()).shown.wall === walls[3].id);
  });
  await run('Wallpaper navigation is bounded and scrolls the catalogue', async () => {
    await page(); await wallpaper(); const before = await wallpaperSaved();
    await nav('up');
    check('Up from the first wallpaper reaches Back without wrapping', (await state()).focusAction === 'wallpaper.back' && (await state()).shown.wall === walls[0].id);
    check('Back still shows its return hint', /background|return/i.test(await current.locator('#appearanceDesc').innerText()));
    await nav('down');
    check('Down from Back restores the current candidate', (await state()).focusAction === 'wallpaper.choose.' + walls[0].id);
    await nav(...Array(walls.length - 1).fill('down')); await wallpaperSettled(walls.at(-1).id); await wallpaperRowVisible(walls.at(-1).id);
    const end = await wallpaperListGeometry();
    check('Last wallpaper scrolls fully into view', end.fullyVisible.includes('wallpaper.choose.' + walls.at(-1).id) && end.top > 0 && end.clippedParts.length === 0, end);
    await nav('down', 'down');
    check('Down at the catalogue end does not wrap', (await state()).focusAction === 'wallpaper.choose.' + walls.at(-1).id && same(await wallpaperSaved(), before));
    await nav('left'); check('Left from a scrolled row reaches Back', (await state()).focusAction === 'wallpaper.back');
    await nav('right'); check('Right from Back restores the scrolled candidate', (await state()).focusAction === 'wallpaper.choose.' + walls.at(-1).id);
    const top = (await state()).wallpaperPicker.top;
    await nav(...Array(walls.length - 1 - top).fill('up')); await wallpaperSettled(walls[top].id);
    await nav('up'); await wallpaperSettled(walls[top - 1].id);
    check('Up from a scrolled top row continues the catalogue', (await state()).focusAction === 'wallpaper.choose.' + walls[top - 1].id && (await state()).view === 'wallpaper');
    await nav(...Array(top - 1).fill('up')); await wallpaperSettled(walls[0].id); await wallpaperRowVisible(walls[0].id);
    const start = await wallpaperListGeometry();
    check('Returning to the first wallpaper resets scrolling', start.top === 0 && start.fullyVisible.includes('wallpaper.choose.' + walls[0].id), start);
    await nav('up', 'up');
    check('Repeated Up stops at Back with no preference writes', (await state()).focusAction === 'wallpaper.back' && same(await wallpaperSaved(), before));
  });
  await run('Wallpaper rapid browsing debounces work and OK is never lost', async () => {
    await page(); await wallpaper(); const before = await wallpaperSaved();
    const immediate = await current.evaluate(() => {
      const at = performance.now(); ShoreQA.nav('down', 'down', 'down');
      return { at, action: ShoreQA.state().focusAction, shown: ShoreQA.state().shown.wall };
    });
    check('Rapid browsing updates row focus before loading the preview', immediate.action === 'wallpaper.choose.' + walls[3].id && immediate.shown === walls[0].id, immediate);
    await wallpaperSettled(walls[3].id);
    const resources = await current.evaluate(() => performance.getEntriesByType('resource').map(r => ({ name: r.name, start: r.startTime })));
    const latest = resources.find(r => r.name.endsWith('/wallpapers/' + walls[3].id + '.jpg'));
    check('Preview work waits for focus to settle', latest && latest.start - immediate.at >= 100, { delay: latest && latest.start - immediate.at });
    check('Fast skipped rows do not load their full wallpaper bundles', !resources.some(r => [walls[1].id, walls[2].id].some(id => r.name.endsWith('/wallpapers/' + id + '.jpg') || r.name.includes('/materials/' + id + '-'))));
    check('Debounced preview never saves from focus', same(await wallpaperSaved(), before));
    await nav('down', 'ok');
    await current.waitForFunction(id => ShoreQA.state().committed.wall === id && !ShoreQA.state().pending, walls[4].id);
    check('OK during focus debounce applies the current candidate once', (await state()).writes === before.writes + 1 && (await state()).shown.wall === walls[4].id && (await state()).view === 'wallpaper');
  });
  await run('Wallpaper newer previews cancel older queued applies', async () => {
    await page(); await wallpaper(); const before = await wallpaperSaved();
    const first = walls[1].id, latest = walls[2].id, pattern = '**/wallpapers/' + first + '.jpg', held = [];
    let release;
    const blocked = new Promise(resolve => { release = resolve; });
    await current.route(pattern, async route => { held.push(route.request().url()); await blocked; await route.continue(); });
    try {
      await nav('down'); await current.waitForFunction(id => ShoreQA.state().pending && ShoreQA.state().pending.target.wall === id, first);
      await nav('ok'); check('OK while loading records one explicit apply request', !!(await state()).wallpaperPicker.applyPending && same(await wallpaperSaved(), before));
      await nav('down'); await wallpaperSettled(latest);
      check('Browsing away cancels the queued apply', !(await state()).wallpaperPicker.applyPending && same(await wallpaperSaved(), before));
      check('Latest preview installs a matching photo and material bundle', Object.values(await wallpaperBundle()).every(src => src.includes('/' + latest)), await wallpaperBundle());
      release(); await current.waitForLoadState('networkidle');
      check('Older completion cannot overwrite or apply the latest preview', held.length > 0 && (await state()).shown.wall === latest && Object.values(await wallpaperBundle()).every(src => src.includes('/' + latest)) && same(await wallpaperSaved(), before));
      await nav('back'); await ready();
      check('Back restores the complete committed bundle after rapid browsing', Object.values(await wallpaperBundle()).every(src => src.includes('/' + before.committed.wall)));
    } finally { release(); await current.unroute(pattern); }
  });
  await run('Wallpaper Back cancels loading and queued applies', async () => {
    await page(); await wallpaper();
    await current.locator('[data-action="wallpaper.choose.' + walls[1].id + '"]').click(); await ready();
    const applied = await wallpaperSaved();
    for (const [index, back] of [[2, 'remote'], [3, 'pointer']]) {
      if ((await state()).view !== 'wallpaper') await act('background.wallpaper');
      const target = walls[index].id, pattern = '**/wallpapers/' + target + '.jpg', held = [];
      let release;
      const blocked = new Promise(resolve => { release = resolve; });
      await current.route(pattern, async route => { held.push(route.request().url()); await blocked; await route.continue(); });
      try {
        await act('wallpaper.choose.' + target);
        await current.waitForFunction(() => !!ShoreQA.state().pending && !!ShoreQA.state().wallpaperPicker.applyPending);
        if (back === 'remote') await nav('back'); else await current.locator('[data-action="wallpaper.back"]').click();
        await ready();
        check(back + ' Back cancels pending apply and returns to Wallpaper row', (await state()).focusAction === 'background.wallpaper' && (await state()).shown.wall === applied.committed.wall && same(await wallpaperSaved(), applied));
        release(); await current.waitForLoadState('networkidle');
        check(back + ' Back ignores late completion and keeps latest applied photo', held.length > 0 && (await state()).shown.wall === applied.committed.wall && same(await wallpaperSaved(), applied));
      } finally { release(); await current.unroute(pattern); }
    }
  });
  await run('Wallpaper preview failure restores committed photo and retries preview only', async () => {
    await page(); await wallpaper(); const before = await wallpaperSaved();
    await nav('down'); await wallpaperSettled(walls[1].id);
    const target = walls[2].id, pattern = '**/wallpapers/' + target + '.jpg';
    current.__expectedFailures.push('/wallpapers/' + target + '.jpg');
    await current.route(pattern, route => route.abort('failed'));
    await nav('down'); await current.waitForFunction(() => ShoreQA.actions().includes('wallpaper.retry'));
    check('Failed browse restores the committed frame rather than another unsaved preview', (await state()).shown.wall === before.committed.wall && same(await wallpaperSaved(), before) && same(await wallpaperApplied(), ['wallpaper.choose.' + before.committed.wall]));
    check('Failed candidate remains identified for retry', (await state()).wallpaperPicker.candidate === target && /couldn.t|failed|try again/i.test(await current.locator('#appearance').innerText()));
    await current.unroute(pattern); await act('wallpaper.retry'); await wallpaperSettled(target);
    check('Retrying a failed browse does not authorise a save', same(await wallpaperSaved(), before) && !(await state()).wallpaperPicker.applyPending);
    check('Successful preview Retry returns focus to its candidate', (await state()).focusAction === 'wallpaper.choose.' + target);
    await nav('ok'); await ready();
    check('Explicit OK can apply the recovered preview', (await state()).committed.wall === target && (await state()).writes === before.writes + 1);
  });
  await run('Wallpaper explicit apply and storage failures preserve applied state', async () => {
    await page(); await wallpaper(); const before = await wallpaperSaved();
    const target = walls[2].id, pattern = '**/wallpapers/' + target + '.jpg';
    current.__expectedFailures.push('/wallpapers/' + target + '.jpg');
    await current.route(pattern, route => route.abort('failed'));
    await act('wallpaper.choose.' + target); await current.waitForFunction(() => ShoreQA.actions().includes('wallpaper.retry'));
    check('Failed explicit apply changes no committed photo, tick or storage', same(await wallpaperSaved(), before) && same(await wallpaperApplied(), ['wallpaper.choose.' + before.committed.wall]));
    await current.unroute(pattern); await act('wallpaper.retry'); await ready();
    check('Retry preserves explicit apply intent and stays in the picker', (await state()).committed.wall === target && (await state()).writes === before.writes + 1 && (await state()).view === 'wallpaper');
    const applied = await wallpaperSaved(), requests = [];
    current.on('request', request => { if (request.url().endsWith('/wallpapers/' + walls[3].id + '.jpg') || request.url().includes('/materials/' + walls[3].id + '-')) requests.push(request.url()); });
    await nav('down'); await wallpaperSettled(walls[3].id);
    const loadedRequests = requests.length;
    await current.evaluate(() => { __failWrites = true; }); await nav('ok');
    await current.waitForFunction(() => ShoreQA.actions().includes('wallpaper.retry'));
    const failed = await wallpaperSaved();
    check('Failed wallpaper save preserves applied photo, tick and backdrop', failed.stored === applied.stored && same(failed.committed, applied.committed) && same(failed.backdrop, applied.backdrop) && failed.writes === applied.writes && same(await wallpaperApplied(), ['wallpaper.choose.' + target]));
    check('Storage failure restores the committed frame and names the failed candidate', (await state()).shown.wall === target && Object.values(await wallpaperBundle()).every(src => src.includes('/' + target)) && (await state()).wallpaperPicker.candidate === walls[3].id && (await current.locator('#appearance').innerText()).includes(walls[3].name));
    await current.evaluate(() => { __failWrites = false; }); await act('wallpaper.retry'); await ready();
    check('Storage Retry applies the candidate exactly once', (await state()).committed.wall === walls[3].id && (await state()).writes === applied.writes + 1 && (await state()).view === 'wallpaper');
    check('Storage Retry reuses the already-loaded wallpaper bundle', loadedRequests > 0 && requests.length === loadedRequests, requests);
  });
  await run('Wallpaper thumbnails fail without breaking the list or full photo', async () => {
    await page(); const target = walls[5], pattern = '**/wallpapers/' + target.id + '-thumb.jpg';
    current.__expectedFailures.push('/wallpapers/' + target.id + '-thumb.jpg');
    await current.route(pattern, route => route.abort('failed'));
    await wallpaper();
    await current.waitForFunction(id => {
      const slot = document.querySelector('[data-action="wallpaper.choose.' + id + '"] .wallpaper-thumb');
      return slot && slot.classList.contains('is-missing');
    }, target.id);
    await nav(...Array(5).fill('down')); await wallpaperSettled(target.id);
    const fallback = await current.evaluate(id => {
      const row = document.querySelector('[data-action="wallpaper.choose.' + id + '"]'), slot = row.querySelector('.wallpaper-thumb'), img = slot.querySelector('img');
      const r = row.getBoundingClientRect(), b = slot.getBoundingClientRect();
      return { name: row.textContent, slotVisible: getComputedStyle(slot).display !== 'none' && b.width > 0 && b.height > 0,
        ratio: b.width / b.height, inside: b.left >= r.left && b.right <= r.right && b.top >= r.top && b.bottom <= r.bottom,
        imageHidden: !img || getComputedStyle(img).display === 'none' || getComputedStyle(img).visibility === 'hidden' };
    }, target.id);
    check('Broken thumbnail keeps its named 16:9 slot without a broken image glyph', fallback.name.includes(target.name) && fallback.slotVisible && fallback.inside && Math.abs(fallback.ratio - 16 / 9) < 0.05 && fallback.imageHidden, fallback);
    await nav('ok'); await ready();
    check('A missing thumbnail does not prevent applying its full photo', (await state()).committed.wall === target.id && Object.values(await wallpaperBundle()).every(src => src.includes('/' + target.id)));
  });
  await run('Norwegian wallpaper replacement and location captions', async () => {
    const before = baseline({ wallpaper: 'misty', dock: ['netflix', 'primevideo', 'wow', 'disneyplus', 'youtube'], mode: 'fixed', clockFormat: '24',
      weatherLocation: { name: 'Berlin', latitude: 52.52, longitude: 13.405, admin1: 'Berlin', country: 'Germany' } });
    await page({ seed: before });
    check('An old wallpaper migrates to the Norwegian collection without changing other preferences',
      (await state()).wallpaper === walls[0].id && same((await state()).dock, before.dock) && (await state()).clockFormat === '24' && (await state()).weatherLocation.name === 'Berlin');
    check('Every photo has a source and a place label', walls.length === 22 && walls.every(w => !!w.location && w.source.startsWith('https://unsplash.com/photos/')));
    check('Every Norwegian photo keeps its place label', walls.filter(w => w.theme === 'fjord').length === 12 && walls.filter(w => w.theme === 'fjord').every(w => w.location.endsWith('Norway')));
    check('Every photo belongs to a theme the wizard offers', walls.every(w => ['fjord', 'nature', 'city', 'neon', 'animals', 'cars', 'sky', 'minimal'].indexOf(w.theme) >= 0));
    check('Home labels the displayed photograph', await current.locator('#locationCaption').textContent() === walls[0].location);
    await wallpaper(); await nav('down'); await wallpaperSettled(walls[1].id);
    check('The location caption follows an uncommitted preview', await current.locator('#locationCaption').textContent() === walls[1].location && (await stored()).wallpaper === walls[0].id);
    await nav('back'); await ready();
    check('Cancelling a preview restores the original place label', await current.locator('#locationCaption').textContent() === walls[0].location);
    await scene('home'); await look({ bg: 'dark' });
    check('Flat backgrounds do not show a photograph location', await current.locator('#locationCaption').isHidden());
    await look({ bg: 'photo' }); await wallpaper();
    await nav(...Array(walls.length).fill('down')); await wallpaperSettled(walls.at(-1).id); await nav('ok'); await ready();
    await current.reload(); await ready();
    check('Selected Norwegian photograph and caption survive restart', (await state()).wallpaper === walls.at(-1).id && await current.locator('#locationCaption').textContent() === walls.at(-1).location);
  });
  await run('Six-app dock, weather and clock', async () => {
    const six = ['netflix', 'primevideo', 'wow', 'disneyplus', 'youtube', SPOTIFY];
    await page({ seed: baseline({ dock: six, appRecords: [{ id: SPOTIFY, appId: SPOTIFY, name: 'Spotify - Music and Podcasts', brand: 'spotify' }] }) });
    check('Existing six-app order survives the update', same((await state()).dock, six));
    check('Berlin and 24-hour time are the migration defaults', (await state()).weatherLocation.name === 'Berlin' && (await state()).clockFormat === '24');
    for (const width of [1920, 1280]) {
      await current.setViewportSize({ width, height: width * 9 / 16 });
      for (const apps of ['both', 'text', 'icons']) {
        await look({ apps }); await scene('home'); await nav(...Array(6).fill('left'));
        for (let index = 0; index < 6; index++) {
          if (index) await nav('right');
          await current.waitForTimeout(220);
          const geom = await current.evaluate(() => {
            const shelf = document.querySelector('#shelf').getBoundingClientRect();
            return { transform: getComputedStyle(document.querySelector('#track')).transform,
              tiles: [...document.querySelectorAll('#track .tile')].map(e => {
                const b = e.getBoundingClientRect(), label = e.querySelector('.label');
                return { name: e.getAttribute('aria-label'), full: b.left >= shelf.left - 1 && b.right <= shelf.right + 1, labelFits: !label || label.scrollWidth <= label.clientWidth + 1 };
              }), fades: document.querySelector('#shelf').className, focusCount: ShoreQA.where().focusCount };
          });
          check('All six fit at focus ' + index + '/' + apps + '/' + width, geom.tiles.length === 6 && geom.tiles.every(t => t.full && t.labelFits) && geom.transform === 'matrix(1, 0, 0, 1, 0, 0)' && geom.focusCount === 1 && !geom.fades.includes('fade'), geom);
        }
      }
      await look({ apps: 'both' }); await current.screenshot({ path: out + 'six-app-weather-' + width + '.jpg', quality: 90 });
    }
    check('Weather renders a rounded Celsius value and attribution', /12\u00b0C/.test(await current.locator('#caption').innerText()) && await current.locator('#caption a[href="https://open-meteo.com/"]').count() === 1);
    await scene('settings'); await act('settings.group.weather');
    await act('weather.format12');
    check('12-hour choice includes AM or PM and is saved', (await stored()).clockFormat === '12' && /\d{1,2}:\d{2} (AM|PM)/.test(await current.locator('.weather-clock-preview').textContent()));
    await current.evaluate(() => { __failWrites = true; }); await act('weather.format24');
    check('Failed clock save retains the committed format', (await state()).clockFormat === '12' && (await stored()).clockFormat === '12');
    await current.evaluate(() => { __failWrites = false; }); await act('weather.format24');
    await act('weather.search');
    check('OK gives keyboard focus to the city field', await current.locator('#weatherSearch').evaluate(e => e === document.activeElement));
    await current.locator('#weatherSearch').fill('Viennax'); await current.keyboard.press('Backspace');
    check('Typing Backspace edits the city without leaving Settings', await current.locator('#weatherSearch').inputValue() === 'Vienna' && (await state()).view === 'weather');
    await current.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 65376, bubbles: true, cancelable: true })));
    await current.waitForFunction(() => ShoreQA.state().focusAction === 'weather.result0');
    check('Samsung IME Done searches and focuses the first result', current.__weather.searches.at(-1) === 'Vienna' && /Austria/.test(await current.locator('.weather-results').innerText()));
    await current.evaluate(() => { __failWrites = true; }); await nav('ok');
    check('Failed location save preserves Berlin and its weather', (await state()).weatherLocation.name === 'Berlin' && (await stored()).weatherLocation.name === 'Berlin');
    await current.evaluate(() => { __failWrites = false; }); await nav('ok');
    check('Choosing a city stores its coordinates', (await stored()).weatherLocation.name === 'Vienna' && (await stored()).weatherLocation.longitude === 16.3738);
    await current.waitForFunction(() => document.querySelector('.weather-summary').textContent.includes('12\u00b0C'));
    current.__weather.fail = true; await act('weather.refresh');
    await current.waitForFunction(() => document.querySelector('.weather-summary').textContent.includes('cached'));
    check('Weather outage retains clearly marked last-known conditions', /12\u00b0C/.test(await current.locator('.weather-summary').innerText()));
    current.__weather.fail = false; await act('weather.refresh');
    await current.waitForFunction(() => !document.querySelector('.weather-summary').textContent.includes('cached'));
    await act('weather.search'); await current.locator('#weatherSearch').fill('Nowhere'); await current.keyboard.press('Enter');
    await current.waitForFunction(() => document.querySelector('.weather-message').textContent.includes('No cities'));
    check('Empty search results keep the selected location', (await state()).weatherLocation.name === 'Vienna');
    current.__weather.searchFail = true;
    await act('weather.search'); await current.locator('#weatherSearch').fill('Berlin'); await current.keyboard.press('Enter');
    await current.waitForFunction(() => document.querySelector('.weather-message').textContent.includes('unavailable'));
    check('Search failure leaves a retryable field and Back route', (await state()).focusAction === 'weather.search');
    current.__weather.searchFail = false;
    await act('weather.search'); await current.keyboard.press('Escape');
    check('Keyboard Cancel closes only the keyboard', (await state()).view === 'weather' && await current.locator('#stage').evaluate(e => e === document.activeElement));
    await current.keyboard.press('Escape');
    check('Next Back returns to the matching Settings row', (await state()).view === 'settings' && (await state()).focusAction === 'settings.group.weather');
    await look({ material: 'frost' }); await editor(); await act('editor.move.netflix'); await nav('down', 'ok', 'back');
    await current.reload(); await ready();
    check('City and clock survive appearance changes, app reordering and reload', (await state()).weatherLocation.name === 'Vienna' && (await state()).clockFormat === '24');
    await scene('settings'); await act('settings.group.weather');
    for (const width of [1920, 1280]) {
      await current.setViewportSize({ width, height: width * 9 / 16 });
      await act('weather.search'); await current.locator('#weatherSearch').fill('Berlin'); await current.keyboard.press('Enter');
      await current.waitForFunction(() => ShoreQA.state().focusAction === 'weather.result0');
      await current.screenshot({ path: out + 'weather-settings-' + width + '.jpg', quality: 90 });
      check('Weather controls fit the viewport ' + width, await current.locator('.weather-button, .weather-search').evaluateAll(els => els.every(e => {
        const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
      })));
    }
  });
  await run('Physical-key repeats and Back hierarchy', async () => {
    await page(); await editor(); await remove('netflix');
    await current.keyboard.down('Enter'); await current.keyboard.down('Enter');
    check('Held OK restores once without removing again', (await state()).dock.includes('netflix') && (await state()).dock.length === 9);
    await current.keyboard.up('Enter');
    await current.keyboard.down('Escape'); await current.keyboard.down('Escape');
    check('Held Back closes one layer only', (await call('where')).view === 'settings' && (await state()).focusAction === 'settings.editor');
    await current.keyboard.up('Escape'); await current.keyboard.press('Escape');
    check('Released Back reaches Home', (await call('where')).view === 'home');
  });
  await run('Rotation pauses and warm return', async () => {
    await page({ minuteMs: 120 });
    await group('background'); await act('background.rotation'); await act('rotation.5'); await scene('home');
    const first = (await state()).wallpaper;
    await current.waitForFunction(id => ShoreQA.state().wallpaper !== id, first, { timeout: 4000 });
    check('Timed rotation advances on photo Home', (await state()).mode === '5');
    await scene('settings'); const paused = (await state()).wallpaper; await current.waitForTimeout(850);
    check('Rotation pauses in settings', (await state()).wallpaper === paused);
    await scene('home'); await current.evaluate(() => __setHidden(true)); const hidden = (await state()).wallpaper; await current.waitForTimeout(850);
    check('Rotation pauses when hidden', (await state()).wallpaper === hidden);
    await current.evaluate(() => __setHidden(false));
    await current.waitForFunction(id => ShoreQA.state().wallpaper !== id, hidden, { timeout: 4000 });
    await look({ bg: 'dark' }); const flat = (await state()).wallpaper; await current.waitForTimeout(850);
    check('Flat background retains photo without rotation', (await state()).wallpaper === flat);
    await look({ bg: 'photo', layout: 'list' }); const photoList = (await state()).wallpaper;
    await current.waitForFunction(id => ShoreQA.state().wallpaper !== id, photoList, { timeout: 4000 });
    check('Photo List rotates too', (await state()).look.layout === 'list');
    await current.evaluate(() => { __setHidden(true); document.getElementById('stage').blur(); __setHidden(false); window.dispatchEvent(new Event('focus')); });
    const focus = (await state()).focusAction; await current.keyboard.press('ArrowDown');
    check('Warm return restores remote focus', (await state()).focusAction !== focus && (await call('where')).focusCount === 1);
    const clock = await current.locator('#caption .clock').textContent();
    check('Default live clock uses 24-hour time', /^\s*\d{2}:\d{2}\s*$/.test(clock), clock);
  });
  await run('Open rotation and browser fallback', async () => {
    await page({ seed: baseline({ mode: 'open' }) }); check('Open mode advances at cold start', (await state()).wallpaper === walls[1].id);
    const first = (await state()).wallpaper;
    await current.evaluate(() => { __setHidden(true); __setHidden(false); window.dispatchEvent(new Event('focus')); });
    check('Warm return does not repeat open rotation', (await state()).wallpaper === first);
    await current.reload(); await ready(); check('Next cold start advances again', (await state()).wallpaper === walls[2].id);
    await closePage();
    await page({ mock: false }); await act('home.app.netflix'); await current.waitForFunction(() => ShoreQA.where().view === 'message');
    check('Browser launch honestly requires TV', /TV/.test(await current.locator('#stage').innerText()));
    await nav('back'); await library();
    check('Browser All Apps has no installed fixtures', /TV/.test(await current.locator('#stage').innerText()) && !(await current.locator('[data-action^="apps.open."]').count()));
  });
  await run('First-run setup wizard', async () => {
    await page({ seed: undefined });
    let s = await state();
    check('A fresh install opens the setup wizard', s.view === 'setup' && s.setup.first === true && s.setup.step === 0, s.setup);
    check('The live Home is already painted behind the wizard', !!s.shown && s.shown.bg === 'photo');
    check('Welcome offers a single start step', s.setup.options.length === 1 && s.setup.options[0] === 'setup.next');

    await act('setup.next');
    s = await state();
    check('Theme step lists every theme and a way forward', s.setup.step === 1 && s.setup.options.filter(o => o.indexOf('setup.theme.') === 0).length === 8 && s.setup.options.indexOf('setup.next') > 0, s.setup.options);

    await act('setup.theme.cars');
    await current.waitForFunction(() => { const s = ShoreQA.state(); return s.shown && s.shown.wall === 'redroadster' && s.committed.wall === 'redroadster'; });
    s = await state();
    check('Choosing a theme previews its first photo', s.committed.wall === 'redroadster' && s.setup.theme === 'cars', s.committed.wall);
    check('The preview follows the chosen theme', s.shown.wall === 'redroadster');

    await act('setup.next');
    s = await state();
    check('Photo step shows only the chosen theme', s.setup.options.indexOf('setup.photo.redroadster') === 0 && s.setup.options.filter(o => o.indexOf('setup.photo.') === 0).length === 1, s.setup.options);

    await act('setup.next');
    await act('setup.layout.list');
    await ready();
    s = await state();
    check('Layout choice previews in place', s.committed.layout === 'list' && !!s.shown && s.shown.wall === 'redroadster');

    await act('setup.next');
    await act('setup.clock.12');
    s = await state();
    check('Clock format changes the live preview', s.committed.clockFormat === '12');
    check('Clock step can open the city picker', s.setup.options.indexOf('setup.city') >= 0);

    await act('setup.next');
    await act('setup.standby.off');
    s = await state();
    check('Standby can be turned off', s.committed.standby === 'off' && s.standby.delayMs === 0);

    await act('setup.next');
    await current.waitForFunction(() => ShoreQA.state().catalog.loaded);
    s = await state();
    const before = s.committed.home.slice();
    const spare = s.setup.options.filter(o => o.indexOf('setup.app.') === 0).map(o => o.slice(10)).filter(id => before.indexOf(id) < 0)[0];
    check('App step lists installed apps that are not on Home', !!spare, s.setup.options.slice(0, 6));
    await act('setup.app.' + spare);
    s = await state();
    check('Toggling an app updates the Home preview at once', s.committed.home.indexOf(spare) >= 0 && s.committed.home.length === before.length + 1);

    await act('setup.next');
    s = await state();
    check('Final step offers save or leave', s.setup.step === 7 && s.setup.options.indexOf('setup.finish') >= 0 && s.setup.options.indexOf('setup.cancel') >= 0);

    await act('setup.finish');
    await ready();
    s = await state();
    check('Finishing returns to Home and writes once', s.view === 'home' && s.writes === 1, { view: s.view, writes: s.writes });
    check('Finished setup is stored', s.committed.layout === 'list' && s.committed.standby === 'off' && s.committed.clockFormat === '12' && s.committed.home.indexOf(spare) >= 0);

    await current.reload(); await ready();
    s = await state();
    check('A saved install skips the wizard', s.view === 'home' && s.setup === null);
    check('Stored choices survive a reload', s.committed.layout === 'list' && s.committed.wall === 'redroadster' && s.committed.standby === 'off');

    await scene('settings');
    await act('settings.group.setup');
    s = await state();
    check('Settings can rerun the wizard', s.view === 'setup' && s.setup.first === false && s.setup.theme === 'cars');
    const writes = s.writes;
    await act('setup.next'); await act('setup.next'); await act('setup.next');
    await act('setup.layout.carousel');
    await ready();
    check('Rerun previews without saving', (await state()).committed.layout === 'carousel' && (await state()).writes === writes);
    await nav('back', 'back', 'back', 'back');
    s = await state();
    check('Leaving the wizard restores the saved setup', s.view === 'settings' && s.committed.layout === 'list' && s.writes === writes);

    await closePage();
    await page({ seed: undefined });
    check('A fresh install is not signed off before finishing', (await state()).onboarded === false);
    await act('setup.next');
    await current.reload(); await ready();
    s = await state();
    check('An interrupted setup opens again on the next launch', s.view === 'setup' && s.setup.first === true, { view: s.view, onboarded: s.onboarded });

    await closePage();
    await page();
    s = await state();
    check('An existing install counts as already set up', s.view === 'home' && s.onboarded === true);
  });

  section = 'Run integrity';
  report.sourceAfter = hashes();
  check('No unexpected browser/resource failures', report.pageErrors.length === 0, report.pageErrors);
  check('Sources stayed stable during run', same(report.sourceBefore, report.sourceAfter));
} catch (error) { report.failures.push({ section, error: error.stack }); }
finally {
  await closePage();
  if (preview) await preview.close();
  report.finishedAt = new Date().toISOString();
  writeFileSync(out + 'checks.json', JSON.stringify(report, null, 2) + '\n');
}
console.log(report.checks.filter(c => c.passed).length + ' checks passed; ' + report.failures.length + ' failure(s). Report: .local/qa/checks.json');
if (report.failures.length) process.exitCode = 1;
