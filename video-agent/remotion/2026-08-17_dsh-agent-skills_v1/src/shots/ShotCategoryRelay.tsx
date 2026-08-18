// shot-category-relay — 改配自 video-shotcraft word-relay-geometry
// （demos/typography/word-relay-geometry/WordRelayGeometry.tsx）。
// 保留命门：三段时窗带重叠交接（非硬切）；描边先到位、填充左起 clip 揭示；
// 三实线圆 trim 相位差 0.06；第三词唯一 sheen 扫光+收白升格；出场缩小到 0.86 淡出；确定性 rand 微尘。
// 改配：三词换中文类别（对齐旁白句界 79.2/86.7/91.7/95.9 → 时窗 [0,0.45]/[0.42,0.76]/[0.73,1]），
// 每段右侧配真实目录名芯片瀑布（4/5/2 条），词布局左移让出芯片区；501f 窗口。
import React from 'react';
import {DesignStage, E, lerp, rand, seg, useLocalT} from '../lib/Motion';
import {C, FONT, MONO} from '../theme';

export const SHOT_CATEGORY_RELAY_DURATION = 587;

const CIRC_R = 64;

const PARTS = Array.from({length: 20}, (_, i) => ({
  size: 1 + rand(i * 3) * 1.4,
  x: rand(i) * 100,
  ph: rand(i + 40),
  sp: 0.5 + rand(i + 80) * 0.8,
}));

type Geom = {x: number; r: number; dash?: boolean; d?: number};
const SLOTS: {
  label: string;
  count: string;
  chips: string[];
  geom: Geom[];
  t0: number;
  t1: number;
}[] = [
  {
    label: '工程交付',
    count: '×4',
    chips: ['dsh-code-review 代码评审', 'dsh-pre-push-checks 推送前检查', 'dsh-merging-stacked-prs 多层 PR 合并', 'dsh-find-simplifications 代码简化'],
    geom: [{x: 0, r: CIRC_R + 20, dash: true}],
    t0: 0.0,
    t1: 0.35,
  },
  {
    label: '文档治理',
    count: '×5',
    chips: ['dsh-doc-standards 文档标准', 'dsh-doc-site-sync 文档网站同步', 'dsh-prose-standard 文字规范', 'dsh-translate-docs 中英文翻译', 'dsh-trim-cot-leakage 推理残留清理'],
    geom: [
      {x: -86, r: 50, d: 0},
      {x: 0, r: 50, d: 0.06},
      {x: 86, r: 50, d: 0.12},
    ],
    t0: 0.33,
    t1: 0.76,
  },
  {
    label: '项目运营',
    count: '×2',
    chips: ['dsh-archive-agent-notes Agent Notes 归档', 'record-browser-gif 浏览器 GIF 录制'],
    geom: [],
    t0: 0.73,
    t1: 1.0,
  },
];

