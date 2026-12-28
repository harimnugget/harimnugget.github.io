// 캐릭터 화면. 화면과 문구는 prototype/index.html 이 기준이다.
// 클릭: 캐릭터 위 말풍선(인사·오늘 일정·바둑판 메뉴) 열고 닫기. 바둑판에서 고른 화면은 캐릭터 왼쪽 창(패널)에 / 끌기: 위치 이동 / 우클릭: 메뉴 (캐릭터 설정은 메뉴에서)
import { greet } from '../src/greet.js';
import { key, toD, md, add, weekOf, monthOf, round30, nextWork, startMsg, endMsg, parse } from '../src/attendance.js';
import { SIZES, OPACITIES, charHeight } from './layout.js';
import { TEAM } from './config.js';
import { findPeople } from '../src/people.js';
import { makeTitle } from '../src/calendar.js';
import { roomAlerts, cardDeadline } from '../src/alerts.js';
import { statusOf, picState, reportRows, mergeMine, whoOf, moveRow } from '../src/team.js';
import { ask } from '../src/rules.js';
import { ewRange, halfHours, hLabel } from '../src/ew.js';

const pet = window.pet;
const $ = q => document.querySelector(q);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const IC = { gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z', in: 'M12 3v2M5.6 5.6l1.4 1.4M3 12h2M19 12h2M17 7l1.4-1.4M7 16a5 5 0 0110 0M3 19h18', out: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z', set: 'M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.8l6-.8z', plus: 'M12 5v14M5 12h14', back: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6L6 18', go: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6', add: 'M4 10h16M8 3v4M16 3v4M6 5h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2zM12 12.5v5M9.5 15h5', list: 'M4 10h16M8 3v4M16 3v4M6 5h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2zM8 14h4', rules: 'M5 4.5A1.5 1.5 0 016.5 3H19v15H6.5A1.5 1.5 0 005 19.5zM5 19.5A1.5 1.5 0 006.5 21H19M9 7.5h6M9 11h4', team: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2.2.8 3.5 2.8 3.5 5.5' };
IC.notion = 'M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM9 16V8l6 8V8';
const TONE = { 연차: 'yellow', 회의: 'blue', 미팅: 'green', 촬영: 'purple', 기타: 'gray' };
const ic = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const pad = n => String(n).padStart(2, '0');
const T = () => new Date(), today = () => key(T());

const SIZE_LABEL = { 72: '아주 작게', 96: '작게', 120: '보통', 168: '크게' };

let view = 'closed', draft = {}, saidNote = '';
// 앱 주인. 구글 로그인한 지메일로 Supabase 팀원 표에서 찾는다 (인사, 체크된 사람에게만 가는 알림, 근태 보고)
// isAdmin: Supabase 팀원 표의 admin(하림). 팀원 확인 화면은 팀원 모두가 봄 (하림 2026-12-22). skipLogin: 이번에는 로그인 없이 출퇴근 보고만
let meLabel = '', isAdmin = false, whoErr = '', skipLogin = false;
// 팀원 확인. 내 캐릭터 옮기기: 외부 칸에 놓으면 장소를 묻고(askOut, place), 실패하면 moveErr
let teamSt = { reports: null, error: '' };
// 받침에 따라 '으로'/'로' (받침 없거나 ㄹ이면 '로')
const ro = w => { const c = (w || '').trim().slice(-1).charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 && c % 28 && c % 28 !== 8 ? '으로' : '로'; };
// 인사말: 말풍선을 열 때마다 시간대 문구 중 하나를 무작위로 (src/greet.js)
let greetPick = Math.random();
const hi = () => saidNote || greet(meLabel ? meLabel.replace(/\d+$/, '') : '', new Date().getHours(), () => greetPick);
let data = { records: {}, plan: {} }, prefs = { size: 120, opacity: 100 }, info = {};
const rec = () => data.records[today()] || null;

// ── 구글 캘린더 일정 (원본은 캘린더. 여기엔 화면에 보여 줄 만큼만 들고 있다) ──
let events = [], evOpen = false, cal = 'month', calDay = today(), editing = null, delAsk = null, afterLogin = 'bubble';
const calSt = { loggedIn: false, loading: 0, error: '' };
// 그날 일정: 여러 날 일정은 기간 안의 모든 날에. 종일 먼저, 그다음 시각 순
// 보기 설정 (하림 요청 2026-12-28): 오늘 일정에 보일 캘린더, 일정 보기를 열 때의 캘린더·월간/주간. '설정' 화면에서 고르고 이 컴퓨터(브라우저)에 기억
const VS = { today: ['bi5-today', 'team'], list: ['bi5-calsrc', 'team'], cal: ['bi5-calview', 'month'] };
const vs = Object.fromEntries(Object.entries(VS).map(([k, [n, d]]) => [k, localStorage.getItem(n) || d]));
const setVs = (k, v) => { vs[k] = v; localStorage.setItem(VS[k][0], v); };
const bySrc = (src, list) => list.filter(e => src === 'both' || (src === 'mine') === !!e.mine);
// 일정 보기의 '오늘' 옆 칸은 이번에 보는 동안만 바꿈. 다음에 열면 설정값으로
let calSrc = vs.list;
const vevs = k => bySrc(calSrc, evs(k));
const tevs = () => bySrc(vs.today, evs(today()));
const evs = k => events.filter(e => e.date <= k && k <= (e.endDate || e.date)).sort((a, b) => (a.date < k ? '' : a.time).localeCompare(b.date < k ? '' : b.time));
// 시각 표시: '15:00', '15:00~17:00', 여러 날이면 '12/12(토) 15:00 ~ 12/13(일) 11:00'
const when = e => e.endDate ? `${md(e.date)}${e.time ? ' ' + e.time : ''} ~ ${md(e.endDate)}${e.endTime ? ' ' + e.endTime : ''}` : e.time ? e.time + (e.endTime ? '~' + e.endTime : '') : '종일';
const errText = r => r.error.includes(r.code) ? r.error : `${r.error} [${r.code}]`;
const listDays = () => cal === 'week' ? weekOf(calDay) : monthOf(calDay);
function calFail(r) {
  if (r.code === 'NOT_LOGGED_IN' || r.code === 'LOGIN_EXPIRED') calSt.loggedIn = false;
  calSt.error = errText(r);
}
async function loadRange(from, to) {
  if (!calSt.loggedIn) return;
  calSt.loading++; renderKeep();
  const r = await pet.cal.list(from, to);
  calSt.loading--;
  if (r.ok) { const ids = new Set(r.events.map(e => e.id)); events = events.filter(e => !ids.has(e.id) && (e.date > to || (e.endDate || e.date) < from)).concat(r.events); calSt.error = ''; if (from <= today() && today() <= to) alertList = evs(today()); }
  else calFail(r);
  renderKeep();
}
const loadToday = () => loadRange(today(), today());
const loadList = () => { const d = listDays(); return loadRange(d[0], d[d.length - 1]); };

const chips = (name, opts, val) => `<div class="chips" role="group">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${esc(v)}" aria-pressed="${String(v) === String(val)}">${esc(l)}</button>`).join('')}</div>`;
// 출퇴근 보고: 한 화면에서 [출근][퇴근] 토글 (하림 결정 2026-12-23)
const workHead = () => `<div class="head sm"><h1>출퇴근 보고</h1><div class="seg" role="group" aria-label="출근 퇴근">${[['in', '출근'], ['out', '퇴근']].map(([v, l]) => `<button data-go="${v}" aria-pressed="${view === v}">${l}</button>`).join('')}</div><button class="x" data-go="closed" aria-label="닫기">${ic('x')}</button></div>`;
const head = t => `<div class="head"><h1>${t}</h1><button class="x" data-go="closed" aria-label="닫기">${ic('x')}</button></div>`;
const modes = [['home', '재택'], ['office', '출근'], ['out', '직출']];
const timeF = (l, k, v) => `<div class="f"><label for="${k}">${l}</label><input class="in" type="time" id="${k}" data-in="${k}" value="${v}"></div>`;
const placeF = (k, v) => `<div class="f"><label for="${k}">어디로 가나요?</label><input class="in" id="${k}" data-in="${k}" value="${esc(v || '')}" placeholder="정관장 촬영장"></div>`;

const V = {
  login() {
    const first = !skipLogin;
    return head('구글 로그인') + `<p>누구인지 확인하고 팀 캘린더를 쓰려면 구글 로그인이 필요해요. <b>팀 캘린더를 공유받은 지메일</b>로 로그인해 주세요.</p><p class="note">"확인되지 않은 앱" 화면이 나오면 [고급] → [비5봇(으)로 이동]을 누르고, 캘린더 접근을 허용해 주세요. 처음 한 번만 하면 돼요.</p><p class="end"><button class="go" data-do="login">구글로 로그인</button></p><p class="note" id="err" role="alert"></p>`
      + (first ? '<p class="end"><button class="go weak" data-do="skip">로그인 없이 출퇴근 보고만 하기</button></p><p class="note">로그인 전에 한 보고는 팀원 확인에 올라가지 않아요.</p>' : '');
  },
  rules() {
    const r = draft.res, EX = ['회식비 얼마야?', '야근 식대', '연차 쓸 때', '촬영장 택시'];
    const res = !r ? '' : r.answer ? `<div class="ans"><p>${esc(r.answer)}</p><small>근거: 팀 헌법 ${esc(r.src)}</small></div>`
      : r.clauses ? `<div class="ans"><p>딱 맞는 답은 없지만, 관련 있어 보이는 조항이에요.</p>${r.clauses.map(c => `<blockquote><b>${esc(c.src)}</b> ${esc(c.text)}</blockquote>`).join('')}</div>`
      : '<div class="ans"><p>팀 헌법에서 찾지 못했어요. 다른 말로 물어보거나, 팀 회의나 팀즈방에서 물어봐 주세요.</p></div>';
    const top = `<div class="head sm"><h1>팀 규칙</h1><div class="seg" role="group" aria-label="팀 규칙 EW 계산">${[['ask', '규칙'], ['ew', 'EW 계산']].map(([v, l]) => `<button data-rt="${v}" aria-pressed="${draft.tab === v}">${l}</button>`).join('')}</div><button class="x" data-go="closed" aria-label="닫기">${ic('x')}</button></div>`;
    if (draft.tab === 'ew') return top + `<div class="two">${timeF('출근', 'es', draft.es).replace('data-in="es"', 'data-ew="es"')}${timeF('퇴근', 'ee', draft.ee).replace('data-in="ee"', 'data-ew="ee"')}</div><div class="two"><div class="f"><label for="er">휴게시간</label>${hourPick('er', 'data-ew="er"', 12, draft.er)}</div><div class="f"><label for="ex">주말 추가 근무</label>${hourPick('ex', 'data-ew="ex"', 16, draft.ex)}</div></div><div class="f"><span class="lab">점심시간 없이 근무했나요?</span>${chips('ewNL', [['', '아니요'], ['1', '점없근']], draft.ewNL)}</div><div id="ewOut">${ewOut()}</div><p class="note">${draft.fromRec ? '오늘 출퇴근 보고 값으로 채워 두었어요. ' : ''}주말에 더 일한 시간을 금요일 근무로 올릴 때는 '주말 추가 근무'를 골라 주세요.</p>`;
    return top + `<div class="f ask"><label for="ask">무엇이 궁금하세요?</label><div class="q"><input class="in" id="ask" value="${esc(draft.q || '')}" placeholder="ex. 회식비 얼마까지 쓸 수 있어?"><button class="go" data-do="ask">물어보기</button></div><div class="chips">${EX.map(x => `<button type="button" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>${res}<p class="note">비즈니스 임팩트 5팀 헌법에서 찾아 답해요.</p>`;
  },
  team() {
    const S = teamSt, h = head('팀원 확인');
    if (S.error) return h + `<p class="note" id="err" role="alert">${esc(S.error)}</p>`;
    if (!S.reports) return h + '<p class="none">팀원 위치를 불러오는 중이에요</p>';
    const list = TEAM.map(p => ({ p, ...statusOf(p.label, S.reports, events.filter(e => !e.mine), today(), TEAM) }));
    const t = x => (x.time || '').replace(/^0/, '');
    const sub = x => x.st === 'off' ? '휴가' : x.st === 'none' ? (x.planned && x.time ? t(x) + ' 출근 예정' : '출근 전') : x.st === 'done' ? t(x) + ' 퇴근' : x.st === 'out' ? (x.place || '외부') + (x.planned ? ' 예정' : '') : t(x) + (x.planned ? ' 예정' : '부터');
    // 출근 보고를 한 뒤(퇴근 전)에는 내 캐릭터를 끌어 재택·회사·외부 칸에 놓아 지금 위치를 바꿀 수 있다 (하림 요청 2026-12-28)
    const mine = list.find(x => x.p.label === meLabel), canMove = !!mine && ['home', 'office', 'out'].includes(mine.st) && !mine.planned;
    const card = x => { const pic = info.team?.[x.p.label]?.[picState(x.st)], me = canMove && x === mine; return `<div class="tm${me ? ' mine' : ''}"${me ? ' draggable="true" data-me title="끌어서 다른 칸에 놓으면 지금 위치가 바뀌어요"' : ''}>${pic ? `<img src="${esc(pic)}" alt="" draggable="false">` : '<i class="star"></i>'}<b>${esc(x.p.label)}</b><small>${esc(sub(x))}</small></div>`; };
    const ask = S.askOut ? `<div class="mv"><input class="in" id="mvPlace" placeholder="어디로 가나요?" value="${esc(S.place || '')}"><button class="go" data-do="mvOut">옮기기</button><button data-do="mvCancel">취소</button></div>` : '';
    const grp = (sts, l, tone, drop) => { const m = list.filter(x => sts.includes(x.st)); return `<section class="grp t-${tone}"${canMove && drop ? ` data-drop="${drop}"` : ''}><h2>${l} ${m.length}명</h2>${drop === 'out' ? ask : ''}${m.length ? `<div class="tms">${m.map(card).join('')}</div>` : ''}</section>`; };
    const note = canMove ? '내 캐릭터를 끌어 재택·회사·외부 칸에 놓으면 지금 위치가 바뀌어요' : '출퇴근 보고 시 자동으로 위치가 지정됩니다';
    return h + `<div class="grps">${grp(['home'], '재택', 'carrot', 'home')}${grp(['office'], '회사', 'blue', 'office')}${grp(['out'], '외부', 'green', 'out')}${grp(['off'], '휴가', 'yellow')}${grp(['none', 'done'], '출근 전 · 퇴근', 'gray')}</div>${S.moveErr ? `<p class="note" id="err" role="alert">${esc(S.moveErr)}</p>` : ''}<p class="note">${note}</p>`;
  },
  add() {
    const d = draft;
    return head(editing ? '일정 수정' : '일정 기록') + `<div class="f"><label for="line">한 줄로 적어주세요</label><input class="in" id="line" value="${esc(d.line || '')}" placeholder="ex. 내일 오후 3시 정관장 미팅 하림, 지은2, 7층 스테디룸"><p class="note">자동으로 인식해 아래 내용을 채워줘요!</p></div>${editing ? '' : `<div class="f"><span class="lab">어디에 기록할까요?</span>${chips('cal', [['team', '팀 캘린더'], ['mine', '내 캘린더']], d.cal)}${d.cal === 'mine' ? '<p class="note">나만 보기용</p>' : ''}</div>`}<details class="extra" id="kp"${d.kpOpen ? ' open' : ''}><summary><span>카테고리·사람</span><small id="kpSum">${kpSum()}</small></summary><div class="f"><span class="lab">카테고리</span>${chips('type', ['연차', '회의', '미팅', '촬영', '기타'].map(x => [x, x]), d.type)}</div><div class="f"><span class="lab">사람</span>${people(d.people)}</div></details><div class="f"><label for="title">내용</label><input class="in" id="title" data-in="title" value="${esc(d.title)}"><p class="note" id="prev">${prev()}</p></div>${d.type === '연차' ? '' : `<div class="f"><label for="loc">위치 (선택)</label><input class="in" id="loc" data-in="loc" value="${esc(d.loc || '')}" placeholder="ex. 7층 스테디룸"><div id="rpick">${roomPick()}</div></div>`}<div class="two"><div class="f"><label for="date">날짜</label><input class="in" type="date" id="date" data-in="date" value="${d.date}"></div><div class="f"><label for="endDate">끝 날짜 (선택)</label><input class="in" type="date" id="endDate" data-in="endDate" value="${d.endDate || ''}"></div></div>${d.type === '연차' ? '<div class="f"><span class="lab">시간</span>종일</div>' : `<div class="two">${timeF('시간 (비우면 종일)', 'time', d.time)}${timeF('끝 시간 (선택)', 'endTime', d.endTime || '')}</div>`}<button class="go" data-do="saveEv">${editing ? '수정 저장' : '일정 저장'}</button><p class="note" id="err" role="alert"></p>`;
  },
  list() {
    const c = toD(calDay), wk = weekOf(calDay), mo = monthOf(calDay), mon = calDay.slice(0, 7), days = cal === 'week' ? wk : mo.filter(k => k.startsWith(mon)), any = days.some(k => vevs(k).length);
    const row = e => `<div class="ev"><span class="t-${TONE[e.type]}">${e.type}</span><div>${esc(e.title)}<small>${e.mine ? '내 캘린더 · ' : ''}${when(e)}${e.loc && !e.title.includes(`(${e.loc})`) ? ', ' + esc(e.loc) : ''}</small></div><button data-ed="${esc(e.id)}">수정</button>${delAsk === e.id ? `<button class="danger" data-rm="${esc(e.id)}">정말 삭제</button>` : `<button data-ask="${esc(e.id)}">삭제</button>`}</div>`;
    const day = k => `<section class="wd${k === today() ? ' now' : ''}"><div class="wh"><h2>${md(k)}${k === today() ? ' <b class="t-carrot">오늘</b>' : ''}</h2><button data-go="add" data-on="${k}" aria-label="${md(k)} 일정 기록">${ic('plus')}</button></div>${vevs(k).map(row).join('')}</section>`;
    const cell = k => { const e = vevs(k); return `<button class="cell${k.startsWith(mon) ? '' : ' dim'}${k === today() ? ' now' : ''}" data-pick="${k}" aria-pressed="${k === calDay}" aria-label="${md(k)}${k === today() ? ' 오늘' : ''} 일정 ${e.length}건"><b>${+k.slice(8)}</b>${e.slice(0, 2).map(x => `<span class="t-${TONE[x.type]}"><u>${esc(x.title)}</u></span>`).join('')}${e.length > 2 ? `<em>+${e.length - 2}</em>` : ''}</button>`; };
    const state = calSt.error ? `<p class="note" id="err" role="alert">${esc(calSt.error)}</p>` : calSt.loading ? '<p class="none">일정을 불러오는 중이에요</p>' : any ? '' : '<p class="none">아직 등록된 일정이 없어요</p>';
    return `<div class="head sm"><h1>일정 보기</h1><div class="seg" role="group" aria-label="보기 단위">${[['month', '월간'], ['week', '주간']].map(([v, l]) => `<button data-cal="${v}" aria-pressed="${cal === v}">${l}</button>`).join('')}</div><button class="x" data-go="closed" aria-label="닫기">${ic('x')}</button></div><div class="nav"><button data-mv="-1" aria-label="이전">${ic('back')}</button><h2>${cal === 'week' ? md(wk[0]) + ' ~ ' + md(wk[6]) : c.getFullYear() + '년 ' + (c.getMonth() + 1) + '월'}</h2><button data-mv="1" aria-label="다음">${ic('go')}</button><select class="src" id="src" aria-label="보기 설정">${[['team', '팀'], ['mine', '개인'], ['both', '같이']].map(([v, l]) => `<option value="${v}"${v === calSrc ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="tod" data-mv="0">오늘</button></div>` + state + (cal === 'week' ? wk.map(day).join('') : `<div class="mon">${[...'월화수목금토일'].map(x => `<i>${x}</i>`).join('')}${mo.map(cell).join('')}</div>${day(calDay)}`) + `<p class="end"><button class="go" data-go="add"${cal === 'month' ? ` data-on="${calDay}"` : ''}>${any ? '일정 추가' : '일정 기록하기'}</button></p>`;
  },
  in() {
    const a = round30(T()), b = round30(T(), true), o = [...new Set([a, b])];
    return workHead() + `<div class="f"><span class="lab">몇 시로 기록할까요?</span>${chips('time', o.map(x => [x, x + (x === b ? ' 제안' : '')]), draft.time)}</div>${timeF('직접 조정', 'time', draft.time)}<div class="f"><span class="lab">오늘은 어디서 일하나요?</span>${chips('mode', modes, draft.mode)}</div>${draft.mode === 'out' ? placeF('place', draft.place) : ''}${msgBox()}`;
  },
  out() {
    const r = rec();
    return workHead() + (r ? '' : `<div class="f"><span class="lab">오늘 출근 기록이 없어요. 어디서 일했나요?</span>${chips('mode', modes, draft.mode)}</div>${timeF('출근 시각', 'start', draft.start)}`) + timeF('퇴근 시각', 'time', draft.time)
      + `<details class="extra" id="extra"${draft.extraOpen || draft.rest || draft.noLunch ? ' open' : ''}><summary><span>휴게시간·점없근</span><small id="exSum">${extraSum()}</small></summary><div class="f"><label for="rest">휴게시간</label>${hourPick('rest', 'data-in="rest"', 12, draft.rest)}</div><div class="f"><span class="lab">점심시간 없이 근무했나요?</span>${chips('noLunch', [['', '아니요'], ['1', '점없근']], draft.noLunch)}</div></details>`
      + draft.next.map((n, i) => `<div class="day"><div class="f"><label for="nd${i}">${i ? '그다음' : '다음'} 근무일 ${md(n.date)}</label><input class="in" type="date" id="nd${i}" data-n="${i}" data-k="date" value="${n.date}"></div><div class="f">${chips('n' + i, [...modes, ['off', '연차']], n.mode)}</div>${n.mode === 'off' ? '' : `<div class="f"><label for="nt${i}">시작 시각</label><input class="in" id="nt${i}" type="time" data-n="${i}" data-k="time" value="${n.time}"></div>`}${n.mode === 'out' ? `<div class="f"><label for="np${i}">어디로 가나요?</label><input class="in" id="np${i}" data-n="${i}" data-k="place" value="${esc(n.place || '')}" placeholder="코웨이 본사"></div>` : ''}</div>`).join('')
      + msgBox();
  },
  set() {
    const k = info.mac ? '⌘⌥⇧' : 'Ctrl+Alt+Shift+';
    const SRC = [['team', '팀 캘린더'], ['mine', '개인 캘린더'], ['both', '같이 보기']];
    const box = (id, name, sum, body) => `<details class="extra" id="${id}"${draft[id] ? ' open' : ''}><summary><span>${name}</span><small>${sum}</small></summary>${body}</details>`;
    const sl = v => SRC.find(x => x[0] === v)[1];
    return head('설정') + (calSt.loggedIn ? box('sv', '보기 설정', '', `<div class="f"><span class="lab">오늘 일정에 보일 일정</span>${chips('vsToday', SRC, vs.today)}</div><div class="f"><span class="lab">일정 보기를 열 때</span>${chips('vsList', SRC, vs.list)}${chips('vsCal', [['month', '월간'], ['week', '주간']], vs.cal)}</div>`) : '') + box('sc', '캐릭터 설정', '', `<div class="f"><span class="lab">캐릭터 크기</span>${chips('size', SIZES.map(v => [v, SIZE_LABEL[v]]), prefs.size)}</div><div class="f"><span class="lab">진하기</span>${chips('opacity', OPACITIES.map(o => [o, o + '%']), prefs.opacity)}</div>`
      + `<div class="f pic"><span class="lab">캐릭터 그림</span><div class="btns"><button data-do="pick">이미지 고르기</button>${info.image ? `<button data-do="unpick">${myPic() ? '내 캐릭터로' : '기본 그림으로'}</button>` : ''}</div><p class="note">배경이 투명한 PNG나 GIF가 가장 자연스러워요. 움직이는 GIF도 돼요. 10MB 이하.</p><p class="note" id="err" role="alert"></p></div>`)
      + `<div class="f"><span class="lab">구글 로그인</span>${calSt.loggedIn ? `<div class="btns"><button data-do="logout">로그아웃</button></div><p class="note">${meLabel ? esc(meLabel) + '(으)로 ' : ''}로그인돼 있어요. 다른 지메일로 바꾸려면 로그아웃한 뒤 다시 로그인해 주세요.</p>` : '<div class="btns"><button data-go="login">로그인하기</button></div>'}</div>`
      + (info.shortcuts ? `<p class="note">단축키: 숨기기 <kbd>${k}↓</kbd> · 보이기 <kbd>${k}↑</kbd></p>` : `<p class="note">단축키를 쓸 수 없어요: 다른 앱이 이미 ${k}↓ 또는 ${k}↑를 사용 중이에요. 숨기기와 보이기는 메뉴에서 할 수 있어요.</p>`);
  },
};

// 일정 기록: 사람 버튼과 캘린더 제목 미리 보기
const people = sel => `<div class="chips" role="group" aria-label="사람">${TEAM.map(p => `<button type="button" data-person="${esc(p.label)}" aria-pressed="${sel.includes(p.label)}">${esc(p.label)}</button>`).join('')}</div>`;
const evOf = d => ({ time: d.type === '연차' ? '' : d.time, type: d.type, people: d.type === '연차' && !d.people.length && meLabel ? [meLabel] : d.people, content: d.title.trim() || (d.type === '연차' ? '연차' : ''), loc: d.type === '연차' ? '' : (d.loc || '') });
const prev = () => { const t = makeTitle(evOf(draft)); return t ? '캘린더 제목: ' + esc(t) : ''; };
const kpSum = () => esc([draft.type, draft.people?.join(', ')].filter(Boolean).join(' · '));
const showPrev = () => { const el = $('#prev'); if (el) el.innerHTML = prev(); if ($('#kpSum')) $('#kpSum').innerHTML = kpSum(); document.querySelectorAll('[data-person]').forEach(b => b.setAttribute('aria-pressed', draft.people.includes(b.dataset.person))); };
// 한 줄에서 찾은 사람 + 손으로 켠 사람 - 손으로 끈 사람
const mergePeople = found => { draft.people = TEAM.map(p => p.label).filter(l => (found.includes(l) || draft.on.includes(l)) && !draft.off.includes(l)); };
// 휴게시간은 누르면 목록이 열리는 칸 하나 (없음 ~ 12h, 0.5 단위). 퇴근 보고에서는 '휴게시간·점없근' 접기 안에 (하림 요청 2026-12-28)
const hourPick = (id, attr, max, val) => `<select class="in" id="${id}" ${attr}>${halfHours(max).map(v => `<option value="${v}"${v === +val ? ' selected' : ''}>${hLabel(v)}</option>`).join('')}</select>`;
const extraSum = () => [draft.rest ? draft.rest + 'h 휴게' : '', draft.noLunch ? '점없근' : ''].filter(Boolean).join(' · ');
// EW 계산 (팀 규칙 칸 안, 하림 요청 2026-12-28)
const ewOut = () => {
  const r = ewRange({ start: draft.es, end: draft.ee, rest: +draft.er, noLunch: !!draft.ewNL, extra: +draft.ex });
  if (!r) return '<p class="note">출근·퇴근 시각을 넣어 주세요.</p>';
  if (r.bad) return '<p class="note" role="alert">끝 시각이 출근보다 앞이에요. 휴게시간이나 퇴근 시각을 확인해 주세요.</p>';
  const how = [draft.ee, draft.ewNL ? '+ 점없근 1h' : '', +draft.er ? `− 휴게 ${+draft.er}h` : '', +draft.ex ? `+ 주말 ${+draft.ex}h` : ''].filter(Boolean).join(' ');
  return `<div class="ew"><small>EW에 적을 근무 시간</small><b>${r.start} ~ ${r.nextDay ? '다음 날 ' : ''}${r.end}</b>${how !== draft.ee ? `<small>${esc(how)} = ${r.end}</small>` : ''}</div>`;
};
const msg = () => {
  const r = rec();
  return view === 'in' ? startMsg({ ...draft, date: today() })
    : endMsg({ ...draft, date: today(), mode: r ? r.mode : draft.mode, start: r ? r.time : draft.start });
};
// 한 줄에 '링크'·'닷'·'커넥트'만 적어 방이 겹칠 때 고르는 버튼 (하림 결정 2026-12-22)
const roomPick = () => draft.rooms && !draft.locM ? `<p class="note">${draft.rooms.map(r => r.replace(/^\d+층 /, '')).join(', ')} 중 어느 방인가요?</p><div class="btns">${draft.rooms.map(r => `<button data-rpick="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : '';
// 팀즈 워크플로 주소가 앱에 있고 내가 누구인지 알면 팀즈에 바로 올린다. 아니면 지금처럼 복사만
const toTeams = () => !!info.teams && !!meLabel;
const msgBox = () => `<div class="f"><label for="msg">${toTeams() ? '팀즈 근태 채널에 올릴 문구' : '팀즈에 붙여넣을 문구'}</label><textarea class="in" id="msg" rows="${view === 'in' ? 2 : draft.next.length + 3}">${esc(msg())}</textarea></div><button class="go" data-do="copy">${toTeams() ? '팀즈에 올리고 기록하기' : '복사하고 기록하기'}</button><p class="note" id="err" role="alert"></p>`;
const planNext = () => {
  const n = draft.next, i = n.findIndex(x => x.mode !== 'off');
  if (i >= 0) n.length = i + 1;
  else n.push({ date: nextWork(n[n.length - 1].date), mode: 'office', time: '09:00' });
};

const myPic = () => meLabel && info.team?.[meLabel]?.default || null;
function applyPrefs() {
  const me = $('#me');
  me.style.width = prefs.size + 'px';
  me.style.height = charHeight(prefs.size) + 'px';
  // 고른 그림 > 내 팀원 캐릭터 > 로딩 그림 (로그인 전이나 누구인지 모를 때. 별은 헷갈려서 뺌, 하림 요청 2026-12-28)
  const pic = info.image || myPic();
  me.style.backgroundImage = pic ? `url("${pic}")` : '';
  me.classList.toggle('wait', !pic);
  // 설정한 진하기는 닫혀 있을 때만. 열면 100%, 설정 창에서는 미리 보기로
  me.style.opacity = view === 'closed' || view === 'set' ? prefs.opacity / 100 : 1;
}

function render() {
  const p = $('#panel'), open = view !== 'closed';
  p.hidden = !open || view === 'alert' || view === 'bubble';
  if (open && V[view]) { p.innerHTML = V[view](); p.dataset.view = view; }
  $('#say').hidden = !open;
  applyPrefs();
  $('#say').innerHTML = view === 'alert' ? alertBox() : render.sayOnly();
  $('#say').classList.toggle('only-alert', view === 'alert');
}
// 말풍선 아래쪽: 지금 근무 상태 한 줄과 바둑판 메뉴 (하림 결정 2026-12-23)
// 출퇴근은 한 칸('work'), 캐릭터 설정은 말풍선 오른쪽 위 톱니바퀴 (하림 결정 2026-12-23)
const TILES = [['work', 'carrot', '출퇴근'], ['add', 'carrot', '일정 기록'], ['list', 'blue', '일정 보기'], ['team', 'green', '팀원 확인'], ['rules', 'purple', '팀 규칙']];
// 출퇴근 칸을 누르면: 아직 출근 전이면 출근, 출근했으면 퇴근
const workView = () => rec() ? 'out' : 'in';
const tileOf = v => v === 'in' || v === 'out' ? 'work' : v;
function menuBox() {
  const r = rec(), d = T();
  const st = !r ? '아직 출근 전이에요' : r.end ? r.end + ' 퇴근 기록했어요' : r.time + '부터 ' + { home: '재택근무', office: '사무실 근무', out: '외부 근무' }[(r.now || r).mode] + ' 중';
  const sub = { list: calSt.loggedIn && tevs().length ? '오늘 ' + tevs().length + '건' : '' };
  const tiles = TILES.filter(([k]) => k !== 'team' || meLabel).map(([k, c, l]) => `<button class="tile" data-tile="${k}" aria-pressed="${tileOf(view) === k}"><i class="t-${c}">${ic(k === 'work' ? (rec() && !rec().end ? 'out' : 'in') : k)}</i>${l}${sub[k] ? `<small>${sub[k]}</small>` : ''}</button>`).join('');
  return `<p class="now">${md(today())} ${pad(d.getHours())}:${pad(d.getMinutes())} <b>${st}</b></p><div class="tiles">${tiles}</div>${whoErr ? `<p class="note" role="alert">${esc(whoErr)}</p>` : ''}`;
}
// 말풍선 아래 오늘 일정
function today_() {
  if (!calSt.loggedIn) return '<p class="note">구글 캘린더를 연결하면 오늘 일정이 보여요</p><button class="tog login" data-go="login">구글 캘린더 연결하기</button>';
  const e = tevs();
  if (calSt.error) return `<p class="note">${esc(calSt.error)}</p>`;
  if (calSt.loading && !e.length) return '<p class="note">오늘 일정을 불러오는 중이에요</p>';
  // 연차는 한 줄로 묶어 맨 아래에 이름만 (하림 요청 2026-12-28: 연차가 많으면 목록이 너무 길어짐)
  const offs = e.filter(x => x.type === '연차' && !x.mine), rest = e.filter(x => !offs.includes(x));
  const offNames = [...new Set(offs.flatMap(x => { const w = whoOf(x, TEAM); return w.length ? w : [x.title]; }))];
  const label = [rest.length ? `오늘 일정 ${rest.length}건` : '', offNames.length ? `연차 ${offNames.length}명` : ''].filter(Boolean).join(' · ');
  const items = rest.map(x => `<li class="t-${TONE[x.type]}"><b>${when(x)} ${x.type}${x.mine ? ' · 내 캘린더' : ''}</b>${esc(x.title)}${x.loc && !x.title.includes(`(${x.loc})`) ? `<small>${esc(x.loc)}</small>` : ''}</li>`).join('')
    + (offNames.length ? `<li class="t-yellow off"><b>연차</b>${esc(offNames.join(', '))}</li>` : '');
  return e.length ? `<button class="tog" id="tog" aria-expanded="${evOpen}" aria-controls="evl">${label}${ic('down')}</button><ul class="evs" id="evl"${evOpen ? '' : ' hidden'}>${items}</ul>` : '<p class="note">오늘은 일정이 없어요!</p>';
}
// 스크롤 위치와 입력 중인 칸을 지키며 다시 그리기 (일정을 불러온 뒤 등)
function renderKeep() {
  if (view === 'closed') return;
  // 입력 중인 화면은 패널을 다시 그리지 않고 말풍선만
  if (view === 'add' || view === 'in' || view === 'out' || view === 'login' || view === 'rules' || (view === 'team' && teamSt.askOut)) { $('#say').innerHTML = render.sayOnly(); return; }
  const y = $('#panel').scrollTop; render(); $('#panel').scrollTop = y;
}
render.sayOnly = () => alertBox() + `<button class="gear notion" data-notion aria-label="팀 노션 열기" title="팀 노션">${ic('notion')}</button><button class="gear" data-tile="set" aria-pressed="${view === 'set'}" aria-label="설정" title="설정">${ic('gear')}</button><p class="hi">${esc(hi())}</p>` + today_() + menuBox();

// ── 회의실 알림: 위치에 'n층'이 있는 일정, 시작 10분 전 ~ 시작 15분 뒤 ──
// 체크된 사람(없으면 기록한 사람)에게만. 오늘 일정은 5분마다 새로 읽고, 30초마다 확인
let alertList = [], alertEv = null;
// EW 알림: 금요일 오후 4시부터 하루 한 번 (하림 요청 2026-12-28). 회의실·법인카드 알림과 겹치면 그 위에 따로 뜬다
let ewAlert = false;
const ewBox = () => ewAlert ? `<div class="room ewpop"><p><b>이번주 EW 등록 다 하셨나요?</b></p><button class="tog" data-ew>EW 등록하러 가기${ic('go')}</button></div>` : '';
const seenAlerts = new Set();
const alertBox = () => ewBox() + (alertEv?.card ? `<div class="room"><p><b>오늘은 ${alertEv.card}차 법인카드 지결 마감일이에요.</b></p><p class="note">법인카드 지결을 꼭 마무리해주세요!</p></div>` : alertEv ? `<div class="room"><p><b>회의실을 등록해주세요!</b></p><p class="note">${esc(alertEv.title)}</p><button class="tog" data-room>회의실 예약하러 가기${ic('go')}</button></div>` : '');
async function refreshAlerts() {
  if (!calSt.loggedIn || !meLabel) return;
  const r = await pet.cal.list(today(), today());
  if (r.ok) alertList = r.events;
}
function dropAlert() {
  alertEv = null;
  showAlerts();
}
function dropEw() {
  ewAlert = false;
  showAlerts();
}
// 알림이 바뀌면 다시 그림. 남은 알림이 없으면 알림 말풍선을 닫음
function showAlerts() {
  if (view === 'alert' && !ewAlert && !alertEv) go('closed');
  else if (view === 'alert') $('#say').innerHTML = alertBox(); else if (view !== 'closed') $('#say').innerHTML = render.sayOnly();
}
function checkAlerts() {
  const now = T(), ewKey = 'ew-shown-' + today();
  if (!ewAlert && now.getDay() === 5 && now.getHours() >= 16 && !localStorage.getItem(ewKey)) {
    localStorage.setItem(ewKey, '1'); ewAlert = true;
    if (view === 'closed') go('alert'); else showAlerts();
  }
  checkRoom();
}
function checkRoom() {
  const due = roomAlerts(alertList, meLabel, T());
  if (alertEv && (alertEv.card ? alertEv.date !== today() : !due.some(e => e.id === alertEv.id))) dropAlert();
  if (alertEv && !alertEv.card) return;
  const e = due.find(x => !seenAlerts.has(x.id + x.date + x.time));
  // 회의실 알림이 먼저. 법인카드 알림은 그날 한 번 (껐다 켜도 다시 안 뜸), 캐릭터를 누를 때까지 둔다
  const n = cardDeadline(T()), cardKey = 'card-shown-' + today();
  if (e) { seenAlerts.add(e.id + e.date + e.time); alertEv = e; }
  else if (!alertEv && n && !localStorage.getItem(cardKey)) { localStorage.setItem(cardKey, '1'); alertEv = { card: n, date: today() }; }
  else return;
  if (view === 'closed') go('alert'); else showAlerts();
}

// 창 크기를 바꾸는 동안은 화면을 잠깐 감춘다.
// 윈도우는 창 위치와 크기가 따로 바뀌어, 그 사이 캐릭터가 엉뚱한 곳에 잠깐 보였음 (0.2.0)
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
// 맥은 위치와 크기를 한 번에 바꿔서 감추지 않는다 (감추면 누를 때마다 깜빡임)
async function resizing(fn) {
  if (info.mac) { await fn(); return; }
  document.body.style.opacity = '0';
  await frame(); await frame();
  try { await fn(); } finally {
    await frame(); await frame();
    document.body.style.opacity = '';
  }
}

async function go(v) {
  saidNote = '';
  if (view === 'closed' && v !== 'closed') greetPick = Math.random();
  if (v === 'closed') {
    if (view === 'closed') return;
    if (view === 'alert') { alertEv = null; ewAlert = false; }
    changedAt = performance.now();
    await resizing(async () => {
      view = 'closed'; render();
      document.body.removeAttribute('data-open'); document.body.removeAttribute('data-side'); document.body.removeAttribute('data-vert');
      await pet.close();
    });
    return;
  }
  // 처음 캐릭터를 누르면 구글 로그인부터. '로그인 없이 출퇴근 보고만'을 누르면 이번에는 넘어간다
  if (v !== 'alert' && v !== 'login' && !calSt.loggedIn && !skipLogin) { afterLogin = v; v = 'login'; }
  // 예전 '메뉴' 화면은 이제 말풍선의 바둑판 (2026-12-23)
  if (v === 'menu') v = 'bubble';
  if (v === 'team' && !meLabel) v = 'bubble';
  if (v === 'rules' && view !== 'rules') { const r = rec(); draft = { q: '', res: null, tab: 'ask', es: r?.time || '09:00', ee: r?.end || '18:00', er: r?.rest || 0, ewNL: r?.noLunch ? '1' : '', ex: 0, fromRec: !!r?.end }; }
  if (v === 'team') { teamSt = { reports: null, error: '' }; loadTeam(); }
  if (view === 'alert') { alertEv = null; ewAlert = false; }
  const opening = view === 'closed' || view === 'alert';
  if (v === 'in') { const pl = data.plan[today()] || {}; draft = { mode: pl.mode && pl.mode !== 'off' ? pl.mode : 'office', place: pl.place || '', time: round30(T(), true) }; }
  if (v === 'out') draft = { time: round30(T()), start: '09:00', mode: 'office', rest: 0, noLunch: '', next: [{ date: nextWork(today()), mode: 'office', time: '09:00' }] };
  if ((v === 'add' || v === 'list') && !calSt.loggedIn) { afterLogin = v; v = 'login'; }
  if (v !== 'add') editing = null;
  else if (!editing) draft = { line: '', title: '', loc: '', date: today(), endDate: '', time: '', endTime: '', type: '기타', people: [], on: [], off: [], cal: 'team' };
  if (v === 'list' && view !== 'list') { calDay = today(); delAsk = null; calSrc = vs.list; cal = vs.cal; }
  if (opening) {
    changedAt = performance.now();
    await resizing(async () => {
      const l = await pet.open(v === 'alert');
      document.body.dataset.open = ''; setLayout(l);
      view = v; render();
    });
  } else { view = v; render(); }
  $('#panel').scrollTop = 0;
  if (v === 'add') $('#line')?.focus();
  if (v === 'rules' && draft.tab !== 'ew') $('#ask')?.focus();
  if (opening && v !== 'alert') loadToday();
  // 누구인지는 10분에 한 번만 다시 확인 (팀원 표가 바뀌었을 때를 위해)
  if (opening && v !== 'alert' && calSt.loggedIn && performance.now() - identifiedAt > 10 * 60 * 1000) identify();
  if (v === 'list') loadList();
}

// 누구인지: 구글 로그인 → Supabase 팀원 표. 인터넷이 없으면 지난번 이름을 그대로 쓴다
const RESET = ['NOT_MEMBER', 'NEED_RELOGIN', 'NOT_LOGGED_IN', 'LOGIN_EXPIRED'];
let identifiedAt = -Infinity;
async function identify() {
  if (!calSt.loggedIn) return;
  identifiedAt = performance.now();
  const r = await pet.whoami();
  if (r.ok) { meLabel = r.label; isAdmin = r.admin; whoErr = ''; if (r.imageReset) info.image = null; await pullMine(); syncToday(); }
  else {
    if (RESET.includes(r.code)) { meLabel = ''; isAdmin = false; }
    if (r.code !== 'NOT_MEMBER' && RESET.includes(r.code)) { calSt.loggedIn = false; whoErr = ''; }
    else whoErr = errText(r);
  }
  applyPrefs(); renderKeep();
}
// 다른 컴퓨터에서 한 오늘 보고와 다음 근무 계획을 가져오기 (이 컴퓨터에 없는 것만 채움)
async function pullMine() {
  const r = await pet.mine(today());
  if (r.ok && mergeMine(data, r.reports, today())) await pet.save(data);
}
// 아직 팀원 확인에 안 올라간 오늘 기록 올리기 (로그인 전에 했거나 올리다 실패한 보고)
let syncing = false;
async function syncToday() {
  const r = rec();
  if (!r || r.sent || syncing || !meLabel) return;
  syncing = true;
  const plans = r.end ? Object.entries(data.plan).filter(([d]) => d > today()).map(([date, p]) => ({ date, ...p })) : [];
  const up = await pet.report(r.end ? reportRows('out', r, plans) : reportRows('in', r));
  syncing = false;
  if (!up.ok) { whoErr = `오늘 근태 기록을 팀원 확인에 올리지 못했어요. ${errText(up)}`; renderKeep(); return; }
  r.sent = true; await pet.save(data);
  if (view === 'team') loadTeam();
}
async function loadTeam() {
  const r = await pet.team(today());
  teamSt = r.ok ? { reports: r.reports, error: '' } : { reports: null, error: errText(r) };
  if (view === 'team') renderKeep();
}

// 팀원 확인에서 내 위치 옮기기. 팀즈에는 올리지 않고 팀원 확인에만 (내 컴퓨터 기록의 출근 정보는 그대로, 지금 위치만 now에)
async function moveTo(mode, place = '') {
  if (mode === 'out' && !place.trim()) { teamSt.askOut = true; teamSt.moveErr = ''; render(); $('#mvPlace')?.focus(); return; }
  const d = T(), row = moveRow(today(), mode, place.trim(), `${pad(d.getHours())}:${pad(d.getMinutes())}`);
  const up = await pet.report([row]);
  if (!up.ok) {
    teamSt.moveErr = up.code === 'SB_23514' ? `위치를 바꾸지 못했어요. Supabase 표가 아직 '위치 옮김'을 모르는 상태예요. 하림님이 supabase/schema.sql을 SQL Editor에서 다시 실행하면 돼요. [${up.code}]` : `위치를 바꾸지 못했어요. ${errText(up)}`;
    render(); return;
  }
  Object.assign(teamSt, { askOut: false, place: '', moveErr: '' });
  const r = rec(); if (r) { r.now = { mode, place: row.place }; await pet.save(data); }
  saidNote = { home: '재택전환 했어요', office: '사무실 출근 했어요', out: row.place + ro(row.place) + ' 바꿨어요' }[mode];
  await loadTeam(); render();
}

async function doLogin() {
  const b = $('[data-do="login"]');
  if (b) { b.disabled = true; b.textContent = '브라우저에서 로그인해 주세요…'; }
  const r = await pet.cal.login();
  if (!r.ok) {
    if (b) { b.disabled = false; b.textContent = '구글로 로그인'; }
    if ($('#err')) $('#err').textContent = errText(r);
    return;
  }
  calSt.loggedIn = true; calSt.error = '';
  await identify();
  const next = afterLogin; afterLogin = 'bubble';
  await go(view === 'closed' ? 'closed' : next);
  saidNote = meLabel ? '로그인했어요!' : '구글 캘린더를 연결했어요!'; renderKeep();
  loadToday(); refreshAlerts();
}

async function saveEv() {
  const err = $('#err');
  const x = evOf(draft);
  if (!x.content || !draft.date) { err.textContent = '내용과 날짜를 적어주세요.'; return; }
  const endDate = draft.endDate && draft.endDate !== draft.date ? draft.endDate : '', endTime = x.time ? draft.endTime || '' : '';
  if (endDate && endDate < draft.date) { err.textContent = '끝 날짜가 시작 날짜보다 앞이에요. 끝 날짜를 고쳐 주세요.'; return; }
  if (endTime && !endDate && endTime <= x.time) { err.textContent = '끝 시간이 시작 시간보다 앞이에요. 끝 시간을 고쳐 주세요.'; return; }
  const ev = { id: editing || undefined, mine: !editing && draft.cal === 'mine', date: draft.date, endDate, endTime, ...x, loc: x.loc.trim(), by: editing ? (draft.by || meLabel) : meLabel };
  const b = $('[data-do="saveEv"]'); b.disabled = true; b.textContent = '저장 중…';
  const r = await pet.cal.save(ev);
  if (!r.ok) { calFail(r); b.disabled = false; b.textContent = editing ? '수정 저장' : '일정 저장'; err.textContent = errText(r); return; }
  events = events.filter(x => x.id !== r.event.id).concat(r.event);
  editing = null;
  await go('list');
  calDay = ev.date; saidNote = '저장했어요!\n' + (endDate ? md(ev.date) + ' ~ ' + md(endDate) : md(ev.date)) + ' ' + r.event.title;
  if (ev.date <= today() && today() <= (endDate || ev.date)) alertList = evs(today());
  render(); loadList();
}

async function delEv(id) {
  const r = await pet.cal.remove(id);
  delAsk = null;
  if (!r.ok) { calFail(r); renderKeep(); return; }
  events = events.filter(x => x.id !== id);
  saidNote = '삭제했어요'; renderKeep();
}

async function copy() {
  const err = $('#err');
  if (view === 'in' && draft.mode === 'out' && !draft.place.trim() || view === 'out' && draft.next.some(n => n.mode === 'out' && !(n.place || '').trim())) {
    err.textContent = '직출 장소를 적어주세요.'; return;
  }
  const text = $('#msg').value;
  if (!text.trim()) { err.textContent = '문구가 비어 있어요. 내용을 적어 주세요.'; return; }
  const btn = $('[data-do="copy"]');
  if (btn.disabled) return;
  btn.disabled = true;
  const kind = view;
  // 복사와 기록(과 팀즈 올리기)은 한 버튼에서. 팀즈에 못 올렸을 때 바로 붙여넣을 수 있게 복사도 해 둔다
  await pet.copy(text);
  const before = JSON.stringify(data);
  if (view === 'in') data.records[today()] = { date: today(), time: draft.time, mode: draft.mode, place: draft.mode === 'out' ? draft.place.trim() : '' };
  else {
    const r = rec() || { date: today(), time: draft.start, mode: draft.mode, place: '' };
    data.records[today()] = { ...r, end: draft.time, rest: draft.rest, noLunch: !!draft.noLunch, sent: false };
    draft.next.forEach(n => { data.plan[n.date] = { mode: n.mode, time: n.time, place: n.place || '' }; });
  }
  const res = await pet.save(data);
  if (!res.ok) {
    data = JSON.parse(before);
    err.textContent = `문구는 복사했지만 기록은 저장하지 못했어요 (${res.code}). 다시 눌러 주세요. 계속되면 이 코드를 알려주세요.`;
    btn.disabled = false;
    return;
  }
  let teamsNote = '복사했어요!\n팀즈 근태방에 붙여넣어 주세요';
  if (toTeams()) {
    btn.textContent = '팀즈에 올리는 중…';
    const t = await pet.teamsPost(kind, text);
    teamsNote = t.ok ? '출퇴근 보고 완료!' : `팀즈에 올리지 못했어요 (${t.code}).\n문구를 복사해 뒀으니 근태 채널에 붙여넣어 주세요`;
  }
  // 팀원 확인에 올리기 (로그인하고 팀원 표에 있을 때만). 실패해도 복사와 내 컴퓨터 기록은 그대로
  const rows = view === 'in' ? reportRows('in', data.records[today()]) : reportRows('out', data.records[today()], draft.next.map(n => ({ date: n.date, mode: n.mode, time: n.time, place: n.place || '' })));
  // 복사하고 팀즈로 넘어가느라 이미 닫혔으면 다시 열지 않는다
  if (view !== 'closed') { await go('bubble'); saidNote = teamsNote; render(); }
  if (!calSt.loggedIn || !meLabel) return;
  const up = await pet.report(rows);
  if (up.ok) { const r = rec(); if (r) { r.sent = true; pet.save(data); } }
  if (!up.ok && view !== 'closed') { saidNote = `${teamsNote}\n팀원 확인에는 못 올렸어요 (${up.code}). 다음 보고 때 다시 올라가요.`; renderKeep(); }
}

// 캐릭터 그림 바꾸기. 내 컴퓨터에서만 바뀐다 (팀 공유는 나중 단계)
async function pickImage() {
  const r = await pet.pickImage();
  if (r.canceled) return;
  if (!r.ok) { $('#err').textContent = r.error; return; }
  // 열리지 않는 파일이면 되돌린다
  const ok = await new Promise(res => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = r.image; });
  if (!ok) { await pet.resetImage(); $('#err').textContent = `이미지를 열 수 없어요 (${r.name}). PNG·JPG·GIF·WEBP 파일을 골라 주세요.`; return; }
  info.image = r.image; applyPrefs(); render();
}

// ── 패널 안 버튼과 입력 ─────────────────────────────────────────
$('#panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const D = b.dataset;
  if (D.do === 'ask' || D.q) {
    if (D.q) draft.q = D.q; else draft.q = $('#ask').value;
    draft.res = ask(draft.q); render(); $('#ask')?.focus();
  }
  else if (D.rt) { draft.tab = D.rt; render(); if (D.rt === 'ask') $('#ask')?.focus(); }
  else if (D.do === 'skip') { skipLogin = true; const next = afterLogin === 'add' || afterLogin === 'list' ? 'bubble' : afterLogin; afterLogin = 'bubble'; go(next || 'bubble'); }
  else if (D.person) {
    const l = D.person, on = !draft.people.includes(l);
    draft.on = draft.on.filter(x => x !== l); draft.off = draft.off.filter(x => x !== l);
    (on ? draft.on : draft.off).push(l);
    draft.people = on ? TEAM.map(p => p.label).filter(x => x === l || draft.people.includes(x)) : draft.people.filter(x => x !== l);
    showPrev();
  }
  // 패널의 X는 메뉴만 닫고 인사 말풍선은 둔다. 처음 로그인 화면에서는 전부 닫는다
  else if (D.go === 'closed') go(!calSt.loggedIn && !skipLogin ? 'closed' : 'bubble');
  else if (D.go) {
    go(D.go).then(() => { if (D.on && view === 'add') { draft.base = draft.date = D.on; render(); $('#line').focus(); } });
  }
  else if (D.cal || D.mv || D.pick) {
    if (D.cal) cal = D.cal;
    if (D.pick) calDay = D.pick;
    if (D.mv === '0') calDay = today();
    else if (D.mv) { const n = +D.mv; if (cal === 'week') calDay = add(calDay, 7 * n); else { const x = toD(calDay); calDay = key(new Date(x.getFullYear(), x.getMonth() + n, 1)); } }
    delAsk = null;
    renderKeep();
    const q = D.cal ? `[data-cal="${D.cal}"]` : D.mv ? `[data-mv="${D.mv}"]` : `[data-pick="${D.pick}"]`;
    $('#panel').querySelector(q)?.focus({ preventScroll: true });
    if (!D.pick) loadList();
  }
  else if (D.do === 'login') doLogin();
  else if (D.do === 'logout') pet.cal.logout().then(() => { calSt.loggedIn = false; events = []; meLabel = ''; isAdmin = false; whoErr = ''; skipLogin = true; applyPrefs(); render(); });
  else if (D.do === 'saveEv') saveEv();
  else if (D.ed) { const e = events.find(x => x.id === D.ed); if (e) { editing = e.id; draft = { ...e, title: e.content ?? e.title, people: [...(e.people || [])], on: [...(e.people || [])], off: [], line: '', locM: !!e.loc }; go('add'); } }
  else if (D.ask) { delAsk = D.ask; renderKeep(); }
  else if (D.rm) delEv(D.rm);
  else if (D.do === 'copy') copy();
  else if (D.do === 'mvOut') moveTo('out', $('#mvPlace').value);
  else if (D.do === 'mvCancel') { teamSt.askOut = false; teamSt.place = ''; render(); }
  else if (D.rpick) { draft.loc = D.rpick; draft.locM = true; if ($('#loc')) $('#loc').value = draft.loc; $('#rpick').innerHTML = ''; showPrev(); }
  else if (D.do === 'pick') pickImage();
  else if (D.do === 'unpick') pet.resetImage().then(() => { info.image = null; applyPrefs(); render(); });
  else if (D.set) {
    const k = D.set, v = D.v;
    if (view === 'set' && k.startsWith('vs')) { setVs({ vsToday: 'today', vsList: 'list', vsCal: 'cal' }[k], v); }
    else if (view === 'set') { prefs[k] = +v; applyPrefs(); pet.setPrefs(prefs); }
    else if (/^n\d/.test(k)) { draft.next[+k.slice(1)].mode = v; planNext(); }
    else { draft[k] = v; if (k === 'type' && v === '연차' && !draft.title) draft.title = '연차'; }
    const y = $('#panel').scrollTop; render(); $('#panel').scrollTop = y;
    $('#panel').querySelector(`[data-set="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true });
  }
});
$('#panel').addEventListener('toggle', e => { if (e.target.id === 'extra') draft.extraOpen = e.target.open; if (e.target.id === 'kp') draft.kpOpen = e.target.open; if (e.target.id === 'sv' || e.target.id === 'sc') draft[e.target.id] = e.target.open; }, true);
// 팀원 확인: 내 캐릭터 끌어다 놓기
$('#panel').addEventListener('dragstart', e => { if (!e.target.closest?.('[data-me]')) return; e.dataTransfer.setData('text/plain', 'me'); e.dataTransfer.effectAllowed = 'move'; document.body.classList.add('moving'); });
$('#panel').addEventListener('dragend', () => { document.body.classList.remove('moving'); document.querySelectorAll('.grp.over').forEach(g => g.classList.remove('over')); });
$('#panel').addEventListener('dragover', e => { const g = e.target.closest?.('[data-drop]'); if (!g) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; document.querySelectorAll('.grp.over').forEach(x => x !== g && x.classList.remove('over')); g.classList.add('over'); });
$('#panel').addEventListener('drop', e => {
  const g = e.target.closest?.('[data-drop]'); if (!g) return;
  e.preventDefault(); g.classList.remove('over');
  const to = g.dataset.drop, from = $('[data-me]')?.closest('[data-drop]')?.dataset.drop;
  if (to !== from || to === 'out') moveTo(to);
});
$('#panel').addEventListener('input', e => {
  const t = e.target, D = t.dataset;
  if (t.id === 'msg') return;
  if (t.id === 'ask') { draft.q = t.value; return; }
  if (t.id === 'mvPlace') { teamSt.place = t.value; return; }
  if (t.id === 'src') { calSrc = t.value; renderKeep(); return; }
  if (D.ew) { if (!t.value && (D.ew === 'es' || D.ew === 'ee')) return; draft[D.ew] = t.value; $('#ewOut').innerHTML = ewOut(); return; }
  if (t.id === 'line') {
    const f = findPeople(t.value, TEAM), r = parse(f.rest, today());
    if (draft.base && r.date === today() && !/오늘/.test(t.value)) r.date = draft.base;
    if (!r.loc && draft.locM) r.loc = draft.loc;
    Object.assign(draft, { rooms: null }, r, { line: t.value }); mergePeople(f.people);
    $('#title').value = draft.title; $('#date').value = draft.date; $('#endDate').value = draft.endDate; showPrev();
    if ((draft.type === '연차') === !!$('#loc')) { const at = t.selectionStart; render(); $('#line').focus(); $('#line').setSelectionRange(at, at); return; }
    if ($('#time')) { $('#time').value = draft.time; $('#endTime').value = draft.endTime; }
    if ($('#loc')) $('#loc').value = draft.loc || '';
    if ($('#rpick')) $('#rpick').innerHTML = roomPick();
    document.querySelectorAll('[data-set=type]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === draft.type));
    return;
  }
  if (view === 'add') { if (D.in) { draft[D.in] = t.value; if (D.in === 'loc') { draft.locM = !!t.value; if ($('#rpick')) $('#rpick').innerHTML = roomPick(); } showPrev(); } return; }
  if (D.n !== undefined) { if (!t.value && D.k !== 'place') return; draft.next[+D.n][D.k] = t.value; }
  else if (D.in === 'rest') {
    const v = Math.round(parseFloat(t.value) * 2) / 2;
    if (!(v >= 0 && v <= 12)) return;
    draft.rest = v;
    if ($('#exSum')) $('#exSum').textContent = extraSum();
  }
  else if (D.in) {
    if (!t.value && D.in !== 'place') return;
    draft[D.in] = t.value;
    if (D.in === 'time') $('#panel').querySelectorAll('[data-set="time"]').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === t.value));
  }
  if (D.k === 'date') { const y = $('#panel').scrollTop; render(); $('#panel').scrollTop = y; $('#' + t.id)?.focus(); return; }
  if ($('#msg')) $('#msg').value = msg();
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && view !== 'closed') go('closed');
  if (e.key === 'Enter' && e.target.id === 'mvPlace' && !e.isComposing) moveTo('out', e.target.value);
  if (e.key === 'Enter' && e.target.id === 'ask' && !e.isComposing) { draft.q = e.target.value; draft.res = ask(draft.q); render(); $('#ask')?.focus(); }
});

// ── 마우스가 캐릭터·말풍선·패널 위에 있을 때만 클릭을 받고, 나머지는 바탕화면으로 통과 ──
let over = null;
addEventListener('mousemove', e => {
  const now = !!e.target.closest?.('#me, #say:not([hidden]), #panel:not([hidden])');
  if (now !== over) { over = now; pet.hit(now); }
});
addEventListener('mouseleave', () => { over = false; pet.hit(false); });

// ── 캐릭터: 6px 넘게 움직이면 끌기, 아니면 클릭 ──────────────────
const me = $('#me');
let down = null, dragging = false;
me.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  down = { x: e.screenX, y: e.screenY }; dragging = false;
  me.setPointerCapture(e.pointerId);
  pet.dragStart();
});
me.addEventListener('pointermove', e => {
  if (!down) return;
  if (!dragging && Math.hypot(e.screenX - down.x, e.screenY - down.y) < 6) return;
  dragging = true;
  pet.dragMove();
});
const end = () => { if (!down) return; down = null; pet.dragEnd(); };
me.addEventListener('pointerup', end);
me.addEventListener('pointercancel', end);
// 열고 닫은 직후 0.4초 안에 들어온 한 번 클릭은 무시한다.
// 창 크기가 바뀔 때 윈도우가 클릭을 한 번 더 보내 열고 닫기가 반복되는 것을 막기 위해
let changedAt = 0;
me.addEventListener('click', e => {
  if (dragging) { dragging = false; return; }
  if (performance.now() - changedAt < 400) return;
  go(view === 'closed' ? 'bubble' : 'closed');
});
addEventListener('contextmenu', e => { e.preventDefault(); pet.menu(); });

