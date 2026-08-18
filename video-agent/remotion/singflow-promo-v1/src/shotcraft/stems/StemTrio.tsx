// Three listen modes with the real settings panel and the product's own stems.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {PageCam, type CamKey} from '../../lib/PageCam';
import layout from '../../live-layout.json';
import {theme} from '../../theme';
import {PaperTitleCard} from '../typography/PaperTitleCard';

const SERIF = 'ui-serif, "Songti SC", STSong, Georgia, serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const TITLE_END = 40;
const panel = layout.speed.panel;

const CAM: CamKey[] = [
  {frame: 0, cx: 960, cy: 420, zoom: 1.04},
  {frame: 28, cx: panel.x + panel.w / 2 - 40, cy: panel.y + panel.h / 2 + 20, zoom: 1.62},
  {frame: 300, cx: panel.x + panel.w / 2 - 80, cy: panel.y + panel.h / 2 + 40, zoom: 1.48},
];

const MODES = [
  {id: 'mix', title: '原曲', detail: '人声＋伴奏', file: 'stem1.png', cue: 40},
  {id: 'vocals', title: '普通人声', detail: '只留人声', file: 'stem2.png', cue: 136},
  {id: 'acc', title: '纯伴奏', detail: '只留伴奏', file: 'stem3.png', cue: 232},
] as const;

const CARD_W = 520;
const CARD_H = 220;
const CARD_Y = 780;
const CARD_GAP = 36;
const CARD_LEFT = (1920 - (CARD_W * 3 + CARD_GAP * 2)) / 2;

export const StemTrio: React.FC = () => {
  const frame = useCurrentFrame();
  const pageIn = interpolate(frame, [TITLE_END - 6, TITLE_END + 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const activeIndex = frame >= MODES[2].cue ? 2 : frame >= MODES[1].cue ? 1 : frame >= MODES[0].cue ? 0 : -1;

  return (
    <AbsoluteFill style={{background: theme.paper}}>
      {frame < TITLE_END + 2 ? (
        <PaperTitleCard
          duration={TITLE_END}
          words={[{text: '原曲、'}, {text: '人声、'}, {text: '纯伴奏', accent: true}]}
          sub="声乐分离 · 三种听法"
        />
      ) : null}

      {pageIn > 0 ? (
        <AbsoluteFill style={{opacity: pageIn}}>
          <PageCam
            src="textures/live/speed-full.png"
            pageH={layout.speed.pageH}
            keys={CAM}
            ease={Easing.bezier(0.33, 0, 0.15, 1)}
            frame={Math.max(0, frame - (TITLE_END - 6))}
          />
          <AbsoluteFill
            style={{
              background: 'linear-gradient(180deg, rgba(243,239,230,0) 38%, rgba(243,239,230,0.72) 58%, rgba(243,239,230,0.96) 72%)',
              pointerEvents: 'none',
            }}
          />
          {MODES.map((mode, i) => {
            const x = CARD_LEFT + i * (CARD_W + CARD_GAP);
            const land = interpolate(frame, [TITLE_END, TITLE_END + 12], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.bezier(0.2, 0.75, 0.3, 1),
            });
            const active = activeIndex === i;
            const dim = activeIndex >= 0 && !active ? 0.42 : 1;
            const scale = active ? 1.05 : 1;
            return (
              <div
                key={mode.id}
                style={{
                  position: 'absolute',
                  left: x,
                  top: CARD_Y,
                  width: CARD_W,
                  height: CARD_H,
                  opacity: land * dim,
                  transform: `translateY(${(1 - land) * 28}px) scale(${scale})`,
                  transformOrigin: 'center bottom',
                  background: theme.card,
                  borderRadius: 22,
                  boxShadow: active
                    ? `0 0 0 4px ${theme.accent}, 0 18px 40px rgba(16,45,41,0.16)`
                    : '0 10px 28px rgba(16,45,41,0.08)',
                  overflow: 'hidden',
                  padding: '28px 32px 24px',
                }}
              >
                <div
                  style={{
                    fontFamily: MONO,
                    fontSize: 15,
                    letterSpacing: '0.16em',
                    color: theme.inkSoft,
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div
                  style={{
                    fontFamily: SERIF,
                    fontSize: 48,
                    fontWeight: 600,
                    color: theme.ink,
                    marginTop: 10,
                    lineHeight: 1.1,
                  }}
                >
                  {mode.title}
                </div>
                <div
                  style={{
                    marginTop: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <Img
                    src={staticFile(`textures/live/${mode.file}`)}
                    style={{height: 28, width: 'auto', display: 'block', opacity: 0.92}}
                  />
                  <div
                    style={{
                      fontFamily: '"Hiragino Sans GB", "PingFang SC", sans-serif',
                      fontSize: 22,
                      color: theme.inkSoft,
                    }}
                  >
                    {mode.detail}
                  </div>
                </div>
                {active ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: 32,
                      right: 32,
                      bottom: 18,
                      height: 5,
                      borderRadius: 3,
                      background: theme.accent,
                    }}
                  />
                ) : null}
              </div>
            );
          })}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
