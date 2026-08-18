// Master mix: tech-house bed + product stems only on live punches and karaoke.
import React from 'react';
import {Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {mixCues, shots, TOTAL_FRAMES} from './timing';

export const MixLayer: React.FC<{bgm: boolean}> = ({bgm}) => {
  const frame = useCurrentFrame();
  const phraseStart = mixCues.phrasePlay;
  const phraseEnd = phraseStart + mixCues.phrasePlayFrames;
  const mixStart = mixCues.stemsMix;
  const accEnd = mixCues.stemsAcc + mixCues.stemsAccFrames;
  const karaokeStart = mixCues.karaokePlay;
  const karaokeEnd = karaokeStart + mixCues.karaokePlayFrames;
  const outroFrom = shots[9].from;

  const bed = interpolate(
    frame,
    [0, 16, phraseStart - 8, phraseStart, phraseEnd, phraseEnd + 10, mixStart - 8, mixStart, accEnd, karaokeEnd, outroFrom, TOTAL_FRAMES - 36, TOTAL_FRAMES],
    [0, 0.38, 0.38, 0.1, 0.1, 0.36, 0.36, 0.1, 0.08, 0.08, 0.34, 0.34, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  return (
    <>
      {bgm ? <Audio src={staticFile('audio/bgm-tech-house.mp3')} volume={bed} /> : null}
      <Sequence from={mixCues.phrasePlay} durationInFrames={mixCues.phrasePlayFrames}>
        <Audio src={staticFile('audio/product-dont-make.mp3')} volume={0.9} />
      </Sequence>
      <Sequence from={mixCues.stemsMix} durationInFrames={mixCues.stemsMixFrames}>
        <Audio src={staticFile('audio/product-mix-phrase-loop.mp3')} volume={0.86} />
      </Sequence>
      <Sequence from={mixCues.stemsVocals} durationInFrames={mixCues.stemsVocalsFrames}>
        <Audio src={staticFile('audio/product-vocals-phrase-loop.mp3')} volume={0.9} />
      </Sequence>
      <Sequence from={mixCues.stemsAcc} durationInFrames={mixCues.stemsAccFrames}>
        <Audio src={staticFile('audio/product-acc-phrase-loop.mp3')} volume={0.86} />
      </Sequence>
      <Sequence from={mixCues.karaokePlay} durationInFrames={mixCues.karaokePlayFrames}>
        <Audio src={staticFile('audio/product-line1.mp3')} volume={0.9} />
      </Sequence>
    </>
  );
};
