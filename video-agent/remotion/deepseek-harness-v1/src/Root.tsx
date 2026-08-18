import React from 'react';
import {Composition} from 'remotion';
import {DeepSeekHarnessVideo} from './chapters/01-main/MainChapter';
import {FPS, HEIGHT, TOTAL_FRAMES, WIDTH} from './chapters/01-main/timing';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DeepSeekHarnessFinal"
      component={DeepSeekHarnessVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{withBgm: true}}
    />
    <Composition
      id="DeepSeekHarnessNoBgm"
      component={DeepSeekHarnessVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{withBgm: false}}
    />
  </>
);
