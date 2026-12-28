// 캐릭터를 눌렀을 때 인사말 (하림 정함 2026-12-28). 말풍선을 열 때마다 그 시간대 문구 중 하나를 무작위로
// {n}은 짧은 이름. 이름을 모르면(로그인 전) '{n}님 ' 부분을 빼고, 이름만 있던 문구는 '안녕하세요!'
export const GREETS = {
  morning: ['{n}님, 방가방가!', '{n}님, 오늘도 화이팅!'],                       // ~ 12시
  day: ['{n}님, 오후도 화이팅!', '우와 {n}님이다!', '저 부르셨어요?'],            // 12시 ~ 18시
  night: ['{n}님, 늦게까지 화이팅!', '저녁은 드셨죠?', '{n}님, 얼른 퇴근하셔요!ㅠㅠ'], // 18시 ~
};
export const band = h => (h < 12 ? 'morning' : h < 18 ? 'day' : 'night');
export function greet(name, hour, rnd = Math.random) {
  const list = GREETS[band(hour)];
  const s = list[Math.floor(rnd() * list.length) % list.length];
  if (name) return s.replace('{n}', name);
  if (!s.includes('{n}')) return s;
  if (s.startsWith('{n}님, ') && !s.endsWith('방가방가!')) return s.slice(6);
  return '안녕하세요!';
}
