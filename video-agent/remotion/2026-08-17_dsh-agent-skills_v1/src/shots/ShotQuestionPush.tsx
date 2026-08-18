// shot-question-push — 改配自 video-shotcraft tension-camera-moves C 式 slow-push-in
// （demos/camera/tension-camera-moves/SlowPushIn.tsx）。
// 保留命门：scale 1.00→1.14 用 Easing.in(quad) 匀加速（前段几乎不可察）；
// 暗角 opacity 0→0.5 同曲线；顶点零过渡硬切（由下一场景承担亮场释放）；全片 C 式仅此一次。
// 改配：被推近内容层换成三张问题卡串行接力（waterfall 进 / nudge 出），330f 窗口等比重标。
import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {C, FONT, MONO, SERIF} from '../theme';

const PUSH_END = 319;

const QUESTIONS = [
  {tag: 'Q_01', title: '发布流程', body: 'AI 能不能自己触发发布流程？', from: 0, to: 95},
  {tag: 'Q_02', title: '何时生效', body: '用户修改 Skill 以后，什么时候生效？', from: 95, to: 185},
  {tag: 'Q_03', title: '怎么收尾', body: 'Skill 加载到一半，用户突然取消任务，系统又该怎么收尾？', from: 185, to: 319},
] as const;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const QuestionCard: React.FC<{q: (typeof QUESTIONS)[number]; index: number}> = ({q, index}) => {
  const frame = useCurrentFrame();
  const isLast = index === QUESTIONS.length - 1;
  const enter = interpolate(frame, [q.from, q.from + 14], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const exit = isLast ? 0 : interpolate(frame, [q.to - 10, q.to], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  const opacity = enter * (1 - exit);
  if (opacity <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 320,
        right: 320,
        top: 320,
        opacity,
        transform: `translateY(${26 * (1 - enter) - 14 * exit}px)`,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
        <div style={{fontFamily: MONO, fontSize: 24, color: C.coral, letterSpacing: 3}}>{q.tag}</div>
        <div style={{flex: 1, height: 1, background: 'rgba(255,107,74,.35)'}} />
        <div style={{fontFamily: MONO, fontSize: 18, color: C.muted}}>PRODUCT QUESTION</div>
      </div>
      <div style={{marginTop: 34, fontFamily: SERIF, fontSize: 92, fontWeight: 800, color: C.text, letterSpacing: -2}}>
        {q.title}<span style={{color: C.coral}}>？</span>
      </div>
      <div style={{marginTop: 26, fontFamily: FONT, fontSize: 38, color: '#c8d2da', lineHeight: 1.45, maxWidth: 1100}}>
        {q.body}
      </div>
    </div>
  );
};

export const ShotQuestionPush: React.FC = () => {
  const frame = useCurrentFrame();
  // 命门：匀加速推近 + 暗角同曲线
  const scale = interpolate(frame, [0, PUSH_END], [1.0, 1.14], {...clamp, easing: Easing.in(Easing.quad)});
  const vignette = interpolate(frame, [0, PUSH_END], [0, 0.5], {...clamp, easing: Easing.in(Easing.quad)});

  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: '50% 50%'}}>
        <AbsoluteFill
          style={{
            opacity: 0.22,
            backgroundImage:
              'linear-gradient(rgba(120,169,192,.14) 1px, transparent 1px), linear-gradient(90deg, rgba(120,169,192,.14) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'linear-gradient(to bottom, black, transparent 96%)',
          }}
        />
        <div style={{position: 'absolute', left: 320, top: 200, display: 'flex', alignItems: 'center', gap: 14}}>
          <div style={{width: 10, height: 10, borderRadius: 99, background: C.coral}} />
          <div style={{fontFamily: MONO, fontSize: 22, color: C.muted, letterSpacing: 2.6}}>三个很产品的问题</div>
        </div>
        {QUESTIONS.map((q, index) => (
          <QuestionCard key={q.tag} q={q} index={index} />
        ))}
        <div style={{position: 'absolute', left: 320, bottom: 240, display: 'flex', gap: 12}}>
          {QUESTIONS.map((q, index) => {
            const active = frame >= q.from && frame < q.to;
            return <div key={q.tag} style={{width: 46, height: 5, borderRadius: 99, background: active ? C.coral : C.line, opacity: active ? 1 : 0.7}} />;
          })}
        </div>
      </div>
      {/* 暗角层：随推近同步加深（压迫感第二来源） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: vignette,
          background: 'radial-gradient(ellipse 62% 55% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.95) 100%)',
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
