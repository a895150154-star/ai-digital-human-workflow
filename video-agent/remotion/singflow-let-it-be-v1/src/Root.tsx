import React from 'react';
import {Composition} from 'remotion';
import {SingflowVideo} from './chapters/01-main/MainChapter';
import {FPS, HEIGHT, TOTAL_FRAMES, WIDTH} from './chapters/01-main/timing';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="SingflowLetItBe"
    component={SingflowVideo}
    durationInFrames={TOTAL_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