export const ShotCategoryRelay: React.FC = () => {
  const t = useLocalT(SHOT_CATEGORY_RELAY_DURATION);
  return (
    <DesignStage bg="transparent">
      {/* 微尘粒子：缓慢上浮 loop + 呼吸闪烁（确定性 rand） */}
      {PARTS.map((p, i) => {
        const y = (1 - ((t * p.sp + p.ph) % 1)) * 110 - 5;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              width: p.size,
              height: p.size,
              borderRadius: '50%',
              background: '#fff',
              left: `${p.x}%`,
              top: `${y}%`,
              opacity: 0.1 + 0.16 * Math.sin((t * 3 + p.ph) * Math.PI * 2) ** 2,
            }}
          />
        );
      })}

      {SLOTS.map(({label, count, chips, geom, t0, t1}, i) => {
        const isLast = i === SLOTS.length - 1;
        const tin = seg(t, t0, t0 + 0.05, E.outCubic);
        const tout = isLast ? 0 : seg(t, t1 - 0.04, t1, E.inQuad);
        const alive = tin > 0 && tout < 1;

        const fillp = seg(t, t0 + 0.04, t0 + 0.13, E.inOutCubic);
        const sh = seg(t, t0 + 0.04, t0 + 0.14, E.outQuad);
        const sweep = seg(t, t0 + 0.06, t0 + 0.19, E.inOutCubic);
        const white = seg(t, t0 + 0.2, t0 + 0.25, E.outQuad);

        if (!alive) return null;
        return (
          <div key={label} style={{position: 'absolute', inset: 0, opacity: tin * (1 - tout)}}>
            {/* 词组几何：左区（x 中心 132，设计坐标） */}
            <svg viewBox="-240 -135 480 270" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
              <g transform="translate(-104, -6)">
                {geom.map((g, k) => {
                  if (g.dash) {
                    const grow = seg(t, t0 + 0.01, t0 + 0.1, E.outCubic);
                    return (
                      <circle
                        key={k}
                        cx={g.x}
                        cy={0}
                        r={g.r}
                        fill="none"
                        stroke="#4d5a70"
                        strokeWidth={1.1}
                        strokeDasharray="5 7"
                        opacity={grow * (1 - tout)}
                        transform={`rotate(${-90 + t * 30}) scale(${lerp(grow, 0.4, 1)})`}
                      />
                    );
                  }
                  const trim =
                    seg(t, t0 + 0.02 + (g.d || 0), t0 + 0.11 + (g.d || 0), E.outCubic) -
                    seg(t, t1 - 0.05, t1, E.inQuad) * (isLast ? 0 : 1);
                  return (
                    <circle
                      key={k}
                      cx={g.x}
                      cy={0}
                      r={g.r}
                      fill="none"
                      stroke="#4d5a70"
                      strokeWidth={1.1}
                      pathLength={1}
                      strokeDasharray="1"
                      strokeDashoffset={1 - Math.max(0, trim)}
                      transform="rotate(-90)"
                    />
                  );
                })}
              </g>
            </svg>

            {/* 类别词：outline 打底 + fill/sheen 叠层（demo 双层文字语法） */}
            <div
              style={{
                position: 'absolute',
                left: 136,
                top: 128,
                transform: `translate(-50%,-52%) scale(${lerp(tout, 1, 0.86)})`,
                fontFamily: FONT,
                fontSize: 42,
                fontWeight: 800,
                lineHeight: 1,
                whiteSpace: 'nowrap',
                letterSpacing: 2,
              }}
            >
              <div style={{color: 'transparent', WebkitTextStroke: '1px #6a7186', opacity: isLast ? 1 - sh : 1 - fillp * 0.75}}>
                {label}
              </div>
              {isLast ? (
                <>
                  <div style={{position: 'absolute', inset: 0, color: '#fff', opacity: white, textShadow: `0 0 ${white * 16}px rgba(255,255,255,.3)`}}>
                    {label}
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      color: 'transparent',
                      backgroundImage: 'linear-gradient(100deg,#585f72 0%,#8d95aa 38%,#ffffff 50%,#8d95aa 62%,#585f72 100%)',
                      backgroundSize: '280% 100%',
                      WebkitBackgroundClip: 'text',
                      backgroundClip: 'text',
                      opacity: sh * (1 - white),
                      backgroundPosition: `${lerp(sweep, 100, 0)}% 0`,
                    }}
                  >
                    {label}
                  </div>
                </>
              ) : (
                <div style={{position: 'absolute', inset: 0, color: '#fff', clipPath: `inset(-20% ${(1 - fillp) * 100}% -20% 0)`}}>
                  {label}
                </div>
              )}
              <div style={{marginTop: 10, fontFamily: MONO, fontSize: 13, color: i === 2 ? C.amber : C.cyan, textAlign: 'center', letterSpacing: 3, opacity: fillp > 0.4 || sh > 0.4 ? 1 : 0}}>
                {count} SKILLS
              </div>
            </div>

            {/* 真实目录名芯片瀑布（右区） */}
            <div style={{position: 'absolute', left: 252, top: 52, width: 210}}>
              {chips.map((chip, k) => {
                const cin = seg(t, t0 + 0.05 + k * 0.028, t0 + 0.09 + k * 0.028, E.outCubic);
                const [dir, ...zhParts] = chip.split(' ');
                const zh = zhParts.join(' ');
                return (
                  <div
                    key={chip}
                    style={{
                      marginBottom: 6,
                      padding: '5px 8px',
                      borderRadius: 5,
                      border: '1px solid rgba(255,255,255,.1)',
                      background: 'rgba(17,24,32,.92)',
                      opacity: cin * (1 - tout),
                      transform: `translateY(${(1 - cin) * 10}px)`,
                    }}
                  >
                    <div style={{fontFamily: MONO, fontSize: 7.5, color: i === 2 ? C.amber : C.cyan, letterSpacing: 0.2}}>{dir}</div>
                    <div style={{fontFamily: FONT, fontSize: 9.5, color: C.text, fontWeight: 650, marginTop: 2}}>{zh}</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </DesignStage>
  );
};
