import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {MainChapter} from './chapters/01-main/MainChapter';
import {SCENE_STARTS, TOTAL_FRAMES, timings} from './chapters/01-main/timing';

export type Qwen38Props = {bgm?: boolean};

const SFX = [
  {from: 6, src: 'impact-deep-whoosh.mp3', volume: 0.3},
  {from: SCENE_STARTS[1] + 4, src: 'air-woosh-quick.mp3', volume: 0.24},
  {from: SCENE_STARTS[2] + 6, src: 'whoosh-fast.mp3', volume: 0.26},
  {from: SCENE_STARTS[2] + 92, src: 'ui-select-modern.mp3', volume: 0.28},
  {from: SCENE_STARTS[3] + 8, src: 'typewriter-hit-soft.mp3', volume: 0.3},
  {from: SCENE_STARTS[3] + 88, src: 'typewriter-hit-hard.mp3', volume: 0.26},
  {from: SCENE_STARTS[3] + 168, src: 'gear-lock-metallic.mp3', volume: 0.22},
  {from: SCENE_STARTS[4] + 4, src: 'bass-hit-short.mp3', volume: 0.32},
  {from: SCENE_STARTS[5] + 12, src: 'camera-shutter-hard.mp3', volume: 0.34},
  {from: SCENE_STARTS[5] + 160, src: 'data-scan.mp3', volume: 0.24},
  {from: SCENE_STARTS[5] + 372, src: 'bass-hit-short.mp3', volume: 0.36},
  {from: SCENE_STARTS[6] + 8, src: 'glitch-electric-small.mp3', volume: 0.2},
  {from: SCENE_STARTS[6] + 130, src: 'transition-tech-slide.mp3', volume: 0.24},
  {from: SCENE_STARTS[7] + 10, src: 'whoosh-fast.mp3', volume: 0.24},
  {from: SCENE_STARTS[7] + 160, src: 'ui-select-modern.mp3', volume: 0.26},
  {from: SCENE_STARTS[8] + 8, src: 'air-woosh-quick.mp3', volume: 0.26},
  {from: SCENE_STARTS[8] + 100, src: 'machine-activate-short.mp3', volume: 0.22},
  {from: SCENE_STARTS[8] + 280, src: 'gear-lock-metallic.mp3', volume: 0.24},
  {from: SCENE_STARTS[9] + 6, src: 'bass-hit-short.mp3', volume: 0.34},
  {from: SCENE_STARTS[10] + 8, src: 'whoosh-fast.mp3', volume: 0.26},
  {from: SCENE_STARTS[10] + 220, src: 'impact-deep-whoosh.mp3', volume: 0.32},
  {from: SCENE_STARTS[11] + 8, src: 'shimmer-sparkle-sweep.mp3', volume: 0.34},
] as const;

export const Qwen38Composition: React.FC<Qwen38Props> = ({bgm = true}) => {
  const frame = useCurrentFrame();
  const bgmVolume = interpolate(frame, [0, 24, TOTAL_FRAMES - 50, TOTAL_FRAMES], [0, 0.09, 0.09, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{background: '#111a22'}}>
      <Audio src={staticFile('assets/audio/narration/master-final.wav')} volume={1} />
      {timings.map((scene, index) => (
        <Sequence key={scene.id} from={SCENE_STARTS[index]} durationInFrames={scene.durationFrames} premountFor={30}>
          <MainChapter sceneIndex={index} durationInFrames={scene.durationFrames} />
        </Sequence>
      ))}
      {bgm ? <Audio src={staticFile('assets/audio/bgm/house-vibez.mp3')} loop volume={bgmVolume} /> : null}
      {SFX.map((sfx, index) => (
        <Sequence key={`${sfx.src}-${index}`} from={sfx.from} durationInFrames={90}>
          <Audio src={staticFile(`assets/audio/sfx/${sfx.src}`)} volume={sfx.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
