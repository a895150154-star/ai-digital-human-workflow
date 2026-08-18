import React from 'react';
import {Composition} from 'remotion';
import {DeepSeekHarnessVideo} from './chapters/01-main/MainChapter';
import {FPS, HEIGHT, TOTAL_FRAMES, WIDTH} from './chapters/01-main/timing';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DeepSeekHarnessRelease"
      component={DeepSeekHarnessVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{withBgm: true}}
    />
    <Composition
      id="DeepSeekHarnessReleaseNoBgm"
      component={DeepSeekHarnessVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{withBgm: false}}
    />
  </>
);
