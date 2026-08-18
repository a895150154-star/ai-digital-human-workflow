// Adapted from video-shotcraft template/src/aifl/live/SceneFlyIn.tsx
// Deal physics kept. Faces are real SINGFLOW cutouts at their live page slots.
import React from 'react';
import {Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {PageCam, type CamKey} from '../../lib/PageCam';
import layout from '../../live-layout.json';

const PAGE_H = layout.hero.pageH;
const HOVER_H = 40;
const SETTLE_EASE = Easing.bezier(0.3, 0, 0.25, 1.15);
const DIVE_EASE = Easing.bezier(0.3, 0, 0.2, 1);
const PILE = {x: 1648, y: 18};
const DEAL_START = 36;
const STACK_STEP = 6;
const N_CARDS = 4;
const METAL_FADE = [20, 42] as const;
const {panel, speed, listening, summary} = layout.speed;

const slots = [
  {file: panel.file, x: panel.x, y: panel.y, w: panel.w, h: panel.h},
  {file: speed.file, x: speed.x, y: speed.y, w: speed.w, h: speed.h},
  {file: listening.file, x: listening.x, y: listening.y, w: listening.w, h: listening.h},
  {file: summary.file, x: summary.x, y: summary.y, w: summary.w, h: summary.h},
];

const grid = slots.map((c, k) => ({
  ...c,
  cue: DEAL_START + 4 * k - 0.0792 * k * (k - 1),
  px: PILE.x + (((k * 7) % 9) - 4) * 2,
  py: PILE.y + (((k * 5) % 7) - 3) * 2,
  protZ: ((k * 11) % 7) - 3,
  pz: (N_CARDS - k) * STACK_STEP,
}));

const PILE_CX = PILE.x + 70;
const PILE_CY = PILE.y + 40;
const PANEL_CX = panel.x + panel.w / 2;
const PANEL_CY = panel.y + panel.h / 2;

const CAM_KEYS: CamKey[] = [
  {frame: 0, cx: PILE_CX - 20, cy: PILE_CY + 30, zoom: 2.15, rotX: 28, rotY: -24, rotZ: 6, persp: 1100},
  {frame: 28, cx: PILE_CX + 16, cy: PILE_CY + 16, zoom: 2.0, rotX: 22, rotY: 18, rotZ: -4, persp: 1100},
  {frame: 56, cx: PANEL_CX, cy: PANEL_CY + 20, zoom: 1.55, rotX: 6, rotY: 0, rotZ: 0, persp: 1300},
  {frame: 90, cx: PANEL_CX, cy: PANEL_CY + 10, zoom: 1.48, rotX: 0, rotY: 0, rotZ: 0, persp: 1300},
  {frame: 180, cx: PANEL_CX - 8, cy: PANEL_CY, zoom: 1.58, rotX: 0, rotY: 0, rotZ: 0, persp: 1300},
];

export const DeckDealFlyin: React.FC = () => {
  const frame = useCurrentFrame();
  const pressDown = interpolate(frame, [0, 10, 18], [0, 48, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.3, 1),
  });
  const topPull = interpolate(frame, [8, 18, 28], [0, 30, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.3, 0, 0.2, 1),
  });

  return (
    <PageCam
      src="textures/live/hero-full.png"
      pageH={PAGE_H}
      keys={CAM_KEYS}
      ease={Easing.bezier(0.33, 0, 0.15, 1)}
    >
      {frame < METAL_FADE[1] ? (
        <div
          style={{
            position: 'absolute',
            left: -3000,
            top: -3000,
            width: 9000,
            height: 9000,
            opacity: interpolate(frame, [METAL_FADE[0], METAL_FADE[1]], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            background: [
              `radial-gradient(1300px 900px at ${3000 + PILE_CX}px ${3000 + PILE_CY}px, rgba(255,214,150,0.20), rgba(255,190,120,0.06) 40%, transparent 68%)`,
              'repeating-linear-gradient(100deg, rgba(255,255,255,0.028) 0px, rgba(255,255,255,0.028) 1px, transparent 2px, transparent 7px)',
              'repeating-linear-gradient(100deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 2px, transparent 4px, transparent 13px)',
              'linear-gradient(115deg, #2a2d33 0%, #383c44 28%, #22242a 55%, #33363e 78%, #1d1f24 100%)',
            ].join(', '),
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {grid.map((c, i) => {
        const {cue} = c;
        const radius = i === 0 ? 14 : 10;
        const diveT = interpolate(frame, [cue, cue + 8], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: DIVE_EASE,
        });
        const settleT = interpolate(frame, [cue + 8, cue + 12], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: SETTLE_EASE,
        });
        const anticipateY = i === 0 ? -topPull : pressDown * 0.35;
        const dx = (c.px - c.x) * (1 - diveT);
        const dy = (c.py - c.y + anticipateY) * (1 - diveT);
        const rotFlight = c.protZ * (1 - diveT);
        const arc = Math.sin(diveT * Math.PI) * 90;
        const zDive = interpolate(diveT, [0, 1], [c.pz, HOVER_H]) + arc;
        const z = frame < cue ? c.pz : zDive * (1 - settleT);
        const dealScale = 1 + Math.sin(diveT * Math.PI) * 0.06;
        const press = interpolate(frame, [cue + 10, cue + 11, cue + 12], [1, 0.996, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const scale = dealScale * press;
        const landed = frame >= cue + 12;
        const inPile = frame < cue;
        const transform = landed
          ? 'translate3d(0px, 0px, 0px)'
          : inPile
            ? `translate3d(${c.px - c.x}px, ${c.py - c.y + anticipateY}px, ${c.pz}px) rotateZ(${c.protZ}deg)`
            : `translate3d(${dx}px, ${dy}px, ${z}px) rotateZ(${rotFlight}deg) scale(${scale})`;
        const shadow = landed
          ? '0 2px 6px rgba(60,45,30,.08)'
          : inPile
            ? '0 1px 3px rgba(60,45,30,.14)'
            : `0 ${36 - 30 * settleT}px ${70 - 60 * settleT}px rgba(60,45,30,${0.3 - 0.22 * settleT})`;
        const showGhost = diveT > 0.02 && diveT < 0.98;
        const ghostLagX = (c.px - c.x) * 0.05;
        const ghostLagY = (c.py - c.y) * 0.05;
        const face = (
          <Img
            src={staticFile(`textures/live/${c.file}`)}
            style={{position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block'}}
          />
        );

        return (
          <div key={c.file} style={{transformStyle: 'preserve-3d'}}>
            {showGhost ? (
              <div
                style={{
                  position: 'absolute',
                  left: c.x,
                  top: c.y,
                  width: c.w,
                  height: c.h,
                  transform: `translate3d(${dx + ghostLagX}px, ${dy + ghostLagY}px, ${z}px) rotateZ(${rotFlight}deg) scale(${scale})`,
                  transformOrigin: 'center center',
                  opacity: 0.25 * (1 - diveT),
                  filter: 'blur(6px)',
                  borderRadius: radius,
                  overflow: 'hidden',
                  pointerEvents: 'none',
                }}
              >
                {face}
              </div>
            ) : null}
            <div
              style={{
                position: 'absolute',
                left: c.x,
                top: c.y,
                width: c.w,
                height: c.h,
                transform,
                transformOrigin: 'center center',
                boxShadow: shadow,
                borderRadius: radius,
                overflow: 'hidden',
              }}
            >
              {face}
            </div>
          </div>
        );
      })}
    </PageCam>
  );
};
