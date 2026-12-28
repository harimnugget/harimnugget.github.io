// 팀 설정. 비밀이 아닌 값만 둔다. 앱 주인(나)은 구글 로그인한 지메일로 Supabase 팀원 표에서 찾는다
// 하림이 만든 팀 캘린더 (구글 캘린더 → 설정 및 공유 → 캘린더 통합 → 캘린더 ID)
export const TEAM_CALENDAR_ID = '80b1918fe71f8c972fd5befe109edcd7e267d73d6565ee94dc623cb641da4373@group.calendar.google.com';
// 팀원. label은 일정 기록에 쓰는 짧은 이름(지은이 두 명이라 1·2). 순서는 일정 기록 화면의 사람 버튼 순서
// pic은 캐릭터 그림 파일 이름 앞부분 (assets/team/pic-work.png, -walk, -sleep)
export const TEAM = [
  { label: '민상', name: '강민상', pic: 'minsang' },
  { label: '지윤', name: '김지윤', pic: 'jiyoon' },
  { label: '지은2', name: '김지은', pic: 'jieun2' },
  { label: '예지', name: '안예지', pic: 'yeji' },
  { label: '하림', name: '장하림', pic: 'harim' },
  { label: '주영', name: '조주영', pic: 'jooyoung' },
  { label: '지은1', name: '조지은', pic: 'jieun1' },
  { label: '현정', name: '최현정', pic: 'hyunjoung' },
  { label: '유진', name: '김유진', pic: 'youjin' },
  { label: '소이', name: '강소이', pic: 'soy' },
];
// 회의실 예약 페이지 (위치에 'n층'이 있는 일정 10분 전 알림의 버튼)
// EW(사내 근무 기록) 등록 페이지. 금요일 오후 4시 알림의 버튼이 연다 (하림 요청 2026-12-28)
export const EW_URL = 'https://ew.unives.kr/Home';
export const ROOM_URL = 'https://npm.unives.kr/Reservation/MeetingRoomUniv';
// 팀 공유 노션 (말풍선 톱니바퀴 옆 노션 아이콘, 하림 요청 2026-12-28)
export const NOTION_URL = 'https://app.notion.com/p/authorrr/5-421610335dde80d693a5dffabd2aa976';
// 휴대폰용 웹 페이지 (2026-12-28 하림 결정). 웹 페이지 주소와 구글 '웹 애플리케이션' 클라이언트 ID (비밀 아님)
// Google Cloud의 웹 클라이언트에 승인된 리디렉션 URI로 WEB_URL을, 자바스크립트 원본으로 https://harimnugget.github.io를 넣는다
export const WEB_URL = 'https://harimnugget.github.io/bi5bot/app/';
export const GOOGLE_WEB_CLIENT_ID = '673719368870-slklfiiapbf43k39hc60te8i43udcjo5.apps.googleusercontent.com';
// Supabase: 근태 보고를 모아 팀원 확인에 보여 준다. 공개용(publishable) 키라 앱에 넣어도 된다.
// 누가 무엇을 쓰고 읽을지는 Supabase의 행 단위 보안(supabase/schema.sql)이 막는다
export const SUPABASE_URL = 'https://jltpmjhgvlkligdbtlfp.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_GngAO9AZUylW-LvsyQ4gZQ_nSmRHmc3';
