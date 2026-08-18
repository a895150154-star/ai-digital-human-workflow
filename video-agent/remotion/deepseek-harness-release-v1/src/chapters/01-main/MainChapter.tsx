import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import {CAPTIONS} from './narrations';
import {SCENES, TOTAL_FRAMES} from './timing';

const C = {
  ink: '#070A0E',
  surface: '#111820',
  panel: '#17222D',
  line: '#2B3946',
  text: '#F7F7F2',
  muted: '#9BAAB6',
  coral: '#FF6B4A',
  cyan: '#78A9C0',
  amber: '#FFD166',
  green: '#9BC27C',
};

const FONT = 'PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif';
const MONO = 'SFMono-Regular, Menlo, Monaco, monospace';
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const reveal = (frame: number, start = 0, duration = 18) =>
  interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
const lift = (frame: number, start = 0, distance = 50) =>
  interpolate(frame, [start, start + 22], [distance, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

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
        opacity: 0.055,
        mixBlendMode: 'screen',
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

const SourceTag: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{fontFamily: MONO, fontSize: 18, color: C.muted, letterSpacing: 0.6}}>{children}</div>
);

const Header: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <div style={{position: 'absolute', top: 38, left: 58, zIndex: 80, fontFamily: MONO, fontSize: 20, letterSpacing: 2.4, color: C.text}}>
        AI CODE WATCH · DEEPSEEK HARNESS
      </div>
      <div style={{position: 'absolute', top: 36, right: 58, zIndex: 80, fontFamily: FONT, fontSize: 19, color: C.muted}}>
        AI数字人｜非本人实时出镜
      </div>
      <div style={{position: 'absolute', left: 0, top: 0, width: `${(frame / (TOTAL_FRAMES - 1)) * 100}%`, height: 5, zIndex: 90, background: `linear-gradient(90deg, ${C.coral}, ${C.amber}, ${C.cyan})`}} />
    </>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const cue = CAPTIONS.find((item) => frame >= item.from && frame < item.to);
  if (!cue) return null;
  const local = frame - cue.from;
  const endFade = interpolate(frame, [cue.to - 5, cue.to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 96, right: 96, bottom: 38, zIndex: 95, display: 'flex', justifyContent: 'center', opacity: Math.min(reveal(local, 0, 5), endFade)}}>
      <div
        style={{
          whiteSpace: 'pre-line',
          textAlign: 'center',
          fontFamily: FONT,
          fontWeight: 750,
          fontSize: 52,
          lineHeight: 1.22,
          letterSpacing: 0.5,
          color: '#fff',
          padding: '13px 28px 16px',
          borderRadius: 14,
          background: 'rgba(4,7,10,.78)',
          boxShadow: '0 10px 38px rgba(0,0,0,.38), 0 0 22px rgba(4,7,10,.68)',
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};

const EvidenceFrame: React.FC<{src: string; frame: number; start?: number; width?: number; height?: number; objectPosition?: string}> = ({
  src,
  frame,
  start = 0,
  width = 820,
  height = 770,
  objectPosition = 'top',
}) => (
  <div
    style={{
      width,
      height,
      padding: 12,
      borderRadius: 24,
      background: '#F7F5F0',
      border: '1px solid rgba(255,255,255,.42)',
      boxShadow: '0 35px 90px rgba(0,0,0,.46)',
      opacity: reveal(frame, start, 18),
      transform: `translateY(${lift(frame, start, 62)}px) rotate(-1.2deg)`,
      overflow: 'hidden',
    }}
  >
    <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition, borderRadius: 14}} />
  </div>
);

const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, SCENES.hook.duration], [1.01, 1.08], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.ink, color: C.text, overflow: 'hidden'}}>
      <Grid opacity={0.28} />
      <div style={{position: 'absolute', right: 35, top: 96, transform: `scale(${zoom})`, transformOrigin: '70% 50%'}}>
        <EvidenceFrame src="assets/images/hero.png" frame={frame} start={8} width={920} height={820} />
      </div>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(7,10,14,1) 0%, rgba(7,10,14,.94) 38%, rgba(7,10,14,.3) 68%, rgba(7,10,14,.08) 100%)'}} />
      <div style={{position: 'absolute', left: 100, top: 205, width: 930, opacity: reveal(frame, 0, 16), transform: `translateY(${lift(frame, 0, 70)}px)`}}>
        <Pill tone="coral">OFFICIAL · v0.1</Pill>
        <div style={{fontFamily: FONT, fontSize: 122, fontWeight: 900, lineHeight: 0.96, letterSpacing: -6, marginTop: 30}}>
          DeepSeek<br />
          <span style={{color: C.amber}}>Harness</span>
        </div>
        <div style={{fontSize: 56, fontWeight: 800, marginTop: 30}}>开源了。</div>
        <div style={{marginTop: 36, width: 720, paddingLeft: 22, borderLeft: `5px solid ${C.coral}`, color: C.muted, fontSize: 29, lineHeight: 1.55}}>
          它现在不像“新 Claude Code”
          <br />更像 Agent 的组装底座
        </div>
      </div>
      <div style={{position: 'absolute', right: 62, bottom: 130}}><SourceTag>来源：DeepSeek 官方公众号公告｜用户提供</SourceTag></div>
    </AbsoluteFill>
  );
};

