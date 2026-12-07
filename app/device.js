/* Public Tizen application APIs. No Mac server, network address or credentials. */
(function () {
  'use strict';
  var IDS = {
    stremio: 'IkWsFHtOY9.Stremio', netflix: 'org.tizen.netflix-app',
    disneyplus: 'MCmYXNxgcu.DisneyPlus', youtube: '9Ur5IzDKqV.TizenYouTube',
    appletv: 'com.samsung.tv.aria-video', primevideo: 'org.tizen.primevideo',
    abciview: 'mWK87Xghap.ABCiview', sbs: 'OyE7OuxlUi.SBSOnDemand',
    applemusic: 'org.tizen.apple.apple-music', wow: 'Mo5FtpAjGy.Skyonline'
  };
  // Regional app IDs differ. Resolve these exact installed names on this TV.
  var NAMES = {
    netflix: ['netflix'], primevideo: ['prime video', 'amazon prime video'],
    wow: ['wow'], disneyplus: ['disney+', 'disney plus'], youtube: ['youtube']
  };
  function brandOf(a) {
    var brands = Object.keys(IDS), name = String(a.name || '').toLowerCase().replace(/^\s+|\s+$/g, '');
    for (var i = 0; i < brands.length; i++) if (IDS[brands[i]] && a.id === IDS[brands[i]]) return brands[i];
    if (a.id === 'com.samsung.tv.cobalt-yt') return 'youtube';
    for (var j = 0; j < brands.length; j++) if (NAMES[brands[j]] && NAMES[brands[j]].indexOf(name) >= 0 && !/-dummy$/.test(a.id)) return brands[j];
    return '';
  }
  var STREAMING = ['as6cYRgkPy.Binge', '73iTZRTc34.Stan', '5b8c3eb16b.BeamCTVDev',
    'KaLitts8bq.tenplaySamsungTizen', 'eYuOiOLYQX.KayoSports', 'Ne2ZsPWdKl.9NOW',
    '3KA0pm7a7V.TubiTV', 'rJeHak5zRg.Spotify', 'icp4AvUPiA.7plus'];
  var BROWSER = 'org.tizen.browser';
  var CONSUMER_SYSTEM = [BROWSER, 'com.microsoft.copilot', 'org.apps2samsung.overscan'];
  var EXTRA_BRANDS = {'rJeHak5zRg.Spotify': 'spotify', '5b8c3eb16b.BeamCTVDev': 'hbomax', '3KA0pm7a7V.TubiTV': 'tubi'};
  var INTERNAL = ['adplatform.ADPlayer', 'WykOS4t4F0.cmsWebApp', '25emanual3.emanual',
    'ZODRT12q2l.WebAccountExtension', 'ByJlgt0XeD.CastSettingsApp', 'tv6pbVMQFF.PrivacyChoices'];
  var SELF = 'YxxkPd0OCG.CleanFrame';
  function api() { return window.tizen && window.tizen.application; }
  function unavailable(done) {
    done({ message: 'Open CleanFrame on the TV to use this control.', detail: 'The web preview cannot control the TV.' });
  }
  function failure(err) {
    return { message: 'The TV could not open this screen.', detail: err && (err.message || err.name) || 'Try again, or press the remote’s Home button to return to CleanFrame.' };
  }
  function bounded(done) {
    var finished = false, timer = setTimeout(function () { finish({ message: 'The TV did not respond. Please try again.' }); }, 8000);
    function finish(err, value) { if (finished) return; finished = true; finish.finished = true; clearTimeout(timer); done(err, value); }
    return finish;
  }
  function launchApp(id, done) {
    if (!api()) { unavailable(done); return; }
    var finish = bounded(done);
    try { api().launch(id, function () { finish(null); }, function (err) { finish(failure(err)); }); }
    catch (err) { finish(failure(err)); }
  }
  function launch(brand, done) {
    if (!Object.prototype.hasOwnProperty.call(IDS, brand)) { done({message: 'This app has no launch target.'}); return; }
    if (!api()) { unavailable(done); return; }
    var finish = bounded(done);
    try {
      api().getAppsInfo(function (list) {
        if (finish.finished) return;
        var matches = list.filter(function (a) { return brandOf(a) === brand; });
        var exact = matches.filter(function (a) { return a.id === IDS[brand]; });
        if (exact.length === 1) matches = exact;
        if (matches.length > 1 && brand === 'youtube') matches = matches.filter(function (a) { return a.id !== 'com.samsung.tv.cobalt-yt'; });
        if (!matches.length) { finish({ message: 'This app is not installed or could not be identified.', detail: 'Open Settings > Samsung > Samsung Home to install it, then try again.' }); return; }
        if (matches.length !== 1) { finish({ message: 'More than one matching app was found.', detail: 'Open All apps and choose the installed app directly.' }); return; }
        launchApp(matches[0].id, finish);
      }, function (err) { finish(failure(err)); });
    } catch (err) { finish(failure(err)); }
  }
  function home(done) { launchApp('com.samsung.tv.csfs', done); }
  function settings(done) { launchApp('com.samsung.tv.coba.setting', done); }
  function soundOutput(done) {
    if (!api() || !window.tizen.ApplicationControl) { unavailable(done); return; }
    var finish = bounded(done);
    try {
      var data = [new tizen.ApplicationControlData('type', ['menuitem']),
        new tizen.ApplicationControlData('menuitem', ['soundoutput']),
        new tizen.ApplicationControlData('launchoption', ['pressed'])];
      var control = new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default', null, null, null, data);
      api().launchAppControl(control, 'org.tizen.menu', function () { finish(null); }, function (err) { finish(failure(err)); });
    } catch (err) { finish(failure(err)); }
  }
  function sourceId(source) { return source.type + ':' + source.number; }
  function sourceError(err) {
    return { message: 'The TV could not read or change its video source.', detail: err && (err.message || err.name) || 'Try again, or open Samsung Home.' };
  }
  function videoSources(done) {
    if (!window.tizen || !tizen.systeminfo || !tizen.tvwindow) { unavailable(done); return function () {}; }
    var cancelled = false, finish = bounded(function (err, value) { if (!cancelled) done(err, value); });
    try {
      tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (info) {
        if (cancelled || finish.finished) return;
        var rows = [], seen = {}, current = null;
        try { current = sourceId(tizen.tvwindow.getSource()); } catch (e) { /* Current source can be unavailable while an app is playing. */ }
        function add(list, connected) {
          (list || []).forEach(function (source) {
            if (!source || !/^(TV|HDMI|AV|COMP|SCART|SVIDEO|DVI|PC)$/.test(source.type) || typeof source.number !== 'number' || !isFinite(source.number) || source.number < 0 || source.number % 1) return;
            var id = sourceId(source);
            if (seen[id]) return;
            seen[id] = true;
            rows.push({ id: id, name: source.type === 'TV' ? 'Live TV' : source.type + ' ' + source.number,
              connected: connected, current: id === current, source: { type: source.type, number: source.number } });
          });
        }
        add(info.connected, true); add(info.disconnected, false);
        var types = ['TV', 'HDMI', 'AV', 'COMP', 'SCART', 'SVIDEO', 'DVI', 'PC'];
        rows.sort(function (a, b) { return types.indexOf(a.source.type) - types.indexOf(b.source.type) || a.source.number - b.source.number; });
        finish(null, rows);
      }, function (err) { finish(sourceError(err)); });
    } catch (err) { finish(sourceError(err)); }
    return function () { cancelled = true; finish(null); };
  }
  function selectVideoSource(row, done) {
    if (!window.tizen || !tizen.tvwindow) { unavailable(done); return function () {}; }
    var cancelled = false, finish = bounded(function (err) { if (!cancelled) done(err); });
    // Re-read before switching: a cable may have been unplugged since the menu opened.
    var cancelRead = videoSources(function (err, rows) {
      if (cancelled || finish.finished) return;
      if (err) { finish(err); return; }
      var found = rows.filter(function (entry) { return entry.id === row.id; })[0];
      if (!found || !found.connected) { finish({ message: 'This input is no longer connected.', detail: 'Connect the device, then refresh the source list.' }); return; }
      try {
        tizen.tvwindow.setSource(found.source, function () {
          if (cancelled || finish.finished) return;
          launchApp('org.tizen.tv-viewer', function (launchError) {
            finish(launchError ? { message: 'The input changed, but its picture could not be opened.', detail: launchError.detail || 'Press Home to return to CleanFrame.' } : null);
          });
        }, function (error) { finish(sourceError(error)); });
      } catch (error) { finish(sourceError(error)); }
    });
    return function () { cancelled = true; cancelRead(); finish(null); };
  }
  function apps(done) {
    if (!api()) { unavailable(done); return; }
    var finish = bounded(done);
    try {
      api().getAppsInfo(function (list) {
        var seen = {}, result = [], self = SELF;
        try { self = api().getCurrentApplication().appInfo.id; } catch (e) { /* Browser fixture or older API. */ }
        list.forEach(function (a) {
          var brand = brandOf(a), primary = !!brand, stream = STREAMING.indexOf(a.id) >= 0;
          var consumer = /^[A-Za-z0-9]{10}\.[A-Za-z0-9_-]+$/.test(a.id) || CONSUMER_SYSTEM.indexOf(a.id) >= 0;
          if (a.id === self || INTERNAL.indexOf(a.id) >= 0 || seen[a.id] || !a.name || (!primary && !stream && (!a.show || !consumer))) return;
          if (!primary && /(?:service|worker|preview|promotion|plugin|launcher|test|sdk|^ep[ -]|factory|daemon)/i.test(a.name + ' ' + a.id)) return;
          if (/-dummy$/.test(a.id) || (a.id === 'com.samsung.tv.cobalt-yt' && list.some(function (other) { return other.id !== a.id && brandOf(other) === 'youtube'; }))) return;
          seen[a.id] = true;
          result.push({ appId: a.id, name: a.name, brand: brand || EXTRA_BRANDS[a.id] || '', icon: a.iconPath || '', rank: primary ? Object.keys(IDS).indexOf(brand) : (stream ? 20 : 30) });
        });
        result.sort(function (a, b) { return a.rank - b.rank || a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
        finish(null, result);
      }, function (err) { finish(failure(err)); });
    } catch (err) { finish(failure(err)); }
  }
  // This affects only this app's display session, never the TV's saved power settings.
  var awakeWanted = false, awakeSent = null, productLoading = false, productTried = false;
  function keepAwake(value) {
    awakeWanted = !!value;
    var common = window.webapis && window.webapis.appcommon, script;
    if (!common) {
      if (!api() || productLoading || productTried) return;
      productLoading = true; productTried = true;
      script = document.createElement('script'); script.src = '$WEBAPIS/webapis/webapis.js';
      script.onload = function () { productLoading = false; keepAwake(awakeWanted); };
      script.onerror = function () { productLoading = false; };
      document.head.appendChild(script); return;
    }
    if (awakeSent === awakeWanted) return;
    awakeSent = awakeWanted;
    try { common.setScreenSaver(awakeWanted ? common.AppCommonScreenSaverState.SCREEN_SAVER_OFF : common.AppCommonScreenSaverState.SCREEN_SAVER_ON, function () {}, function () {}); }
    catch (e) { /* A denied display request must not prevent navigation or launching. */ }
  }
  window.FrameDevice = { launch: launch, launchApp: launchApp, home: home, settings: settings, apps: apps,
    videoSources: videoSources, selectVideoSource: selectVideoSource, soundOutput: soundOutput, keepAwake: keepAwake };
}());
