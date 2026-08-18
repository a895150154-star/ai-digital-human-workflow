import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import {C, FONT, MONO, SERIF} from '../../theme';
import {CAPTIONS} from './captions';
import {AVATARS, SCENES, TOTAL_FRAMES} from './timing';
import {ShotSessionStream} from '../../shots/ShotSessionStream';
import {ShotQuestionPush} from '../../shots/ShotQuestionPush';
import {ShotCategoryRelay, SHOT_CATEGORY_RELAY_DURATION} from '../../shots/ShotCategoryRelay';
import {ShotMechanismConverge} from '../../shots/ShotMechanismConverge';
import {ShotFoundationTravel} from '../../shots/ShotFoundationTravel';

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const fade = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
const enterY = (frame: number, start: number, distance = 44) =>
  interpolate(frame, [start, start + 18], [distance, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

const Grid: React.FC<{opacity?: number}> = ({opacity = 0.24}) => (
  <AbsoluteFill
    style={{
      opacity,
      backgroundImage:
        'linear-gradient(rgba(120,169,192,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(120,169,192,.16) 1px, transparent 1px)',
      backgroundSize: '64px 64px',
      maskImage: 'linear-gradient(to bottom, black, transparent 94%)',
    }}
  />
);

const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        opacity: 0.05,
        mixBlendMode: 'screen',
        pointerEvents: 'none',
        backgroundImage:
          'radial-gradient(circle at 18% 22%, white 0 1px, transparent 1.5px), radial-gradient(circle at 76% 64%, white 0 1px, transparent 1.5px)',
        backgroundSize: `${15 + (frame % 3)}px ${17 + (frame % 4)}px, ${21 + (frame % 2)}px ${19 + (frame % 3)}px`,
      }}
    />
  );
};

const Pill: React.FC<{children: React.ReactNode; tone?: 'coral' | 'cyan' | 'amber' | 'green'}> = ({children, tone = 'cyan'}) => {
  const color = tone === 'coral' ? C.coral : tone === 'amber' ? C.amber : tone === 'green' ? C.green : C.cyan;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        border: `1px solid ${color}88`,
        color,
        background: `${color}16`,
        padding: '10px 18px',
        borderRadius: 999,
        fontFamily: MONO,
        fontSize: 22,
        letterSpacing: 1.4,
        fontWeight: 700,
      }}
    >
      {children}
    </div>
  );
};

const SourceTag: React.FC<{children: React.ReactNode; dark?: boolean}> = ({children, dark = false}) => (
  <div style={{fontFamily: MONO, fontSize: 17, color: dark ? 'rgba(17,26,34,.55)' : C.muted, letterSpacing: 0.6}}>{children}</div>
);

// 界面保持简洁：仅保留顶部进度条；AI 披露只在开场出现一次（HookScene 内）
const Header: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: `${(frame / (TOTAL_FRAMES - 1)) * 100}%`, height: 5, zIndex: 90, background: `linear-gradient(90deg, ${C.coral}, ${C.amber}, ${C.cyan})`}} />
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const cue = CAPTIONS.find((item) => frame >= item.from && frame < item.to);
  if (!cue || cue.hide) return null;
  const local = frame - cue.from;
  const endFade = interpolate(frame, [cue.to - 5, cue.to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 96, right: 96, bottom: 34, zIndex: 95, display: 'flex', justifyContent: 'center', opacity: Math.min(fade(local, 0, 5), endFade)}}>
      <div
        style={{
          whiteSpace: 'pre-line',
          textAlign: 'center',
          fontFamily: FONT,
          fontWeight: 750,
          fontSize: 50,
          lineHeight: 1.22,
          letterSpacing: 0.5,
          color: '#fff',
          padding: '12px 28px 15px',
          borderRadius: 14,
          background: 'rgba(4,7,10,.78)',
          boxShadow: '0 10px 38px rgba(0,0,0,.38)',
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};

type AvatarMove = 'connect' | 'judgment' | 'emphasis' | 'pullback' | 'makeway' | 'signoff';

// 人物保持 HeyGen 源片的半身构图：容器 100%，只做轻微运镜。
// 横移幅度必须小于 (scale-1)*1920/2，否则会露出边缘。
const AvatarPlate: React.FC<{src: string; move: AvatarMove; durationInFrames: number}> = ({src, move, durationInFrames}) => {
  const frame = useCurrentFrame();
  const d = durationInFrames;
  const motion = {
    // 建立连接：稳住后极缓推近
    connect: {scale: interpolate(frame, [0, d], [1.03, 1.07], {extrapolateRight: 'clamp'}), x: -26},
    // 关键判断：两阶段克制推近，落点后保持稳定
    judgment: {
      scale: interpolate(frame, [0, d * 0.55, d], [1.04, 1.08, 1.09], {extrapolateRight: 'clamp'}),
      x: -32,
    },
    // 强调观点：轻推后停住
    emphasis: {scale: interpolate(frame, [0, d * 0.6, d], [1.04, 1.08, 1.08], {extrapolateRight: 'clamp'}), x: -30},
    // 反思转折：轻拉远，释放呼吸
    pullback: {scale: interpolate(frame, [0, d], [1.09, 1.04], {extrapolateRight: 'clamp'}), x: -28},
    // 与素材互动：向左轻移让出右侧负空间
    makeway: {
      scale: interpolate(frame, [0, d], [1.06, 1.09], {extrapolateRight: 'clamp'}),
      x: interpolate(frame, [0, 26], [-30, -62], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)}),
    },
    // 结尾收束：持续缓推不退场
    signoff: {scale: interpolate(frame, [0, d], [1.04, 1.10], {extrapolateRight: 'clamp'}), x: -24},
  }[move];
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: C.ink}}>
      <div
        style={{
          width: '100%',
          height: '100%',
          transform: `translate(${motion.x}px, 0px) scale(${motion.scale})`,
          transformOrigin: '48% 46%',
        }}
      >
        <OffthreadVideo src={staticFile(`assets/video/avatar/${src}`)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
    </AbsoluteFill>
  );
};