$('#say').addEventListener('click', e => {
  const t = e.target.closest('[data-tile]');
  // 바둑판 칸: 그 화면을 왼쪽 창에. 이미 열린 칸을 다시 누르면 창만 닫는다
  if (t) { const k = t.dataset.tile; go(tileOf(view) === k ? 'bubble' : k === 'work' ? workView() : k); }
  else if (e.target.closest('#tog')) { evOpen = !evOpen; $('#tog').setAttribute('aria-expanded', evOpen); $('#evl').hidden = !evOpen; }
  else if (e.target.closest('[data-go="login"]')) go('login');
  else if (e.target.closest('[data-room]')) { pet.openRoom(); dropAlert(); }
  else if (e.target.closest('[data-ew]')) { pet.openEw(); dropEw(); }
  else if (e.target.closest('[data-notion]')) pet.openNotion();
});

// ── 앱 메뉴에서 오는 신호 ───────────────────────────────────────
pet.onView(v => go(v));
// 캐릭터 창 밖을 누르면 닫기. 알림 말풍선은 그대로(누를 때까지 둠), 일정 기록에 적은 내용이 있으면 잃지 않게 그대로
pet.onBlur(() => {
  if (view === 'closed' || view === 'alert') return;
  if (view === 'add' && ($('#line')?.value.trim() || $('#title')?.value.trim())) return;
  go('closed');
});
function setLayout(l) { if (l) { document.body.dataset.side = l.side; document.body.dataset.vert = l.vert; document.body.style.setProperty('--shift', (l.shift || 0) + 'px'); } }
pet.onLayout(l => { if (view !== 'closed') setLayout(l); });

// ── 시작 ──────────────────────────────────────────────────────
({ data, prefs, info } = await pet.load());
meLabel = info.me || ''; isAdmin = !!info.admin;
calSt.loggedIn = !!(await pet.cal.status()).loggedIn;
// 팀원 확인 화면 모양 (index.html은 건드리지 않고 따로)
for (const f of ['team.css', 'look.css']) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: f }));
identify();
applyPrefs();
render();
refreshAlerts().then(checkAlerts);
setInterval(checkAlerts, 30 * 1000);
setInterval(() => refreshAlerts().then(checkAlerts), 5 * 60 * 1000);
