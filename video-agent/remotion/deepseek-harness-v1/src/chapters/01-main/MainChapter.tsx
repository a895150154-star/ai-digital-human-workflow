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
  shell: '#07090D',
  surface: '#11151C',
  panel: '#161C25',
  line: '#2A3544',
  text: '#EEF3F8',
  muted: '#8E9CAD',
  amber: '#FFB454',
  cyan: '#74BFD2',
  warning: '#FF6B4A',
};

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const fade = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
const enterY = (frame: number, start: number, distance = 44) =>
  interpolate(frame, [start, start + 18], [distance, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

const Grid: React.FC<{opacity?: number}> = ({opacity = 0.2}) => (
  <AbsoluteFill
    style={{
      opacity,
      backgroundImage: 'linear-gradient(rgba(116,191,210,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(116,191,210,.16) 1px, transparent 1px)',
      backgroundSize: '64px 64px',
      maskImage: 'linear-gradient(to bottom, black, transparent 88%)',
    }}
  />
);

const WhaleAvatar: React.FC<{size?: number}> = ({size = 110}) => (
  <Img
    src={staticFile('assets/images/rumor-whale-avatar.png')}
    style={{width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,.72)', boxShadow: '0 16px 48px rgba(0,0,0,.38)'}}
  />
);

const Chip: React.FC<{children: React.ReactNode; tone?: 'amber' | 'cyan' | 'warning'}> = ({children, tone = 'cyan'}) => {
  const color = tone === 'amber' ? C.amber : tone === 'warning' ? C.warning : C.cyan;
  return <div style={{display: 'inline-flex', padding: '10px 18px', borderRadius: 999, border: `1px solid ${color}77`, color, background: `${color}15`, fontSize: 24, fontWeight: 650, letterSpacing: 1.2}}>{children}</div>;
};

const Caption: React.FC = () => {
  const frame = useCurrentFrame();
  const cue = CAPTIONS.find((item) => frame >= item.from && frame < item.to);
  if (!cue) return null;
  const local = frame - cue.from;
  const opacity = Math.min(fade(local, 0, 6), interpolate(frame, [cue.to - 5, cue.to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <div style={{position: 'absolute', left: 110, right: 110, bottom: 48, display: 'flex', justifyContent: 'center', opacity, zIndex: 50}}>
      <div style={{whiteSpace: 'pre-line', textAlign: 'center', color: '#fff', fontFamily: 'PingFang SC, sans-serif', fontWeight: 700, fontSize: 52, lineHeight: 1.25, letterSpacing: 1, padding: '14px 28px 17px', background: 'rgba(0,0,0,.76)', borderRadius: 12, boxShadow: '0 8px 34px rgba(0,0,0,.35)'}}>{cue.text}</div>
    </div>
  );
};

const Header: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <div style={{position: 'absolute', top: 45, left: 64, color: C.text, fontSize: 22, letterSpacing: 3, fontFamily: 'SFMono-Regular, Menlo, monospace', zIndex: 45}}>AI CODE WATCH · 014</div>
      <div style={{position: 'absolute', top: 46, right: 64, color: C.muted, fontSize: 18, fontFamily: 'SFMono-Regular, Menlo, monospace', zIndex: 45}}>AI AVATAR / FISH VOICE / LIP-SYNCED</div>
      <div style={{position: 'absolute', top: 0, left: 0, width: `${(frame / (TOTAL_FRAMES - 1)) * 100}%`, height: 5, background: `linear-gradient(90deg, ${C.amber}, ${C.cyan})`, zIndex: 60}} />
    </>
  );
};

const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 74], [1.03, 1.11], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: C.shell, overflow: 'hidden'}}>
      <OffthreadVideo muted src={staticFile('assets/video/hook-final.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`, filter: 'brightness(1.08) contrast(1.02) saturate(1.05)'}} />
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 940, background: 'linear-gradient(90deg, rgba(7,9,13,.92) 0%, rgba(7,9,13,.68) 58%, rgba(7,9,13,0) 100%)'}} />
      <div style={{position: 'absolute', left: 112, top: 245, width: 760, transform: `translateY(${enterY(frame, 0, 70)}px)`, opacity: fade(frame, 0, 13)}}>
        <div style={{fontFamily: 'Songti SC, STSong, serif', fontSize: 98, lineHeight: 1.05, fontWeight: 800, color: C.text, letterSpacing: -4}}>DeepSeek 的<br/><span style={{color: C.amber}}>代码 Agent</span></div>
        <div style={{marginTop: 22, fontSize: 48, color: C.text, fontWeight: 650}}>可能真的要来了。</div>
      </div>
      <div style={{position: 'absolute', right: 116, top: 250, opacity: fade(frame, 25, 40), transform: `translateY(${enterY(frame, 24, 28)}px)`}}><WhaleAvatar size={196}/></div>
      <div style={{position: 'absolute', right: 148, top: 466, padding: '8px 14px', borderRadius: 7, color: C.text, background: 'rgba(0,0,0,.68)', fontSize: 19, letterSpacing: 1}}>网传黑鲸头像</div>
      <div style={{position: 'absolute', left: 112, bottom: 168}}><Chip tone="warning">内测线索 / 尚未官宣</Chip></div>
      <div style={{position: 'absolute', left: 64, top: 88, padding: '10px 16px', borderRadius: 7, color: '#fff', background: 'rgba(0,0,0,.74)', fontSize: 30, fontWeight: 700}}>AI数字人｜非本人实时出镜</div>
    </AbsoluteFill>
  );
};

