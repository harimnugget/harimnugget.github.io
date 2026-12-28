// 휴대폰용 웹 페이지 (2026-12-28 하림 결정): 바탕화면 앱의 화면(app/pet.js)을 그대로 쓰고,
// 앱 본체(main.js·google.js·supabase.js)가 하던 일을 브라우저에서 대신한다. pet.js보다 먼저 불러 window.pet을 만든다.
// - 구글 로그인: 브라우저로 돌아오는 방식(id_token token). 접근 토큰은 1시간짜리라 지나면 조용히 다시 받는다
// - Supabase: 구글 ID 토큰으로 들어가고, Supabase 로그인 유지 토큰(refresh_token)으로 계속 씀
// - 팀즈: 워크플로 주소는 Supabase 서버 기능(teams-post)에만 있다. 페이지에는 넣지 않는다 (누구나 페이지 코드를 볼 수 있어서)
// - 근태 기록: 이 휴대폰 브라우저(localStorage)에. 컴퓨터에서 한 보고는 Supabase에서 채운다(mergeMine)
import { SUPABASE_URL, SUPABASE_KEY, TEAM, TEAM_CALENDAR_ID, ROOM_URL, NOTION_URL, GOOGLE_WEB_CLIENT_ID, WEB_URL } from './config.js';
import { fromGoogle, toGoogle, patchBody, SCOPE, TZ } from '../src/calendar.js';

const fail = (code, message) => Object.assign(new Error(message), { code });
const ok = async fn => { try { return { ok: true, ...(await fn()) }; } catch (e) { return { ok: false, code: e.code || 'ERROR', error: e.code ? e.message : `처리 중 문제가 생겼어요 (${e.message}).` }; } };
const LS = {
  get: k => { try { return JSON.parse(localStorage.getItem('bi5-' + k)); } catch { return null; } },
  set: (k, v) => v == null ? localStorage.removeItem('bi5-' + k) : localStorage.setItem('bi5-' + k, JSON.stringify(v)),
};
const rand = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const jwtBody = t => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; } };

// ── 구글 로그인 ─────────────────────────────────────────────────
// g: { access, until, id, raw(nonce 원본), email }
let g = LS.get('google');
async function goGoogle(silent) {
  if (!GOOGLE_WEB_CLIENT_ID) throw fail('NO_WEB_CLIENT', '휴대폰용 구글 로그인 정보가 아직 페이지에 없어요. 하림님이 Google Cloud에서 웹 클라이언트를 만들어 Claude에게 클라이언트 ID를 알려 주면 돼요.');
  const raw = rand(), state = rand();
  sessionStorage.setItem('bi5-auth', JSON.stringify({ raw, state, silent }));
  const q = new URLSearchParams({ client_id: GOOGLE_WEB_CLIENT_ID, redirect_uri: WEB_URL, response_type: 'token id_token', scope: SCOPE, nonce: await sha256(raw), state, include_granted_scopes: 'true',
    ...(silent && g?.email ? { prompt: 'none', login_hint: g.email } : { prompt: 'select_account' }) });
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + q);
  return new Promise(() => {}); // 페이지가 구글로 넘어간다
}
// 구글에서 돌아왔을 때 주소 뒤(#…)의 토큰 읽기
let authErr = '';
function readReturn() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('state')) return;
  history.replaceState(null, '', location.pathname);
  const st = JSON.parse(sessionStorage.getItem('bi5-auth') || '{}');
  sessionStorage.removeItem('bi5-auth');
  if (h.get('state') !== st.state) { authErr = '로그인 정보가 맞지 않아요. 다시 로그인해 주세요. [BAD_STATE]'; return; }
  if (h.get('error')) {
    // 조용히 다시 받기가 안 되면(구글이 화면을 보여 줘야 할 때) 로그인 화면으로
    if (!st.silent) authErr = h.get('error') === 'access_denied' ? '구글 로그인에서 허용을 누르지 않았어요. 다시 로그인하고 캘린더 접근을 허용해 주세요. [DENIED]' : `구글 로그인에 실패했어요. [AUTH_${h.get('error')}]`;
    g = null; LS.set('google', null); return;
  }
  const id = h.get('id_token'), b = jwtBody(id);
  g = { access: h.get('access_token'), until: Date.now() + (+h.get('expires_in') - 60) * 1000, id, raw: st.raw, email: (b.email || '').toLowerCase() };
  LS.set('google', g);
  sb = null; LS.set('supa', null); // 새 구글 로그인이면 Supabase도 새로
}
const googleFresh = () => g && Date.now() < g.until;

