import React from 'react';
import {Composition} from 'remotion';
import {DshAgentSkillsVideo} from './chapters/01-main/MainChapter';
import {FPS, HEIGHT, TOTAL_FRAMES, WIDTH} from './chapters/01-main/timing';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DshAgentSkills"
      component={DshAgentSkillsVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{withBgm: true}}
    />
    <Composition
      id="DshAgentSkillsNoBgm"
      component={DshAgentSkillsVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{withBgm: false}}
    />
  </>
);
