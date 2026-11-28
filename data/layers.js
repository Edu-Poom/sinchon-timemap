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
    // 국토지리정보원 1:5,000 지형도 「서울(078)」 NJ52-9-11-078
    // 1997년 항공사진 촬영 · 1998년 현지조사 · 2001년 편집 · 2002년 인쇄. 공공누리 제1유형(출처표시).
    // 도곽 네 모서리(한국측지계 경위도)로 위치를 맞춘 뒤 WGS84로 변환해 타일로 만들었다.
    id: 'topo-2001',
    kind: 'oldmap',
    year: 2001,
    label: '2001 · 지형도',
    short: '2001 지도',
    type: 'tile',
    url: 'tiles/topo2001/{z}/{x}/{y}.webp',
    minZoom: 14, maxNativeZoom: 18,
    bounds: [[37.552798, 126.922905], [37.577795, 126.947903]],
    source: '국토지리정보원 1:5,000 지형도 서울(078) · 2001년 편집(1997년 촬영)',
    attributionHtml: '출처: <a href="https://map.ngii.go.kr" target="_blank" rel="noopener">국토지리정보원</a> (공공누리 제1유형)'
  },
  {
    // 국토지리정보원 1:25,000 지형도 「서울」 NJ52-9-11-4
    // 1985년 항공사진 촬영 · 1986년 편집 · 1990년 10월 인쇄. 공공누리 제1유형(출처표시).
    // 앱 범위를 포함하는 신촌 주변만 타일로 만들었다.
    id: 'topo-1986',
    kind: 'oldmap',
    year: 1986,
    label: '1986 · 지형도',
    short: '1986 지도',
    type: 'tile',
    url: 'tiles/topo1986/{z}/{x}/{y}.webp',
    minZoom: 12, maxNativeZoom: 17,
    bounds: [[37.54, 126.915], [37.58, 126.962]],
    source: '국토지리정보원 1:25,000 지형도 서울 · 1986년 편집(1985년 촬영, 1990년 인쇄)',
    attributionHtml: '출처: <a href="https://map.ngii.go.kr" target="_blank" rel="noopener">국토지리정보원</a> (공공누리 제1유형)'
  }
];
