export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export const shots = [
  {id: 'hook-title', from: 0, durationFrames: 135},
  {id: 'spotlight-hero', from: 135, durationFrames: 180},
  {id: 'row-embed', from: 315, durationFrames: 180},
  {id: 'punch-phrase', from: 495, durationFrames: 180},
  {id: 'phrase-split', from: 675, durationFrames: 240},
  {id: 'punch-editor', from: 915, durationFrames: 180},
  {id: 'stem-trio', from: 1095, durationFrames: 330},
  {id: 'punch-stems', from: 1425, durationFrames: 360},
  {id: 'live-line', from: 1785, durationFrames: 270},
  {id: 'brand-outro', from: 2055, durationFrames: 180},
] as const;

export const TOTAL_FRAMES = 2235;

export const mixCues = {
  phrasePlay: 495 + 90,
  phrasePlayFrames: 90,
  stemsMix: 1425,
  stemsMixFrames: 132,
  stemsVocals: 1425 + 132,
  stemsVocalsFrames: 176,
  stemsAcc: 1425 + 308,
  stemsAccFrames: 52,
  karaokePlay: 1785 + 71,
  karaokePlayFrames: 189,
} as const;
