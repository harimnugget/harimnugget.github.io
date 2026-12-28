// 회의실 알림: 위치에 'n층'이 있으면 회사 회의실에서 하는 일정. 시작 10분 전부터 시작 15분 뒤까지 말풍선
// 받는 사람: 체크된 사람. 아무도 체크 안 했으면 기록한 사람
export const FLOOR = /\d+\s*층/;
const MIN = 60000;

export function roomAlerts(events, me, now) {
  if (!me) return [];
  return events.filter(e => {
    if (!e.time || !FLOOR.test(e.loc || '')) return false;
    const start = new Date(`${e.date}T${e.time}:00`).getTime(), t = now.getTime();
    if (t < start - 10 * MIN || t >= start + 15 * MIN) return false;
    return e.people?.length ? e.people.includes(me) : e.by === me;
  });
}

// 법인카드 지결 마감: 5일 1차, 20일 2차. 그날 오전 9시부터 (하림 요청, 2026-12-21). 아니면 0
export const cardDeadline = now => now.getHours() < 9 ? 0 : ({ 5: 1, 20: 2 })[now.getDate()] || 0;
