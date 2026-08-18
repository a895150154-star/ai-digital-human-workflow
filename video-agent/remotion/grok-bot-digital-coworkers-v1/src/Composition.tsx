import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {MainChapter} from './chapters/01-main/MainChapter';
import {SCENE_STARTS, TOTAL_FRAMES, timings} from './chapters/01-main/timing';

export type GrokBotProps = {bgm?: boolean};

const SFX = [
  {from: SCENE_STARTS[0] + 26, src: 'air-woosh-quick.mp3', volume: 0.28},
  {from: SCENE_STARTS[0] + 242, src: 'camera-shutter-hard.mp3', volume: 0.42},
  {from: SCENE_STARTS[0] + 372, src: 'transition-tech-slide.mp3', volume: 0.26},
  {from: SCENE_STARTS[1] + 51, src: 'transition-tech-slide.mp3', volume: 0.32},
  {from: SCENE_STARTS[1] + 96, src: 'bass-hit-short.mp3', volume: 0.36},
  {from: SCENE_STARTS[2] + 28, src: 'data-scan.mp3', volume: 0.28},
  {from: SCENE_STARTS[2] + 146, src: 'camera-shutter-hard.mp3', volume: 0.32},
  {from: SCENE_STARTS[3] + 57, src: 'whoosh-fast.mp3', volume: 0.26},
  {from: SCENE_STARTS[3] + 176, src: 'whoosh-fast.mp3', volume: 0.22},
  {from: SCENE_STARTS[3] + 330, src: 'impact-deep-whoosh.mp3', volume: 0.30},
  {from: SCENE_STARTS[4] + 88, src: 'transition-tech-slide.mp3', volume: 0.27},
  {from: SCENE_STARTS[5] + 167, src: 'camera-shutter-hard.mp3', volume: 0.38},
  {from: SCENE_STARTS[6] + 36, src: 'typewriter-hit-soft.mp3', volume: 0.34},
  {from: SCENE_STARTS[6] + 172, src: 'data-scan.mp3', volume: 0.25},
  {from: SCENE_STARTS[7] + 222, src: 'impact-deep-whoosh.mp3', volume: 0.38},
  {from: SCENE_STARTS[8] + 51, src: 'data-scan.mp3', volume: 0.30},
  {from: SCENE_STARTS[8] + 224, src: 'typewriter-hit-hard.mp3', volume: 0.28},
  {from: SCENE_STARTS[9] + 88, src: 'whoosh-fast.mp3', volume: 0.30},
  {from: SCENE_STARTS[9] + 233, src: 'bass-hit-short.mp3', volume: 0.36},
  {from: SCENE_STARTS[10] + 45, src: 'camera-shutter-hard.mp3', volume: 0.30},
  {from: SCENE_STARTS[10] + 153, src: 'bass-hit-short.mp3', volume: 0.34},
  {from: SCENE_STARTS[11] + 145, src: 'typewriter-hit-hard.mp3', volume: 0.30},
  {from: SCENE_STARTS[11] + 302, src: 'bass-hit-short.mp3', volume: 0.38},
  {from: SCENE_STARTS[12] + 22, src: 'impact-deep-whoosh.mp3', volume: 0.38},
  {from: SCENE_STARTS[12] + 126, src: 'impact-deep-whoosh.mp3', volume: 0.52},
  {from: SCENE_STARTS[12] + 180, src: 'shimmer-sparkle-sweep.mp3', volume: 0.38},
] as const;

export const GrokBotComposition: React.FC<GrokBotProps> = ({bgm = true}) => {
  const frame = useCurrentFrame();
  const bgmVolume = interpolate(frame, [0, 30, TOTAL_FRAMES - 60, TOTAL_FRAMES], [0, 0.1, 0.1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{background: '#0b1117'}}>
      <Audio src={staticFile('assets/audio/narration/master-douyin-v3.wav')} volume={1} />
      {timings.map((scene, index) => (
        <Sequence key={scene.id} from={SCENE_STARTS[index]} durationInFrames={scene.durationFrames} premountFor={30}>
          <MainChapter sceneIndex={index} durationInFrames={scene.durationFrames} />
        </Sequence>
      ))}
      {bgm ? <Audio src={staticFile('assets/audio/bgm/house-vibez.mp3')} loop volume={bgmVolume} /> : null}
      {SFX.map((sfx, index) => (
        <Sequence key={`${sfx.src}-${index}`} from={sfx.from} durationInFrames={150}>
          <Audio src={staticFile(`assets/audio/sfx/${sfx.src}`)} volume={sfx.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
