export const timings = [
  {step: 0, id: 'hook', durationFrames: 536},
  {step: 1, id: 'chat-to-computer', durationFrames: 208},
  {step: 2, id: 'cloud-desktop', durationFrames: 258},
  {step: 3, id: 'bot-team', durationFrames: 504},
  {step: 4, id: 'general-agent', durationFrames: 437},
  {step: 5, id: 'handoff', durationFrames: 375},
  {step: 6, id: 'self-architecture', durationFrames: 485},
  {step: 7, id: 'self-dissection', durationFrames: 409},
  {step: 8, id: 'website-build', durationFrames: 442},
  {step: 9, id: 'company', durationFrames: 383},
  {step: 10, id: 'pricing', durationFrames: 361},
  {step: 11, id: 'card-stress', durationFrames: 503},
  {step: 12, id: 'outro', durationFrames: 385},
] as const;

export const TOTAL_FRAMES = timings.reduce((sum, scene) => sum + scene.durationFrames, 0);

export const SCENE_STARTS = timings.reduce<number[]>((starts, scene, index) => {
  starts[index] = index === 0 ? 0 : starts[index - 1] + timings[index - 1].durationFrames;
  return starts;
}, []);
