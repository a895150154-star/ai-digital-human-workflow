export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const TOTAL_FRAMES = 2024;

export const SCENES = {
  hook: {from: 0, duration: 74},
  rumor: {from: 74, duration: 479},
  friction: {from: 553, duration: 260},
  official: {from: 813, duration: 403},
  harness: {from: 1216, duration: 263},
  useCases: {from: 1479, duration: 198},
  caveat: {from: 1677, duration: 257},
  outro: {from: 1934, duration: 90},
} as const;
