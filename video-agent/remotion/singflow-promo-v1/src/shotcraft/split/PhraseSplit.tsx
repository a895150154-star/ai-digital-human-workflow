// Paper title + real SINGFLOW word/letter editor. PageCam grammar from RecordEntrance.
import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {PageCam, type CamKey} from '../../lib/PageCam';
import layout from '../../live-layout.json';
import {theme} from '../../theme';
import {PaperTitleCard} from '../typography/PaperTitleCard';

const SERIF = 'ui-serif, "Songti SC", STSong, Georgia, serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const TITLE_END = 50;
const LETTER_AT = 168;
const editor = layout.split.words.editor;
const dont = layout.split.words.units.find((u) => u.text.startsWith('don')) ?? layout.split.words.units[2];
const cuts = layout.split.words.boundaries.filter((b) => b.text === '切开');
const joins = layout.split.words.boundaries.filter((b) => b.text === '连接');
const letterBox = layout.split.letters.editor;
const letters = layout.split.letters.chars;

const WORD_CAM: CamKey[] = [
  {frame: 0, cx: 960, cy: 690, zoom: 1.06},
  {frame: 34, cx: editor.x + editor.w / 2, cy: editor.y + editor.h / 2, zoom: 1.46},
  {frame: 124, cx: dont.x + dont.w / 2, cy: dont.y + dont.h / 2 + 8, zoom: 1.72},
];

const LETTER_CAM: CamKey[] = [
  {frame: 0, cx: editor.x + editor.w / 2, cy: editor.y + editor.h / 2, zoom: 1.42},
  {frame: 28, cx: letterBox.x + letterBox.w / 2, cy: letterBox.y + letterBox.h / 2, zoom: 2.18},
  {frame: 140, cx: letterBox.x + letterBox.w / 2 - 12, cy: letterBox.y + letterBox.h / 2, zoom: 2.28},
];

type Box = {x: number; y: number; w: number; h: number};

const Ring: React.FC<{box: Box; on: number; color: string; fat?: number}> = ({box, on, color, fat = 3}) => {
  if (on <= 0.02) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: box.x - 7,
        top: box.y - 7,
        width: box.w + 14,
        height: box.h + 14,
        borderRadius: 14,
        boxShadow: `0 0 0 ${fat}px ${color}, 0 0 16px ${color}`,
        opacity: on,
        pointerEvents: 'none',
      }}
    />
  );
};

const Caption: React.FC<{text: string; sub?: string; on: number; x: number; y: number}> = ({text, sub, on, x, y}) => {
  if (on <= 0.02) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity: on,
        transform: `translateY(${(1 - on) * 14}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: SERIF,
          fontSize: 42,
          fontWeight: 600,
          color: theme.ink,
          lineHeight: 1.1,
        }}
      >
        {text}
      </div>
      {sub ? (
        <div
          style={{
            fontFamily: MONO,
            fontSize: 18,
            letterSpacing: '0.14em',
            color: theme.inkSoft,
            marginTop: 8,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};

export const PhraseSplit: React.FC = () => {
  const frame = useCurrentFrame();
  const pageIn = interpolate(frame, [TITLE_END - 6, TITLE_END + 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const toLetters = interpolate(frame, [LETTER_AT - 8, LETTER_AT + 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wordLocal = Math.max(0, frame - (TITLE_END - 6));
  const letterLocal = Math.max(0, frame - (LETTER_AT - 8));
  const cutOn = interpolate(wordLocal, [28, 40, 88, 100], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const joinOn = interpolate(wordLocal, [36, 48, 88, 100], [0, 0.7, 0.7, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dontOn = interpolate(wordLocal, [78, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wordCaption = interpolate(wordLocal, [20, 32, 100, 112], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const letterCaption = interpolate(letterLocal, [10, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{background: theme.paper}}>
      {frame < TITLE_END + 2 ? (
        <PaperTitleCard
          duration={TITLE_END}
          words={[{text: '连读按口切开，'}, {text: '弱读划掉', accent: true}]}
          sub="吸住该吸的 · 划掉不读的"
        />
      ) : null}

      {pageIn > 0 && toLetters < 1 ? (
        <AbsoluteFill style={{opacity: pageIn * (1 - toLetters)}}>
          <PageCam src="textures/live/split-words-full.png" pageH={layout.split.pageH} keys={WORD_CAM} frame={wordLocal}>
            {cuts.map((box) => (
              <Ring key={`cut-${box.x}`} box={box} on={cutOn} color={theme.accent} />
            ))}
            {joins.map((box) => (
              <Ring key={`join-${box.x}`} box={box} on={joinOn} color="rgba(16,45,41,0.45)" fat={2} />
            ))}
            <Ring box={dont} on={dontOn} color={theme.mint} fat={4} />
          </PageCam>
          <Caption text="Hey‿Jude" sub="连着的一口，不要切开" on={wordCaption * (1 - dontOn)} x={72} y={88} />
          <Caption text="don’t‿make" sub="收住 t，直接进 make" on={dontOn * (1 - toLetters)} x={72} y={88} />
        </AbsoluteFill>
      ) : null}

      {toLetters > 0 ? (
        <AbsoluteFill style={{opacity: toLetters}}>
          <PageCam src="textures/live/split-letters-full.png" pageH={layout.split.pageH} keys={LETTER_CAM} frame={letterLocal}>
            {letters.map((box, i) => {
              const start = 24 + i * 10;
              const on = interpolate(letterLocal, [start, start + 8, start + 22, start + 30], [0, 1, 1, 0.35], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return <Ring key={`ch-${box.text}-${i}`} box={box} on={on} color={theme.accent} fat={2} />;
            })}
          </PageCam>
          <Caption text="it / t" sub="弱读和不爆破，划掉" on={letterCaption} x={72} y={88} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
