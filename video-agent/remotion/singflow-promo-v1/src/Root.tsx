import React from 'react';
import {Composition} from 'remotion';
import {SingflowPromo} from './Composition';
import {FPS, HEIGHT, TOTAL_FRAMES, WIDTH} from './timing';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="SingflowPromo"
    component={SingflowPromo}
    durationInFrames={TOTAL_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{bgm: true}}
  />
);
