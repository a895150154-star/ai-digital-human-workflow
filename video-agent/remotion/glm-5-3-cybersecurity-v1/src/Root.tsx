import React from 'react';
import {Composition} from 'remotion';
import {GLM53CybersecurityVideo, GLM53Cover} from './chapters/01-main/MainChapter';
import {FPS, HEIGHT, TOTAL_FRAMES, WIDTH} from './chapters/01-main/timing';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="GLM53CybersecurityFinal"
      component={GLM53CybersecurityVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{withBgm: true}}
    />
    <Composition
      id="GLM53CybersecurityNoBgm"
      component={GLM53CybersecurityVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{withBgm: false}}
    />
    <Composition
      id="GLM53Cover"
      component={GLM53Cover}
      durationInFrames={1}
      fps={FPS}
      width={1080}
      height={1440}
    />
  </>
);