const EvidenceCard: React.FC<{src: string; title: string; index: number; frame: number}> = ({src, title, index, frame}) => {
  const start = index * 48 + 16;
  const opacity = fade(frame, start, start + 18);
  const y = enterY(frame, start, 72);
  return (
    <div style={{width: 480, height: 710, border: `1px solid ${C.line}`, borderRadius: 24, background: C.surface, overflow: 'hidden', boxShadow: '0 32px 80px rgba(0,0,0,.46)', opacity, transform: `translateY(${y}px) rotate(${index === 0 ? '-2.2deg' : '2.1deg'})`}}>
      <div style={{height: 66, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 22px', borderBottom: `1px solid ${C.line}`, fontFamily: 'SFMono-Regular, Menlo, monospace', color: C.text, fontSize: 20}}><span>LEAK_{index + 1}</span><span style={{color: C.amber}}>UNVERIFIED</span></div>
      <Img src={staticFile(src)} style={{width: '100%', height: 570, objectFit: 'cover', objectPosition: 'top'}} />
      <div style={{padding: '13px 20px', fontSize: 25, color: C.text, fontWeight: 650}}>{title}</div>
    </div>
  );
};

const RumorScene: React.FC = () => {
  const frame = useCurrentFrame();
  const scan = (frame * 7) % 850;
  return (
    <AbsoluteFill style={{background: C.shell, color: C.text, overflow: 'hidden'}}>
      <Grid opacity={0.3}/>
      <div style={{position: 'absolute', left: 106, top: 150, width: 650}}>
        <Chip tone="amber">网上流传</Chip>
        <div style={{marginTop: 28, fontFamily: 'Songti SC, STSong, serif', fontSize: 78, lineHeight: 1.12, fontWeight: 800}}>两张截图，<br/>一只<span style={{color: C.amber}}>黑色小鲸鱼</span></div>
        <div style={{marginTop: 34, color: C.muted, fontSize: 28, lineHeight: 1.55}}>截图可以证明“有人在讨论”，<br/>不能替代官方产品发布。</div>
        <div style={{marginTop: 36, display: 'inline-flex', gap: 14, alignItems: 'center', padding: '16px 20px', borderLeft: `4px solid ${C.warning}`, background: `${C.warning}12`, color: C.text, fontSize: 25}}><span style={{color: C.warning, fontWeight: 800}}>结论</span> 目前只能算内测线索</div>
      </div>
      <div style={{position: 'absolute', right: 98, top: 126, display: 'flex', gap: 38}}>
        <EvidenceCard src="assets/images/rumor-account.png" title="网传公众号页面" index={0} frame={frame}/>
        <EvidenceCard src="assets/images/rumor-email.png" title="网传内测邮件" index={1} frame={frame}/>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 100 + scan, height: 2, background: 'linear-gradient(90deg, transparent, rgba(116,191,210,.7), transparent)', opacity: .42}}/>
      <div style={{position: 'absolute', right: 100, bottom: 144, color: C.muted, fontSize: 18}}>来源：用户提供视频截图｜未确认正式发布</div>
    </AbsoluteFill>
  );
};

const FrictionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const settle = clamp((frame - 160) / 24);
  const rotation = frame < 160 ? interpolate(frame, [0, 160], [-9, -12], {extrapolateRight: 'clamp'}) : interpolate(settle, [0, .62, 1], [-12, 3.5, 0]);
  const drift = frame < 160 ? interpolate(frame, [0, 160], [-120, 40], {extrapolateRight: 'clamp'}) : interpolate(settle, [0, 1], [40, 0]);
  const cards = [
    ['ACCOUNT', '账号'], ['NETWORK', '网络'], ['PAYMENT', '支付'], ['COST', '成本'],
  ];
  return (
    <AbsoluteFill style={{background: '#0A0D13', overflow: 'hidden'}}>
      <OffthreadVideo muted src={staticFile('assets/video/friction-broll.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(.48) saturate(.72) contrast(1.08)', transform: 'scale(1.08)'}}/>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(7,9,13,.82) 0%, rgba(7,9,13,.28) 48%, rgba(7,9,13,.72) 100%)'}}/>
      <Grid opacity={0.28}/>
      <div style={{position: 'absolute', inset: -180, transform: `translateX(${drift}px) rotate(${rotation}deg) scale(1.18)`, transformOrigin: '50% 50%'}}>
        <div style={{position: 'absolute', left: 430, top: 300, color: C.text, fontFamily: 'Songti SC, STSong, serif', fontSize: 88, fontWeight: 800, lineHeight: 1.1}}>能力很强，<br/><span style={{color: C.warning}}>门槛也很真实。</span></div>
        <div style={{position: 'absolute', left: 1070, top: 300, width: 700, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22}}>
          {cards.map(([en, zh], i) => {
            const start = 18 + i * 24;
            return <div key={en} style={{height: 148, borderRadius: 18, border: `1px solid ${C.warning}66`, background: 'rgba(17,21,28,.94)', padding: '28px 30px', opacity: fade(frame, start, start + 14), transform: `translateY(${enterY(frame, start, 38)}px)`, boxShadow: '0 18px 50px rgba(0,0,0,.3)'}}><div style={{fontFamily: 'SFMono-Regular, Menlo, monospace', fontSize: 20, color: C.warning, letterSpacing: 2}}>{en}</div><div style={{fontSize: 42, color: C.text, fontWeight: 700, marginTop: 9}}>{zh}</div></div>;
          })}
        </div>
      </div>
      <div style={{position: 'absolute', left: 92, bottom: 150, color: settle > .85 ? C.cyan : C.muted, fontSize: 24, fontFamily: 'SFMono-Regular, Menlo, monospace'}}>CAMERA STATE: {settle > .85 ? 'LEVEL / NEEDS LOCAL ACCESS' : 'TENSION / GLOBAL FRICTION'}</div>
      <div style={{position: 'absolute', right: 74, bottom: 150, color: C.muted, fontSize: 18}}>新素材：Lula Studio / Pexels License</div>
    </AbsoluteFill>
  );
};