const LoopNode: React.FC<{x: number; y: number; label: string; tone: string; frame: number; start: number}> = ({x, y, label, tone, frame, start}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: 245,
      height: 94,
      borderRadius: 18,
      border: `1px solid ${tone}99`,
      background: 'rgba(17,24,32,.94)',
      color: C.text,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: MONO,
      fontSize: 25,
      fontWeight: 750,
      boxShadow: `0 18px 52px ${tone}18`,
      opacity: reveal(frame, start, 14),
      transform: `translateY(${lift(frame, start, 36)}px)`,
    }}
  >
    {label}
  </div>
);

const ExplainScene: React.FC = () => {
  const frame = useCurrentFrame();
  const orbit = (frame * 1.7) % 960;
  return (
    <AbsoluteFill style={{background: C.ink, color: C.text, overflow: 'hidden'}}>
      <OffthreadVideo muted src={staticFile('assets/video/coding-broll.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.08)', filter: 'brightness(.24) saturate(.5) contrast(1.15)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 58% 50%, rgba(120,169,192,.13), rgba(7,10,14,.84) 62%)'}} />
      <Grid opacity={0.31} />
      <div style={{position: 'absolute', left: 92, top: 142, width: 640}}>
        <Pill tone="cyan">HARNESS 是什么？</Pill>
        <div style={{marginTop: 30, fontSize: 78, fontWeight: 900, lineHeight: 1.08}}>模型外面的<br /><span style={{color: C.cyan}}>执行系统</span></div>
        <div style={{marginTop: 28, color: C.muted, fontSize: 29, lineHeight: 1.55}}>模型负责思考。Harness 负责把想法变成动作，再把结果送回模型。</div>
      </div>
      <div style={{position: 'absolute', left: 760, top: 160, width: 1060, height: 680}}>
        <svg width="1060" height="680" viewBox="0 0 1060 680" style={{position: 'absolute', inset: 0}}>
          <path d="M 190 120 C 510 20 860 100 870 300 C 880 520 530 630 185 520 C 20 465 20 210 190 120" fill="none" stroke={C.line} strokeWidth="5" strokeDasharray="18 14" />
          <circle cx={190 + (orbit < 240 ? orbit * 2.7 : orbit < 480 ? 648 + (orbit - 240) * .9 : orbit < 720 ? 864 - (orbit - 480) * 2.7 : 216 - (orbit - 720) * .1)} cy={orbit < 240 ? 120 - orbit * .15 : orbit < 480 ? 84 + (orbit - 240) * .9 : orbit < 720 ? 300 + (orbit - 480) * .9 : 516 - (orbit - 720) * 1.65} r="11" fill={C.amber} />
        </svg>
        <LoopNode x={70} y={70} label="MODEL / 思考" tone={C.amber} frame={frame} start={0} />
        <LoopNode x={735} y={80} label="READ FILES" tone={C.cyan} frame={frame} start={28} />
        <LoopNode x={735} y={290} label="RUN COMMAND" tone={C.coral} frame={frame} start={56} />
        <LoopNode x={70} y={475} label="TOOL RESULT" tone={C.green} frame={frame} start={84} />
        <div style={{position: 'absolute', left: 375, top: 255, width: 310, height: 150, borderRadius: 28, border: `2px solid ${C.amber}`, background: 'rgba(17,24,32,.98)', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: 38, fontWeight: 900, boxShadow: `0 0 70px ${C.amber}22`, opacity: reveal(frame, 105, 18), transform: `scale(${interpolate(frame, [105, 128], [.78, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.5))})})`}}>持续执行<br />直到完成</div>
      </div>
      <div style={{position: 'absolute', right: 70, bottom: 132}}><SourceTag>概念重绘｜背景素材复用自已授权 Pexels 片段</SourceTag></div>
    </AbsoluteFill>
  );
};

