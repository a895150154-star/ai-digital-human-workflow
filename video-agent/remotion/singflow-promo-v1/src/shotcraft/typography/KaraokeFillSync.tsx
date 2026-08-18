// Karaoke fill stays; picture is the real SINGFLOW singing page.
// Word windows match the product's first-line alignment in digital-human-page.tsx.
import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {theme} from '../../theme';

type Word = {text: string; start: number; end: number};

const LINES: Word[][] = [
  [
    {text: 'Hey', start: 18, end: 38},
    {text: 'Jude', start: 41, end: 68},
  ],
  [
    {text: 'don’t', start: 102, end: 114},
    {text: 'make', start: 116, end: 129},
    {text: 'it', start: 133, end: 136},
    {text: 'bad', start: 140, end: 171},
  ],
];

const KaraokeWord: React.FC<{word: Word; frame: number}> = ({word, frame}) => {
  const p = interpolate(frame, [word.start, word.end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const active = frame >= word.start && frame < word.end;
  return (
    <span style={{position: 'relative', display: 'inline-block'}}>
      <span style={{color: 'rgba(243,239,230,0.42)'}}>{word.text}</span>
      <span
        style={{
          position: 'absolute',
          inset: 0,
          color: theme.card,
          clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
        }}
      >
        {word.text}
      </span>
      {active ? (
        <span
          style={{
            position: 'absolute',
            left: 0,
            bottom: -10,
            width: `${p * 100}%`,
            height: 6,
            background: theme.accent,
          }}
        />
      ) : null}
    </span>
  );
};

export const KaraokeFillSync: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: theme.paper, overflow: 'hidden'}}>
      <Img
        src={staticFile('textures/live/sing-full.png')}
        style={{position: 'absolute', inset: 0, width: 1920, height: 1080, objectFit: 'cover'}}
      />
      <AbsoluteFill
        style={{
          background: 'linear-gradient(90deg, rgba(16,45,41,0.42) 0%, rgba(16,45,41,0.08) 46%, rgba(16,45,41,0) 72%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 72,
          top: 720,
          fontFamily: '"Hiragino Sans GB", "PingFang SC", Helvetica, sans-serif',
          fontSize: 54,
          fontWeight: 800,
          letterSpacing: 1,
          lineHeight: 1.28,
        }}
      >
        {LINES.map((words, li) => (
          <div key={li} style={{display: 'flex', gap: 22, marginBottom: 6}}>
            {words.map((w) => (
              <KaraokeWord key={w.text} word={w} frame={frame} />
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
