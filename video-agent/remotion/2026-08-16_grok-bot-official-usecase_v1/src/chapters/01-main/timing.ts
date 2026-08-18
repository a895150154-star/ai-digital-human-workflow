export const FPS = 30;
export const TOTAL_SECONDS = 111.912245;
export const TOTAL_FRAMES = Math.round(TOTAL_SECONDS * FPS);

export type SceneId =
  | 'hook'
  | 'roles'
  | 'examples'
  | 'versus'
  | 'demo'
  | 'screens'
  | 'close'
  | 'signoff';

export type SceneTiming = {
  id: SceneId;
  start: number;
  end: number;
};

export const sceneTimings: SceneTiming[] = [
  {id: 'hook', start: 0, end: 7.2},
  {id: 'roles', start: 7.2, end: 24.1},
  {id: 'examples', start: 24.1, end: 42.3},
  {id: 'versus', start: 42.3, end: 65.5},
  {id: 'demo', start: 65.5, end: 83.2},
  {id: 'screens', start: 83.2, end: 94.4},
  {id: 'close', start: 94.4, end: 106.4},
  {id: 'signoff', start: 106.4, end: TOTAL_SECONDS},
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
