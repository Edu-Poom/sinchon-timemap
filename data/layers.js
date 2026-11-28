/*
 * 지도 자료 목록.
 *
 * kind: 'current' | 'aerial' | 'oldmap'
 * 실제 옛 자료는 "이용 조건"과 "위치 맞춤(좌표 정합)"을 모두 확인한 뒤에만 추가한다.
 * 확인 전인 후보는 README.md의 "후보 자료" 표에 적어 두고 여기에는 넣지 않는다.
 *
 * 실제 자료를 추가하는 예시 (WMTS/XYZ 타일, EPSG:3857):
 * {
 *   id: 'oldmap-1942',
 *   kind: 'oldmap',
 *   label: '1942 · 옛 지도',          // 메뉴에 보이는 이름 (연도 · 자료 종류)
 *   short: '1942 지도',               // 버튼에 보이는 짧은 이름
 *   type: 'tile',
 *   url: 'https://…/{z}/{y}/{x}.png',
 *   bounds: [[남, 서], [북, 동]],       // 자료가 덮는 범위 (범위 밖이면 '이 위치의 자료가 없어요')
 *   minZoom: 12, maxNativeZoom: 18,
 *   source: '출처 표기 문구',
 *   attributionHtml: '제공처가 요구하는 표기'
 * }
 */
window.TIMEMAP_LAYERS = [
  {
    // 현재 지도: 네이버 지도 공식 API (config.js의 naverKeyId 필요).
    // 키가 없거나 인증에 실패하면 fallback(OpenStreetMap)으로 표시한다.
    id: 'current',
    kind: 'current',
    label: '현재 지도',
    short: '현재',
    type: 'naver',
    source: '현재 지도 · 네이버 지도',
    attributionHtml: '',
    fallback: {
      id: 'current-osm',
      type: 'tile',
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      maxNativeZoom: 19,
      source: '현재 지도 · OpenStreetMap',
      attributionHtml: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
    }
  },
  {
    // 2020년 1월 1일 시점 OpenStreetMap 데이터를 네이버 지도와 비슷한 모양으로 자체 렌더링.
    // 데이터: Overpass API date 질의(attic) → data/osm-2020.geojson
    id: 'osm-2020',
    kind: 'oldmap',
    year: 2020,
    label: '2020 · 지도',
    short: '2020 지도',
    type: 'vector',
    dataUrl: 'data/osm-2020.geojson',
    bounds: [[37.5480, 126.9250], [37.5680, 126.9500]],
    source: '2020년 1월 1일 시점 지도 데이터',
    attributionHtml: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors (ODbL)'
  },
  {
    // 실제 2000년경 지도가 아니라, 전환 UI 확인용으로 브라우저에서 그리는 격자 타일.
    id: 'test-map-2000',
    kind: 'oldmap',
    test: true,
    year: 2000,
    label: '2000년경 · 지도',
    short: '2000 테스트',
    badge: '테스트용 자료 · 실제 2000년경 지도가 아니에요',
    type: 'test',
    palette: { bg: '#f0e9da', grid: 'rgba(110,90,50,.30)', text: 'rgba(100,80,40,.85)' },
    bounds: [[37.5480, 126.9250], [37.5680, 126.9500]],
    source: '테스트용 자료 (2000년경 지도 자리 표시용, 실제 지도 아님)',
    attributionHtml: ''
  },
  {
    // 실제 1990년경 지도가 아니라, 전환 UI 확인용으로 브라우저에서 그리는 격자 타일.
    id: 'test-map-1990',
    kind: 'oldmap',
    test: true,
    year: 1990,
    label: '1990년경 · 지도',
    short: '1990 테스트',
    badge: '테스트용 자료 · 실제 1990년경 지도가 아니에요',
    type: 'test',
    palette: { bg: '#e9dcc2', grid: 'rgba(120,80,30,.35)', text: 'rgba(110,70,20,.85)' },
    bounds: [[37.5480, 126.9250], [37.5680, 126.9500]],
    source: '테스트용 자료 (1990년경 지도 자리 표시용, 실제 지도 아님)',
    attributionHtml: ''
  }
];
