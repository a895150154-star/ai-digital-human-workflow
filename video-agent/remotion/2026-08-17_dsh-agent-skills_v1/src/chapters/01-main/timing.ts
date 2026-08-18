export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
// v2 母带 207.841333s × 30fps = 6235.24 → 6236 帧
export const TOTAL_FRAMES = 6236;

// 场景边界严格来自 timeline-contract.json v2（秒 × 30，四舍五入）
export const SCENES = {
  hook: {from: 0, duration: 227},
  repo: {from: 227, duration: 178},
  verdict: {from: 405, duration: 135},
  gaps: {from: 540, duration: 188},
  explain: {from: 728, duration: 308},
  design: {from: 1036, duration: 373},
  analogy: {from: 1409, duration: 175},
  trust: {from: 1584, duration: 181},
  questions: {from: 1765, duration: 319},
  product: {from: 2084, duration: 166},
  handoff: {from: 2250, duration: 140},
  catalog: {from: 2390, duration: 993},
  turn: {from: 3383, duration: 205},
  compare: {from: 3588, duration: 410},
  mechanism: {from: 3998, duration: 442},
  hesitation: {from: 4440, duration: 175},
  permission: {from: 4615, duration: 517},
  userBoundary: {from: 5132, duration: 336},
  summary: {from: 5468, duration: 391},
  secondev: {from: 5859, duration: 204},
  secondevClose: {from: 6063, duration: 80},
  outro: {from: 6143, duration: 93},
} as const;

// 数字人节点（帧），与 digital-human-segments.json v2 一致
export const AVATARS = {
  a1: {from: 0, duration: 227, src: 'node-001.mp4'},
  a2: {from: 405, duration: 135, src: 'node-002.mp4'},
  a3: {from: 1584, duration: 181, src: 'node-003.mp4'},
  a4: {from: 2084, duration: 166, src: 'node-004.mp4'},
  a5: {from: 3383, duration: 205, src: 'node-005.mp4'},
  a6: {from: 4440, duration: 175, src: 'node-006.mp4'},
  a7: {from: 6063, duration: 173, src: 'node-007.mp4'},
} as const;