async function gapi(p, opts = {}) {
  if (!g) throw fail('NOT_LOGGED_IN', '구글 로그인이 필요해요.');
  if (!googleFresh()) await goGoogle(true);
  const r = await fetch('https://www.googleapis.com/calendar/v3' + p, { ...opts, headers: { Authorization: 'Bearer ' + g.access, 'Content-Type': 'application/json', ...opts.headers } })
    .catch(() => { throw fail('OFFLINE', '구글에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); });
  if (r.status === 204) return null;
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  if (r.status === 401) { await goGoogle(true); }
  const m = { 403: ['NO_PERMISSION', '팀 캘린더에 일정을 바꿀 권한이 없어요. 하림님에게 "일정 변경" 권한을 받아 주세요.'], 404: ['NO_CALENDAR', '팀 캘린더를 찾지 못했어요. 이 지메일로 팀 캘린더를 공유받았는지 확인해 주세요.'] }[r.status];
  throw fail(m ? m[0] : 'API_' + r.status, m ? m[1] : `구글 캘린더 요청에 실패했어요 (${r.status} ${j.error?.message || ''}).`);
}
const cal = id => '/calendars/' + encodeURIComponent(id);
async function listEvents(id, from, to) {
  const out = []; let pageToken;
  do {
    const q = new URLSearchParams({ timeMin: `${from}T00:00:00+09:00`, timeMax: `${to}T23:59:59+09:00`, singleEvents: 'true', orderBy: 'startTime', timeZone: TZ, maxResults: '250', ...(pageToken ? { pageToken } : {}) });
    const j = await gapi(`${cal(id)}/events?${q}`);
    out.push(...(j.items || []).filter(i => i.status !== 'cancelled' && i.eventType !== 'workingLocation' && !(i.attendees || []).some(a => a.self && a.responseStatus === 'declined')).map(fromGoogle));
    pageToken = j.nextPageToken;
  } while (pageToken);
  return out;
}
// 내 캘린더(primary) 일정은 앱처럼 id 앞에 'p:'
const MINE = 'p:';
const calOf = id => String(id || '').startsWith(MINE) ? ['primary', id.slice(MINE.length)] : [TEAM_CALENDAR_ID, id];
const markMine = e => ({ ...e, id: MINE + e.id, mine: true });

// ── Supabase ───────────────────────────────────────────────────
// sb: { token, until, refresh, email }
let sb = LS.get('supa');
const sreq = (p, opts = {}) => fetch(SUPABASE_URL + p, { ...opts, headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...opts.headers } })
  .catch(() => { throw fail('SB_OFFLINE', '팀원 확인 서버(Supabase)에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); });
async function keepSb(r) {
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = `${j.error_code || ''} ${j.msg || j.message || j.error_description || ''}`;
    if (/audience|client.?id/i.test(m)) throw fail('SB_CLIENT_ID', 'Supabase의 Google 설정에 휴대폰용 클라이언트 ID가 없어요. Supabase Google 설정의 Client IDs에 웹 클라이언트 ID를 쉼표로 이어 넣어 주세요.');
    throw fail('SB_AUTH_' + r.status, `팀원 확인 서버 로그인에 실패했어요 (${m.trim() || r.status}).`);
  }
  sb = { token: j.access_token, until: Date.now() + ((j.expires_in || 3600) - 60) * 1000, refresh: j.refresh_token, email: (j.user?.email || '').toLowerCase() };
  LS.set('supa', sb);
}
async function session() {
  if (sb && Date.now() < sb.until) return sb;
  if (sb?.refresh) {
    const r = await sreq('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: sb.refresh }) });
    if (r.ok) { await keepSb(r); return sb; }
    sb = null; LS.set('supa', null);
  }
  if (!g) throw fail('NOT_LOGGED_IN', '구글 로그인이 필요해요.');
  if (Date.now() > jwtBody(g.id).exp * 1000 - 30000) await goGoogle(true);
  await keepSb(await sreq('/auth/v1/token?grant_type=id_token', { method: 'POST', body: JSON.stringify({ provider: 'google', id_token: g.id, nonce: g.raw }) }));
  return sb;
}
async function rest(p, opts = {}) {
  const s = await session();
  const r = await sreq('/rest/v1' + p, { ...opts, headers: { Authorization: 'Bearer ' + s.token, ...opts.headers } });
  if (r.status === 201 || r.status === 204) return null;
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  if (r.status === 401) { sb = null; LS.set('supa', null); }
  if (j.code === '23502' || j.code === '42501') throw fail('NOT_MEMBER', `팀원 목록에 없는 지메일이에요 (${s.email}). 하림님에게 이 지메일을 팀원 목록에 넣어 달라고 해 주세요.`);
  throw fail('SB_' + (j.code || r.status), `팀원 확인 서버 요청에 실패했어요 (${j.message || r.status}).`);
}
const needMe = () => { if (!TEAM.some(p => p.label === LS.get('me'))) throw fail('NOT_MEMBER', '팀원 확인이 아직 안 됐어요. 캐릭터를 눌러 구글 로그인을 확인해 주세요.'); };

// 팀즈 서버 기능이 Supabase에 있는지 (없으면 지금처럼 복사만)
const FN = SUPABASE_URL + '/functions/v1/teams-post';
let teamsReady = false;
const probe = fetch(FN, { headers: { apikey: SUPABASE_KEY } }).then(r => r.ok && r.json()).then(j => { teamsReady = !!j?.ok; }).catch(() => {});

// ── 화면이 쓰는 기능 (앱의 preload.cjs와 같은 이름) ───────────────
let viewFn = null, opened = false;
const pics = Object.fromEntries(TEAM.map(p => { const u = s => `../assets/team/${p.pic}-${s}.png`; return [p.label, { work: u('work'), walk: u('walk'), sleep: u('sleep'), default: u('work') }]; }));
const noop = () => {};
window.pet = {
  hit: noop, dragStart: noop, dragMove: noop, dragEnd: noop, menu: noop,
  open: async () => ({ side: 'left', vert: 'up', shift: 0 }),
  close: async () => true,
  load: async () => {
    readReturn();
    // 접근 토큰이 지났으면 펼치기 전에 조용히 다시 받는다 (휴대폰은 페이지를 새로 열 때가 많아서)
    if (g && !googleFresh() && !authErr) await goGoogle(true);
    await Promise.race([probe, new Promise(r => setTimeout(r, 2500))]);
    const d = LS.get('data');
    return { data: { records: d?.records || {}, plan: d?.plan || {} }, prefs: { size: 96, opacity: 100 },
      info: { mac: false, shortcuts: true, image: null, me: TEAM.some(p => p.label === LS.get('me')) ? LS.get('me') : '', admin: false, team: pics, teams: teamsReady } };
  },
  save: async d => { try { LS.set('data', { version: 1, records: d.records, plan: d.plan }); return { ok: true }; } catch (e) { return { ok: false, code: e.name || 'SAVE_FAILED' }; } },
  copy: async text => { try { await navigator.clipboard.writeText(String(text)); } catch {} return true; },
  setPrefs: noop,
  pickImage: async () => ({ ok: false, error: '휴대폰에서는 캐릭터 그림을 바꿀 수 없어요. 컴퓨터 앱에서 바꿔 주세요.' }),
  resetImage: async () => true,
  openRoom: () => window.open(ROOM_URL, '_blank'),
  openNotion: () => window.open(NOTION_URL, '_blank'),
  whoami: () => ok(async () => {
    const s = await session();
    const rows = await rest('/members?select=label,admin&email=eq.' + encodeURIComponent(s.email));
    if (!rows?.length) { LS.set('me', null); throw fail('NOT_MEMBER', `팀원 목록에 없는 지메일이에요 (${s.email}). 하림님에게 이 지메일을 팀원 목록에 넣어 달라고 해 주세요.`); }
    if (!TEAM.some(p => p.label === rows[0].label)) throw fail('BAD_LABEL', `팀원 표의 이름(${rows[0].label})이 앱의 팀원 목록과 달라요.`);
    LS.set('me', rows[0].label);
    return { label: rows[0].label, admin: !!rows[0].admin, imageReset: false };
  }),
  report: rows => ok(async () => { await rest('/reports', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(rows) }); return {}; }),
  team: date => ok(async () => { needMe(); return { reports: await rest(`/reports?select=member,kind,mode,place,start_time,end_time,created_at&date=eq.${date}&order=created_at.asc`) }; }),
  mine: from => ok(async () => { needMe(); return { reports: await rest(`/reports?select=date,kind,mode,place,start_time,end_time&member=eq.${encodeURIComponent(LS.get('me'))}&date=gte.${from}&order=created_at.asc`) }; }),
  teamsPost: (kind, text) => ok(async () => {
    needMe();
    const s = await session();
    const r = await fetch(FN, { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + s.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, text }) })
      .catch(() => { throw fail('TEAMS_OFFLINE', '팀즈에 연결하지 못했어요. 문구를 근태 채널에 붙여넣어 주세요.'); });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw fail(j.code || 'TEAMS_' + r.status, `팀즈에 올리지 못했어요. 문구를 근태 채널에 붙여넣어 주세요.`);
    return {};
  }),
  cal: {
    status: async () => {
      // 처음 열면 바로 말풍선을 펼친다 (휴대폰에서는 캐릭터만 보이는 화면이 쓸모없어서)
      // pet.js가 look.css·team.css를 붙인 다음에 mobile.css를 붙여 덮어쓴다
      if (!opened) { opened = true; setTimeout(() => { document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'mobile.css' })); viewFn?.('bubble'); }, 50); }
      return { ok: true, loggedIn: !!g };
    },
    login: () => ok(async () => { authErr = ''; await goGoogle(false); return {}; }),
    logout: () => ok(async () => { g = null; sb = null; LS.set('google', null); LS.set('supa', null); LS.set('me', null); return {}; }),
    list: (from, to) => ok(async () => {
      const [team, mine] = await Promise.allSettled([listEvents(TEAM_CALENDAR_ID, from, to), listEvents('primary', from, to)]);
      if (team.status === 'rejected') throw team.reason;
      return { events: [...team.value, ...(mine.status === 'fulfilled' ? mine.value.map(markMine) : [])] };
    }),
    save: ev => ok(async () => {
      if (ev.id) { const [c, id] = calOf(ev.id); const e = fromGoogle(await gapi(`${cal(c)}/events/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patchBody({ ...ev, id })) })); return { event: c === 'primary' ? markMine(e) : e }; }
      const c = ev.mine ? 'primary' : TEAM_CALENDAR_ID, e = fromGoogle(await gapi(`${cal(c)}/events`, { method: 'POST', body: JSON.stringify(toGoogle(ev)) }));
      return { event: ev.mine ? markMine(e) : e };
    }),
    remove: id => ok(async () => { const [c, x] = calOf(id); await gapi(`${cal(c)}/events/${encodeURIComponent(x)}`, { method: 'DELETE' }); return {}; }),
  },
  onView: f => { viewFn = f; },
  onLayout: noop,
  onBlur: noop,
};

// 휴대폰에서 바둑판 칸을 누르면 아래에 열린 창으로 화면을 내린다
addEventListener('DOMContentLoaded', () => {
  const panel = document.getElementById('panel');
  let was = true;
  new MutationObserver(() => { if (was && !panel.hidden) panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); was = panel.hidden; }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
});