const DocTile: React.FC<{tag: string; title: string; detail: string; start: number; frame: number}> = ({tag, title, detail, start, frame}) => (
  <div style={{height: 190, borderRadius: 20, border: `1px solid ${C.line}`, background: 'rgba(17,21,28,.92)', padding: '29px 32px', opacity: fade(frame, start, start + 16), transform: `translateX(${interpolate(frame, [start, start + 18], [70, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)})}px)`}}>
    <div style={{fontFamily: 'SFMono-Regular, Menlo, monospace', color: C.cyan, fontSize: 18, letterSpacing: 2}}>{tag}</div>
    <div style={{fontSize: 33, color: C.text, fontWeight: 750, marginTop: 15}}>{title}</div>
    <div style={{fontSize: 22, color: C.muted, marginTop: 12, lineHeight: 1.45}}>{detail}</div>
  </div>
);

const OfficialScene: React.FC = () => {
  const frame = useCurrentFrame();
  const typing = ['deepseek-reasoner', 'tools: enabled', 'Claude Code / OpenCode', 'Pi mono integration'];
  return (
    <AbsoluteFill style={{background: C.shell, color: C.text}}>
      <OffthreadVideo muted src={staticFile('assets/video/official-broll.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(.31) saturate(.55) contrast(1.18)', transform: 'scale(1.06)'}}/>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(7,9,13,.92) 0%, rgba(7,9,13,.7) 48%, rgba(7,9,13,.52) 100%)'}}/>
      <Grid opacity={0.2}/>
      <div style={{position: 'absolute', left: 96, top: 130, width: 720}}>
        <Chip tone="cyan">官方可确认</Chip>
        <div style={{fontFamily: 'Songti SC, STSong, serif', fontSize: 78, fontWeight: 800, lineHeight: 1.14, marginTop: 26}}>工具调用，<br/>以及已有 Agent 接入。</div>
        <div style={{marginTop: 28, color: C.muted, fontSize: 23}}>官方文档信息 · 本地重绘，不伪装网页截图</div>
        <div style={{marginTop: 34, width: 650, borderRadius: 18, border: `1px solid ${C.line}`, overflow: 'hidden', background: '#0C1017'}}>
          <div style={{height: 48, display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px', borderBottom: `1px solid ${C.line}`}}>{['#FF6B4A', '#FFB454', '#74BFD2'].map((color) => <span key={color} style={{width: 11, height: 11, borderRadius: '50%', background: color}}/>)}</div>
          <div style={{padding: '22px 25px', fontFamily: 'SFMono-Regular, Menlo, monospace', fontSize: 21, lineHeight: 1.7}}>
            {typing.map((line, i) => <div key={line} style={{opacity: fade(frame, 55 + i * 24, 68 + i * 24), color: i === 0 ? C.amber : C.text}}><span style={{color: C.cyan}}>$</span> {line}</div>)}
          </div>
        </div>
      </div>
      <div style={{position: 'absolute', right: 94, top: 150, width: 850, display: 'grid', gap: 24}}>
        <DocTile tag="DOC / THINKING MODE" title="模型可以发起工具调用" detail="API 返回 tool_calls，由调用方执行，再把结果送回模型。" start={24} frame={frame}/>
        <DocTile tag="DOC / AGENT INTEGRATIONS" title="Claude Code · OpenCode" detail="DeepSeek 官方已给出第三方代码 Agent 的接入路径。" start={70} frame={frame}/>
        <DocTile tag="DOC / PI MONO" title="Pi 编程 Agent 接入" detail="说明模型与任务执行框架的组合已经具备现实基础。" start={116} frame={frame}/>
      </div>
      <div style={{position: 'absolute', left: 96, right: 96, bottom: 142, height: 1, background: C.line}}/>
      <div style={{position: 'absolute', left: 96, bottom: 104, color: C.muted, fontFamily: 'SFMono-Regular, Menlo, monospace', fontSize: 18}}>api-docs.deepseek.com · github.com/deepseek-ai</div>
      <div style={{position: 'absolute', right: 94, bottom: 104, color: C.muted, fontSize: 18}}>新素材：Shutter Break / Pexels License</div>
    </AbsoluteFill>
  );
};

const cubicPoint = (t: number, p0: [number, number], p1: [number, number], p2: [number, number], p3: [number, number]) => {
  const u = 1 - t;
  return [u ** 3 * p0[0] + 3 * u ** 2 * t * p1[0] + 3 * u * t ** 2 * p2[0] + t ** 3 * p3[0], u ** 3 * p0[1] + 3 * u ** 2 * t * p1[1] + 3 * u * t ** 2 * p2[1] + t ** 3 * p3[1]] as const;
};

const HarnessScene: React.FC = () => {
  const frame = useCurrentFrame();
  const nodes = [
    {name: 'PROJECT', p: [210, 220] as [number, number], c1: [540, 190] as [number, number], color: C.cyan},
    {name: 'PLAN', p: [210, 680] as [number, number], c1: [540, 730] as [number, number], color: C.amber},
    {name: 'TOOLS', p: [1710, 220] as [number, number], c1: [1380, 190] as [number, number], color: C.warning},
    {name: 'TEST', p: [1710, 680] as [number, number], c1: [1380, 730] as [number, number], color: '#A8C58B'},
  ];
  const center: [number, number] = [960, 460];
  return (
    <AbsoluteFill style={{background: '#080B10', color: C.text, overflow: 'hidden'}}>
      <OffthreadVideo muted src={staticFile('assets/video/harness-broll.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(.34) saturate(.8) contrast(1.15)', transform: 'scale(1.06)'}}/>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 52%, rgba(7,9,13,.26), rgba(7,9,13,.82) 74%)'}}/>
      <Grid opacity={0.3}/>
      <div style={{position: 'absolute', left: 90, top: 110}}><Chip tone="amber">目标 ≠ 补全</Chip></div>
      <div style={{position: 'absolute', left: 90, top: 175, fontFamily: 'Songti SC, STSong, serif', fontSize: 58, fontWeight: 800}}>典型 Coding Agent，目标是跑完任务闭环。</div>
      <div style={{position: 'absolute', right: 90, top: 112, padding: '11px 17px', borderRadius: 8, border: `1px solid ${C.warning}`, background: 'rgba(8,11,16,.84)', color: '#fff', fontSize: 27, fontWeight: 700}}>概念示意｜非官方产品界面 · 能力未确认</div>
      <svg width="1920" height="930" viewBox="0 0 1920 930" style={{position: 'absolute', top: 84, left: 0}}>
        {nodes.map((node, i) => {
          const reverse = node.p[0] > center[0];
          const p2: [number, number] = reverse ? [1220, 460 + (i % 2 ? 80 : -80)] : [700, 460 + (i % 2 ? 80 : -80)];
          const start = 22 + i * 10;
          const progress = clamp((frame - start) / 88);
          const path = `M ${node.p[0]} ${node.p[1]} C ${node.c1[0]} ${node.c1[1]}, ${p2[0]} ${p2[1]}, ${center[0]} ${center[1]}`;
          const point = cubicPoint(progress, node.p, node.c1, p2, center);
          return <g key={node.name}>
            <path d={path} fill="none" stroke={node.color} strokeWidth="4" opacity=".6" strokeDasharray="900" strokeDashoffset={900 * (1 - progress)}/>
            <circle cx={point[0]} cy={point[1]} r={progress > .88 ? 7 * (1 - (progress - .88) / .12) : 10} fill={node.color}/>
            <rect x={node.p[0] - 82} y={node.p[1] - 30} width="164" height="60" rx="12" fill={C.surface} stroke={node.color} opacity={fade(frame, start - 10, start + 6)}/>
            <text x={node.p[0]} y={node.p[1] + 8} textAnchor="middle" fill={C.text} fontSize="22" fontFamily="SFMono-Regular, Menlo, monospace" opacity={fade(frame, start - 10, start + 6)}>{node.name}</text>
          </g>;
        })}
      </svg>
      <div style={{position: 'absolute', left: 710, top: 418, width: 500, height: 250, borderRadius: 30, border: `2px solid ${C.amber}`, background: 'rgba(17,21,28,.96)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${interpolate(frame, [96, 118], [.74, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.7))})})`, opacity: fade(frame, 88, 104), boxShadow: `0 0 65px ${C.amber}33`}}>
        <WhaleAvatar size={90}/><div style={{fontFamily: 'SFMono-Regular, Menlo, monospace', fontSize: 32, fontWeight: 800, marginTop: 12}}>CODING AGENT LOOP</div><div style={{fontSize: 20, color: C.muted, marginTop: 10}}>典型流程：读取 → 执行 → 测试 → 修复</div>
      </div>
      <div style={{position: 'absolute', left: 660, bottom: 220, width: 600, display: 'flex', justifyContent: 'space-between', color: C.text, fontSize: 23, fontFamily: 'SFMono-Regular, Menlo, monospace', opacity: fade(frame, 138, 154)}}>{['READ', 'PLAN', 'EDIT', 'TEST', 'FIX'].map((x, i) => <span key={x} style={{color: i === 4 ? C.amber : C.text}}>{x}</span>)}</div>
      <div style={{position: 'absolute', right: 74, bottom: 154, color: C.muted, fontSize: 18}}>新素材：MrColo / Pexels License</div>
    </AbsoluteFill>
  );
};

const UseCasesScene: React.FC = () => {
  const frame = useCurrentFrame();
  const cards = [
    ['01', '个人开发者', '把想法做成项目'],
    ['02', '小团队', '把交付速度提上去'],
    ['03', '企业', '私有化与数据安全'],
  ];
  return (
    <AbsoluteFill style={{background: C.shell, overflow: 'hidden'}}>
      <OffthreadVideo muted src={staticFile('assets/video/use-cases-broll.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(frame, [0, 198], [1.02, 1.12])})`, filter: 'brightness(.64) saturate(.78) contrast(1.08)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(7,9,13,.22), rgba(7,9,13,.7))'}}/>
      <div style={{position: 'absolute', left: 95, top: 145, color: C.text, fontFamily: 'Songti SC, STSong, serif', fontSize: 70, fontWeight: 800}}>同一个 Agent，三种现实价值。</div>
      <div style={{position: 'absolute', left: 95, right: 95, top: 315, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 28}}>
        {cards.map(([num, title, detail], i) => {
          const start = 18 + i * 35;
          return <div key={num} style={{height: 330, padding: '34px 38px', borderRadius: 22, border: `1px solid ${i === 2 ? C.amber : C.line}`, background: 'rgba(10,13,19,.87)', backdropFilter: 'blur(12px)', opacity: fade(frame, start, start + 15), transform: `translateY(${enterY(frame, start, 55)}px)`}}><div style={{fontFamily: 'SFMono-Regular, Menlo, monospace', color: i === 2 ? C.amber : C.cyan, fontSize: 25}}>{num}</div><div style={{fontSize: 45, color: C.text, fontWeight: 750, marginTop: 40}}>{title}</div><div style={{fontSize: 26, color: C.muted, marginTop: 24}}>{detail}</div><div style={{height: 5, width: `${interpolate(frame, [start + 10, start + 60], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}%`, background: i === 2 ? C.amber : C.cyan, marginTop: 54}}/></div>;
        })}
      </div>
      <div style={{position: 'absolute', right: 92, bottom: 146, fontSize: 18, color: C.muted}}>新素材：Kampus Production / Pexels License</div>
    </AbsoluteFill>
  );
};

const CaveatScene: React.FC = () => {
  const frame = useCurrentFrame();
  const strike = clamp((frame - 94) / 24);
  return (
    <AbsoluteFill style={{background: '#090C11', color: C.text}}>
      <OffthreadVideo muted src={staticFile('assets/video/caveat-broll.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(.58) saturate(.95) contrast(1.08)', transform: `scale(${interpolate(frame, [0, 257], [1.02, 1.09])})`}}/>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(4,10,20,.88) 0%, rgba(4,10,20,.62) 58%, rgba(4,10,20,.24) 100%)'}}/>
      <Grid opacity={0.22}/>
      <div style={{position: 'absolute', left: 108, top: 170}}><Chip tone="warning">先别急着下结论</Chip></div>
      <div style={{position: 'absolute', left: 108, top: 280, fontFamily: 'Songti SC, STSong, serif', fontSize: 89, lineHeight: 1.13, fontWeight: 800}}>产品<span style={{color: C.warning}}>尚未正式发布</span><br/>能力和价格，都不能抢答。</div>
      <div style={{position: 'absolute', left: 112, top: 560, display: 'flex', gap: 22}}>
        {['能力上限', '正式价格', '国内直连'].map((label, i) => <div key={label} style={{position: 'relative', width: 290, height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 15, border: `1px solid ${C.line}`, background: C.surface, color: C.text, fontSize: 28, opacity: fade(frame, 32 + i * 18, 46 + i * 18)}}><span style={{opacity: .52}}>{label}</span><div style={{position: 'absolute', left: 28, right: 28, height: 5, background: C.warning, transformOrigin: 'left', transform: `scaleX(${clamp((strike - i * .16) * 1.5)}) rotate(-7deg)`}}/></div>)}
      </div>
      <div style={{position: 'absolute', right: 145, top: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: fade(frame, 125, 150), transform: `translateY(${enterY(frame, 124, 44)}px)`}}><WhaleAvatar size={270}/><div style={{marginTop: 25, color: C.text, fontFamily: 'Songti SC, STSong, serif', fontSize: 46, fontWeight: 800}}>值得继续盯着</div><div style={{marginTop: 15, color: C.muted, fontSize: 22}}>网传头像 · WATCHLIST · NOT VERDICT</div></div>
      <div style={{position: 'absolute', right: 72, bottom: 152, color: C.muted, fontSize: 18}}>新素材：JUN HO LEE / Pexels License</div>
    </AbsoluteFill>
  );
};

const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.shell, overflow: 'hidden'}}>
      <OffthreadVideo muted src={staticFile('assets/video/outro-final.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.08) contrast(1.02) saturate(1.05)', transform: `scale(${interpolate(frame, [0, 90], [1.04, 1.09])})`}}/>
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 980, background: 'linear-gradient(90deg, rgba(7,9,13,.9), rgba(7,9,13,.52) 58%, rgba(7,9,13,0))'}}/>
      <div style={{position: 'absolute', left: 110, top: 280, color: C.text, opacity: fade(frame, 0, 12), transform: `translateY(${enterY(frame, 0, 48)}px)`}}><div style={{fontSize: 80, fontFamily: 'Songti SC, STSong, serif', fontWeight: 800}}>我是野菜人。</div><div style={{fontSize: 42, color: C.amber, marginTop: 26, fontWeight: 700}}>下期视频见，拜了个拜。</div></div>
      <div style={{position: 'absolute', left: 64, top: 88, color: '#fff', background: 'rgba(0,0,0,.74)', padding: '10px 16px', borderRadius: 7, fontSize: 30, fontWeight: 700}}>AI数字人｜非本人实时出镜</div>
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{from: number; file: string; volume?: number; duration?: number}> = ({from, file, volume = .24, duration = 100}) => (
  <Sequence from={from} durationInFrames={duration}><Audio src={staticFile(`assets/audio/sfx/${file}`)} volume={volume}/></Sequence>
);

