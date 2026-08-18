import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {MixLayer} from './mix';
import {SfxLayer} from './sfx';
import {LivePunch} from './shotcraft/live/LivePunch';
import {SpotlightHero} from './shotcraft/opening/SpotlightHero';
import {OutroGroupPhoto} from './shotcraft/outro/OutroGroupPhoto';
import {PhraseSplit} from './shotcraft/split/PhraseSplit';
import {StemTrio} from './shotcraft/stems/StemTrio';
import {BlurSlide} from './shotcraft/typography/BlurSlide';
import {RowEmbed} from './shotcraft/ui-entrance/RowEmbed';
import {shots} from './timing';
import {theme} from './theme';

export type SingflowPromoProps = {
  bgm: boolean;
};

export const SingflowPromo: React.FC<SingflowPromoProps> = ({bgm}) => (
  <AbsoluteFill style={{background: theme.paper}}>
    <MixLayer bgm={bgm} />
    <SfxLayer />
    <Sequence from={shots[0].from} durationInFrames={shots[0].durationFrames}>
      <BlurSlide
        headlineGroups={['会听不会唱']}
        headlineLine2={['拆成词组再练']}
        supportGroups={['循环练到会唱']}
        background={theme.paper}
        foreground={theme.ink}
        support={theme.inkSoft}
        accent={theme.accent}
        durationFrames={shots[0].durationFrames}
      />
    </Sequence>
    <Sequence from={shots[1].from} durationInFrames={shots[1].durationFrames}>
      <SpotlightHero />
    </Sequence>
    <Sequence from={shots[2].from} durationInFrames={shots[2].durationFrames}>
      <RowEmbed />
    </Sequence>
    <Sequence from={shots[3].from} durationInFrames={shots[3].durationFrames}>
      <LivePunch src="captures/h264/punch-phrase.mp4" />
    </Sequence>
    <Sequence from={shots[4].from} durationInFrames={shots[4].durationFrames}>
      <PhraseSplit />
    </Sequence>
    <Sequence from={shots[5].from} durationInFrames={shots[5].durationFrames}>
      <LivePunch src="captures/h264/punch-editor.mp4" />
    </Sequence>
    <Sequence from={shots[6].from} durationInFrames={shots[6].durationFrames}>
      <StemTrio />
    </Sequence>
    <Sequence from={shots[7].from} durationInFrames={shots[7].durationFrames}>
      <LivePunch src="captures/h264/punch-stems.mp4" />
    </Sequence>
    <Sequence from={shots[8].from} durationInFrames={shots[8].durationFrames}>
      <LivePunch src="captures/h264/punch-line.mp4" />
    </Sequence>
    <Sequence from={shots[9].from} durationInFrames={shots[9].durationFrames}>
      <OutroGroupPhoto />
    </Sequence>
  </AbsoluteFill>
);
