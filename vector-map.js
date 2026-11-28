/*
 * 자체 렌더링 지도 (예: 2020년 1월 1일 시점 OpenStreetMap 데이터).
 * 네이버 지도와 비슷한 색·선 굵기·라벨 규칙으로 Leaflet 캔버스에 그린다.
 * 네이버 지도의 화면·데이터는 쓰지 않는다.
 */
(function () {
  'use strict';

  var C = {
    bg: '#f5f3ef', landuse: '#efece6', campus: '#ede6d8', park: '#d4ebc6', pitch: '#c6e4b2', water: '#a9d3f3', railarea: '#ebe8e3',
    bFill: '#e6e1d8', bLine: '#d2cbbf',
    trunk: '#ffd889', trunkCase: '#e3ad55', primary: '#fff0bd', primaryCase: '#e2c578', road: '#ffffff', roadCase: '#cfc7ba', path: '#bfb5a6',
    rail: '#8e959c', stream: '#a9d3f3'
  };
  // 줌 17 기준 선 굵기(px)
  var W = { trunk: 13, primary: 12, secondary: 10, tertiary: 8, pedestrian: 5, minor: 5, service: 3, path: 1.4 };
  var ROAD_CLASSES = ['service', 'pedestrian', 'minor', 'tertiary', 'secondary', 'primary', 'trunk'];

  function scale(z) { return Math.max(0.3, Math.min(2.2, Math.pow(2, z - 17))); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function create(def) {
    var map = null;
    var renderer = L.canvas({ padding: 0.3 });
    var group = L.layerGroup();
    var parts = {};
    var labels = L.layerGroup();
    var loaded = false, loading = null;

    function geo(features, style, opts) {
      return L.geoJSON({ type: 'FeatureCollection', features: features }, Object.assign({ renderer: renderer, interactive: false, style: style }, opts || {}));
    }

    function build(data) {
      var by = {};
      data.features.forEach(function (f) { (by[f.properties.c] = by[f.properties.c] || []).push(f); });
      var get = function (k) { return by[k] || []; };

      var b = L.latLngBounds(def.bounds);
      parts.bg = L.rectangle(b, { renderer: renderer, interactive: false, stroke: false, fillColor: C.bg, fillOpacity: 1 });
      parts.areas = geo([].concat(get('landuse'), get('railarea'), get('campus'), get('park'), get('pitch'), get('water')), function (f) {
        var c = f.properties.c;
        return { stroke: c === 'campus', color: '#e0d6c3', weight: 1, fillColor: C[c] || C.landuse, fillOpacity: 1 };
      });
      parts.buildings = geo(get('building'), function () { return { color: C.bLine, weight: 0.8, fillColor: C.bFill, fillOpacity: 1 }; });
      parts.stream = geo(get('stream'), function () { return { color: C.stream, weight: 3 }; });
      parts.paths = geo(get('path'), function () { return { color: C.path, weight: W.path, dashArray: '3 3' }; });

      var roads = [];
      ROAD_CLASSES.forEach(function (k) { roads = roads.concat(get(k).filter(function (f) { return !f.properties.tn; })); });
      parts.roadCase = geo(roads, null);
      parts.roadFill = geo(roads, null);
      parts.rail = geo(get('rail').filter(function (f) { return !f.properties.tn; }), function () { return { color: C.rail, weight: 4 }; });
      parts.railDash = geo(get('rail').filter(function (f) { return !f.properties.tn; }), function () { return { color: '#ffffff', weight: 2, dashArray: '8 8' }; });

      ['bg', 'areas', 'stream', 'buildings', 'paths', 'roadCase', 'roadFill', 'rail', 'railDash'].forEach(function (k) { group.addLayer(parts[k]); });
      buildLabels(by);
      labelList.sort(function (a, b) { return b.prio - a.prio; });
      group.addLayer(labels);
      loaded = true;
      restyle();
    }

    function roadStyle(f, casing) {
      var c = f.properties.c, z = map ? map.getZoom() : 17, s = scale(z);
      var w = (W[c] || 4) * s;
      if (casing) return { color: c === 'trunk' ? C.trunkCase : c === 'primary' ? C.primaryCase : C.roadCase, weight: w + 2, lineCap: 'round', lineJoin: 'round' };
      return { color: c === 'trunk' ? C.trunk : c === 'primary' ? C.primary : C.road, weight: w, lineCap: 'round', lineJoin: 'round' };
    }

    function restyle() {
      if (!loaded || !map) return;
      var z = map.getZoom();
      parts.roadCase.setStyle(function (f) { return roadStyle(f, true); });
      parts.roadFill.setStyle(function (f) { return roadStyle(f, false); });
      toggle(parts.buildings, z >= 15.5);
      toggle(parts.paths, z >= 16.5);
      var el = map.getContainer();
      [15, 16, 17, 18, 19].forEach(function (n) { el.classList.toggle('vz-lt' + n, z < n); });
      declutter();
    }
    function toggle(layer, on) {
      if (on && !group.hasLayer(layer)) { group.addLayer(layer); bringOrder(); }
      if (!on && group.hasLayer(layer)) group.removeLayer(layer);
    }
    function bringOrder() {
      ['areas', 'stream', 'buildings', 'paths', 'roadCase', 'roadFill', 'rail', 'railDash'].forEach(function (k) {
        if (group.hasLayer(parts[k])) parts[k].bringToFront();
      });
    }

    function lineMid(coords) {
      // 선의 가운데 지점과 그 지점의 방향(화면 각도)
      var len = 0, segs = [];
      for (var i = 1; i < coords.length; i++) {
        var a = coords[i - 1], b = coords[i];
        var k = Math.cos(a[1] * Math.PI / 180);
        var d = Math.hypot((b[0] - a[0]) * k, b[1] - a[1]);
        segs.push([a, b, d]); len += d;
      }
      var half = len / 2;
      for (var j = 0; j < segs.length; j++) {
        if (half <= segs[j][2] || j === segs.length - 1) {
          var p = segs[j][0], q = segs[j][1], t = segs[j][2] ? Math.min(1, half / segs[j][2]) : 0;
          var ang = Math.atan2(-(q[1] - p[1]) / Math.cos(p[1] * Math.PI / 180), q[0] - p[0]) * 180 / Math.PI;
          if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
          return { ll: [p[1] + (q[1] - p[1]) * t, p[0] + (q[0] - p[0]) * t], ang: ang, len: len };
        }
        half -= segs[j][2];
      }
    }

    var labelList = [];
    function label(ll, html, cls, minz, ang, prio) {
      var rot = ang ? ' style="transform:translate(-50%,-50%) rotate(' + ang.toFixed(1) + 'deg)"' : '';
      var mk = L.marker(ll, {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'vlabel-wrap mz-' + minz, html: '<span class="vlabel ' + cls + '"' + rot + '>' + html + '</span>', iconSize: [0, 0] })
      });
      labels.addLayer(mk);
      labelList.push({ mk: mk, prio: prio || 0 });
    }

    // 라벨이 겹치면 우선순위가 낮은 것을 숨긴다 (역 > 학교 > 큰길 > 길 > 장소)
    function declutter() {
      if (!loaded || !map) return;
      var taken = [];
      labelList.forEach(function (o) {
        var el = o.mk._icon && o.mk._icon.firstChild;
        if (!el) return;
        el.style.visibility = '';
        var r = el.getBoundingClientRect();
        if (!r.width) return; // 이 축척에서 숨겨진 라벨
        var box = { l: r.left - 2, t: r.top - 2, r: r.right + 2, b: r.bottom + 2 };
        var hit = taken.some(function (q) { return box.l < q.r && box.r > q.l && box.t < q.b && box.b > q.t; });
        if (hit) el.style.visibility = 'hidden'; else taken.push(box);
      });
    }

    function buildLabels(by) {
      // 도로 이름: 같은 이름은 가장 긴 구간 하나에만
      var best = {};
      ROAD_CLASSES.forEach(function (c) {
        (by[c] || []).forEach(function (f) {
          var n = f.properties.n; if (!n || f.properties.tn) return;
          var m = lineMid(f.geometry.coordinates); if (!m) return;
          if (!best[n] || m.len > best[n].m.len) best[n] = { m: m, c: c };
        });
      });
      Object.keys(best).forEach(function (n) {
        var o = best[n], major = /primary|secondary|trunk/.test(o.c);
        label(o.m.ll, esc(n), 'road', major ? 16 : 17, o.m.ang, major ? 70 : 50);
      });
      (by.campus || []).concat(by.park || []).forEach(function (f) {
        if (!f.properties.n) return;
        var c = L.polygon(f.geometry.coordinates[0].map(function (p) { return [p[1], p[0]]; })).getBounds().getCenter();
        label(c, esc(f.properties.n), f.properties.c === 'campus' ? 'campus' : 'park', f.properties.c === 'campus' ? 15 : 17, 0, f.properties.c === 'campus' ? 80 : 40);
      });
      (by.station || []).forEach(function (f) {
        if (!f.properties.n) return;
        var g = f.geometry.coordinates;
        label([g[1], g[0]], esc(f.properties.n), 'station', 14, 0, 100);
      });
      [['school', 'poi', 16, 60], ['sight', 'poi', 18, 30], ['shop', 'shop', 18, 20], ['food', 'food', 18, 20], ['amenity', 'poi', 18, 10]].forEach(function (r) {
        (by[r[0]] || []).forEach(function (f) {
          if (!f.properties.n) return;
          var g = f.geometry.coordinates;
          label([g[1], g[0]], '<i></i>' + esc(f.properties.n), r[1], r[2], 0, r[3]);
        });
      });
    }

    function load() {
      if (!loading) {
        loading = fetch(def.dataUrl).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        }).then(build);
      }
      return loading;
    }

    group.onAdd = function (m) {
      map = m;
      L.LayerGroup.prototype.onAdd.call(this, m);
      m.on('zoomend', restyle);
      m.on('moveend', declutter);
      m.getContainer().classList.add('vector-on');
      load().then(restyle, function (e) {
        if (window.console) console.warn('vector map load failed', e);
        if (group.onLoadError) group.onLoadError(e);
      });
    };
    group.onRemove = function (m) {
      m.off('zoomend', restyle);
      m.off('moveend', declutter);
      m.getContainer().classList.remove('vector-on');
      L.LayerGroup.prototype.onRemove.call(this, m);
      map = null;
    };
    return group;
  }

  window.TimemapVector = { create: create };
})();