const PluginCard: React.FC<{label: string; index: number; frame: number; tone: string}> = ({label, index, frame, tone}) => {
  const start = 28 + index * 18;
  const unplug = clamp((frame - 300 - index * 10) / 20);
  return (
    <div style={{height: 112, borderRadius: 18, border: `1px solid ${tone}77`, background: 'rgba(17,24,32,.95)', display: 'flex', alignItems: 'center', padding: '0 26px', gap: 18, opacity: reveal(frame, start, 14), transform: `translateX(${lift(frame, start, 48) + unplug * 18}px)`}}>
      <div style={{width: 14, height: 54, borderRadius: 8, background: tone, boxShadow: `0 0 24px ${tone}66`}} />
      <div><div style={{fontFamily: MONO, color: tone, fontSize: 17}}>PLUGIN_{String(index + 1).padStart(2, '0')}</div><div style={{fontSize: 31, fontWeight: 780, marginTop: 7}}>{label}</div></div>
      <div style={{marginLeft: 'auto', fontFamily: MONO, color: unplug > .5 ? C.green : C.muted, fontSize: 18}}>{unplug > .5 ? 'CLEAN UNMOUNT' : 'MOUNTED'}</div>
    </div>
  );
};

const PluginsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const cards = [
    ['MODEL', C.amber], ['TOOLS', C.cyan], ['SESSION', C.green], ['SANDBOX', C.coral], ['AGENT LOOP', '#B6A3E3'], ['UI', '#F08FB2'],
  ] as const;
  return (
    <AbsoluteFill style={{background: C.ink, color: C.text, overflow: 'hidden'}}>
      <Grid opacity={0.22} />
      <div style={{position: 'absolute', left: 82, top: 126}}>
        <EvidenceFrame src="assets/images/plugins.png" frame={frame} start={0} width={790} height={800} objectPosition="top" />
      </div>
      <div style={{position: 'absolute', left: 925, top: 128, right: 82}}>
        <Pill tone="amber">EVERYTHING IS A PLUGIN</Pill>
        <div style={{fontSize: 72, lineHeight: 1.04, fontWeight: 900, marginTop: 25}}>连执行循环<br />也可以<span style={{color: C.amber}}>替换</span></div>
        <div style={{marginTop: 28, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15}}>
          {cards.map(([label, tone], index) => <PluginCard key={label} label={label} tone={tone} index={index} frame={frame} />)}
        </div>
        <div style={{marginTop: 24, padding: '20px 24px', borderLeft: `5px solid ${C.cyan}`, background: 'rgba(120,169,192,.09)', color: C.muted, fontSize: 25, lineHeight: 1.5}}>
          Cordis 管理插件依赖与可逆状态：<span style={{color: C.text, fontWeight: 750}}>装得上，也卸得干净。</span>
        </div>
      </div>
      <div style={{position: 'absolute', left: 92, bottom: 126}}><SourceTag>来源：DeepSeek 官方公众号｜插件配置界面</SourceTag></div>
    </AbsoluteFill>
  );
};

const ModeCard: React.FC<{name: string; zh: string; detail: string; index: number; active?: boolean; frame: number}> = ({name, zh, detail, index, active, frame}) => {
  const start = 20 + index * 28;
  const pulse = active ? 0.72 + 0.28 * Math.sin((frame + index * 30) / 16) : 0;
  const tone = active ? (index === 1 ? C.amber : C.coral) : C.line;
  return (
    <div style={{height: 164, borderRadius: 22, border: `2px solid ${tone}`, background: active ? `${tone}13` : 'rgba(17,24,32,.92)', padding: '24px 27px', opacity: reveal(frame, start, 16), transform: `translateX(${lift(frame, start, 48)}px)`, boxShadow: active ? `0 0 ${36 + pulse * 18}px ${tone}22` : 'none'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 15}}><div style={{fontFamily: MONO, color: active ? tone : C.muted, fontSize: 20}}>{name}</div>{active ? <span style={{fontFamily: MONO, fontSize: 15, color: tone, border: `1px solid ${tone}77`, borderRadius: 999, padding: '5px 9px'}}>重点</span> : null}</div>
      <div style={{fontSize: 31, fontWeight: 850, marginTop: 11}}>{zh}</div>
      <div style={{fontSize: 21, color: C.muted, marginTop: 8}}>{detail}</div>
    </div>
  );
};

const ModesScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#080C11', color: C.text, overflow: 'hidden'}}>
      <OffthreadVideo muted src={staticFile('assets/video/harness-broll.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.08)', filter: 'brightness(.22) saturate(.55) contrast(1.2)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(7,10,14,.86), rgba(7,10,14,.65))'}} />
      <Grid opacity={0.26} />
      <div style={{position: 'absolute', left: 76, top: 124}}>
        <EvidenceFrame src="assets/images/modes.png" frame={frame} start={0} width={800} height={810} objectPosition="top" />
      </div>
      <div style={{position: 'absolute', left: 930, right: 72, top: 116}}>
        <Pill tone="coral">4 MODES</Pill>
        <div style={{fontSize: 67, fontWeight: 900, lineHeight: 1.06, marginTop: 23}}>PTC 和创造模式<br /><span style={{color: C.coral}}>最值得看</span></div>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 25}}>
          <ModeCard name="STANDARD" zh="标准模式" detail="传统工具调用" index={0} frame={frame} />
          <ModeCard name="PTC" zh="先写代码" detail="代码组织多个工具调用" index={1} active frame={frame} />
          <ModeCard name="SHELL" zh="极简模式" detail="Shell + 文件编辑" index={2} frame={frame} />
          <ModeCard name="CREATION" zh="创造模式" detail="运行中组合新插件" index={3} active frame={frame} />
        </div>
        <div style={{marginTop: 26, display: 'flex', alignItems: 'center', gap: 15, fontFamily: MONO, fontSize: 22, color: C.muted}}>
          <span style={{color: C.amber}}>MODEL</span><span>→</span><span style={{color: C.text}}>CODE</span><span>→</span><span style={{color: C.cyan}}>TOOLS × N</span><span>→</span><span style={{color: C.green}}>RESULT</span>
        </div>
      </div>
      <div style={{position: 'absolute', left: 88, bottom: 126}}><SourceTag>来源：DeepSeek 官方公众号｜多种运行模式</SourceTag></div>
    </AbsoluteFill>
  );
};

