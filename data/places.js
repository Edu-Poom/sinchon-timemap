/*
 * 로컬 검색용 신촌 주변 장소.
 * 외부 검색 API가 연결되지 않은 시제품에서 쓰는 목록이다.
 *
 * check:
 *   'verified' — 공개 출처의 좌표로 확인함
 *   'approx'   — 주소·주변 지형으로 잡은 근사 좌표 (현장/공식 지도 재확인 필요)
 */
window.TIMEMAP_PLACES = [
  {
    id: 'sinchon-line2',
    name: '신촌역 (지하철 2호선)',
    sub: '서울 지하철 2호선 · 신촌로 사거리',
    keywords: ['신촌역', '신촌', '2호선', '지하철', 'sinchon'],
    lat: 37.55528, lng: 126.93694,
    check: 'verified', ref: 'Wikipedia "Sinchon station" 좌표 37°33′19″N 126°56′13″E'
  },
  {
    id: 'sinchon-gyeongui',
    name: '신촌역 (경의·중앙선)',
    sub: '코레일 경의·중앙선 · 신촌역로 30',
    keywords: ['신촌역', '신촌', '경의선', '경의중앙선', '중앙선', '기차역', 'sinchon'],
    lat: 37.55972, lng: 126.94306,
    check: 'verified', ref: 'Wikipedia "Sinchon station (Gyeongui Line)" 좌표 37°33′35″N 126°56′35″E'
  },
  {
    id: 'old-sinchon-station',
    name: '구 신촌역사',
    sub: '1921년 역사 건물 · 국가등록문화유산 제136호 · 대현동 74-12',
    keywords: ['구신촌역사', '구 신촌역', '옛 신촌역', '신촌역사', '문화재', '등록문화유산'],
    lat: 37.55985, lng: 126.94275,
    check: 'approx', ref: '경의·중앙선 신촌역(37.5597, 126.9431)과 같은 부지, 대현동 74-12. 2006년 민자역사 건립 때 옮겨 보존'
  },
  {
    id: 'yonsei-main-gate',
    name: '연세대학교 정문',
    sub: '연세로 끝 · 성산로 건널목 앞',
    keywords: ['연세대', '연세대학교', '연대', '정문', 'yonsei'],
    lat: 37.55985, lng: 126.93710,
    check: 'approx', ref: '연세로 북쪽 끝(성산로 교차부). 캠퍼스 대표 좌표 37.5637, 126.9384보다 남쪽'
  },
  {
    id: 'yonsei-ro',
    name: '연세로 (신촌 차 없는 거리)',
    sub: '신촌역 2호선 ~ 연세대학교 정문',
    keywords: ['연세로', '차없는거리', '대중교통전용지구', '신촌'],
    lat: 37.55760, lng: 126.93700,
    check: 'approx', ref: '신촌역(2호선)과 연세대 정문 사이 중간 지점'
  },
  {
    id: 'ewha-main-gate',
    name: '이화여자대학교 정문',
    sub: '이화여대길 · 이대역 방향',
    keywords: ['이화여대', '이대', '이화여자대학교', '정문'],
    lat: 37.55890, lng: 126.94610,
    check: 'approx', ref: '이화여대길 끝, 경의·중앙선 신촌역 동쪽'
  }
];
