// 앱의 일정 모양 <-> 구글 캘린더 일정 모양. 앱과 테스트에서 같이 쓴다.
// 앱 일정: { id, date: 'YYYY-MM-DD', endDate: 끝나는 날(하루짜리면 ''), time: 'HH:MM' 또는 '' (종일), endTime: 끝 시각(기본 1시간이면 ''), type, title, content, people, by, loc }
// - title: 캘린더에 보이는 실제 제목. "[이름] 내용 (위치)". [이름]은 한 명 일정일 때만
//   예전(2026-12-21~)엔 맨 앞에 "(13시)"처럼 시간을 붙였는데 뺌 (하림 요청 2026-12-28: 캘린더가 시간을 따로 보여 줌). 예전 제목은 splitTitle이 그대로 읽음
// - content: 제목에서 시간·이름·위치를 뺀 내용. 기록 화면의 '내용' 칸
// - people(체크한 사람), by(기록한 사람), type: 캘린더 화면에는 안 보이는 칸(extendedProperties.shared)에
import { add } from './attendance.js';

export const TZ = 'Asia/Seoul';
// openid email: 누구인지 확인하는 용도 (Supabase가 이 구글 로그인을 믿고 팀원을 찾는다)
export const SCOPE = 'openid email https://www.googleapis.com/auth/calendar.events';

// 종류는 캘린더에 따로 칸이 없어 제목에서 읽는다 (한 줄 일정 해석과 같은 규칙). 휴가·반차도 연차
export const typeOf = title => ['연차', '회의', '미팅', '촬영'].find(x => title.includes(x)) || (/휴가|반차/.test(title) ? '연차' : '기타');

const TYPES = ['연차', '회의', '미팅', '촬영', '기타'];
export const timeLabel = t => t.endsWith(':00') ? `${+t.slice(0, 2)}시` : t.replace(/^0/, '');

export function makeTitle({ type, people = [], content = '', loc = '' }) {
  const off = type === '연차';
  return [people.length === 1 ? `[${people[0]}]` : '', content.trim(), loc.trim() && !off ? `(${loc.trim()})` : '']
    .filter(Boolean).join(' ');
}

// 제목에서 앞의 (시간), [이름]과 끝의 (위치)를 떼어 내용만
export function splitTitle(title, loc = '') {
  let t = title.trim(), person = '';
  t = t.replace(/^\(\d{1,2}(?:시|:\d{2})\)\s*/, '');
  t = t.replace(/^\[([^\]]+)\]\s*/, (_, n) => { person = n.trim(); return ''; });
  if (loc && t.endsWith(`(${loc})`)) t = t.slice(0, -loc.length - 2).trim();
  return { content: t, person };
}

export function fromGoogle(item) {
  const title = (item.summary || '(제목 없음)').trim();
  const s = item.start || {}, x = item.extendedProperties?.shared || {};
  const allDay = !!s.date;
  const loc = (item.location || '').trim();
  const { content, person } = splitTitle(title, loc);
  const date = allDay ? s.date : (s.dateTime || '').slice(0, 10), time = allDay ? '' : (s.dateTime || '').slice(11, 16);
  let endDate = '', endTime = '';
  const e = item.end || {};
  if (allDay && e.date) { const last = add(e.date, -1); if (last > date) endDate = last; }
  else if (!allDay && e.dateTime) {
    const d = e.dateTime.slice(0, 10), t = e.dateTime.slice(11, 16), def = endOf(date, time);
    if (d + 'T' + t !== def) { if (d !== date) endDate = d; endTime = t; }
  }
  return {
    id: item.id,
    date, endDate, time, endTime,
    type: TYPES.includes(x.type) ? x.type : typeOf(title),
    title, content,
    people: x.people ? x.people.split(',').filter(Boolean) : person ? [person] : [],
    by: x.by || '',
    loc,
  };
}

// 기본 끝: 시작 1시간 뒤 'YYYY-MM-DDTHH:MM'
const pad2 = n => String(n).padStart(2, '0');
function endOf(date, time) { const [h, m] = time.split(':').map(Number); return `${h + 1 >= 24 ? add(date, 1) : date}T${pad2((h + 1) % 24)}:${pad2(m)}`; }

// 시간이 있는 일정은 1시간짜리로, 연차·시간 없는 일정은 종일로 넣는다
export function toGoogle(ev) {
  const body = { summary: ev.content !== undefined ? makeTitle(ev) : ev.title.trim() };
  if (ev.people) body.extendedProperties = { shared: { people: ev.people.join(','), by: ev.by || '', type: ev.type } };
  if (ev.loc && ev.type !== '연차') body.location = ev.loc.trim();
  const last = ev.endDate && ev.endDate > ev.date ? ev.endDate : ev.date;
  if (!ev.time || ev.type === '연차') {
    body.start = { date: ev.date };
    body.end = { date: add(last, 1) };
  } else {
    // 끝 시각이 없으면: 하루짜리는 1시간, 여러 날이면 마지막 날 같은 시각까지
    const end = ev.endTime ? `${last}T${ev.endTime}` : last !== ev.date ? `${last}T${ev.time}` : endOf(ev.date, ev.time);
    body.start = { dateTime: `${ev.date}T${ev.time}:00`, timeZone: TZ };
    body.end = { dateTime: `${end}:00`, timeZone: TZ };
  }
  return body;
}

// 일정 고치기(PATCH)용. PATCH는 안쪽 칸을 합치기 때문에, 종일 일정에 시간을 넣으면 예전 date와 새 dateTime이 함께 남아
// 구글이 "400 Invalid start time"으로 거절했다 (2026-12-24 팀원 겪음). 쓰지 않는 칸과 지운 위치는 null로 비운다
export function patchBody(ev) {
  const b = toGoogle(ev);
  for (const k of ['start', 'end']) {
    if (b[k].date) Object.assign(b[k], { dateTime: null, timeZone: null });
    else b[k].date = null;
  }
  if (!b.location) b.location = null;
  return b;
}

// 로그인 주소 (데스크톱 앱용: 내 컴퓨터의 임시 주소로 돌려받고, PKCE로 가로채기를 막음)
export function authUrl({ clientId, redirectUri, state, challenge }) {
  const q = new URLSearchParams({
    client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope: SCOPE,
    access_type: 'offline', prompt: 'consent', state, code_challenge: challenge, code_challenge_method: 'S256',
  });
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + q;
}