const LayerStack: React.FC<{frame: number; open?: boolean}> = ({frame, open}) => {
  const layers = open ? ['UI', 'AGENT LOOP', 'SESSION', 'SANDBOX', 'TOOLS', 'MODEL'] : ['PRODUCT', 'SKILLS · MCP · HOOKS', 'MODEL'];
  return (
    <div style={{display: 'flex', flexDirection: 'column-reverse', gap: 13, marginTop: 28}}>
      {layers.map((label, index) => {
        const tone = open ? [C.amber, C.cyan, C.green, C.coral, '#B6A3E3', '#F08FB2'][index] : [C.amber, C.cyan, C.green][index];
        return (
          <div key={label} style={{height: open ? 66 : 110, borderRadius: 15, border: `1px solid ${tone}88`, background: `${tone}11`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', opacity: reveal(frame, index * 16, 14), transform: `translateY(${lift(frame, index * 16, 32)}px)`}}>
            <span style={{fontFamily: MONO, color: tone, fontSize: open ? 20 : 24, fontWeight: 750}}>{label}</span>
            <span style={{fontFamily: MONO, color: C.muted, fontSize: 15}}>{open ? 'REPLACEABLE' : index === 1 ? 'EXTEND' : 'READY'}</span>
          </div>
        );
      })}
    </div>
  );
};

const CompareScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, color: C.text, overflow: 'hidden'}}>
      <OffthreadVideo muted src={staticFile('assets/video/official-broll.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.08)', filter: 'brightness(.18) saturate(.45) contrast(1.16)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(120,169,192,.08), rgba(7,10,14,.92) 75%)'}} />
      <Grid opacity={0.21} />
      <div style={{position: 'absolute', left: 86, right: 86, top: 120}}>
        <Pill tone="cyan">真正的区别，不是“有没有插件”</Pill>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 34, marginTop: 25}}>
          <div style={{height: 720, borderRadius: 28, border: `1px solid ${C.line}`, background: 'rgba(10,15,21,.9)', padding: '34px 40px', opacity: reveal(frame, 0, 18)}}>
            <div style={{fontFamily: MONO, color: C.cyan, fontSize: 21}}>CODEX · CLAUDE CODE</div>
            <div style={{fontSize: 54, fontWeight: 900, marginTop: 15}}>成熟的 Coding Agent</div>
            <div style={{fontSize: 26, lineHeight: 1.5, color: C.muted, marginTop: 16}}>开箱就能工作，插件主要负责增加能力。</div>
            <LayerStack frame={frame} />
          </div>
          <div style={{height: 720, borderRadius: 28, border: `2px solid ${C.amber}88`, background: 'rgba(10,15,21,.94)', padding: '34px 40px', opacity: reveal(frame, 36, 18), transform: `translateY(${lift(frame, 36, 42)}px)`, boxShadow: `0 25px 80px ${C.amber}12`}}>
            <div style={{fontFamily: MONO, color: C.amber, fontSize: 21}}>DEEPSEEK HARNESS</div>
            <div style={{fontSize: 54, fontWeight: 900, marginTop: 15}}>Agent 开发底座</div>
            <div style={{fontSize: 26, lineHeight: 1.5, color: C.muted, marginTop: 16}}>连会话、沙箱和执行循环，也交给开发者替换。</div>
            <LayerStack frame={Math.max(0, frame - 36)} open />
          </div>
        </div>
      </div>
      <div style={{position: 'absolute', left: 660, right: 660, bottom: 125, height: 56, borderRadius: 999, border: `1px solid ${C.coral}88`, background: `${C.coral}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.coral, fontSize: 24, fontWeight: 800}}>自由度 ↑　上手成本 ↑</div>
    </AbsoluteFill>
  );
};

const RelationLine: React.FC<{left: number; width: number; top: number; label: string; tone: string; reverse?: boolean; frame: number; start: number}> = ({left, width, top, label, tone, reverse, frame, start}) => {
  const progress = reveal(frame, start, 24);
  return (
    <div style={{position: 'absolute', left, top, width, height: 58, opacity: progress}}>
      <div style={{position: 'absolute', left: reverse ? `${(1 - progress) * 100}%` : 0, top: 27, width: `${progress * 100}%`, height: 3, background: `linear-gradient(90deg, ${tone}, transparent)`}} />
      <div style={{position: 'absolute', left: '50%', top: 0, transform: 'translateX(-50%)', padding: '6px 12px', borderRadius: 999, background: C.ink, color: tone, fontFamily: MONO, fontSize: 16}}>{label}</div>
    </div>
  );
};

const FamilyCard: React.FC<{x: number; title: string; sub: string; detail: string[]; tone: string; frame: number; start: number; center?: boolean}> = ({x, title, sub, detail, tone, frame, start, center}) => (
  <div style={{position: 'absolute', left: x, top: center ? 270 : 330, width: center ? 540 : 430, height: center ? 450 : 360, borderRadius: 28, border: `${center ? 2 : 1}px solid ${tone}99`, background: center ? 'rgba(17,24,32,.98)' : 'rgba(17,24,32,.9)', padding: '34px 38px', opacity: reveal(frame, start, 18), transform: `translateY(${lift(frame, start, 46)}px)`, boxShadow: center ? `0 30px 95px ${tone}20` : '0 20px 60px rgba(0,0,0,.3)'}}>
    <div style={{fontFamily: MONO, fontSize: 19, color: tone}}>{sub}</div>
    <div style={{fontSize: center ? 58 : 48, fontWeight: 900, marginTop: 13}}>{title}</div>
    <div style={{marginTop: 26, display: 'grid', gap: 16}}>{detail.map((line) => <div key={line} style={{fontSize: 24, color: C.muted, paddingLeft: 18, borderLeft: `3px solid ${tone}`}}>{line}</div>)}</div>
  </div>
);

const LineageScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#080B10', color: C.text, overflow: 'hidden'}}>
      <Grid opacity={0.3} />
      <div style={{position: 'absolute', left: 88, top: 120}}><Pill tone="amber">像谁？哪里像？</Pill></div>
      <div style={{position: 'absolute', left: 88, top: 185, fontSize: 61, fontWeight: 900}}>Pi 是<span style={{color: C.amber}}>设计思路</span>，Kimi 是<span style={{color: C.cyan}}>产品功能</span></div>
      <FamilyCard x={70} title="Pi Agent" sub="PRIMITIVES" detail={['核心保持简单', '功能交给开发者扩展']} tone={C.amber} frame={frame} start={0} />
      <FamilyCard x={690} title="DeepSeek Harness" sub="PLUGIN-BASED RUNTIME" detail={['pi-ai：模型适配层', '并不等于 Pi 换皮', '内部部件也可替换']} tone={C.coral} frame={frame} start={28} center />
      <FamilyCard x={1420} title="Kimi" sub="PRODUCT" detail={['Skills · Hooks · 子 Agent', '更偏开箱即用']} tone={C.cyan} frame={frame} start={56} />
      <RelationLine left={495} width={220} top={500} label="思路更接近" tone={C.amber} frame={frame} start={95} />
      <RelationLine left={1230} width={200} top={500} label="功能层相似" tone={C.cyan} reverse frame={frame} start={125} />
      <div style={{position: 'absolute', left: 720, bottom: 128, width: 480, textAlign: 'center', fontFamily: MONO, color: C.muted, fontSize: 18}}>pi-ai ≠ pi-tui ≠ 整个 Pi Agent</div>
    </AbsoluteFill>
  );
};

const CaveatScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, color: C.text, overflow: 'hidden'}}>
      <OffthreadVideo muted src={staticFile('assets/video/caveat-broll.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.1)', filter: 'brightness(.25) saturate(.5) contrast(1.18)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(7,10,14,.93) 0%, rgba(7,10,14,.68) 58%, rgba(7,10,14,.35) 100%)'}} />
      <Grid opacity={0.22} />
      <div style={{position: 'absolute', left: 100, top: 160, width: 840, opacity: reveal(frame, 0, 16)}}>
        <Pill tone="coral">先别急着换</Pill>
        <div style={{fontFamily: MONO, fontSize: 164, lineHeight: .9, fontWeight: 950, color: C.coral, letterSpacing: -10, marginTop: 36}}>v0.1</div>
        <div style={{fontSize: 48, fontWeight: 850, marginTop: 34}}>开发者预览版</div>
        <div style={{fontSize: 28, color: C.muted, lineHeight: 1.55, marginTop: 24}}>官方已提醒：后续可能出现不兼容更新。<br />普通用户不用抢第一波。</div>
      </div>
      <div style={{position: 'absolute', right: 100, top: 180, width: 720, display: 'grid', gap: 20}}>
        {[
          ['普通用户', 'Codex / Claude Code / Kimi 更成熟', C.cyan],
          ['Agent 开发者', '研究执行循环、插件与沙箱', C.amber],
          ['模型测试者', '快速替换模型与运行模式', C.green],
        ].map(([title, detail, tone], index) => <div key={title} style={{height: 170, borderRadius: 22, border: `1px solid ${tone}77`, background: 'rgba(17,24,32,.93)', padding: '29px 32px', opacity: reveal(frame, 32 + index * 28, 16), transform: `translateX(${lift(frame, 32 + index * 28, 55)}px)`}}><div style={{fontSize: 34, fontWeight: 850, color: tone}}>{title}</div><div style={{fontSize: 24, color: C.muted, marginTop: 14}}>{detail}</div></div>)}
      </div>
      <div style={{position: 'absolute', right: 74, bottom: 126}}><SourceTag>背景素材复用自已授权 Pexels 片段</SourceTag></div>
    </AbsoluteFill>
  );
};

const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const pop = interpolate(frame, [0, 24], [.76, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.55))});
  return (
    <AbsoluteFill style={{background: C.ink, color: C.text, overflow: 'hidden'}}>
      <Grid opacity={0.2} />
      <div style={{position: 'absolute', right: 55, top: 115, opacity: reveal(frame, 10, 18), transform: `scale(${interpolate(frame, [0, SCENES.outro.duration], [1.03, 1.09], {extrapolateRight: 'clamp'})})`}}>
        <EvidenceFrame src="assets/images/closing.png" frame={frame} start={8} width={770} height={760} objectPosition="top" />
      </div>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(7,10,14,1) 0%, rgba(7,10,14,.94) 48%, rgba(7,10,14,.18) 78%, transparent 100%)'}} />
      <div style={{position: 'absolute', left: 105, top: 180, width: 1060, transform: `scale(${pop})`, transformOrigin: '0 50%', opacity: reveal(frame, 0, 14)}}>
        <Pill tone="amber">最终结论</Pill>
        <div style={{fontSize: 78, lineHeight: 1.06, fontWeight: 920, marginTop: 28}}>DeepSeek 公开的<br />不只是一个工具</div>
        <div style={{fontSize: 56, color: C.amber, fontWeight: 900, marginTop: 26}}>而是组装 Agent 的方法。</div>
        <div style={{marginTop: 42, display: 'inline-flex', alignItems: 'center', gap: 18, padding: '18px 24px', borderRadius: 16, border: `1px solid ${C.coral}88`, background: `${C.coral}16`, fontSize: 29, fontWeight: 800}}>
          评论区留个 <span style={{fontSize: 42, color: C.coral}}>“梁子”</span>
        </div>
        <div style={{marginTop: 44, fontSize: 27, color: C.muted}}>@野菜人 · 下期视频见</div>
      </div>
      <div style={{position: 'absolute', right: 58, bottom: 126}}><SourceTag>来源：DeepSeek 官方公众号公告</SourceTag></div>
    </AbsoluteFill>
  );
};

const AvatarPlaceholder: React.FC<{
  src: string;
  eyebrow: string;
  lines: string[];
  duration: number;
  tone?: string;
}> = ({src, eyebrow, lines, duration, tone = C.coral}) => {
  const frame = useCurrentFrame();
  const opacity = Math.min(
    reveal(frame, 0, 8),
    interpolate(frame, [duration - 8, duration], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
  );
  const scale = interpolate(frame, [0, duration], [1.015, 1.055], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#E9ECEA', overflow: 'hidden', opacity}}>
      <OffthreadVideo
        muted
        src={staticFile(src)}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`, filter: 'none', opacity: 1}}
      />
      <div style={{position: 'absolute', left: 72, top: 142, width: 650}}>
        <div style={{display: 'inline-flex', padding: '8px 13px', borderRadius: 999, background: 'rgba(7,10,14,.82)', color: tone, fontFamily: MONO, fontSize: 18, letterSpacing: 1.2}}>{eyebrow}</div>
        <div style={{marginTop: 20, display: 'grid', gap: 10}}>
          {lines.map((line, index) => (
            <div key={line} style={{width: 'fit-content', maxWidth: 640, padding: '5px 15px 9px', borderRadius: 8, background: 'rgba(7,10,14,.74)', boxShadow: '0 0 22px 12px rgba(7,10,14,.28)', color: index === lines.length - 1 ? tone : '#fff', fontFamily: FONT, fontSize: 66, lineHeight: 1.08, fontWeight: 900, letterSpacing: -2, opacity: reveal(frame, 6 + index * 8, 10), transform: `translateY(${lift(frame, 6 + index * 8, 24)}px)`}}>{line}</div>
          ))}
        </div>
      </div>
      <div style={{position: 'absolute', right: 54, top: 88, padding: '10px 16px', borderRadius: 8, background: 'rgba(7,10,14,.82)', border: `1px solid ${tone}88`, color: '#fff', fontFamily: FONT, fontSize: 23, fontWeight: 750}}>AI数字人｜非本人实时出镜</div>
    </AbsoluteFill>
  );
};

