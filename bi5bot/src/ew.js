// EW(사내 근무 기록) 계산 (하림 요청 2026-12-28)
// EW 끝 시각 = 퇴근 + 점없근 1시간 − 휴게시간 + 주말 추가 근무. 시작은 출근 시각 그대로
// 예: 9:00 출근, 18:00 퇴근, 점없근, 휴게 2h → 9:00~17:00 / 금요일 16:30 퇴근 + 주말 3.5h → 9:00~20:00
const pad = n => String(n).padStart(2, '0');
const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const fmt = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
export function ewRange({ start, end, rest = 0, noLunch = false, extra = 0 }) {
  if (!/^\d{1,2}:\d{2}$/.test(start || '') || !/^\d{1,2}:\d{2}$/.test(end || '')) return null;
  const m = toMin(end) + (noLunch ? 60 : 0) - Math.round(rest * 60) + Math.round(extra * 60);
  const s = toMin(start);
  if (m <= s) return { start: fmt(s), end: fmt(Math.max(m, 0)), bad: true };
  return { start: fmt(s), end: m >= 1440 ? fmt(m - 1440) : fmt(m), nextDay: m >= 1440 };
}
// 휴게·주말 추가 근무 고르기 목록: 0.5시간 단위
export const halfHours = max => Array.from({ length: max * 2 + 1 }, (_, i) => i / 2);
export const hLabel = v => v ? `${v}h` : '없음';
