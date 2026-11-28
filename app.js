(function () {
  'use strict';

  var DEFAULT_CENTER = [37.55528, 126.93694]; // 신촌역 (2호선)
  var STREET_ZOOM = 17;                       // 골목·교차로가 보이는 축척
  var LAYERS = window.TIMEMAP_LAYERS;
  var PLACES = window.TIMEMAP_PLACES;

  var $ = function (id) { return document.getElementById(id); };
  var ui = {
    eraButton: $('eraButton'), eraLabel: $('eraLabel'), eraMenu: $('eraMenu'),
    searchForm: $('searchForm'), searchInput: $('searchInput'), searchClear: $('searchClear'), searchResults: $('searchResults'),
    locate: $('locateButton'), noData: $('noData'), backToCurrent: $('backToCurrent'),
    toast: $('toast'), sourceBar: $('sourceBar'), testBadge: $('testBadge')
  };

  // ---------- 지도 ----------
  var map = L.map('map', {
    zoomControl: false,
    attributionControl: false, // 표기는 하단 출처 막대에 직접 넣는다
    maxZoom: 19, minZoom: 11,
    zoomSnap: 0.5,
    tap: true
  }).setView(DEFAULT_CENTER, STREET_ZOOM);

  var userMovedMap = false;
  ['touchstart', 'mousedown', 'wheel'].forEach(function (ev) {
    map.getContainer().addEventListener(ev, function () { userMovedMap = true; }, { passive: true });
    document.getElementById('naverMap').addEventListener(ev, function () { userMovedMap = true; }, { passive: true });
  });

  // 테스트용 격자 타일 (실제 자료 아님)
  var TestTiles = L.GridLayer.extend({
    createTile: function (coords) {
      var p = this.options.palette;
      var c = document.createElement('canvas');
      var s = this.getTileSize();
      c.width = s.x; c.height = s.y;
      var g = c.getContext('2d');
      g.fillStyle = p.bg; g.fillRect(0, 0, s.x, s.y);
      g.strokeStyle = p.grid; g.lineWidth = 1;
      for (var i = 0; i <= s.x; i += 64) {
        g.beginPath(); g.moveTo(i + .5, 0); g.lineTo(i + .5, s.y); g.stroke();
        g.beginPath(); g.moveTo(0, i + .5); g.lineTo(s.x, i + .5); g.stroke();
      }
      if (this.options.kind === 'aerial') {
        g.globalAlpha = .18; g.strokeStyle = '#fff';
        for (var d = -s.x; d < s.x; d += 16) { g.beginPath(); g.moveTo(d, s.y); g.lineTo(d + s.y, 0); g.stroke(); }
        g.globalAlpha = 1;
      }
      g.fillStyle = p.text; g.font = 'bold 15px sans-serif'; g.textAlign = 'center';
      g.fillText((this.options.year ? this.options.year + '년경 ' : '') + '테스트용 자료', s.x / 2, s.y / 2 - 4);
      g.font = '11px sans-serif';
      g.fillText(coords.z + '/' + coords.x + '/' + coords.y, s.x / 2, s.y / 2 + 14);
      return c;
    }
  });

  function buildLayer(def) {
    var bounds = def.bounds ? L.latLngBounds(def.bounds) : undefined;
    if (def.type === 'naver') def = def.fallback;
    if (def.type === 'vector') {
      var v = TimemapVector.create(def);
      v.onLoadError = function () { showToast('2020 지도 데이터를 불러오지 못했어요'); };
      return v;
    }
    if (def.type === 'test') {
      return new TestTiles({ palette: def.palette, kind: def.kind, year: def.year, bounds: bounds, maxZoom: 19 });
    }
    return L.tileLayer(def.url, {
      maxZoom: 19,
      maxNativeZoom: def.maxNativeZoom || 19,
      minZoom: def.minZoom || 0,
      bounds: bounds,
      crossOrigin: true
    });
  }

  var layerCache = {};
  var current = null;      // { def, layer }
  var leafletLayer = null; // Leaflet에 올라가 있는 바탕 레이어

  // ---------- 네이버 지도 (현재 지도) ----------
  // 네이버 지도는 공식 API로 별도 화면에 띄우고, 다른 자료를 그 위에 겹치지 않는다.
  var nv = { map: null, ready: false, failed: false, me: null, acc: null, label: null };
  var naverEl = document.getElementById('naverWrap');      // 보이기·숨기기, 크기
  var naverMapEl = document.getElementById('naverMap');    // 네이버 지도를 만드는 칸

  function usingNaver() { return !!(current && current.def.type === 'naver' && nv.ready); }
  function getView() {
    if (usingNaver()) { var c = nv.map.getCenter(); return { center: L.latLng(c.lat(), c.lng()), zoom: nv.map.getZoom() }; }
    return { center: map.getCenter(), zoom: map.getZoom() };
  }
  function setView(ll, zoom) {
    ll = L.latLng(ll);
    if (usingNaver()) { nv.map.setCenter(new naver.maps.LatLng(ll.lat, ll.lng)); nv.map.setZoom(zoom, false); }
    else map.setView(ll, zoom, { animate: false });
  }
  function effectiveDef(def) { return def.type === 'naver' && !nv.ready ? def.fallback : def; }

  function showLeafletBase(def) {
    var layer = layerCache[def.id] || (layerCache[def.id] = buildLayer(def));
    if (leafletLayer === layer) return;
    if (leafletLayer) map.removeLayer(leafletLayer);
    layer.addTo(map);
    leafletLayer = layer;
  }
  function hideLeafletBase() { if (leafletLayer) { map.removeLayer(leafletLayer); leafletLayer = null; } }

  function selectLayer(id) {
    var def = LAYERS.filter(function (l) { return l.id === id; })[0];
    if (!def) return;
    if (current && current.def.id === id) { closeEraMenu(); return; }
    var prev = current ? getView() : null; // 보던 중심 좌표와 축척을 유지
    current = { def: def };

    if (def.type === 'naver' && nv.ready) {
      hideLeafletBase();
      naverEl.hidden = false;
      fitNaver();
      if (prev) setView(prev.center, prev.zoom);
    } else {
      naverEl.hidden = true;
      showLeafletBase(def);
      if (prev) map.setView(prev.center, prev.zoom, { animate: false });
    }

    ui.eraLabel.textContent = def.short;
    ui.testBadge.hidden = !def.test;
    if (def.test) ui.testBadge.textContent = def.badge || '테스트용 자료 · 실제 자료가 아니에요';
    var pn = document.getElementById('previewNote');
    if (pn) pn.hidden = def.id !== 'current';
    renderEraMenu();
    renderSource();
    checkCoverage();
    closeEraMenu();
  }

  function startNaver() {
    var key = (window.TIMEMAP_CONFIG || {}).naverKeyId;
    if (!key) { nv.failed = true; return; }
    var timer = setTimeout(function () { naverFailed('timeout'); }, 12000);
    window.navermap_authFailure = function () { naverFailed('auth'); };
    var s = document.createElement('script');
    s.src = 'https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=' + encodeURIComponent(key);
    s.onerror = function () { clearTimeout(timer); naverFailed('load'); };
    s.onload = function () {
      clearTimeout(timer);
      if (nv.failed || !window.naver || !naver.maps) { naverFailed('load'); return; }
      var v = getView();
      // 네이버 지도는 크기가 0인(숨긴) 칸에 만들면 그려지지 않으므로, 보여 줄 때는 먼저 칸을 연다
      var showNow = current && current.def.type === 'naver';
      if (showNow) naverEl.hidden = false;
      nv.map = new naver.maps.Map(naverMapEl, {
        center: new naver.maps.LatLng(v.center.lat, v.center.lng),
        zoom: Math.round(v.zoom),
        minZoom: 11, maxZoom: 19,
        zoomControl: false, scaleControl: false, mapTypeControl: false,
        logoControl: true, mapDataControl: true
      });
      nv.ready = true;
      syncNaverOverlays();
      // 아직 '현재 지도'를 보고 있으면 네이버 지도로 바꿔 보여 준다
      if (showNow) {
        hideLeafletBase();
        fitNaver();
        renderSource();
      }
    };
    document.head.appendChild(s);
  }

  // 칸 크기에 맞춰 네이버 지도를 다시 그린다
  function fitNaver() {
    if (!nv.map || naverEl.hidden) return;
    var w = naverEl.clientWidth, h = naverEl.clientHeight;
    if (w && h && naver.maps.Size) nv.map.setSize(new naver.maps.Size(w, h));
    else if (nv.map.refresh) nv.map.refresh();
  }
  window.addEventListener('resize', fitNaver);

  function naverFailed(reason) {
    if (nv.failed) return;
    nv.failed = true;
    var wasShown = usingNaver();
    var v = wasShown ? getView() : null;
    nv.ready = false;
    naverEl.hidden = true;
    if (current && current.def.type === 'naver') {
      showLeafletBase(current.def);
      if (v) map.setView(v.center, v.zoom, { animate: false });
      renderSource();
      showToast('네이버 지도를 불러오지 못해 OpenStreetMap으로 보여드려요');
    }
    if (window.console) console.warn('NAVER map unavailable:', reason);
  }

  function syncNaverOverlays() {
    if (!nv.ready) return;
    if (me.latlng) {
      var pos = new naver.maps.LatLng(me.latlng.lat, me.latlng.lng);
      if (!nv.me) {
        nv.acc = new naver.maps.Circle({ map: nv.map, center: pos, radius: me.radius || 20, strokeColor: '#2b7bff', strokeWeight: 1, strokeOpacity: .6, fillColor: '#2b7bff', fillOpacity: .12, clickable: false });
        nv.me = new naver.maps.Marker({ map: nv.map, position: pos, clickable: false, zIndex: 1000,
          icon: { content: '<div class="me-dot"></div>', anchor: new naver.maps.Point(9, 9) } });
      } else {
        nv.me.setPosition(pos); nv.acc.setCenter(pos); nv.acc.setRadius(me.radius || 20);
      }
    }
    if (nv.label) { nv.label.setMap(null); nv.label = null; }
    if (placeChosen) {
      nv.label = new naver.maps.Marker({ map: nv.map, position: new naver.maps.LatLng(placeChosen.lat, placeChosen.lng), clickable: false, zIndex: 900,
        icon: { content: placeLabelHtml(placeChosen.name, true), anchor: new naver.maps.Point(0, 0) } });
    }
  }

  function checkCoverage() {
    if (!current) return;
    var def = effectiveDef(current.def);
    var covered = true;
    if (def.bounds) covered = L.latLngBounds(def.bounds).contains(map.getCenter());
    if (covered && def.minZoom && map.getZoom() < def.minZoom) covered = false;
    ui.noData.hidden = covered;
  }
  map.on('moveend zoomend', checkCoverage);

  ui.backToCurrent.addEventListener('click', function () { selectLayer('current'); });

  function renderSource() {
    var def = effectiveDef(current.def);
    var html = '<b>표시 중</b> ' + escapeHtml(def.source);
    if (def.attributionHtml) html += ' · ' + def.attributionHtml;
    ui.sourceBar.innerHTML = html;
  }

  // ---------- 연대 메뉴 ----------
  function renderEraMenu() {
    ui.eraMenu.innerHTML = '';
    LAYERS.forEach(function (def) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.dataset.id = def.id;
      var sel = current && current.def.id === def.id;
      li.setAttribute('aria-selected', sel ? 'true' : 'false');
      li.innerHTML = '<span class="check">' + (sel ? '✓' : '') + '</span><span>' + escapeHtml(def.label) + '</span>' +
        (def.test ? '<span class="tag">테스트</span>' : '');
      li.addEventListener('click', function () { selectLayer(def.id); });
      ui.eraMenu.appendChild(li);
    });
  }
  function openEraMenu() { hideResults(); ui.eraMenu.hidden = false; ui.eraButton.setAttribute('aria-expanded', 'true'); }
  function closeEraMenu() { ui.eraMenu.hidden = true; ui.eraButton.setAttribute('aria-expanded', 'false'); }
  ui.eraButton.addEventListener('click', function () { ui.eraMenu.hidden ? openEraMenu() : closeEraMenu(); });

  // 메뉴·검색 바깥을 누르면 닫기
  document.addEventListener('pointerdown', function (e) {
    if (!e.target.closest('.era')) closeEraMenu();
    if (!e.target.closest('.search') && !e.target.closest('.search-results')) hideResults();
  }, true);

  // ---------- 현재 위치 ----------
  var me = { marker: null, accuracy: null, latlng: null, radius: 20, watchId: null, denied: false };

  function updateMe(pos) {
    var ll = L.latLng(pos.coords.latitude, pos.coords.longitude);
    var first = !me.latlng;
    me.latlng = ll;
    me.radius = pos.coords.accuracy;
    if (!me.marker) {
      me.accuracy = L.circle(ll, { radius: pos.coords.accuracy, color: '#2b7bff', weight: 1, fillColor: '#2b7bff', fillOpacity: .12, interactive: false }).addTo(map);
      me.marker = L.marker(ll, { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), interactive: false, zIndexOffset: 1000, keyboard: false }).addTo(map);
    } else {
      me.marker.setLatLng(ll);
      me.accuracy.setLatLng(ll).setRadius(pos.coords.accuracy);
    }
    syncNaverOverlays();
    // 시작할 때 한 번만 현재 위치로 이동. 이후에는 파란 점만 움직이고 지도는 따라가지 않는다.
    if (first && !userMovedMap && !pendingLocate) setView(ll, STREET_ZOOM);
    if (pendingLocate) { pendingLocate = false; ui.locate.classList.remove('busy'); goToMe(); }
  }

  function geoError(err) {
    ui.locate.classList.remove('busy');
    var wasPending = pendingLocate; pendingLocate = false;
    if (err && err.code === 1) {
      me.denied = true;
      showToast(me.latlng ? '위치 권한이 꺼져 있어요' : '위치 정보를 쓸 수 없어 신촌역 주변을 보여드려요');
    } else if (wasPending || !me.latlng) {
      showToast('현재 위치를 찾지 못했어요');
    }
  }

  function startWatch() {
    if (!('geolocation' in navigator)) { showToast('이 브라우저는 위치 정보를 지원하지 않아요'); return; }
    me.watchId = navigator.geolocation.watchPosition(updateMe, geoError, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
  }

  var pendingLocate = false;
  function goToMe() {
    setView(me.latlng, Math.max(getView().zoom, 16)); // 선택 중인 자료는 바꾸지 않는다
  }
  ui.locate.addEventListener('click', function () {
    if (me.latlng) { goToMe(); return; }
    if (!('geolocation' in navigator)) { showToast('이 브라우저는 위치 정보를 지원하지 않아요'); return; }
    pendingLocate = true;
    ui.locate.classList.add('busy');
    navigator.geolocation.getCurrentPosition(updateMe, geoError, { enableHighAccuracy: true, timeout: 10000 });
  });

  // ---------- 검색 (로컬) ----------
  var placeMarker = null;
  var placeChosen = null;
  function placeLabelHtml(name, wrap) {
    var inner = '<div class="pin"><div class="txt">' + escapeHtml(name) + '</div><div class="tip"></div></div>';
    return wrap ? '<div class="place-label" style="position:relative;width:0;height:0">' + inner + '</div>' : inner;
  }
  var results = [];

  function norm(s) { return String(s).toLowerCase().replace(/[\s·()\-.,]/g, ''); }
  function search(q) {
    var nq = norm(q);
    if (!nq) return [];
    return PLACES.map(function (p) {
      var n = norm(p.name), score = 0;
      if (n === nq) score = 100;
      else if (n.indexOf(nq) === 0) score = 80;
      else if (n.indexOf(nq) >= 0) score = 60;
      else if (p.keywords.some(function (k) { return norm(k).indexOf(nq) >= 0 || nq.indexOf(norm(k)) >= 0 && norm(k).length >= 2; })) score = 40;
      return { p: p, score: score };
    }).filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .map(function (r) { return r.p; });
  }

  function renderResults() {
    var q = ui.searchInput.value;
    ui.searchClear.hidden = !q;
    if (!q.trim()) { hideResults(); return; }
    results = search(q);
    ui.searchResults.innerHTML = '';
    if (!results.length) {
      ui.searchResults.innerHTML = '<li class="empty">검색 결과가 없어요</li>';
    }
    results.forEach(function (p, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      li.innerHTML = '<div class="name">' + escapeHtml(p.name) + '</div><div class="sub">' + escapeHtml(p.sub) + '</div>';
      li.addEventListener('click', function () { choosePlace(p); });
      ui.searchResults.appendChild(li);
    });
    closeEraMenu();
    ui.searchResults.hidden = false;
  }
  function hideResults() { ui.searchResults.hidden = true; }

  function choosePlace(p) {
    hideResults();
    ui.searchInput.value = p.name;
    ui.searchClear.hidden = false;
    ui.searchInput.blur();
    if (placeMarker) map.removeLayer(placeMarker);
    placeMarker = L.marker([p.lat, p.lng], {
      icon: L.divIcon({ className: 'place-label', html: placeLabelHtml(p.name), iconSize: [0, 0], iconAnchor: [0, 0] }),
      interactive: false, keyboard: false
    }).addTo(map);
    placeChosen = p;
    syncNaverOverlays();
    userMovedMap = true;
    setView([p.lat, p.lng], 18); // 선택 중인 자료는 그대로
  }

  ui.searchInput.addEventListener('input', renderResults);
  ui.searchInput.addEventListener('focus', function () { if (ui.searchInput.value.trim()) renderResults(); });
  ui.searchForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var r = search(ui.searchInput.value);
    if (r.length) choosePlace(r[0]);
  });
  ui.searchClear.addEventListener('click', function () {
    ui.searchInput.value = '';
    ui.searchClear.hidden = true;
    hideResults();
    if (placeMarker) { map.removeLayer(placeMarker); placeMarker = null; }
    placeChosen = null;
    syncNaverOverlays();
    ui.searchInput.focus();
  });

  // ---------- 공통 ----------
  var toastTimer;
  function showToast(msg) {
    ui.toast.textContent = msg; ui.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { ui.toast.hidden = true; }, 3500);
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  // 미리보기(위치 정보를 쓸 수 없는 화면)용: 가짜 위치로 걷기
  if (window.TIMEMAP_DEMO) {
    var demoPath = [[37.5570, 126.9368], [37.5566, 126.9372], [37.5562, 126.9377], [37.5559, 126.9383], [37.5556, 126.9389]];
    var demoStep = 0;
    var demoBtn = document.createElement('button');
    demoBtn.type = 'button';
    demoBtn.className = 'demo-loc';
    demoBtn.textContent = '데모 위치 켜기';
    demoBtn.addEventListener('click', function () {
      var p = demoPath[demoStep % demoPath.length];
      if (me.watchId !== null && navigator.geolocation) { navigator.geolocation.clearWatch(me.watchId); me.watchId = null; }
      updateMe({ coords: { latitude: p[0], longitude: p[1], accuracy: 15 } });
      demoStep++;
      demoBtn.textContent = '데모: 한 걸음 걷기';
      showToast('데모 위치예요 (실제 위치 아님)');
    });
    document.body.appendChild(demoBtn);
  }

  selectLayer('current');
  startNaver();
  startWatch();

  // 확인용
  window.__timemap = { map: map, state: function () { var v = getView(); return { layer: current.def.id, base: usingNaver() ? 'naver' : 'leaflet', center: v.center, zoom: v.zoom, me: me.latlng, noData: !ui.noData.hidden }; } };
})();
