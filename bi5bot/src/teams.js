// 팀즈 근태 채널에 올릴 카드 (팀즈 '워크플로'의 웹후크로 보냄). 앱과 테스트에서 같이 쓴다.
// 글쓴이는 '워크플로'로 보이므로 맨 위에 누가 출근·퇴근했는지 굵게 적는다 (하림 결정 2026-12-21)
export function teamsCard(label, kind, text) {
  // 팀즈 이름 줄과 같은 모양: 실명/팀/회사 (하림 요청 2026-12-28). 시각은 워크플로가 올릴 때 붙임
  const head = `${label}/비즈니스임팩트5팀/대학내일`;
  const lines = String(text).split('\n').map(s => s.trim()).filter(Boolean);
  return {
    type: 'message',
    attachments: [{
      contentType: 'application/vnd.microsoft.card.adaptive',
      content: {
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        type: 'AdaptiveCard',
        version: '1.4',
        body: [
          { type: 'TextBlock', text: head, weight: 'Bolder', wrap: true },
          ...lines.map((t, i) => ({ type: 'TextBlock', text: t, wrap: true, spacing: i ? 'None' : 'Small' })),
        ],
      },
    }],
  };
}
