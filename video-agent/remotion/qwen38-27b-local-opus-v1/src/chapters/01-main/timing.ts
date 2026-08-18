export const FPS = 30;
export const TOTAL_SECONDS = 107.906395;
export const TOTAL_FRAMES = Math.round(TOTAL_SECONDS * FPS);

export type SceneId =
  | 'hook'
  | 'possibility'
  | 'model'
  | 'specs'
  | 'howStrong'
  | 'scores'
  | 'caveat'
  | 'split'
  | 'gpu'
  | 'notFull'
  | 'home'
  | 'signoff';

export type SceneTiming = {
  id: SceneId;
  start: number;
  end: number;
};

export const sceneTimings: SceneTiming[] = [
  {id: 'hook', start: 0, end: 5.64},
  {id: 'possibility', start: 5.64, end: 8.865},
  {id: 'model', start: 8.865, end: 18.592},
  {id: 'specs', start: 18.592, end: 28.736},
  {id: 'howStrong', start: 28.736, end: 31.497},
  {id: 'scores', start: 31.497, end: 46.472},
  {id: 'caveat', start: 46.472, end: 56.319},
  {id: 'split', start: 56.319, end: 68.739},
  {id: 'gpu', start: 68.739, end: 84.849},
  {id: 'notFull', start: 84.849, end: 90.469},
  {id: 'home', start: 90.469, end: 103.68},
  {id: 'signoff', start: 103.68, end: TOTAL_SECONDS},
];

export const secondsToFrames = (seconds: number) => Math.round(seconds * FPS);

export const SCENE_STARTS = sceneTimings.map((scene) => secondsToFrames(scene.start));

export const timings = sceneTimings.map((scene, index) => {
  const next = sceneTimings[index + 1];
  const end = next ? next.start : TOTAL_SECONDS;
  return {
    id: scene.id,
    durationFrames: Math.max(1, secondsToFrames(end) - secondsToFrames(scene.start)),
  };
});

export const avatarWindows = [
  {id: 'hook', start: 0, end: 5.48, src: 'avatar-hook.mp4', purpose: 'establish-connection'},
  {id: 'caveat', start: 46.472, end: 53.2, src: 'avatar-caveat.mp4', purpose: 'honest-caveat'},
  {id: 'judgment', start: 98.71, end: 103.4, src: 'avatar-judgment.mp4', purpose: 'key-judgment'},
  {id: 'signoff', start: 103.68, end: TOTAL_SECONDS, src: 'avatar-signoff.mp4', purpose: 'signoff'},
] as const;