const LiangziMeme: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const opacity = Math.min(
    reveal(frame, 0, 8),
    interpolate(frame, [duration - 8, duration], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
  );
  const scale = interpolate(frame, [0, duration], [1.01, 1.075], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#0B366B', overflow: 'hidden', opacity}}>
      <Img
        src={staticFile('assets/images/deepseek-liangzi-meme.jpg')}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`}}
      />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,12,24,.46) 0%, transparent 25%, transparent 68%, rgba(5,12,24,.58) 100%)'}} />
      <div style={{position: 'absolute', left: 56, top: 62, padding: '11px 17px', borderRadius: 9, background: 'rgba(7,10,14,.82)', color: C.coral, fontFamily: FONT, fontSize: 27, fontWeight: 850}}>“梁子”插图</div>
      <div style={{position: 'absolute', right: 54, top: 62, padding: '10px 16px', borderRadius: 8, background: 'rgba(7,10,14,.82)', border: `1px solid ${C.amber}88`, color: '#fff', fontFamily: FONT, fontSize: 22, fontWeight: 750}}>网络梗图｜仅作趣味表达</div>
    </AbsoluteFill>
  );
};

const UserMemeVideo: React.FC<{src: string; duration: number; label: string; scaleTo?: number}> = ({src, duration, label, scaleTo = 1.08}) => {
  const frame = useCurrentFrame();
  const opacity = Math.min(
    reveal(frame, 0, 7),
    interpolate(frame, [duration - 7, duration], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
  );
  const scale = interpolate(frame, [0, duration], [1.02, scaleTo], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden', opacity}}>
      <OffthreadVideo
        muted
        src={staticFile(src)}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`, filter: 'saturate(.92) contrast(1.04)'}}
      />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,8,12,.52) 0%, transparent 25%, transparent 70%, rgba(5,8,12,.58) 100%)'}} />
      <div style={{position: 'absolute', right: 54, top: 62, padding: '10px 16px', borderRadius: 8, background: 'rgba(7,10,14,.84)', border: `1px solid ${C.amber}88`, color: '#fff', fontFamily: FONT, fontSize: 22, fontWeight: 760}}>{label}</div>
    </AbsoluteFill>
  );
};