const WhaleAvatar: React.FC<{size?: number}> = ({size = 150}) => (
  <Img
    src={staticFile('assets/images/rumor-whale-avatar.png')}
    style={{width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,.7)', boxShadow: '0 16px 48px rgba(0,0,0,.4)'}}
  />
);

const Shot: React.FC<{name: string; frame: number; start?: number; width?: number; height?: number; rotate?: number; objectPosition?: string}> = ({
  name,
  frame,
  start = 0,
  width = 860,
  height = 760,
  rotate = -1.2,
  objectPosition = 'top',
}) => (
  <div
    style={{
      width,
      height,
      padding: 12,
      borderRadius: 24,
      background: '#F7F5F0',
      border: '1px solid rgba(255,255,255,.4)',
      boxShadow: '0 35px 90px rgba(0,0,0,.46)',
      opacity: fade(frame, start, start + 16),
      transform: `translateY(${enterY(frame, start, 62)}px) rotate(${rotate}deg)`,
      overflow: 'hidden',
    }}
  >
    <Img src={staticFile(`assets/images/${name}`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition, borderRadius: 14}} />
  </div>
);

// ---------- 场景 ----------

const HookScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const dsh = fade(frame, 140, 154);
  const disclosure = Math.min(fade(frame, 6, 20), 1 - fade(frame, 168, 190));
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AvatarPlate src="node-001.mp4" move="connect" durationInFrames={duration} />
      {/* 品牌要求的 AI 披露：仅开场出现一次，随后淡出，不常驻 */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 58,
          zIndex: 60,
          color: '#eef3f7',
          fontFamily: FONT,
          fontSize: 24,
          fontWeight: 650,
          padding: '9px 16px',
          background: 'rgba(7,9,13,.72)',
          borderRadius: 8,
          opacity: disclosure,
        }}
      >
        AI数字人｜非本人实时出镜
      </div>
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, right: 0, background: 'linear-gradient(90deg, rgba(7,10,14,0) 52%, rgba(7,10,14,.62) 78%, rgba(7,10,14,.82) 100%)'}} />
      <div style={{position: 'absolute', right: 96, top: 168, width: 620, textAlign: 'right'}}>
        <div style={{display: 'flex', justifyContent: 'flex-end', opacity: fade(frame, 8, 24), transform: `translateY(${enterY(frame, 8, 30)}px)`}}>
          <WhaleAvatar size={168} />
        </div>
        <div style={{marginTop: 26, fontFamily: SERIF, fontSize: 96, fontWeight: 800, lineHeight: 1.08, color: C.text, opacity: fade(frame, 26, 44), transform: `translateY(${enterY(frame, 26, 40)}px)`}}>
          “<span style={{color: C.amber}}>单身汉</span>”？
        </div>
        <div style={{marginTop: 18, display: 'flex', justifyContent: 'flex-end', opacity: fade(frame, 46, 62)}}>
          <Pill tone="coral">网络戏称 · 非官方名称</Pill>
        </div>
        <div
          style={{
            marginTop: 26,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            padding: '14px 22px',
            borderRadius: 12,
            border: `1px solid ${C.cyan}66`,
            background: 'rgba(7,10,14,.78)',
            opacity: dsh,
            transform: `translateY(${(1 - dsh) * 20}px)`,
          }}
        >
          <span style={{fontFamily: MONO, fontSize: 30, fontWeight: 800, color: C.cyan}}>DSH</span>
          <span style={{fontFamily: FONT, fontSize: 24, color: C.muted}}>= DeepSeek Harness</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const RepoScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const scan = (frame * 9) % 900;
  const count = Math.round(interpolate(frame, [30, 150], [0, 14], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)}));
  const zoom = interpolate(frame, [0, duration], [1.0, 1.045], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid opacity={0.3} />
      <div style={{position: 'absolute', left: 96, top: 110, transform: `scale(${zoom})`, transformOrigin: '40% 30%'}}>
        <Shot name="github-repo-home.png" frame={frame} start={0} width={1150} height={800} rotate={-1} />
      </div>
      <div style={{position: 'absolute', left: 96, right: 0, top: 100 + scan, height: 2, background: 'linear-gradient(90deg, transparent, rgba(120,169,192,.75), transparent)', opacity: 0.4, width: 1200}} />
      <div style={{position: 'absolute', right: 92, top: 250, width: 520, opacity: fade(frame, 18, 34), transform: `translateY(${enterY(frame, 18, 40)}px)`}}>
        <Pill tone="cyan">FIRST-PARTY · 官方仓库</Pill>
        <div style={{marginTop: 30, fontFamily: MONO, fontSize: 170, fontWeight: 900, color: C.amber, lineHeight: 0.9, letterSpacing: -6}}>{count}</div>
        <div style={{marginTop: 16, fontFamily: SERIF, fontSize: 52, fontWeight: 800, color: C.text}}>个 Skill，全看完了</div>
        <div style={{marginTop: 22, fontFamily: FONT, fontSize: 24, color: C.muted, lineHeight: 1.5}}>11 个仓库级 + 2 个 Cordis 专属<br />+ 1 个随包徽章</div>
      </div>
      <div style={{position: 'absolute', left: 100, bottom: 130}}>
        <SourceTag>来源：github.com/deepseek-ai/deepseek-harness｜2026-08-17 截图</SourceTag>
      </div>
    </AbsoluteFill>
  );
};

const VerdictScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AvatarPlate src="node-002.mp4" move="judgment" durationInFrames={duration} />
      <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 760, background: 'linear-gradient(90deg, rgba(7,10,14,0), rgba(7,10,14,.72) 55%, rgba(7,10,14,.86))'}} />
      <div style={{position: 'absolute', right: 96, top: 250, width: 560, textAlign: 'right'}}>
        <div style={{display: 'flex', justifyContent: 'flex-end', opacity: fade(frame, 4, 18)}}>
          <Pill tone="amber">VERDICT · 先说结论</Pill>
        </div>
        <div style={{marginTop: 30, fontFamily: SERIF, fontSize: 88, fontWeight: 800, lineHeight: 1.14, color: C.text, opacity: fade(frame, 18, 36), transform: `translateY(${enterY(frame, 18, 42)}px)`}}>
          底座，<br /><span style={{color: C.green}}>挺扎实</span>
        </div>
        <div style={{marginTop: 20, fontFamily: FONT, fontSize: 27, color: C.muted, opacity: fade(frame, 44, 60)}}>该有的基本都有</div>
      </div>
    </AbsoluteFill>
  );
};

const GAP_ITEMS = [
  ['安全权限', 'SECURITY & PERMISSION'],
  ['版本治理', 'VERSION GOVERNANCE'],
  ['效果 Eval', 'SKILL EVALUATION'],
] as const;

const GapsScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid opacity={0.24} />
      <div style={{position: 'absolute', left: 110, top: 150, opacity: fade(frame, 0, 14)}}>
        <Pill tone="coral">直接进企业？还缺三样</Pill>
      </div>
      <div style={{position: 'absolute', left: 110, right: 110, top: 300, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 30}}>
        {GAP_ITEMS.map(([zh, en], i) => {
          const start = 60 + i * 45;
          return (
            <div
              key={zh}
              style={{
                height: 350,
                borderRadius: 24,
                border: `1px solid ${C.coral}66`,
                background: 'rgba(17,24,32,.94)',
                padding: '38px 40px',
                opacity: fade(frame, start, start + 16),
                transform: `translateY(${enterY(frame, start, 56)}px)`,
                boxShadow: '0 24px 60px rgba(0,0,0,.35)',
              }}
            >
              <div style={{width: 44, height: 8, borderRadius: 99, background: C.coral}} />
              <div style={{marginTop: 42, fontFamily: SERIF, fontSize: 58, fontWeight: 800, color: C.text}}>{zh}</div>
              <div style={{marginTop: 20, fontFamily: MONO, fontSize: 19, color: C.muted, letterSpacing: 1.6}}>{en}</div>
              <div style={{marginTop: 38, fontFamily: FONT, fontSize: 23, color: '#8d9aa7'}}>企业生产必答题</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const ExplainScene: React.FC = () => {
  const frame = useCurrentFrame();
  const spin = frame * 1.4;
  return (
    <AbsoluteFill style={{background: C.paper, overflow: 'hidden'}}>
      <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 900, opacity: 0.24}}>
        <OffthreadVideo src={staticFile('assets/video/broll/scene-manual-explainer-pixabay.mp4')} muted style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(.7)'}} />
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #FFFAF2 0%, rgba(255,250,242,.55) 45%, rgba(255,250,242,.2) 100%)'}} />
      </div>
      <div style={{position: 'absolute', left: 110, top: 130, opacity: fade(frame, 0, 16)}}>
        <div style={{fontFamily: SERIF, fontSize: 58, fontWeight: 800, color: C.paperInk}}>先把两个词，说人话</div>
      </div>
      <div style={{position: 'absolute', left: 110, right: 110, top: 280, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40}}>
        <div
          style={{
            height: 460,
            borderRadius: 26,
            background: '#FFFDF8',
            border: '1px solid rgba(17,26,34,.1)',
            boxShadow: '0 26px 64px rgba(17,26,34,.12)',
            padding: '40px 46px',
            opacity: fade(frame, 94, 112),
            transform: `translateY(${enterY(frame, 94, 52)}px)`,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div style={{fontFamily: MONO, fontSize: 21, color: C.coral, letterSpacing: 2}}>AGENT</div>
            <div style={{flex: 1, height: 1, background: 'rgba(17,26,34,.12)'}} />
          </div>
          <div style={{marginTop: 24, fontFamily: FONT, fontSize: 38, fontWeight: 760, color: C.paperInk, lineHeight: 1.4}}>会自己调用工具、<br />完成任务的 AI</div>
          <svg width="220" height="150" viewBox="0 0 220 150" style={{marginTop: 26}}>
            <circle cx="110" cy="75" r="56" fill="none" stroke="#7891A5" strokeWidth="3" strokeDasharray="10 8" transform={`rotate(${spin} 110 75)`} />
            <circle cx="110" cy="19" r="9" fill={C.coral} transform={`rotate(${spin} 110 75)`} />
            <text x="110" y="70" textAnchor="middle" fontFamily={FONT} fontSize="20" fill="#111A22" fontWeight="700">想 → 做</text>
            <text x="110" y="96" textAnchor="middle" fontFamily={FONT} fontSize="20" fill="#66727d">看结果再继续</text>
          </svg>
        </div>
        <div
          style={{
            height: 460,
            borderRadius: 26,
            background: '#FFFDF8',
            border: '1px solid rgba(17,26,34,.1)',
            boxShadow: '0 26px 64px rgba(17,26,34,.12)',
            padding: '40px 46px',
            opacity: fade(frame, 226, 244),
            transform: `translateY(${enterY(frame, 226, 52)}px)`,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div style={{fontFamily: MONO, fontSize: 21, color: C.cyan, letterSpacing: 2}}>SKILL</div>
            <div style={{flex: 1, height: 1, background: 'rgba(17,26,34,.12)'}} />
          </div>
          <div style={{marginTop: 24, fontFamily: FONT, fontSize: 38, fontWeight: 760, color: C.paperInk, lineHeight: 1.4}}>写给它的<br />工作说明书</div>
          <div style={{marginTop: 28, width: 240, borderRadius: 14, border: '1px solid rgba(17,26,34,.14)', background: '#fff', padding: '18px 20px'}}>
            <div style={{fontFamily: MONO, fontSize: 16, color: C.coral}}>SKILL.md</div>
            {[86, 70, 78, 52].map((w, i) => (
              <div key={i} style={{marginTop: 12, height: 8, width: `${w}%`, borderRadius: 99, background: 'rgba(17,26,34,.16)', opacity: fade(frame, 244 + i * 8, 254 + i * 8)}} />
            ))}
          </div>
        </div>
      </div>
      <div style={{position: 'absolute', right: 104, bottom: 128}}>
        <SourceTag dark>概念示意｜底层素材：AttilaPergel / Pixabay License</SourceTag>
      </div>
    </AbsoluteFill>
  );
};

const DesignScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid opacity={0.26} />
      <div style={{position: 'absolute', left: 110, top: 150, opacity: fade(frame, 0, 16)}}>
        <Pill tone="cyan">设计思路 · 不复杂</Pill>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 240,
          width: 1010,
          borderRadius: 20,
          border: `1px solid ${C.line}`,
          background: 'rgba(13,19,26,.95)',
          padding: '30px 36px',
          opacity: fade(frame, 14, 30),
          transform: `translateY(${enterY(frame, 14, 44)}px)`,
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 26, color: C.text, display: 'flex', alignItems: 'center', gap: 16}}>
          <span style={{color: C.cyan}}>.claude/skills</span>
          <span style={{color: C.amber, fontSize: 30}}>→</span>
          <span style={{color: C.text}}>.agents/skills</span>
          <span style={{marginLeft: 'auto', fontSize: 17, color: C.green, border: `1px solid ${C.green}66`, borderRadius: 999, padding: '5px 12px'}}>symlink · 实测存在</span>
        </div>
        <div style={{marginTop: 18, fontFamily: FONT, fontSize: 27, color: C.muted}}>
          SKILL.md 目录包格式，直接沿用 <span style={{color: C.text, fontWeight: 750}}>Claude Code</span> 的 Skills 设计
        </div>
      </div>
      <div style={{position: 'absolute', left: 110, top: 470, opacity: fade(frame, 170, 190)}}>
        <div style={{fontFamily: SERIF, fontSize: 46, fontWeight: 800, color: C.text}}>加载和执行，都写进会话</div>
      </div>
      <Sequence from={194} durationInFrames={179}>
        <ShotSessionStream />
      </Sequence>
      <div style={{position: 'absolute', left: 114, bottom: 128}}>
        <SourceTag>来源：DSH 官方仓库结构｜面板为示意重绘</SourceTag>
      </div>
    </AbsoluteFill>
  );
};

const AnalogyScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, duration], [1.03, 1.1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <OffthreadVideo
        src={staticFile('assets/video/broll/scene-analogy-phone-pexels.mp4')}
        muted
        startFrom={60}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`, filter: 'brightness(.62) saturate(.85) contrast(1.05)'}}
      />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(7,10,14,.4) 0%, rgba(7,10,14,.14) 40%, rgba(7,10,14,.6) 100%)'}} />
      <div style={{position: 'absolute', left: 110, top: 140, opacity: fade(frame, 0, 14)}}>
        <Pill tone="amber">你每天都在用的同款能力</Pill>
      </div>
      <div style={{position: 'absolute', left: 110, right: 110, top: 300, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 34}}>
        {[
          ['微信 · 草稿恢复', '打了一半的话，回来还在', 14, C.green],
          ['支付系统 · 交易流水', '每一笔，都能查回去', 79, C.amber],
        ].map(([title, sub, start, tone]) => (
          <div
            key={title as string}
            style={{
              height: 250,
              borderRadius: 22,
              border: '1px solid rgba(255,255,255,.14)',
              background: 'rgba(10,14,19,.86)',
              backdropFilter: 'blur(8px)',
              padding: '34px 38px',
              opacity: fade(frame, start as number, (start as number) + 16),
              transform: `translateY(${enterY(frame, start as number, 52)}px)`,
            }}
          >
            <div style={{width: 40, height: 7, borderRadius: 99, background: tone as string}} />
            <div style={{marginTop: 30, fontFamily: SERIF, fontSize: 46, fontWeight: 800, color: C.text}}>{title}</div>
            <div style={{marginTop: 18, fontFamily: FONT, fontSize: 26, color: '#c3ced7'}}>{sub}</div>
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', right: 104, bottom: 128}}>
        <SourceTag>新素材：Ron Lach / Pexels License</SourceTag>
      </div>
    </AbsoluteFill>
  );
};

const TrustScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AvatarPlate src="node-003.mp4" move="emphasis" durationInFrames={duration} />
      <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 760, background: 'linear-gradient(90deg, rgba(7,10,14,0), rgba(7,10,14,.7) 55%, rgba(7,10,14,.85))'}} />
      <div style={{position: 'absolute', right: 96, top: 280, width: 560, textAlign: 'right'}}>
        <div style={{fontFamily: SERIF, fontSize: 84, fontWeight: 800, lineHeight: 1.16, color: C.text, opacity: fade(frame, 30, 48), transform: `translateY(${enterY(frame, 30, 40)}px)`}}>
          故障时，<br /><span style={{color: C.coral}}>见真章</span>
        </div>
        <div style={{marginTop: 22, display: 'flex', justifyContent: 'flex-end', opacity: fade(frame, 96, 112)}}>
          <Pill tone="cyan">平时无感 · 出事定生死</Pill>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ProductScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const punch = fade(frame, 96, 112);
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AvatarPlate src="node-004.mp4" move="judgment" durationInFrames={duration} />
      <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 780, background: 'linear-gradient(90deg, rgba(7,10,14,0), rgba(7,10,14,.72) 55%, rgba(7,10,14,.88))'}} />
      <div style={{position: 'absolute', right: 96, top: 230, width: 580, textAlign: 'right'}}>
        <div style={{display: 'flex', justifyContent: 'flex-end', opacity: fade(frame, 10, 26)}}>
          <Pill tone="cyan">琐碎 ≠ 不重要</Pill>
        </div>
        <div style={{marginTop: 34, fontFamily: SERIF, fontWeight: 900, color: C.text, opacity: punch, transform: `scale(${0.92 + punch * 0.08})`, transformOrigin: '100% 50%'}}>
          <div style={{fontSize: 64, color: C.muted}}>但，</div>
          <div style={{fontSize: 132, lineHeight: 1.12, color: C.amber, letterSpacing: 2}}>非常产品</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const HandoffScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, duration], [1.02, 1.09], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <OffthreadVideo
        src={staticFile('assets/video/broll/scene-handoff-work-pexels.mp4')}
        muted
        startFrom={120}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`, filter: 'brightness(.58) saturate(.8) contrast(1.06)'}}
      />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(7,10,14,.66) 0%, rgba(7,10,14,.2) 55%, rgba(7,10,14,.1) 100%)'}} />
      <div style={{position: 'absolute', left: 110, top: 330, width: 900}}>
        <div style={{fontFamily: SERIF, fontSize: 76, fontWeight: 800, lineHeight: 1.24, color: C.text, opacity: fade(frame, 10, 28), transform: `translateY(${enterY(frame, 10, 44)}px)`}}>
          <span style={{display: 'inline-block', padding: '8px 20px', borderRadius: 10, background: 'rgba(50,72,90,.78)', boxShadow: '0 12px 30px rgba(56,79,98,.38)'}}>Agent 替人干活</span>
          <br />
          <span style={{display: 'inline-block', marginTop: 16, padding: '8px 20px', borderRadius: 10, background: 'rgba(50,72,90,.78)', boxShadow: '0 12px 30px rgba(56,79,98,.38)'}}>这些情况，<span style={{color: C.amber}}>迟早遇到</span></span>
        </div>
      </div>
      <div style={{position: 'absolute', right: 104, bottom: 128}}>
        <SourceTag>新素材：cottonbro studio / Pexels License</SourceTag>
      </div>
    </AbsoluteFill>
  );
};

