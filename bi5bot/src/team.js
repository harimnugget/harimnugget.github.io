import { findPeople } from "./people.js";
// 팀원 확인: 그날 각 팀원이 어디 있는지. 앱과 테스트에서 같이 쓴다.
// reports: Supabase 근태 보고 [{ member, kind: in|out|plan|move, mode: home|office|out|off, place, start_time, end_time }] 오래된 것부터
// events: 앱 일정 (연차 일정의 people로 휴가를 안다)
// team: app/config.js의 TEAM (제목 속 이름을 찾을 때)
// 결과 st: home(재택) office(회사) out(외부) off(휴가) done(퇴근) none(출근 전)
// move: 출근한 뒤 팀원 확인 화면에서 내 캐릭터를 끌어 옮긴 지금 위치 (하림 요청 2026-12-28)
// 순서: 그날 출근·퇴근 보고(옮긴 위치 포함, 마지막 것) > 캘린더 연차(여러 날이면 그 기간 모두) > 전날 퇴근 때 적은 계획(출근 전 칸에 '예정') > 출근 전
// 연차 일정의 사람: 체크한 사람. 캘린더에서 직접 적어 체크가 없으면 제목 속 이름("하림 연차", "김지은 휴가")
export const whoOf = (e, team) => e.people?.length ? e.people : team ? findPeople(e.title || '', team).people : [];
export function statusOf(label, reports, events, date, team) {
  const mine = reports.filter(r => r.member === label);
  const last = kinds => mine.filter(r => kinds.includes(r.kind)).at(-1);
  const rep = last(['in', 'out', 'move']);
  if (rep) {
    if (rep.mode === 'off') return { st: 'off' };
    if (rep.kind === 'out') return { st: 'done', time: rep.end_time };
    return { st: rep.mode, place: rep.place, time: rep.start_time };
  }
  if (events.some(e => e.type === '연차' && e.date <= date && date <= (e.endDate || e.date) && whoOf(e, team).includes(label))) return { st: 'off' };
  const plan = last(['plan']);
  // 계획만 있고 아직 출근 보고 전이면 '출근 전' 칸에 "10:00 출근 예정" (하림 요청 2026-12-28. 그 전엔 계획한 칸에 보였음)
  if (plan) return plan.mode === 'off' ? { st: 'off' } : { st: 'none', plan: plan.mode, place: plan.place, time: plan.start_time, planned: true };
  return { st: 'none' };
}

// 화면에 쓰는 그림 상태: 재택·회사는 컴퓨터, 외부는 걷기, 휴가·출근 전·퇴근은 침대 (하림 결정 2026-12-21)
export const picState = st => st === 'out' ? 'walk' : st === 'home' || st === 'office' ? 'work' : 'sleep';

// 팀원 확인에서 내 위치를 옮길 때 남길 줄 (time: 옮긴 시각 'HH:MM')
export const moveRow = (date, mode, place, time) => ({ kind: 'move', date, mode, place: mode === 'out' ? (place || '') : '', start_time: time, end_time: '' });

// 보고 한 번에 Supabase에 남길 줄들
// 출근: 그날 in. 퇴근: 그날 out(출근 정보 포함) + 다음 근무일 계획들
export function reportRows(kind, rec, plans = []) {
  const row = (k, date, x) => ({ kind: k, date, mode: x.mode, place: x.mode === 'out' ? (x.place || '') : '', start_time: x.mode === 'off' ? '' : (x.time || ''), end_time: '' });
  if (kind === 'in') return [row('in', rec.date, rec)];
  return [{ ...row('out', rec.date, rec), end_time: rec.end || '' }, ...plans.map(p => row('plan', p.date, p))];
}

// 다른 컴퓨터에서 한 내 보고를 이 컴퓨터 기록에 채우기 (회사·집·노트북이 같은 기록을 보게)
// rows: Supabase의 내 보고 (오늘 이후 날짜), 오래된 것부터. 이 컴퓨터에 이미 있는 기록은 그대로 두고 빈 것만 채운다
// 바뀐 것이 있으면 true
export function mergeMine(data, rows, today) {
  let changed = false;
  const tr = rows.filter(r => r.date === today && (r.kind === 'in' || r.kind === 'out')).at(-1);
  const cur = data.records[today];
  if (tr && tr.mode !== 'off') {
    const base = { date: today, time: tr.start_time, mode: tr.mode, place: tr.place || '', sent: true };
    if (!cur) { data.records[today] = tr.kind === 'out' ? { ...base, end: tr.end_time, rest: 0, noLunch: false } : base; changed = true; }
    else if (!cur.end && tr.kind === 'out') { data.records[today] = { ...cur, end: tr.end_time, rest: cur.rest || 0, noLunch: !!cur.noLunch, sent: true }; changed = true; }
  }
  const plans = {};
  rows.filter(r => r.kind === 'plan' && r.date >= today).forEach(p => { plans[p.date] = p; });
  for (const [date, p] of Object.entries(plans)) {
    if (data.plan[date]) continue;
    data.plan[date] = { mode: p.mode, time: p.start_time, place: p.place || '' };
    changed = true;
  }
  return changed;
}
