// Vincent SFX pinned to Shotcraft action beats. Live punches stay quiet.
import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import {shots} from './timing';

type Cue = {from: number; src: string; volume: number; durationInFrames?: number};

const hero = shots[1].from;
const row = shots[2].from;
const split = shots[4].from;
const stems = shots[6].from;
const karaoke = shots[8].from;
const outro = shots[9].from;

export const SFX: Cue[] = [
  {from: 8, src: 'swoosh-quick.mp3', volume: 0.4},
  {from: hero, src: 'transition-soft.mp3', volume: 0.4},
  {from: hero + 44, src: 'whoosh-big.mp3', volume: 0.5},
  {from: hero + 56, src: 'sparkle.mp3', volume: 0.35},
  {from: hero + 126, src: 'transition-snap.mp3', volume: 0.5},
  {from: row, src: 'whoosh-fast.mp3', volume: 0.38},
  {from: row + 36, src: 'pop.mp3', volume: 0.28},
  {from: row + 54, src: 'pop.mp3', volume: 0.24},
  {from: row + 72, src: 'transition-soft.mp3', volume: 0.3},
  {from: shots[3].from, src: 'pop.mp3', volume: 0.22},
  {from: split, src: 'swoosh-quick.mp3', volume: 0.34},
  {from: split + 50, src: 'transition-soft.mp3', volume: 0.3},
  {from: split + 168, src: 'pop.mp3', volume: 0.26},
  {from: shots[5].from, src: 'pop.mp3', volume: 0.2},
  {from: stems, src: 'swoosh-quick.mp3', volume: 0.34},
  {from: stems + 40, src: 'pop.mp3', volume: 0.26},
  {from: stems + 136, src: 'pop.mp3', volume: 0.26},
  {from: stems + 232, src: 'pop.mp3', volume: 0.26},
  {from: karaoke, src: 'transition-soft.mp3', volume: 0.3},
  {from: outro + 4, src: 'riser-cine.mp3', volume: 0.46},
  {from: outro + 82, src: 'impact-cine.mp3', volume: 0.5},
  {from: outro + 100, src: 'sparkle.mp3', volume: 0.28},
];

export const SfxLayer: React.FC = () => (
  <>
    {SFX.map((s, i) => (
      <Sequence key={`sfx-${i}`} from={s.from} durationInFrames={s.durationInFrames ?? 90}>
        <Audio src={staticFile(`audio/${s.src}`)} volume={s.volume} />
      </Sequence>
    ))}
  </>
);