const CatalogScene: React.FC = () => {
  const frame = useCurrentFrame();
  const introOut = interpolate(frame, [128, 144], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)});
  const cordisIn = fade(frame, 734, 750);
  const badgeIn = fade(frame, 884, 900);
  const counter = frame < 142
    ? Math.round(interpolate(frame, [24, 116], [0, 14], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)}))
    : 14;
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid opacity={0.22} />

      {/* A：14 个 Skill 总览（GitHub 目录真实截图） */}
      {frame < 146 ? (
        <div style={{position: 'absolute', inset: 0, opacity: 1 - introOut}}>
          <div style={{position: 'absolute', left: 100, top: 120}}>
            <Shot name="github-skills-tree.png" frame={frame} start={0} width={1050} height={780} rotate={-1} />
          </div>
          <div style={{position: 'absolute', right: 96, top: 260, width: 560, opacity: fade(frame, 10, 26)}}>
            <Pill tone="amber">.agents/skills/</Pill>
            <div style={{marginTop: 28, fontFamily: MONO, fontSize: 168, fontWeight: 900, color: C.text, lineHeight: 0.9, letterSpacing: -6}}>{counter}</div>
            <div style={{marginTop: 14, fontFamily: SERIF, fontSize: 50, fontWeight: 800, color: C.amber}}>个 Skill</div>
            <div style={{marginTop: 18, fontFamily: FONT, fontSize: 24, color: C.muted}}>目录名一个不落，全在仓库里</div>
          </div>
          <div style={{position: 'absolute', left: 104, bottom: 128}}>
            <SourceTag>来源：deepseek-harness/.agents/skills｜2026-08-17 截图</SourceTag>
          </div>
        </div>
      ) : null}

      {/* B：三类词几何接力（Shotcraft word-relay-geometry 改配） */}
      <Sequence from={142} durationInFrames={SHOT_CATEGORY_RELAY_DURATION}>
        <ShotCategoryRelay />
      </Sequence>

      {/* C：Cordis 专属双卡 */}
      {frame >= 724 && frame < 888 ? (
        <div style={{position: 'absolute', inset: 0, opacity: Math.min(cordisIn, interpolate(frame, [874, 886], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}))}}>
          <div style={{position: 'absolute', right: 90, top: 130}}>
            <Shot name="github-cordis-skills.png" frame={frame} start={734} width={840} height={620} rotate={1.1} />
          </div>
          <div style={{position: 'absolute', left: 110, top: 200, width: 760}}>
            <Pill tone="cyan">CORDIS PRESET · 专属</Pill>
            <div style={{marginTop: 26, display: 'grid', gap: 20}}>
              {[
                ['插件开发', 'cordis-plugin-development', 750],
                ['组合配置', 'editing-cordis-compositions', 772],
              ].map(([zh, en, start]) => (
                <div
                  key={en as string}
                  style={{
                    borderRadius: 20,
                    border: `1px solid ${C.cyan}55`,
                    background: 'rgba(17,24,32,.94)',
                    padding: '28px 34px',
                    opacity: fade(frame, start as number, (start as number) + 14),
                    transform: `translateX(${(1 - fade(frame, start as number, (start as number) + 14)) * -40}px)`,
                  }}
                >
                  <div style={{fontFamily: SERIF, fontSize: 44, fontWeight: 800, color: C.text}}>{zh}</div>
                  <div style={{marginTop: 10, fontFamily: MONO, fontSize: 19, color: C.cyan}}>{en}</div>
                </div>
              ))}
            </div>
            <div style={{marginTop: 22, fontFamily: FONT, fontSize: 23, color: C.muted, opacity: fade(frame, 800, 816)}}>13 / 14 · 还差最后一个</div>
          </div>
          <div style={{position: 'absolute', right: 96, bottom: 128}}>
            <SourceTag>来源：agent-presets/cordis/skills｜2026-08-17 截图</SourceTag>
          </div>
        </div>
      ) : null}

      {/* D：默认关闭的品牌徽章 */}
      {frame >= 884 ? (
        <div style={{position: 'absolute', inset: 0, opacity: badgeIn}}>
          <div style={{position: 'absolute', left: 340, top: 240, width: 1240, borderRadius: 26, border: `1px solid ${C.amber}55`, background: 'rgba(17,24,32,.96)', padding: '44px 52px', boxShadow: `0 30px 90px rgba(0,0,0,.4)`}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
              <div style={{fontFamily: MONO, fontSize: 21, color: C.amber, letterSpacing: 2}}>14 / 14 · dsh-badge</div>
              <div style={{flex: 1, height: 1, background: C.line}} />
              <div style={{fontFamily: MONO, fontSize: 18, color: C.muted}}>packages/skill/skill-badge</div>
            </div>
            <div style={{marginTop: 30, fontFamily: SERIF, fontSize: 62, fontWeight: 800, color: C.text}}>品牌徽章 Skill：<span style={{color: C.amber}}>默认关闭</span></div>
            <div style={{marginTop: 30, display: 'flex', gap: 26, alignItems: 'center'}}>
              <div style={{fontFamily: MONO, fontSize: 28, color: C.coral, background: 'rgba(255,107,74,.1)', border: `1px solid ${C.coral}55`, borderRadius: 12, padding: '14px 24px', opacity: fade(frame, 912, 926)}}>
                disabled: true
              </div>
              <div style={{fontFamily: FONT, fontSize: 26, color: C.muted, opacity: fade(frame, 924, 938)}}>用户显式启用，才会进目录</div>
            </div>
          </div>
          <div style={{position: 'absolute', left: 348, bottom: 128}}>
            <SourceTag>来源：skill-badge 官方 README（原文核验）｜卡片为重绘</SourceTag>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const TurnScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AvatarPlate src="node-005.mp4" move="pullback" durationInFrames={duration} />
      <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 760, background: 'linear-gradient(90deg, rgba(7,10,14,0), rgba(7,10,14,.7) 55%, rgba(7,10,14,.86))'}} />
      <div style={{position: 'absolute', right: 96, top: 250, width: 560, textAlign: 'right'}}>
        <div style={{fontFamily: SERIF, fontSize: 120, fontWeight: 900, color: C.text, opacity: fade(frame, 14, 30), transform: `translateY(${enterY(frame, 14, 40)}px)`}}>
          不过<span style={{color: C.coral}}>。</span>
        </div>
        <div style={{marginTop: 24, fontFamily: FONT, fontSize: 28, color: C.muted, lineHeight: 1.6, opacity: fade(frame, 92, 110)}}>
          大平台，当然有价值<br />大多数团队呢？
        </div>
      </div>
    </AbsoluteFill>
  );
};

