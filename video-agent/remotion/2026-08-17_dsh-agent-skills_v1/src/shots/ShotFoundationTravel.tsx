// shot-foundation-travel — 改配自 video-shotcraft timeline-travel（demos/data/timeline-travel/TimelineTravel.tsx）。
// 保留命门：变速曲线断点 [0,0.15,0.88,1]→[0,0.055,0.9,1]（缓起—冲刺—末 12% 急刹）；
// 卡片提前 6f spring 弹立（damping 11 明显过冲、底边为轴）；次刻度小点保留速度参照；
// 急停后推近 1→1.28（out cubic）并保证末段静止 ≥30f。
// 改配：五刻度换 发现/路由/加载/更新/会话记录；暖纸底明亮收束章节；277f 窗口
// （TRAVEL 12→180，ZOOM →195，静止 82f）。
import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame} from 'remotion';
import {C, FONT, MONO, SERIF} from '../theme';

const W = 1920;
const AXIS_Y = 660;
const TICK_GAP = 1150;
const TICKS = [
  {label: '发现', en: 'DISCOVER', note: 'Provider 注册\n扫描各根目录', x: 960},
  {label: '路由', en: 'ROUTE', note: '分层合并\nrank 裁决重名', x: 960 + TICK_GAP},
  {label: '加载', en: 'LOAD', note: '按需重读正文\n不缓存全文', x: 960 + TICK_GAP * 2},
  {label: '更新', en: 'REFRESH', note: 'watcher 监视\nskills/change 失效', x: 960 + TICK_GAP * 3},
  {label: '会话记录', en: 'SESSION', note: '目录与执行\n写入事件流', x: 960 + TICK_GAP * 4},
];
const WORLD_W = 960 + TICK_GAP * 4 + 960;

const TRAVEL_START = 12;
const TRAVEL_END = 175;
const ZOOM_END = 190;

const camXAt = (f: number): number => {
  const total = TICKS[4].x - 960;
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

const CARD_W = 380;
const CARD_H = 235;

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
  const isLast = i === TICKS.length - 1;

  return (
    <div style={{position: 'absolute', left: tick.x, top: 0}}>
      <div style={{position: 'absolute', left: -3, top: AXIS_Y - 28, width: 6, height: 56, background: C.paperInk, borderRadius: 3}} />
      <div style={{position: 'absolute', left: -110, top: AXIS_Y + 44, width: 220, textAlign: 'center', fontFamily: SERIF, fontWeight: 800, fontSize: 44, color: C.paperInk}}>
        {tick.label}
      </div>
      {appeared && (
        <div
          style={{
            position: 'absolute',
            left: -CARD_W / 2,
            top: AXIS_Y - 36 - CARD_H,
            width: CARD_W,
            height: CARD_H,
            transform: `scaleY(${s}) scaleX(${0.6 + 0.4 * s})`,
            transformOrigin: '50% 100%',
            opacity: Math.min(1, s * 2),
            borderRadius: 20,
            border: `1px solid ${isLast ? C.coral : 'rgba(17,26,34,.14)'}`,
            background: '#FFFDF8',
            boxShadow: '0 22px 54px rgba(17,26,34,.14)',
            padding: '26px 30px',
            boxSizing: 'border-box',
          }}
        >
          <div style={{fontFamily: MONO, fontSize: 17, color: isLast ? C.coral : '#7891A5', letterSpacing: 2}}>
            {String(i + 1).padStart(2, '0')} · {tick.en}
          </div>
          <div style={{fontFamily: FONT, fontSize: 40, fontWeight: 800, color: C.paperInk, marginTop: 14}}>{tick.label}</div>
          <div style={{fontFamily: FONT, fontSize: 21, color: '#66727d', marginTop: 12, lineHeight: 1.4, whiteSpace: 'pre-line'}}>{tick.note}</div>
        </div>
      )}
    </div>
  );
};

export const ShotFoundationTravel: React.FC = () => {
  const frame = useCurrentFrame();
  const camX = camXAt(frame);
  const zoom = interpolate(frame, [TRAVEL_END, ZOOM_END], [1, 1.28], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{width: W, height: 1080, background: C.paper, overflow: 'hidden', position: 'relative'}}>
      <div style={{width: W, height: 1080, transform: `scale(${zoom})`, transformOrigin: '72% 55%'}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: WORLD_W, height: 1080, transform: `translateX(${-camX}px)`}}>
          <div style={{position: 'absolute', left: 200, top: AXIS_Y - 3, width: WORLD_W - 400, height: 6, background: 'rgba(17,26,34,.2)', borderRadius: 3}} />
          {Array.from({length: 24}).map((_, i) => (
            <div key={i} style={{position: 'absolute', left: 960 + i * (TICK_GAP / 5) - 2, top: AXIS_Y - 12, width: 4, height: 24, background: 'rgba(17,26,34,.22)', borderRadius: 2}} />
          ))}
          {TICKS.map((_, i) => (
            <TickStop key={i} i={i} frame={frame} />
          ))}
        </div>
      </div>
      <div style={{position: 'absolute', top: 84, left: 0, width: '100%', textAlign: 'center'}}>
        <div style={{fontFamily: SERIF, fontSize: 58, fontWeight: 800, color: C.paperInk}}>Agent Skills 的底座，搭好了</div>
        <div style={{marginTop: 14, fontFamily: MONO, fontSize: 20, color: '#7891A5', letterSpacing: 3}}>DISCOVER → ROUTE → LOAD → REFRESH → SESSION</div>
      </div>
    </div>
  );
};
