// 창 크기와 위치 계산. 캐릭터가 화면에서 제자리에 있도록 창을 키우고 줄인다.
// 기준점(anchor): 캐릭터의 가로 가운데(cx)와 아래쪽 끝(by), 화면 좌표
export const SIZES = [72, 96, 120, 168];
export const OPACITIES = [100, 80, 50, 30];
export const DEFAULT_PREFS = { size: 120, opacity: 100 };
const IN = 8, PANEL = 300, COL = 260, GAP = 12, HMAX = 720;

export const charHeight = size => Math.round(size * 154 / 168);

// 닫혀 있을 때: 캐릭터만 들어가는 작은 창
export function closedBounds({ cx, by }, size) {
  const width = size + 24, height = charHeight(size) + 24;
  return { x: Math.round(cx - width / 2), y: Math.round(by + IN - height), width, height };
}

// 열렸을 때 (2026-12-23 하림 결정): 말풍선(인사·오늘 일정·바둑판 메뉴)은 캐릭터 위에, 바둑판에서 고른 화면(패널)은 그 왼쪽에.
// 창은 [패널 300][말풍선·캐릭터 260] 두 칸. 화면 왼쪽에 자리가 없으면 패널을 오른쪽에(side: 'right')
// 위에 자리가 모자라고 아래가 더 넓으면 말풍선을 캐릭터 아래로, 패널은 캐릭터 위쪽 끝에 맞춘다(vert: 'down')
const NEED_UP = 560;
export function openBounds({ cx, by }, wa, size = 120) {
  const width = IN + PANEL + GAP + COL + IN;
  let x = Math.round(cx - (width - IN - COL / 2)), side = 'left';
  if (x < wa.x) { x = Math.round(cx - IN - COL / 2); side = 'right'; }
  // 캐릭터가 화면 끝에 붙어 창이 화면 밖으로 나가면 창을 안으로 밀고, 캐릭터만 제자리로 (shift: 캐릭터를 오른쪽으로 옮길 만큼)
  const max = Math.floor((COL - size) / 2);
  let shift = 0;
  const over = x + width - (wa.x + wa.width);
  if (over > 0) shift = Math.min(over, max);
  else if (x < wa.x) shift = -Math.min(wa.x - x, max);
  x -= shift;
  const top = by - charHeight(size); // 캐릭터 위쪽 끝
  const roomUp = by + IN - wa.y, roomDown = wa.y + wa.height - (top - IN);
  if (roomUp < NEED_UP && roomDown > roomUp) {
    const height = Math.max(240, Math.min(HMAX, roomDown));
    return { x, y: Math.round(top - IN), width, height, side, vert: 'down', shift };
  }
  const height = Math.max(240, Math.min(HMAX, roomUp));
  return { x, y: Math.round(by + IN - height), width, height, side, vert: 'up', shift };
}

export const defaultAnchor = wa => ({ cx: wa.x + wa.width - 154, by: wa.y + wa.height - 16 });

// 1단계 앱은 260×260 창의 왼쪽 위(x, y)를 저장했다
export const anchorFromOld = ({ x, y }) => ({ cx: x + 130, by: y + 252 });

// 캐릭터가 어느 모니터의 작업 영역 안에 있는지
export const onScreen = ({ cx, by }, areas) => areas.some(a =>
  cx >= a.x && cx <= a.x + a.width && by - 20 >= a.y && by - 20 <= a.y + a.height);

export const cleanPrefs = p => ({
  size: SIZES.includes(p?.size) ? p.size : DEFAULT_PREFS.size,
  opacity: OPACITIES.includes(p?.opacity) ? p.opacity : DEFAULT_PREFS.opacity,
});