const UserMemeStill: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const opacity = Math.min(
    reveal(frame, 0, 7),
    interpolate(frame, [duration - 7, duration], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
  );
  const scale = interpolate(frame, [0, duration], [1.01, 1.065], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden', opacity}}>
      <Img src={staticFile('assets/images/deepseek-v4-ceremony-meme.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`, filter: 'saturate(.88) contrast(1.05)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(5,8,12,.30), transparent 36%, transparent 70%, rgba(5,8,12,.18))'}} />
      <div style={{position: 'absolute', right: 54, top: 62, padding: '10px 16px', borderRadius: 8, background: 'rgba(7,10,14,.84)', border: `1px solid ${C.coral}88`, color: '#fff', fontFamily: FONT, fontSize: 22, fontWeight: 760}}>AI 生成梗图｜非 Harness 官方画面</div>
    </AbsoluteFill>
  );
};

const sfxCues = [
  [0, 'bass-hit-short.mp3', .18],
  [86, 'shimmer-sparkle-sweep.mp3', .12],
  [281, 'transition-tech-slide.mp3', .13],
  [457, 'ui-select-modern.mp3', .12],
  [545, 'impact-deep-whoosh.mp3', .16],
  [772, 'gear-lock-metallic.mp3', .11],
  [970, 'whoosh-fast.mp3', .13],
  [1220, 'typewriter-hit-hard.mp3', .11],
  [1361, 'machine-activate-short.mp3', .12],
  [1498, 'transition-tech-slide.mp3', .13],
  [1638, 'whoosh-fast.mp3', .10],
  [1869, 'data-scan.mp3', .10],
  [2102, 'air-woosh-quick.mp3', .13],
  [2408, 'ui-select-modern.mp3', .11],
  [2676, 'glitch-electric-small.mp3', .11],
  [2899, 'camera-shutter-hard.mp3', .09],
  [3064, 'impact-deep-whoosh.mp3', .15],
  [3198, 'shimmer-sparkle-sweep.mp3', .10],
  [3222, 'camera-shutter-hard.mp3', .12],
] as const;

export const DeepSeekHarnessVideo: React.FC<{withBgm?: boolean}> = ({withBgm = true}) => (
  <AbsoluteFill style={{background: C.ink, fontFamily: FONT}}>
    <Sequence from={SCENES.hook.from} durationInFrames={SCENES.hook.duration}><HookScene /></Sequence>
    <Sequence from={SCENES.explain.from} durationInFrames={SCENES.explain.duration}><ExplainScene /></Sequence>
    <Sequence from={SCENES.plugins.from} durationInFrames={SCENES.plugins.duration}><PluginsScene /></Sequence>
    <Sequence from={SCENES.modes.from} durationInFrames={SCENES.modes.duration}><ModesScene /></Sequence>
    <Sequence from={SCENES.compare.from} durationInFrames={SCENES.compare.duration}><CompareScene /></Sequence>
    <Sequence from={SCENES.lineage.from} durationInFrames={SCENES.lineage.duration}><LineageScene /></Sequence>
    <Sequence from={SCENES.caveat.from} durationInFrames={SCENES.caveat.duration}><CaveatScene /></Sequence>
    <Sequence from={SCENES.outro.from} durationInFrames={SCENES.outro.duration}><OutroScene /></Sequence>

    <Sequence from={0} durationInFrames={150}>
      <AvatarPlaceholder src="assets/video/heygen-prores/segment-final-001.mov" eyebrow="OPENING" lines={['DeepSeek Harness', '开源了']} duration={150} tone={C.amber} />
    </Sequence>
    <Sequence from={281} durationInFrames={165}>
      <AvatarPlaceholder src="assets/video/heygen-prores/segment-final-002.mov" eyebrow="HARNESS · EXPLAINER" lines={['模型负责思考', 'Harness 负责执行']} duration={165} tone={C.cyan} />
    </Sequence>
    <Sequence from={1498} durationInFrames={165}>
      <AvatarPlaceholder src="assets/video/heygen-prores/segment-final-003.mov" eyebrow="THE DIFFERENCE" lines={['区别不在', '有没有插件']} duration={165} tone={C.amber} />
    </Sequence>
    <Sequence from={2676} durationInFrames={165}>
      <AvatarPlaceholder src="assets/video/heygen-prores/segment-final-004.mov" eyebrow="DEVELOPER PREVIEW" lines={['现在还是 v0.1', '普通用户别急']} duration={165} tone={C.coral} />
    </Sequence>
    <Sequence from={96} durationInFrames={90}>
      <UserMemeVideo src="assets/video/memes/deepseek-ceremony-meme.mp4" duration={90} label="AI 生成梗片｜非 Harness 官方画面" scaleTo={1.12} />
    </Sequence>
    <Sequence from={1660} durationInFrames={120}>
      <UserMemeVideo src="assets/video/memes/model-chase-meme.mp4" duration={120} label="网络竞品梗片｜仅作趣味表达" />
    </Sequence>
    <Sequence from={2940} durationInFrames={60}>
      <UserMemeStill duration={60} />
    </Sequence>
    <Sequence from={3180} durationInFrames={234}>
      <AvatarPlaceholder src="assets/video/heygen-prores/segment-final-005.mov" eyebrow="CALL TO ACTION" lines={['评论区留个', '“梁子”']} duration={234} tone={C.coral} />
    </Sequence>
    <Sequence from={3216} durationInFrames={60}>
      <LiangziMeme duration={60} />
    </Sequence>

    <Audio src={staticFile('assets/audio/narration-fish-final.wav')} volume={1} />
    {withBgm ? <Audio src={staticFile('assets/audio/bgm/house-vibez.mp3')} loop volume={0.095} /> : null}
    {sfxCues.map(([from, file, volume], index) => (
      <Sequence key={`${from}-${file}-${index}`} from={from} durationInFrames={120}>
        <Audio src={staticFile(`assets/audio/sfx/${file}`)} volume={volume} />
      </Sequence>
    ))}

    <Header />
    <Captions />
    <Grain />
  </AbsoluteFill>
);