const COMPARE_LEFT = ['多个 Agent 并行', '用户自定义 Skills', '远程 Provider', '修改热生效'] as const;
const COMPARE_RIGHT = ['只有一个 Agent', '一组固定 Skills', '不需要用户自定义', '没有远程 Provider'] as const;
const TERMINAL_DIRS = ['dsh-archive-agent-notes', 'dsh-code-review', 'dsh-doc-site-sync', 'dsh-doc-standards', 'dsh-find-simplifications', '…共 11 个目录'] as const;

const CompareScene: React.FC = () => {
  const frame = useCurrentFrame();
  const termIn = fade(frame, 280, 296);
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid opacity={0.2} />
      {frame < 292 ? (
        <div style={{position: 'absolute', inset: 0, opacity: 1 - interpolate(frame, [274, 290], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          <div style={{position: 'absolute', left: 100, right: 100, top: 130, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40}}>
            <div style={{height: 660, borderRadius: 28, border: `1px solid ${C.line}`, background: 'rgba(10,15,21,.9)', padding: '38px 44px', opacity: fade(frame, 4, 20)}}>
              <div style={{fontFamily: MONO, fontSize: 20, color: C.cyan, letterSpacing: 2}}>大型多 AGENT 平台</div>
              <div style={{marginTop: 14, fontFamily: SERIF, fontSize: 46, fontWeight: 800, color: C.text}}>这套设计，有价值</div>
              <div style={{marginTop: 30, display: 'grid', gap: 16}}>
                {COMPARE_LEFT.map((item, i) => (
                  <div key={item} style={{padding: '18px 24px', borderRadius: 14, border: `1px solid ${C.cyan}44`, background: 'rgba(120,169,192,.08)', fontFamily: FONT, fontSize: 28, color: '#d5dee6', opacity: fade(frame, 24 + i * 12, 36 + i * 12)}}>
                    {item}
                  </div>
                ))}
              </div>
            </div>
            <div style={{height: 660, borderRadius: 28, border: `2px solid ${C.amber}77`, background: 'rgba(10,15,21,.94)', padding: '38px 44px', opacity: fade(frame, 40, 56), transform: `translateY(${enterY(frame, 40, 40)}px)`, boxShadow: `0 25px 80px ${C.amber}14`}}>
              <div style={{fontFamily: MONO, fontSize: 20, color: C.amber, letterSpacing: 2}}>绝大多数企业 / 组织</div>
              <div style={{marginTop: 14, fontFamily: SERIF, fontSize: 46, fontWeight: 800, color: C.text}}>真实形态更简单</div>
              <div style={{marginTop: 30, display: 'grid', gap: 16}}>
                {COMPARE_RIGHT.map((item, i) => (
                  <div key={item} style={{padding: '18px 24px', borderRadius: 14, border: `1px solid ${C.amber}44`, background: 'rgba(255,209,102,.07)', fontFamily: FONT, fontSize: 28, color: '#e8dfc8', opacity: fade(frame, 52 + i * 13, 64 + i * 13)}}>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {frame >= 280 ? (
        <div style={{position: 'absolute', left: 320, right: 320, top: 220, opacity: termIn, transform: `translateY(${(1 - termIn) * 40}px)`}}>
          <div style={{borderRadius: 22, border: `1px solid ${C.line}`, background: '#0C1017', overflow: 'hidden', boxShadow: '0 34px 90px rgba(0,0,0,.5)'}}>
            <div style={{height: 54, display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px', borderBottom: `1px solid ${C.line}`}}>
              {[C.coral, C.amber, C.cyan].map((color) => (
                <span key={color} style={{width: 12, height: 12, borderRadius: '50%', background: color}} />
              ))}
              <span style={{marginLeft: 12, fontFamily: MONO, fontSize: 17, color: C.muted}}>启动时扫一下，就够了</span>
            </div>
            <div style={{padding: '26px 30px', fontFamily: MONO, fontSize: 24, lineHeight: 1.75}}>
              <div style={{color: C.text}}>
                <span style={{color: C.cyan}}>$</span> ls .agents/skills
              </div>
              {TERMINAL_DIRS.map((dir, i) => (
                <div key={dir} style={{color: i === TERMINAL_DIRS.length - 1 ? C.muted : '#9fb2c0', opacity: fade(frame, 304 + i * 9, 310 + i * 9)}}>
                  {dir}
                </div>
              ))}
              <div style={{marginTop: 10, color: C.green, opacity: fade(frame, 372, 386)}}>✓ 目录扫描完成 · 可能已经够用了</div>
            </div>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const MechanismScene: React.FC = () => {
  const frame = useCurrentFrame();
  const balIn = fade(frame, 326, 342);
  const lean = interpolate(frame, [334, 404], [0, 7], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid opacity={0.24} />
      <Sequence from={0} durationInFrames={322}>
        <ShotMechanismConverge />
      </Sequence>
      {frame >= 326 ? (
        <div style={{position: 'absolute', inset: 0, opacity: balIn}}>
          <div style={{position: 'absolute', left: 0, right: 0, top: 200, textAlign: 'center', fontFamily: SERIF, fontSize: 60, fontWeight: 800, color: C.text}}>
            能力更完整，<span style={{color: C.coral}}>成本也上去了</span>
          </div>
          <div style={{position: 'absolute', left: 560, top: 420, width: 800}}>
            <div style={{position: 'relative', height: 300}}>
              <div style={{position: 'absolute', left: '50%', top: 210, width: 16, height: 90, marginLeft: -8, background: C.line, borderRadius: 6}} />
              <div style={{position: 'absolute', left: 0, right: 0, top: 190, height: 12, borderRadius: 8, background: C.panel, border: `1px solid ${C.line}`, transform: `rotate(${lean}deg)`, transformOrigin: '50% 50%'}} />
              <div style={{position: 'absolute', left: 60, top: 190, transform: `rotate(${lean}deg) translateY(${lean * -6}px)`, transformOrigin: '340px 6px'}}>
                <div style={{width: 240, textAlign: 'center', transform: 'translateY(-120px)'}}>
                  <div style={{fontFamily: MONO, fontSize: 20, color: C.cyan, letterSpacing: 2}}>能力</div>
                  <div style={{marginTop: 8, height: 76, borderRadius: 12, border: `1px solid ${C.cyan}66`, background: 'rgba(120,169,192,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 27, color: C.text}}>更完整 ↑</div>
                </div>
              </div>
              <div style={{position: 'absolute', right: 60, top: 190, transform: `rotate(${lean}deg) translateY(${lean * 6}px)`, transformOrigin: '-100px 6px'}}>
                <div style={{width: 240, textAlign: 'center', transform: 'translateY(-120px)'}}>
                  <div style={{fontFamily: MONO, fontSize: 20, color: C.coral, letterSpacing: 2}}>研发维护成本</div>
                  <div style={{marginTop: 8, height: 76, borderRadius: 12, border: `1px solid ${C.coral}66`, background: 'rgba(255,107,74,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 27, color: C.text}}>也上去了 ↑</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const HesitationScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const breath = 1 + 0.03 * Math.sin(frame / 9);
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AvatarPlate src="node-006.mp4" move="makeway" durationInFrames={duration} />
      <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 780, background: 'linear-gradient(90deg, rgba(7,10,14,0), rgba(7,10,14,.72) 55%, rgba(7,10,14,.88))'}} />
      <div style={{position: 'absolute', right: 130, top: 210, width: 520, textAlign: 'center'}}>
        <div style={{fontFamily: SERIF, fontSize: 250, fontWeight: 900, color: C.text, lineHeight: 1, opacity: fade(frame, 26, 44), transform: `scale(${breath})`}}>
          重<span style={{color: C.amber}}>?</span>
        </div>
        <div style={{marginTop: 26, fontFamily: FONT, fontSize: 28, color: C.muted, opacity: fade(frame, 70, 88)}}>对大多数团队来说</div>
      </div>
    </AbsoluteFill>
  );
};

const PERMISSION_QUESTIONS = [
  ['网络访问', '一个 Skill 能不能访问网络？', 263],
  ['子 Agent', '能不能调用子 Agent？', 338],
  ['项目范围', '所有项目可用，还是指定项目？', 398],
] as const;

const PermissionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const codeOut = interpolate(frame, [247, 263], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid opacity={0.22} />
      {frame < 265 ? (
        <div style={{position: 'absolute', inset: 0, opacity: 1 - codeOut}}>
          <div style={{position: 'absolute', left: 110, top: 150, opacity: fade(frame, 0, 16)}}>
            <Pill tone="coral">控制权在谁手里？</Pill>
          </div>
          <div style={{position: 'absolute', left: 110, top: 250, width: 900, borderRadius: 22, border: `1px solid ${C.line}`, background: '#0C1017', overflow: 'hidden', opacity: fade(frame, 12, 28), transform: `translateY(${enterY(frame, 12, 44)}px)`}}>
            <div style={{height: 52, display: 'flex', alignItems: 'center', padding: '0 22px', borderBottom: `1px solid ${C.line}`, fontFamily: MONO, fontSize: 17, color: C.muted}}>
              SkillInvocationPolicy · 依据官方文档重绘
            </div>
            <div style={{padding: '26px 32px', fontFamily: MONO, fontSize: 27, lineHeight: 1.8}}>
              <div style={{color: C.muted}}>interface SkillInvocationPolicy {'{'}</div>
              <div style={{paddingLeft: 36, color: C.text, opacity: fade(frame, 40, 52)}}>
                modelInvocable: <span style={{color: C.green}}>boolean</span>
                <span style={{color: C.muted, fontSize: 21}}>  // 模型能不能用</span>
              </div>
              <div style={{paddingLeft: 36, color: C.text, opacity: fade(frame, 64, 76)}}>
                userInvocable: <span style={{color: C.green}}>boolean</span>
                <span style={{color: C.muted, fontSize: 21}}>  // 用户能不能用</span>
              </div>
              <div style={{color: C.muted}}>{'}'}</div>
            </div>
          </div>
          <div style={{position: 'absolute', right: 110, top: 300, width: 620, opacity: fade(frame, 96, 114), transform: `translateX(${(1 - fade(frame, 96, 114)) * 40}px)`}}>
            <div style={{fontFamily: SERIF, fontSize: 66, fontWeight: 800, color: C.text, lineHeight: 1.25}}>
              AI 为主<br /><span style={{color: C.muted, fontSize: 52}}>用户为辅</span>
            </div>
            <div style={{marginTop: 24, fontFamily: FONT, fontSize: 26, color: C.muted, lineHeight: 1.55}}>整个权限模型<br />只有这两个布尔位</div>
          </div>
        </div>
      ) : null}

      {frame >= 257 ? (
        <div style={{position: 'absolute', inset: 0}}>
          <div style={{position: 'absolute', left: 110, top: 150, opacity: fade(frame, 263, 277)}}>
            <Pill tone="amber">更细的权限，还没答案</Pill>
          </div>
          <div style={{position: 'absolute', left: 110, right: 110, top: 290, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 30}}>
            {PERMISSION_QUESTIONS.map(([title, body, start]) => (
              <div
                key={title}
                style={{
                  height: 330,
                  borderRadius: 24,
                  border: `1px solid ${C.line}`,
                  background: 'rgba(17,24,32,.94)',
                  padding: '36px 38px',
                  opacity: fade(frame, start, start + 16),
                  transform: `translateY(${enterY(frame, start, 52)}px)`,
                }}
              >
                <svg width="44" height="52" viewBox="0 0 44 52">
                  <rect x="4" y="22" width="36" height="26" rx="6" fill="none" stroke={C.amber} strokeWidth="3" />
                  <path d="M12 22 v-6 a10 10 0 0 1 20 0 v6" fill="none" stroke={C.amber} strokeWidth="3" />
                  <circle cx="22" cy="35" r="4" fill={C.amber} />
                </svg>
                <div style={{marginTop: 26, fontFamily: SERIF, fontSize: 46, fontWeight: 800, color: C.text}}>{title}<span style={{color: C.amber}}>？</span></div>
                <div style={{marginTop: 18, fontFamily: FONT, fontSize: 24, color: C.muted, lineHeight: 1.5}}>{body}</div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const BOUNDARY_ROWS = [
  {text: '发布一条内容', ok: true, start: 92},
  {text: '删除历史作品', ok: false, start: 179},
  {text: '随意访问其他文件', ok: false, start: 251},
] as const;

const UserBoundaryScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, duration], [1.02, 1.08], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <OffthreadVideo
        src={staticFile('assets/video/broll/scene-creator-post-pexels.mp4')}
        muted
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`, filter: 'brightness(.56) saturate(.85)'}}
      />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(7,10,14,.85) 0%, rgba(7,10,14,.55) 50%, rgba(7,10,14,.22) 100%)'}} />
      <div style={{position: 'absolute', left: 110, top: 150, opacity: fade(frame, 6, 22)}}>
        <div style={{fontFamily: SERIF, fontSize: 62, fontWeight: 800, color: C.text}}>授权 ≠ <span style={{color: C.coral}}>全权</span></div>
      </div>
      <div style={{position: 'absolute', left: 110, top: 300, width: 860, display: 'grid', gap: 22}}>
        {BOUNDARY_ROWS.map(({text, ok, start}) => {
          const strike = ok ? 0 : clamp((frame - start - 16) / 14);
          return (
            <div
              key={text}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                padding: '24px 30px',
                borderRadius: 18,
                border: `1px solid ${ok ? C.green : C.coral}55`,
                background: 'rgba(10,14,19,.88)',
                opacity: fade(frame, start, start + 14),
                transform: `translateY(${enterY(frame, start, 40)}px)`,
              }}
            >
              <div style={{width: 40, height: 40, borderRadius: 99, display: 'grid', placeItems: 'center', background: ok ? 'rgba(155,194,124,.16)' : 'rgba(255,107,74,.14)', border: `2px solid ${ok ? C.green : C.coral}`}}>
                {ok ? (
                  <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M3.2 8.4 6.4 11.2l6.2-6.4" stroke={C.green} strokeWidth="2.4" strokeLinecap="round" /></svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="none"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke={C.coral} strokeWidth="2.4" strokeLinecap="round" /></svg>
                )}
              </div>
              <div style={{fontFamily: FONT, fontSize: 38, fontWeight: 740, color: ok ? C.text : '#d9c9c3'}}>{text}</div>
              <div style={{marginLeft: 'auto', fontFamily: MONO, fontSize: 19, color: ok ? C.green : C.coral}}>{ok ? 'ALLOWED' : 'NOT IMPLIED'}</div>
              {!ok && (
                <div style={{position: 'absolute', left: 92, right: 190, top: '50%', height: 5, background: C.coral, transformOrigin: 'left', transform: `scaleX(${strike}) rotate(-1.6deg)`, borderRadius: 3}} />
              )}
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', right: 104, bottom: 128}}>
        <SourceTag>新素材：Hanna Pad / Pexels License｜示意场景</SourceTag>
      </div>
    </AbsoluteFill>
  );
};

const FIT_CARDS = [
  ['多项目', '一套规范，处处生效', 272],
  ['多 Agent', '各自 scope，互不串台', 290],
  ['团队规范', 'Skill 就是团队说明书', 308],
] as const;

const SummaryScene: React.FC = () => {
  const frame = useCurrentFrame();
  const fitIn = frame >= 268;
  return (
    <AbsoluteFill style={{background: C.paper, overflow: 'hidden'}}>
      <Sequence from={0} durationInFrames={268}>
        <ShotFoundationTravel />
      </Sequence>
      {fitIn ? (
        <div style={{position: 'absolute', inset: 0, background: C.paper}}>
          <div style={{position: 'absolute', left: 0, right: 0, top: 170, textAlign: 'center', opacity: fade(frame, 270, 284)}}>
            <div style={{fontFamily: SERIF, fontSize: 60, fontWeight: 800, color: C.paperInk}}>这套底座，适合谁？</div>
          </div>
          <div style={{position: 'absolute', left: 150, right: 150, top: 330, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 34}}>
            {FIT_CARDS.map(([title, sub, start]) => (
              <div
                key={title}
                style={{
                  height: 320,
                  borderRadius: 24,
                  background: '#FFFDF8',
                  border: '1px solid rgba(17,26,34,.12)',
                  boxShadow: '0 24px 60px rgba(17,26,34,.12)',
                  padding: '36px 38px',
                  opacity: fade(frame, start, start + 15),
                  transform: `translateY(${enterY(frame, start, 52)}px)`,
                }}
              >
                <svg width="40" height="40" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7.2" stroke={C.green} strokeWidth="1.4" /><path d="M4.6 8.4 7 10.6l4.6-5" stroke={C.green} strokeWidth="1.8" strokeLinecap="round" /></svg>
                <div style={{marginTop: 30, fontFamily: SERIF, fontSize: 50, fontWeight: 800, color: C.paperInk}}>{title}</div>
                <div style={{marginTop: 18, fontFamily: FONT, fontSize: 25, color: '#66727d'}}>{sub}</div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const SECONDEV_CHIPS = [
  ['安全审核', 81],
  ['权限', 108],
  ['版本治理', 135],
  ['效果 Eval', 162],
] as const;

const SecondevScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid opacity={0.18} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 190, textAlign: 'center', opacity: fade(frame, 8, 24)}}>
        <div style={{fontFamily: SERIF, fontSize: 66, fontWeight: 800, color: C.text}}>要进企业生产环境</div>
        <div style={{marginTop: 16, fontFamily: FONT, fontSize: 28, color: C.muted}}>这四样，还是要结合业务补上</div>
      </div>
      <div style={{position: 'absolute', left: 240, right: 240, top: 440, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 26}}>
        {SECONDEV_CHIPS.map(([label, start]) => (
          <div
            key={label}
            style={{
              height: 200,
              borderRadius: 20,
              border: `1px solid ${C.coral}66`,
              background: 'rgba(17,24,32,.94)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
              opacity: fade(frame, start, start + 14),
              transform: `translateY(${enterY(frame, start, 40)}px)`,
            }}
          >
            <div style={{width: 36, height: 6, borderRadius: 99, background: C.coral}} />
            <div style={{fontFamily: SERIF, fontSize: 40, fontWeight: 800, color: C.text}}>{label}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// 收尾（人物连续：还是要结合具体业务继续二开 + 固定片尾）
const ClosingScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const outroLocal = frame - 80; // 80f（204.76s）起进入固定片尾
  const popIn = fade(frame, 96, 114);
  const popPush = interpolate(frame, [134, 162], [1, 2.7], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  const popFade = interpolate(frame, [150, 163], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AvatarPlate src="node-007.mp4" move="signoff" durationInFrames={duration} />
      {/* 前段：右侧“继续二开”余韵 */}
      {frame < 84 ? (
        <div style={{position: 'absolute', right: 90, top: 300, width: 620, textAlign: 'right', opacity: Math.min(fade(frame, 6, 20), interpolate(frame, [68, 80], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}))}}>
          <div style={{fontFamily: SERIF, fontSize: 62, fontWeight: 800, color: C.text, lineHeight: 1.3, whiteSpace: 'nowrap'}}>结合业务</div>
          <div style={{fontFamily: SERIF, fontSize: 74, fontWeight: 800, color: C.amber, lineHeight: 1.25, whiteSpace: 'nowrap'}}>继续二开</div>
        </div>
      ) : null}
      {/* 片尾：用户头像在右侧负空间进入 → 短停 → 加速推近消失（品牌固定动作）
          位置避开人物真实包围盒：signoff 运镜下人物居中偏左，画布中下部即为下巴与嘴，
          按 PL-2026-08-11-019 将头像移入右侧负空间。 */}
      {frame >= 92 && popFade > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 1570,
            top: 660,
            width: 216,
            height: 216,
            marginLeft: -108,
            marginTop: -108,
            borderRadius: '50%',
            overflow: 'hidden',
            zIndex: 30,
            opacity: Math.min(popIn, popFade),
            transform: `scale(${interpolate(frame, [96, 116], [0.72, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.4))}) * popPush})`,
            boxShadow: '0 20px 60px rgba(0,0,0,.4)',
            border: '3px solid rgba(255,255,255,.8)',
          }}
        >
          <Img src={staticFile('assets/images/outro-avatar.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </div>
      ) : null}
      {outroLocal >= 0 ? (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 64, textAlign: 'center', zIndex: 31, opacity: fade(outroLocal, 4, 18)}}>
          <span style={{fontFamily: SERIF, fontSize: 46, fontWeight: 800, color: C.text, padding: '10px 26px', borderRadius: 12, background: 'rgba(4,7,10,.7)'}}>
            我是野菜人，下期视频见。拜了个拜。
          </span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------- 声音 ----------

const Sfx: React.FC<{from: number; file: string; volume?: number}> = ({from, file, volume = 0.2}) => (
  <Sequence
    from={from}
    durationInFrames={110}
    style={{
      scale: 0.146
    }}>
    <Audio src={staticFile(`assets/audio/sfx/${file}`)} volume={volume} />
  </Sequence>
);

const sfxCues: Array<[number, string, number]> = [
  [0, 'impact-deep-whoosh.mp3', 0.3],
  [229, 'camera-shutter-hard.mp3', 0.2],
  [300, 'data-scan.mp3', 0.12],
  [405, 'bass-hit-short.mp3', 0.2],
  [542, 'whoosh-fast.mp3', 0.2],
  [600, 'typewriter-hit-hard.mp3', 0.15],
  [645, 'typewriter-hit-hard.mp3', 0.14],
  [690, 'typewriter-hit-hard.mp3', 0.15],
  [728, 'air-woosh-quick.mp3', 0.2],
  [822, 'ui-select-modern.mp3', 0.13],
  [954, 'ui-select-modern.mp3', 0.13],
  [1036, 'transition-tech-slide.mp3', 0.18],
  [1232, 'machine-activate-short.mp3', 0.15],
  [1276, 'typewriter-hit-soft.mp3', 0.11],
  [1312, 'typewriter-hit-soft.mp3', 0.11],
  [1348, 'typewriter-hit-soft.mp3', 0.11],
  [1409, 'air-woosh-quick.mp3', 0.22],
  [1423, 'ui-select-modern.mp3', 0.12],
  [1488, 'ui-select-modern.mp3', 0.12],
  [1584, 'bass-hit-short.mp3', 0.16],
  [1765, 'glitch-electric-small.mp3', 0.14],
  [1860, 'typewriter-hit-soft.mp3', 0.12],
  [1950, 'typewriter-hit-soft.mp3', 0.12],
  [2084, 'impact-deep-whoosh.mp3', 0.32],
  [2184, 'bass-hit-short.mp3', 0.2],
  [2250, 'air-woosh-quick.mp3', 0.22],
  [2392, 'camera-shutter-hard.mp3', 0.2],
  [2532, 'gear-lock-metallic.mp3', 0.16],
  [2736, 'gear-lock-metallic.mp3', 0.14],
  [2976, 'gear-lock-metallic.mp3', 0.14],
  [3120, 'ui-select-modern.mp3', 0.13],
  [3272, 'typewriter-hit-hard.mp3', 0.16],
  [3383, 'whoosh-fast.mp3', 0.18],
  [3588, 'transition-tech-slide.mp3', 0.18],
  [3868, 'typewriter-hit-soft.mp3', 0.12],
  [3998, 'shimmer-sparkle-sweep.mp3', 0.14],
  [4180, 'gear-lock-metallic.mp3', 0.14],
  [4324, 'bass-hit-short.mp3', 0.16],
  [4440, 'whoosh-fast.mp3', 0.16],
  [4615, 'typewriter-hit-hard.mp3', 0.15],
  [4878, 'ui-select-modern.mp3', 0.12],
  [4953, 'ui-select-modern.mp3', 0.12],
  [5013, 'ui-select-modern.mp3', 0.12],
  [5132, 'air-woosh-quick.mp3', 0.2],
  [5225, 'ui-select-modern.mp3', 0.12],
  [5327, 'glitch-electric-small.mp3', 0.13],
  [5399, 'glitch-electric-small.mp3', 0.13],
  [5470, 'machine-activate-short.mp3', 0.16],
  [5643, 'impact-deep-whoosh.mp3', 0.22],
  [5859, 'bass-hit-short.mp3', 0.16],
  [6063, 'whoosh-fast.mp3', 0.14],
  [6157, 'shimmer-sparkle-sweep.mp3', 0.16],
];

const Soundtrack: React.FC<{withBgm: boolean}> = ({withBgm}) => {
  const frame = useCurrentFrame();
  const bgmVolume = interpolate(frame, [0, 36, 6120, 6228], [0, 0.09, 0.09, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <Audio src={staticFile('assets/audio/narration-fish-final.wav')} volume={1} />
      {withBgm ? <Audio src={staticFile('assets/audio/bgm/house-vibez.mp3')} loop volume={bgmVolume} /> : null}
      {sfxCues.map(([from, file, volume], index) => (
        <Sfx key={`${from}-${file}-${index}`} from={from} file={file} volume={volume} />
      ))}
    </>
  );
};

// ---------- 主合成 ----------

export const DshAgentSkillsVideo: React.FC<{withBgm?: boolean}> = ({withBgm = true}) => (
  <AbsoluteFill style={{background: C.ink, fontFamily: FONT}}>
    <Sequence from={SCENES.hook.from} durationInFrames={SCENES.hook.duration}><HookScene duration={SCENES.hook.duration} /></Sequence>
    <Sequence from={SCENES.repo.from} durationInFrames={SCENES.repo.duration}><RepoScene duration={SCENES.repo.duration} /></Sequence>
    <Sequence from={SCENES.verdict.from} durationInFrames={SCENES.verdict.duration}><VerdictScene duration={SCENES.verdict.duration} /></Sequence>
    <Sequence from={SCENES.gaps.from} durationInFrames={SCENES.gaps.duration}><GapsScene /></Sequence>
    <Sequence from={SCENES.explain.from} durationInFrames={SCENES.explain.duration}><ExplainScene /></Sequence>
    <Sequence from={SCENES.design.from} durationInFrames={SCENES.design.duration}><DesignScene /></Sequence>
    <Sequence from={SCENES.analogy.from} durationInFrames={SCENES.analogy.duration}><AnalogyScene duration={SCENES.analogy.duration} /></Sequence>
    <Sequence from={SCENES.trust.from} durationInFrames={SCENES.trust.duration}><TrustScene duration={SCENES.trust.duration} /></Sequence>
    <Sequence from={SCENES.questions.from} durationInFrames={SCENES.questions.duration}><ShotQuestionPush /></Sequence>
    <Sequence from={SCENES.product.from} durationInFrames={SCENES.product.duration}><ProductScene duration={SCENES.product.duration} /></Sequence>
    <Sequence from={SCENES.handoff.from} durationInFrames={SCENES.handoff.duration}><HandoffScene duration={SCENES.handoff.duration} /></Sequence>
    <Sequence from={SCENES.catalog.from} durationInFrames={SCENES.catalog.duration}><CatalogScene /></Sequence>
    <Sequence from={SCENES.turn.from} durationInFrames={SCENES.turn.duration}><TurnScene duration={SCENES.turn.duration} /></Sequence>
    <Sequence from={SCENES.compare.from} durationInFrames={SCENES.compare.duration}><CompareScene /></Sequence>
    <Sequence from={SCENES.mechanism.from} durationInFrames={SCENES.mechanism.duration}><MechanismScene /></Sequence>
    <Sequence from={SCENES.hesitation.from} durationInFrames={SCENES.hesitation.duration}><HesitationScene duration={SCENES.hesitation.duration} /></Sequence>
    <Sequence from={SCENES.permission.from} durationInFrames={SCENES.permission.duration}><PermissionScene /></Sequence>
    <Sequence from={SCENES.userBoundary.from} durationInFrames={SCENES.userBoundary.duration}><UserBoundaryScene duration={SCENES.userBoundary.duration} /></Sequence>
    <Sequence from={SCENES.summary.from} durationInFrames={SCENES.summary.duration}><SummaryScene /></Sequence>
    <Sequence from={SCENES.secondev.from} durationInFrames={SCENES.secondev.duration}><SecondevScene /></Sequence>
    <Sequence from={AVATARS.a7.from} durationInFrames={AVATARS.a7.duration}><ClosingScene duration={AVATARS.a7.duration} /></Sequence>

    <Soundtrack withBgm={withBgm} />
    <Header />
    <Captions />
    <Grain />
  </AbsoluteFill>
);