const Soundtrack: React.FC<{withBgm: boolean}> = ({withBgm}) => {
  const frame = useCurrentFrame();
  const bgmVolume = interpolate(frame, [0, 30, 1860, 2023], [0, .095, .095, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <Audio src={staticFile('assets/audio/narration-fish-final.wav')} volume={1}/>
      {withBgm ? <Audio src={staticFile('assets/audio/bgm/house-vibez.mp3')} volume={bgmVolume} loop/> : null}
      <Sfx from={0} file="impact-deep-whoosh.mp3" volume={.34}/>
      <Sfx from={28} file="shimmer-sparkle-sweep.mp3" volume={.19}/>
      <Sfx from={70} file="whoosh-fast.mp3" volume={.25}/>
      <Sfx from={91} file="camera-shutter-hard.mp3" volume={.22}/>
      <Sfx from={212} file="camera-shutter-hard.mp3" volume={.2}/>
      <Sfx from={426} file="glitch-electric-small.mp3" volume={.17}/>
      <Sfx from={548} file="air-woosh-quick.mp3" volume={.26}/>
      <Sfx from={594} file="typewriter-hit-hard.mp3" volume={.18}/>
      <Sfx from={651} file="typewriter-hit-soft.mp3" volume={.16}/>
      <Sfx from={708} file="typewriter-hit-soft.mp3" volume={.16}/>
      <Sfx from={765} file="gear-lock-metallic.mp3" volume={.23}/>
      <Sfx from={807} file="transition-tech-slide.mp3" volume={.25}/>
      <Sfx from={862} file="data-scan.mp3" volume={.14}/>
      <Sfx from={936} file="ui-select-modern.mp3" volume={.14}/>
      <Sfx from={1048} file="ui-select-modern.mp3" volume={.14}/>
      <Sfx from={1210} file="machine-activate-short.mp3" volume={.3}/>
      <Sfx from={1308} file="typewriter-hit-soft.mp3" volume={.13}/>
      <Sfx from={1358} file="typewriter-hit-soft.mp3" volume={.13}/>
      <Sfx from={1408} file="typewriter-hit-soft.mp3" volume={.13}/>
      <Sfx from={1468} file="bass-hit-short.mp3" volume={.26}/>
      <Sfx from={1505} file="ui-select-modern.mp3" volume={.13}/>
      <Sfx from={1552} file="ui-select-modern.mp3" volume={.13}/>
      <Sfx from={1599} file="ui-select-modern.mp3" volume={.13}/>
      <Sfx from={1670} file="transition-tech-slide.mp3" volume={.23}/>
      <Sfx from={1788} file="glitch-electric-small.mp3" volume={.14}/>
      <Sfx from={1840} file="shimmer-sparkle-sweep.mp3" volume={.18}/>
      <Sfx from={1928} file="air-woosh-quick.mp3" volume={.24}/>
    </>
  );
};

export const DeepSeekHarnessVideo: React.FC<{withBgm: boolean}> = ({withBgm}) => (
  <AbsoluteFill style={{background: C.shell, fontFamily: 'PingFang SC, Hiragino Sans GB, sans-serif'}}>
    <Sequence from={SCENES.hook.from} durationInFrames={SCENES.hook.duration}><HookScene/></Sequence>
    <Sequence from={SCENES.rumor.from} durationInFrames={SCENES.rumor.duration}><RumorScene/></Sequence>
    <Sequence from={SCENES.friction.from} durationInFrames={SCENES.friction.duration}><FrictionScene/></Sequence>
    <Sequence from={SCENES.official.from} durationInFrames={SCENES.official.duration}><OfficialScene/></Sequence>
    <Sequence from={SCENES.harness.from} durationInFrames={SCENES.harness.duration}><HarnessScene/></Sequence>
    <Sequence from={SCENES.useCases.from} durationInFrames={SCENES.useCases.duration}><UseCasesScene/></Sequence>
    <Sequence from={SCENES.caveat.from} durationInFrames={SCENES.caveat.duration}><CaveatScene/></Sequence>
    <Sequence from={SCENES.outro.from} durationInFrames={SCENES.outro.duration}><OutroScene/></Sequence>
    <Soundtrack withBgm={withBgm}/>
    <Header/>
    <Caption/>
  </AbsoluteFill>
);
