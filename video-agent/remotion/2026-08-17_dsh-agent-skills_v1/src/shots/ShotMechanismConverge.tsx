// shot-mechanism-converge — 改配自 video-shotcraft bezier-source-converge-merge
// （demos/ui-entrance/bezier-source-converge-merge/BezierSourceConvergeMerge.tsx）。
// 保留命门：四曲线错峰 draw-on（0.045 错峰 outQuad）；节点沿真实弧长滑行三段式吸入
// （44→15→0，拐点 0.75）；数据包整数周期 + 相位差 0.13、中段最亮；吞并后曲线自起点反向擦除；
// 徽标 outBack +12% 接收脉冲；预计算弧长表确定性渲染。
// 改配：四来源换官方 rank 层级代表（project-dsh/project-agents/user/bundled），
// 徽标 SKILL REGISTRY；尾字幕换“Provider·Scope·缓存·动态刷新”；
// 汇聚段占前 168f，其后官方六级 rank 表（标注重绘）浮入；318f 窗口。
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {DesignStage, E, lerp, seg} from '../lib/Motion';
import {C, FONT, MONO} from '../theme';

const CONVERGE_FRAMES = 168;

const SANS = FONT;
const TXT = '#EDF2F6';
const DIM = '#5d6a78';
const LINE = '#2B3946';
const ACCENT = '#FFD166';
const ACCENT_WASH = 'rgba(255,209,102,.14)';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const h2r = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (p: number, a: string, b: string) => {
  const A = h2r(a), B = h2r(b), q = clamp01(p);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * q)},${Math.round(A[1] + (B[1] - A[1]) * q)},${Math.round(A[2] + (B[2] - A[2]) * q)})`;
};

const XC = 332, YC = 120;

const SRCS = [
  {y: 36, tag: 'project-dsh', c: '#EDF2F6'},
  {y: 92, tag: 'project-agents', c: '#B9C6D2'},
  {y: 148, tag: 'user', c: '#8FA0AF'},
  {y: 204, tag: 'bundled', c: '#6E7E8C'},
];

type Pt = {x: number; y: number};

const cubic = (y0: number, u: number): Pt => {
  const v = 1 - u;
  return {
    x: v * v * v * 74 + 3 * v * v * u * 186 + 3 * v * u * u * 214 + u * u * u * XC,
    y: v * v * v * y0 + 3 * v * v * u * y0 + 3 * v * u * u * YC + u * u * u * YC,
  };
};

const SAMPLES = 1600;
const LINE_LEN = 96;
const mkPathGeom = (y0: number) => {
  const cum: number[] = [0];
  let px = 74, py = y0, acc = 0;
  for (let k = 1; k <= SAMPLES; k++) {
    const p = cubic(y0, k / SAMPLES);
    acc += Math.hypot(p.x - px, p.y - py);
    cum.push(acc);
    px = p.x; py = p.y;
  }
  const len = LINE_LEN + acc;
  const pointAt = (s: number): Pt => {
    const sc = Math.max(0, Math.min(len, s));
    if (sc <= LINE_LEN) return {x: -22 + sc, y: y0};
    const target = sc - LINE_LEN;
    let lo = 0, hi = SAMPLES;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1; else hi = mid;
    }
    const i = Math.max(1, lo);
    const s0 = cum[i - 1], s1 = cum[i];
    const u = (i - 1 + (s1 > s0 ? (target - s0) / (s1 - s0) : 0)) / SAMPLES;
    return cubic(y0, u);
  };
  let f0 = 0.2;
  for (let k = 1; k <= 40; k++) {
    const q = k / 40;
    if (pointAt(len * q).x >= 74) { f0 = q; break; }
  }
  return {len, pointAt, f0};
};

const GEOMS = SRCS.map((s) => mkPathGeom(s.y));

const CAP_WORDS = ['Provider', 'Scope', '缓存', '动态刷新'];
const CAP_ST = 0.78 / CAP_WORDS.length;
const CAP_WIN = CAP_ST * 1.5;

const RANKS = [
  ['100', 'project-dsh', '<项目>/.dsh/skills'],
  ['200', 'project-agents', '<项目>/.agents/skills'],
  ['300', 'custom', 'customSkillDirs'],
  ['400', 'user-dsh', '<dshHome>/skills'],
  ['500', 'user-agents', '<agentsHome>/skills'],
  ['600', 'bundled', 'bundledSkillDir'],
] as const;

const Converge: React.FC<{t: number}> = ({t}) => {
  const conv = seg(t, 0.34, 0.74, E.inOutCubic);
  const erase = seg(t, 0.78, 0.9, E.outQuad);
  const pkCycle = (seg(t, 0.1, 0.74, E.linear) * 2) % 1;
  const bp = seg(t, 0.16, 0.26, E.outCubic);
  const badgeScale = lerp(bp, 0.7, 1) * (1 + seg(t, 0.7, 0.78, E.outBack) * 0.12 - seg(t, 0.78, 0.86, E.outQuad) * 0.12);
  const capShow = seg(t, 0.84, 0.9);
  const capInn = seg(t, 0.84, 1);

  return (
    <div style={{position: 'absolute', left: 12, top: 24, width: 440, height: 240}}>
      <svg width={440} height={240} viewBox="0 0 440 240" style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        {SRCS.map((s, i) => {
          const {len} = GEOMS[i];
          const draw = seg(t, 0.04 + i * 0.045, 0.04 + i * 0.045 + 0.17, E.outQuad);
          const off = erase > 0 ? -erase * len : len * (1 - draw);
          return (
            <path
              key={i}
              d={`M -22,${s.y} L 74,${s.y} C 186,${s.y} 214,${YC} ${XC},${YC}`}
              fill="none"
              stroke="#93A6B5"
              strokeWidth={1.2}
              strokeDasharray={len}
              strokeDashoffset={off.toFixed(1)}
              opacity={(draw * (1 - clamp01((erase - 0.85) / 0.15))).toFixed(3)}
            />
          );
        })}
      </svg>

      <div style={{position: 'absolute', left: 0, top: 0, width: 440, height: 240}}>
        {SRCS.map((s, i) => {
          const {len, pointAt, f0} = GEOMS[i];
          const tt = conv;
          const frac = f0 + (1 - f0) * tt;
          const pt = pointAt(len * frac);
          const size = tt < 0.75 ? lerp(tt / 0.75, 44, 15) : lerp((tt - 0.75) / 0.25, 15, 0);
          const appear = seg(t, 0.02 + i * 0.04, 0.02 + i * 0.04 + 0.1, E.outCubic);
          const pf = f0 + (1 - f0) * ((pkCycle + i * 0.13) % 1);
          const q = pointAt(len * pf);
          const pkOn = seg(t, 0.1, 0.16) * (1 - seg(t, 0.7, 0.76));
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  borderRadius: '50%',
                  background: '#141C25',
                  border: `1px solid ${LINE}`,
                  boxSizing: 'border-box',
                  boxShadow: '0 3px 12px rgba(0,0,0,.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  lineHeight: 1,
                  fontFamily: MONO,
                  color: s.c,
                  letterSpacing: 0.2,
                  willChange: 'transform',
                  width: Math.max(0.1, size),
                  height: Math.max(0.1, size),
                  transform: `translate(${(pt.x - size / 2).toFixed(2)}px,${(pt.y - size / 2).toFixed(2)}px) scale(${appear.toFixed(3)})`,
                  fontSize: `${Math.max(3.4, size * 0.16).toFixed(1)}px`,
                  opacity: (appear * (tt > 0.92 ? clamp01((1 - tt) / 0.08) : 1)).toFixed(3),
                }}
              >
                {s.tag}
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  border: `1.5px solid ${ACCENT}`,
                  boxSizing: 'border-box',
                  background: ACCENT_WASH,
                  transform: `translate(${(q.x - 3.5).toFixed(2)}px,${(q.y - 3.5).toFixed(2)}px)`,
                  opacity: (pkOn * (1 - Math.abs(((pkCycle + i * 0.13) % 1) - 0.5) * 0.6)).toFixed(3),
                }}
              />
            </React.Fragment>
          );
        })}
      </div>

      <div
        style={{
          position: 'absolute',
          width: 44,
          height: 44,
          borderRadius: '50%',
          background: '#141C25',
          border: `1px solid ${ACCENT}88`,
          boxSizing: 'border-box',
          boxShadow: `0 0 22px ${ACCENT}33`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          left: XC - 22,
          top: YC - 22,
          opacity: bp,
          transform: `scale(${badgeScale})`,
        }}
      >
        <svg width={16} height={16} viewBox="0 0 24 24">
          <path d="M12 0.8 L14.3 9.7 L23.2 12 L14.3 14.3 L12 23.2 L9.7 14.3 L0.8 12 L9.7 9.7 Z" fill={ACCENT} />
        </svg>
        <div style={{fontFamily: MONO, fontSize: 4.6, color: TXT, marginTop: 2, letterSpacing: 0.4}}>SKILL REGISTRY</div>
      </div>

      <div style={{position: 'absolute', display: 'flex', alignItems: 'baseline', whiteSpace: 'nowrap', left: XC - 78, top: YC + 34, opacity: capShow}}>
        {CAP_WORDS.map((w, i) => {
          const q = clamp01((capInn - i * CAP_ST) / CAP_WIN);
          return (
            <span
              key={i}
              style={{
                font: `600 12px/1.25 ${SANS}`,
                color: mix(q, DIM, TXT),
                letterSpacing: (-0.03 * (1 - q)).toFixed(4) + 'em',
                marginRight: i === CAP_WORDS.length - 1 ? 0 : 6,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const ShotMechanismConverge: React.FC = () => {
  const frame = useCurrentFrame();
  const t = Math.min(1, frame / (CONVERGE_FRAMES - 1));
  const tableIn = seg(Math.min(1, frame / 321), 0.52, 0.62, E.outCubic);

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <DesignStage bg="transparent">
        <Converge t={t} />
      </DesignStage>
      {/* 官方六级发现优先级（依据官方文档重绘）——汇聚完成后浮入右侧 */}
      <div
        style={{
          position: 'absolute',
          right: 96,
          top: 168,
          width: 640,
          borderRadius: 20,
          border: `1px solid ${C.line}`,
          background: 'rgba(13,19,26,.96)',
          boxShadow: '0 30px 80px rgba(0,0,0,.5)',
          opacity: tableIn,
          transform: `translateY(${(1 - tableIn) * 46}px)`,
          overflow: 'hidden',
        }}
      >
        <div style={{height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: `1px solid ${C.line}`}}>
          <span style={{fontFamily: FONT, fontSize: 23, fontWeight: 750, color: C.text}}>六级本地发现优先级</span>
          <span style={{fontFamily: MONO, fontSize: 14, color: C.muted}}>RANK 100 → 600</span>
        </div>
        {RANKS.map(([rank, source, root], i) => {
          const rowIn = seg(Math.min(1, frame / 321), 0.56 + i * 0.035, 0.62 + i * 0.035, E.outCubic);
          return (
            <div
              key={rank}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '10px 24px',
                borderBottom: i === RANKS.length - 1 ? 'none' : '1px solid rgba(43,57,70,.55)',
                opacity: rowIn,
                transform: `translateX(${(1 - rowIn) * 26}px)`,
              }}
            >
              <span style={{fontFamily: MONO, fontSize: 18, color: C.amber, width: 52}}>{rank}</span>
              <span style={{fontFamily: MONO, fontSize: 18, color: C.text, width: 190}}>{source}</span>
              <span style={{fontFamily: MONO, fontSize: 15, color: C.muted}}>{root}</span>
            </div>
          );
        })}
        <div style={{padding: '9px 24px 12px', fontFamily: FONT, fontSize: 14, color: C.muted}}>
          依据官方 skills 子系统文档重绘｜非网页截图
        </div>
      </div>
    </AbsoluteFill>
  );
};
