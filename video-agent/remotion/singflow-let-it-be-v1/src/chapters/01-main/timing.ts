export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export const timings = [
  {step: 0, durationFrames: 448},
  {step: 1, durationFrames: 483},
  {step: 2, durationFrames: 406},
  {step: 3, durationFrames: 923},
  {step: 4, durationFrames: 1170},
  {step: 5, durationFrames: 1068},
  {step: 6, durationFrames: 1007},
  {step: 7, durationFrames: 915},
  {step: 8, durationFrames: 261},
] as const;

export const SCENES = {
  hook: {from: 0, duration: 448},
  pain: {from: 448, duration: 483},
  input: {from: 931, duration: 406},
  loop: {from: 1337, duration: 923},
  adjust: {from: 2260, duration: 1170},
  speed: {from: 3430, duration: 1068},
  multi: {from: 4498, duration: 1007},
  outro: {from: 5505, duration: 915},
  signoff: {from: 6420, duration: 261},
} as const;

export const TOTAL_FRAMES = 6681;
