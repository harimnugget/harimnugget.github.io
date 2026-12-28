// 한 줄 일정에서 팀원 이름 찾기. "민상, 지은2, 현정 공차 미팅" → 사람 [민상, 지은2, 현정], 나머지 "공차 미팅"
// team: [{ label: '지은1', name: '조지은' }, ...]. label(짧은 이름)이나 성까지 쓴 이름(name)을 찾는다
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TAIL = '(?:님)?(?:이랑|랑|하고|와|과|도)?';

export function findPeople(text, team) {
  const words = team.flatMap(p => [[p.name, p.label], [p.label, p.label]]).sort((a, b) => b[0].length - a[0].length);
  const re = new RegExp(`(${words.map(w => reEsc(w[0])).join('|')})${TAIL}(?![가-힣0-9])`, 'g');
  const people = [];
  const rest = String(text || '').replace(re, (_, w) => {
    const label = words.find(x => x[0] === w)[1];
    if (!people.includes(label)) people.push(label);
    return ' ';
  });
  // 이름을 빼고 남은 쉼표·가운뎃점만 있는 조각은 지운다
  const clean = rest.split(/\s+/).map(t => t.replace(/^[,·/&]+|[,·/&]+$/g, '')).filter(Boolean).join(' ');
  return { people, rest: clean };
}
