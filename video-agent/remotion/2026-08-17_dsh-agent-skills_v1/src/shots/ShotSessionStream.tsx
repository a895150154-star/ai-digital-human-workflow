// shot-session-stream — 改配自 video-shotcraft ai-stream-response（demos/interaction/ai-stream-response）。
// 保留命门：摘要先落定 ≥12f 才起首行；行体先停、状态图标晚 3f；行入场 y18px+blur6px+bezier(0.2,0.75,0.25,1)；
// 末行后一次面板级完成脉冲，随后真静止；不逐行 glint。
// 改配：面板换成 DSH 会话事件流语义（append-only），backplate 用本片墨底网格；156f 窗口。
import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {C, FONT, MONO} from '../theme';

const ROW_CUES = [42, 53, 63, 72, 80, 87];
const ROWS = [
  ['skills/change · 目录失效通知', '重新发现'],
  ['skill · dsh-code-review 加载', '写入会话'],
  ['skill 正文 + 工具调用执行', '写入会话'],
  ['恢复 resume', '事件流派生'],
  ['回放 replay', '事件流派生'],
  ['审计 audit', '完整可查'],
] as const;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.2, 0.75, 0.25, 1);

const CheckIcon: React.FC<{progress: number}> = ({progress}) => {
  const ringOpacity = interpolate(progress, [0, 0.45, 0.75], [0.36, 1, 0], clamp);
  const checkOpacity = interpolate(progress, [0.62, 1], [0, 1], clamp);
  const checkScale = interpolate(progress, [0.62, 1], [0.72, 1], {...clamp, easing: ease});
  return (
    <div style={{position: 'relative', width: 27, height: 27, flex: '0 0 auto'}}>
      <div
        style={{
          position: 'absolute', inset: 2, borderRadius: 99,
          border: '2px solid rgba(155, 170, 182, .55)',
          borderTopColor: C.green, opacity: ringOpacity,
          transform: `rotate(${progress * 100}deg)`,
        }}
      />
      <div
        style={{
          position: 'absolute', inset: 1, borderRadius: 99,
          background: C.green, opacity: checkOpacity,
          transform: `scale(${checkScale})`,
          display: 'grid', placeItems: 'center',
          boxShadow: '0 0 16px rgba(155,194,124,.2)',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M3.4 8.3 6.6 11l6-6" stroke="#15200d" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
};

const EvidenceRow: React.FC<{cue: number; title: string; meta: string; index: number}> = ({cue, title, meta, index}) => {
  const frame = useCurrentFrame();
  const body = interpolate(frame, [cue, cue + 12], [0, 1], {...clamp, easing: ease});
  const status = interpolate(frame, [cue + 3, cue + 11], [0, 1], {...clamp, easing: ease});
  return (
    <div
      style={{
        position: 'absolute', left: 0, right: 0, top: index * 64,
        height: 55, borderRadius: 13,
        border: '1px solid rgba(255,255,255,.065)',
        background: 'rgba(255,255,255,.028)',
        display: 'flex', alignItems: 'center', padding: '0 20px', gap: 15,
        opacity: body,
        transform: `translateY(${18 * (1 - body)}px)`,
        filter: `blur(${6 * (1 - body)}px)`,
      }}
    >
      <CheckIcon progress={status} />
      <div style={{fontFamily: FONT, fontSize: 22, color: '#e8eaed', letterSpacing: '-0.015em', flex: 1}}>{title}</div>
      <div style={{fontFamily: MONO, fontSize: 16, color: status > 0.78 ? C.green : '#777f89', fontVariantNumeric: 'tabular-nums'}}>{meta}</div>
    </div>
  );
};

export const ShotSessionStream: React.FC = () => {
  const frame = useCurrentFrame();
  const panelIn = interpolate(frame, [0, 16], [0, 1], {...clamp, easing: ease});
  const summary = interpolate(frame, [18, 30], [0, 1], {...clamp, easing: ease});
  const camera = interpolate(frame, [0, 100], [1.04, 1], {...clamp, easing: ease});
  const pulse = interpolate(frame, [104, 110, 116], [0.22, 0.55, 0.22], clamp);
  const complete = interpolate(frame, [104, 114], [0, 1], {...clamp, easing: ease});

  return (
    <AbsoluteFill style={{fontFamily: FONT, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${camera})`}}>
        <AbsoluteFill
          style={{
            opacity: 0.3,
            backgroundImage:
              'linear-gradient(rgba(120,169,192,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(120,169,192,.16) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'linear-gradient(to bottom, black, transparent 94%)',
          }}
        />
        <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 44%, rgba(6,9,10,.08) 10%, rgba(4,6,7,.62) 92%)'}} />
      </AbsoluteFill>

      <div
        style={{
          position: 'absolute', left: 420, top: 118, width: 1080, height: 730,
          borderRadius: 26, overflow: 'hidden',
          background: 'linear-gradient(145deg, rgba(25,29,32,.985), rgba(12,15,17,.99))',
          border: `1px solid rgba(155,194,124,${pulse})`,
          boxShadow: '0 46px 100px rgba(0,0,0,.58), inset 0 1px 0 rgba(255,255,255,.06)',
          opacity: panelIn,
          transform: `translateY(${12 * (1 - panelIn)}px) scale(${0.985 + 0.015 * panelIn})`,
        }}
      >
        <div style={{height: 68, display: 'flex', alignItems: 'center', padding: '0 30px', borderBottom: '1px solid rgba(255,255,255,.065)'}}>
          <div style={{width: 29, height: 29, borderRadius: 9, background: '#e9edf0', color: '#15191b', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 16, fontFamily: MONO}}>S</div>
          <div style={{marginLeft: 13, fontSize: 22, fontWeight: 640, color: '#f1f3f4'}}>SESSION · append-only 事件流</div>
          <div style={{marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 9, color: '#7d858e', fontSize: 15, fontFamily: MONO}}>
            <span style={{width: 7, height: 7, background: C.green, borderRadius: 99}} /> 示意重绘 · 非产品界面
          </div>
        </div>

        <div style={{padding: '24px 32px 26px'}}>
          <div style={{height: 96, borderBottom: '1px solid rgba(255,255,255,.07)', overflow: 'hidden', position: 'relative'}}>
            <div style={{position: 'absolute', inset: 0, opacity: summary, transform: `translateY(${10 * (1 - summary)}px)`, clipPath: `inset(0 ${100 * (1 - summary)}% 0 0)`}}>
              <div style={{color: '#838b94', fontSize: 15, letterSpacing: '.14em', marginBottom: 10, fontFamily: MONO}}>SESSION LOG</div>
              <div style={{color: '#f3f4f5', fontSize: 27, fontWeight: 560, lineHeight: 1.3, letterSpacing: '-.01em'}}>
                Skill 的加载和执行，都会写进会话。
              </div>
            </div>
          </div>

          <div style={{position: 'relative', height: 388, marginTop: 16}}>
            {ROWS.map(([title, meta], index) => (
              <EvidenceRow key={title} cue={ROW_CUES[index]} title={title} meta={meta} index={index} />
            ))}
          </div>

          <div style={{height: 52, marginTop: 2, borderTop: '1px solid rgba(255,255,255,.07)', display: 'flex', alignItems: 'flex-end'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 11, opacity: complete, transform: `translateY(${5 * (1 - complete)}px)`}}>
              <div style={{width: 24, height: 24, borderRadius: 99, background: C.green, display: 'grid', placeItems: 'center'}}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3.4 8.3 6.6 11l6-6" stroke="#15200d" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              <span style={{color: '#dce7d0', fontSize: 19, fontWeight: 600}}>可恢复 · 可回放 · 可审计</span>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
