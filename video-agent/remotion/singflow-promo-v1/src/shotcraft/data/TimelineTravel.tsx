// Adapted from video-shotcraft demos/data/timeline-travel/TimelineTravel.tsx
import React from 'react';
import {Easing, Img, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {theme} from '../../theme';

const W = 1920;
const AXIS_Y = 700;
const TICK_GAP = 1400;
const TICKS = [
  {label: '词组', x: 960, src: 'textures/live/loop-full.png'},
  {label: '整句', x: 960 + TICK_GAP, src: 'textures/live/hero-full.png'},
  {label: '多句', x: 960 + TICK_GAP * 2, src: 'textures/live/multi-full.png'},
  {label: '唱顺', x: 960 + TICK_GAP * 3, src: 'textures/live/sing-full.png'},
];
const WORLD_W = 960 + TICK_GAP * 3 + 960;
const TRAVEL_START = 12;
const TRAVEL_END = 104;
const ZOOM_END = 114;
const CARD_W = 420;
const CARD_H = 236;

const camXAt = (f: number): number => {
  const total = TICKS[3].x - 960;
  const t = interpolate(f, [TRAVEL_START, TRAVEL_END], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eased = interpolate(t, [0, 0.15, 0.88, 1], [0, 0.055, 0.9, 1], {
    easing: Easing.inOut(Easing.quad),
  });
  return eased * total;
};

const popFrameOf = (tickX: number): number => {
  for (let f = TRAVEL_START; f <= TRAVEL_END; f++) {
    if (camXAt(f) >= tickX - 960) return f;
  }
  return TRAVEL_END;
};

const TickStop: React.FC<{i: number; frame: number}> = ({i, frame}) => {
  const tick = TICKS[i];
  const pop = popFrameOf(tick.x) - 6;
  const s = spring({
    frame: frame - pop,
    fps: 30,
    config: {damping: 11, stiffness: 160, mass: 0.9},
    durationInFrames: 26,
  });
  const appeared = frame >= pop;

  return (
    <div style={{position: 'absolute', left: tick.x, top: 0}}>
      <div
        style={{
          position: 'absolute',
          left: -3,
          top: AXIS_Y - 28,
          width: 6,
          height: 56,
          background: theme.ink,
          borderRadius: 3,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -80,
          top: AXIS_Y + 44,
          width: 160,
          textAlign: 'center',
          fontFamily: '"Hiragino Sans GB", "PingFang SC", sans-serif',
          fontWeight: 800,
          fontSize: 40,
          color: theme.ink,
        }}
      >
        {tick.label}
      </div>
      {appeared ? (
        <div
          style={{
            position: 'absolute',
            left: -CARD_W / 2,
            top: AXIS_Y - 36 - CARD_H,
            transform: `scaleY(${s}) scaleX(${0.6 + 0.4 * s})`,
            transformOrigin: '50% 100%',
            opacity: Math.min(1, s * 2),
            borderRadius: 16,
            overflow: 'hidden',
            boxShadow: '0 18px 40px rgba(16,45,41,0.16)',
            border: `1px solid ${theme.line}`,
          }}
        >
          <Img src={staticFile(tick.src)} style={{width: CARD_W, height: CARD_H, objectFit: 'cover', objectPosition: 'center 35%', display: 'block'}} />
        </div>
      ) : null}
    </div>
  );
};

export const TimelineTravel: React.FC = () => {
  const frame = useCurrentFrame();
  const camX = camXAt(frame);
  const zoom = interpolate(frame, [TRAVEL_END, ZOOM_END], [1, 1.28], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{width: W, height: 1080, background: theme.paper, overflow: 'hidden', position: 'relative'}}>
      <div style={{width: W, height: 1080, transform: `scale(${zoom})`, transformOrigin: '50% 62%'}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: WORLD_W, height: 1080, transform: `translateX(${-camX}px)`}}>
          <div
            style={{
              position: 'absolute',
              left: 200,
              top: AXIS_Y - 3,
              width: WORLD_W - 400,
              height: 6,
              background: theme.line,
              borderRadius: 3,
            }}
          />
          {Array.from({length: 22}).map((_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 960 + i * (TICK_GAP / 5) - 2,
                top: AXIS_Y - 12,
                width: 4,
                height: 24,
                background: theme.line,
                borderRadius: 2,
              }}
            />
          ))}
          {TICKS.map((_, i) => (
            <TickStop key={i} i={i} frame={frame} />
          ))}
        </div>
      </div>
    </div>
  );
};
