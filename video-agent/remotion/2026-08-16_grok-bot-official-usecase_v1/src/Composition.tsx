import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {MainChapter} from './chapters/01-main/MainChapter';
import {SCENE_STARTS, TOTAL_FRAMES, timings} from './chapters/01-main/timing';

export type GrokBotOfficialProps = {bgm?: boolean};

const SFX = [
  {from: 8, src: 'impact-deep-whoosh.mp3', volume: 0.3},
  {from: SCENE_STARTS[1] + 6, src: 'whoosh-fast.mp3', volume: 0.24},
  {from: SCENE_STARTS[1] + 80, src: 'ui-select-modern.mp3', volume: 0.26},
  {from: SCENE_STARTS[2] + 8, src: 'transition-tech-slide.mp3', volume: 0.24},
  {from: SCENE_STARTS[2] + 140, src: 'typewriter-hit-soft.mp3', volume: 0.28},
  {from: SCENE_STARTS[3] + 8, src: 'bass-hit-short.mp3', volume: 0.32},
  {from: SCENE_STARTS[3] + 160, src: 'data-scan.mp3', volume: 0.22},
  {from: SCENE_STARTS[4] + 10, src: 'air-woosh-quick.mp3', volume: 0.26},
  {from: SCENE_STARTS[5] + 6, src: 'camera-shutter-hard.mp3', volume: 0.3},
  {from: SCENE_STARTS[5] + 90, src: 'ui-select-modern.mp3', volume: 0.24},
  {from: SCENE_STARTS[6] + 8, src: 'gear-lock-metallic.mp3', volume: 0.22},
  {from: SCENE_STARTS[6] + 160, src: 'impact-deep-whoosh.mp3', volume: 0.3},
  {from: SCENE_STARTS[7] + 6, src: 'shimmer-sparkle-sweep.mp3', volume: 0.32},
] as const;

export const GrokBotOfficialComposition: React.FC<GrokBotOfficialProps> = ({bgm = true}) => {
  const frame = useCurrentFrame();
  const bgmVolume = interpolate(frame, [0, 24, TOTAL_FRAMES - 50, TOTAL_FRAMES], [0, 0.08, 0.08, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{background: '#111A22'}}>
      <Audio src={staticFile('assets/audio/narration/master-v1.wav')} volume={1} />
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
