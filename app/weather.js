/* Open-Meteo current conditions and GeoNames location search. ES5 for Tizen TV. */
(function () {
  'use strict';
  function location(value) {
    if (!value || typeof value.name !== 'string' || !value.name.trim() ||
      typeof value.latitude !== 'number' || !isFinite(value.latitude) || Math.abs(value.latitude) > 90 ||
      typeof value.longitude !== 'number' || !isFinite(value.longitude) || Math.abs(value.longitude) > 180) return null;
    return { name: value.name.trim().slice(0, 80), latitude: value.latitude, longitude: value.longitude,
      admin1: String(value.admin1 || '').slice(0, 80), country: String(value.country || '').slice(0, 80) };
  }
  function key(place) { return place.latitude + ',' + place.longitude; }
  function request(url, done) {
    var xhr = new XMLHttpRequest(), finished = false;
    function finish(error, data) { if (finished) return; finished = true; done(error, data); }
    xhr.onload = function () {
      var data;
      if (xhr.status < 200 || xhr.status >= 300) { finish('Weather service unavailable. Try again.'); return; }
      try { data = JSON.parse(xhr.responseText); } catch (e) { finish('Weather service returned an invalid response.'); return; }
      if (!data || data.error) finish('Weather service unavailable. Try again.');
      else finish(null, data);
    };
    xhr.onerror = xhr.ontimeout = function () { finish('Unable to connect. Check your internet connection and try again.'); };
    try { xhr.open('GET', url, true); xhr.timeout = 12000; xhr.send(); }
    catch (e) { finish('Unable to connect. Check your internet connection and try again.'); }
    return function () { finished = true; xhr.abort(); };
  }
  function search(text, done) {
    return request('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(text.slice(0, 80)) + '&count=5&language=en&format=json', function (error, data) {
      if (error) { done(error); return; }
      done(null, (Array.isArray(data.results) ? data.results : []).map(location).filter(function (p) { return !!p; }));
    });
  }
  function current(place, done) {
    return request('https://api.open-meteo.com/v1/forecast?latitude=' + place.latitude + '&longitude=' + place.longitude + '&current=temperature_2m,weather_code,is_day&temperature_unit=celsius&timeformat=unixtime', function (error, data) {
      var c = data && data.current;
      if (error) { done(error); return; }
      if (!c || typeof c.temperature_2m !== 'number' || !isFinite(c.temperature_2m) || typeof c.weather_code !== 'number' || !isFinite(c.weather_code) || typeof c.time !== 'number') {
        done('Weather service returned incomplete conditions. Try again.'); return;
      }
      done(null, { key: key(place), temperature: c.temperature_2m, code: c.weather_code, day: c.is_day !== 0, time: c.time * 1000, fetched: Date.now() });
    });
  }
  function description(code, day) {
    if (code === 0) return day ? 'Clear sky' : 'Clear night';
    if (code === 1) return 'Mainly clear';
    if (code === 2) return 'Partly cloudy';
    if (code === 3) return 'Overcast';
    if (code === 45 || code === 48) return 'Fog';
    if (code >= 51 && code <= 57) return code >= 56 ? 'Freezing drizzle' : 'Drizzle';
    if (code >= 61 && code <= 67) return code >= 66 ? 'Freezing rain' : 'Rain';
    if (code >= 71 && code <= 77) return 'Snow';
    if (code >= 80 && code <= 82) return 'Rain showers';
    if (code === 85 || code === 86) return 'Snow showers';
    if (code >= 95 && code <= 99) return 'Thunderstorm';
    return 'Current conditions';
  }
  function cached(place) {
    var c, age;
    try { c = JSON.parse(localStorage.getItem('cleanframe.weather.v1')); } catch (e) { return null; }
    age = c ? Date.now() - c.fetched : -1;
    return c && c.key === key(place) && typeof c.temperature === 'number' && isFinite(c.temperature) &&
      typeof c.code === 'number' && typeof c.time === 'number' && age >= 0 && age < 86400000 ? c : null;
  }
  function save(c) { try { localStorage.setItem('cleanframe.weather.v1', JSON.stringify(c)); } catch (e) { /* Cache is optional. */ } }
  window.FrameWeather = { location: location, key: key, search: search, current: current, description: description, cached: cached, save: save,
    initial: { name: 'Berlin', admin1: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.405 } };
})();
