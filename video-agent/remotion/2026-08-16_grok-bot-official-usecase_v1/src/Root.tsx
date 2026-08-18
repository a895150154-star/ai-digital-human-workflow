import React from 'react';
import {Composition} from 'remotion';
import {GrokBotOfficialComposition} from './Composition';
import {TOTAL_FRAMES} from './chapters/01-main/timing';

export const Root: React.FC = () => {
  return (
    <Composition
      id="GrokBotOfficialUsecase"
      component={GrokBotOfficialComposition}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={TOTAL_FRAMES}
      defaultProps={{bgm: true}}
    />
  );
};
