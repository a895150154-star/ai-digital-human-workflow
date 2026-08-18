import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import {CAPTIONS} from './captions';

const C = {
  ink: '#111A22',
  paper: '#FFFAF2',
  white: '#fffdf8',
  coral: '#FF6B4A',
  blue: '#7891A5',
  gold: '#FFD166',
  mute: '#73818d',
};

const SANS = '"Hiragino Sans GB", "PingFang SC", "Noto Sans SC", sans-serif';
const SERIF = '"Songti SC", "STSong", serif';
const MONO = '"SFMono-Regular", Menlo, Consolas, monospace';
const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const ease = Easing.bezier(0.2, 0.75, 0.25, 1);

const fade = (frame: number, duration: number) =>
  interpolate(frame, [0, 10, Math.max(12, duration - 10), duration], [0, 1, 1, 0], clamp);

const Soft: React.FC<{children: React.ReactNode}> = ({children}) => (
  <span
    style={{
      display: 'inline-block',
      padding: '8px 18px',
      borderRadius: 10,
      background: 'rgba(50, 72, 90, 0.82)',
      boxShadow: '0 12px 30px rgba(56, 79, 98, 0.38)',
    }}
  >
    {children}
  </span>
);

const CaptionRibbon: React.FC<{
  sceneIndex: number;
  avatarSafe?: boolean;
  hidden?: boolean;
}> = ({sceneIndex, avatarSafe = false, hidden = false}) => {
  const frame = useCurrentFrame();
  if (hidden) return null;
  const cue = CAPTIONS[sceneIndex].find((item) => frame >= item.from && frame < item.to);
  if (!cue || cue.hideIfTitle) return null;
  const opacity = interpolate(frame, [cue.from, cue.from + 8, cue.to - 8, cue.to], [0, 1, 1, 0], clamp);
  const y = interpolate(frame, [cue.from, cue.from + 10], [16, 0], {...clamp, easing: ease});
  return (
    <div
      style={{
        position: 'absolute',
        zIndex: 100,
        left: avatarSafe ? 1080 : 160,
        right: avatarSafe ? 56 : 160,
        bottom: 36,
        display: 'flex',
        justifyContent: avatarSafe ? 'flex-start' : 'center',
        opacity,
        transform: `translateY(${y}px)`,
      }}
    >
      <div
        style={{
          maxWidth: avatarSafe ? 760 : 1580,
          color: C.paper,
          fontFamily: SANS,
          fontSize: avatarSafe ? 40 : 50,
          fontWeight: 760,
          lineHeight: 1.24,
          textAlign: avatarSafe ? 'left' : 'center',
          padding: avatarSafe ? '12px 20px' : '12px 26px',
          borderRadius: 8,
          background: 'rgba(50, 72, 90, 0.84)',
          boxShadow: '0 12px 30px rgba(56, 79, 98, 0.4)',
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};

const SourceChip: React.FC<{text: string}> = ({text}) => (
  <div
    style={{
      position: 'absolute',
      right: 56,
      top: 48,
      zIndex: 90,
      border: '1px solid rgba(255,255,255,.2)',
      background: 'rgba(9,14,19,.82)',
      color: '#f4f6f7',
      borderRadius: 999,
      padding: '11px 18px',
      fontFamily: MONO,
      fontSize: 20,
    }}
  >
    {text}
  </div>
);

const PlaceholderNote: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      top: 48,
      left: 56,
      zIndex: 90,
      color: '#e8eef3',
      fontFamily: SANS,
      fontSize: 22,
      padding: '10px 16px',
      background: 'rgba(7,9,13,.66)',
      border: '1px solid rgba(255,255,255,.14)',
      borderRadius: 6,
    }}
  >
    占位数字人｜未对口型
  </div>
);

const AvatarPlate: React.FC<{src: string; move: 'connect' | 'judgment' | 'signoff'}> = ({src, move}) => {
  const frame = useCurrentFrame();
  const motion = {
    connect: {
      scale: interpolate(frame, [0, 80], [1.04, 1.1], clamp),
      x: interpolate(frame, [0, 80], [-220, -260], clamp),
    },
    judgment: {
      scale: interpolate(frame, [0, 100], [1.05, 1.14], clamp),
      x: interpolate(frame, [0, 100], [-280, -320], clamp),
    },
    signoff: {
      scale: interpolate(frame, [0, 110], [1.06, 1.18], clamp),
      x: interpolate(frame, [0, 110], [-200, -160], clamp),
    },
  }[move];
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: C.ink}}>
      <div
        style={{
          width: '122%',
          height: '112%',
          transform: `translate(${motion.x}px, 0px) scale(${motion.scale})`,
          transformOrigin: '40% 38%',
        }}
      >
        <OffthreadVideo
          src={staticFile(`assets/video/${src}`)}
          muted
          style={{width: '100%', height: '100%', objectFit: 'cover'}}
        />
      </div>
    </AbsoluteFill>
  );
};

const Paper: React.FC<{children: React.ReactNode; duration: number}> = ({children, duration}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.paper, opacity: fade(frame, duration)}}>
      {children}
    </AbsoluteFill>
  );
};

const Ink: React.FC<{children: React.ReactNode; duration: number}> = ({children, duration}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, opacity: fade(frame, duration)}}>
      {children}
    </AbsoluteFill>
  );
};

const Card: React.FC<{title: string; sub: string; delay: number; accent?: string}> = ({
  title,
  sub,
  delay,
  accent = C.coral,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 16], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <div
      style={{
        background: C.white,
        border: '1px solid rgba(17,26,34,.08)',
        borderRadius: 18,
        padding: '22px 24px 20px',
        boxShadow: '0 16px 40px rgba(17,26,34,.08)',
        opacity: p,
        transform: `translateY(${(1 - p) * 24}px)`,
      }}
    >
      <div style={{width: 36, height: 6, borderRadius: 99, background: accent, marginBottom: 14}} />
      <div style={{fontFamily: SERIF, fontSize: 36, color: C.ink, lineHeight: 1.15}}>{title}</div>
      <div style={{marginTop: 8, fontFamily: SANS, fontSize: 22, color: C.mute, lineHeight: 1.35}}>{sub}</div>
    </div>
  );
};

const WindowPane: React.FC<{
  name: string;
  body: string;
  delay: number;
  tone: 'code' | 'red' | 'blue';
}> = ({name, body, delay, tone}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 18], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const bar = tone === 'code' ? C.blue : tone === 'red' ? C.coral : '#5aa7d4';
  return (
    <div
      style={{
        flex: 1,
        background: '#1a2430',
        borderRadius: 18,
        overflow: 'hidden',
        border: '1px solid rgba(255,255,255,.08)',
        opacity: p,
        transform: `translateY(${(1 - p) * 28}px)`,
      }}
    >
      <div style={{height: 44, background: bar, display: 'flex', alignItems: 'center', padding: '0 16px', color: C.paper, fontFamily: MONO, fontSize: 20}}>
        {name}
      </div>
      <div style={{padding: 28, color: C.paper, fontFamily: SANS, fontSize: 34, lineHeight: 1.4, minHeight: 280}}>
        {body}
      </div>
    </div>
  );
};

const HookScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  return (
    <Ink duration={duration}>
      <AvatarPlate src="avatar-hook.mp4" move="connect" />
      <PlaceholderNote />
      <div style={{position: 'absolute', left: 1080, top: 220, width: 760, zIndex: 8}}>
        <div style={{fontFamily: MONO, fontSize: 22, color: C.gold, letterSpacing: 2, marginBottom: 18}}>OFFICIAL USE CASES</div>
        <div style={{fontFamily: SERIF, fontSize: 72, color: C.paper, lineHeight: 1.12}}>
          第一页
          <br />
          <span style={{color: C.coral}}>不是改代码</span>
        </div>
      </div>
      <CaptionRibbon sceneIndex={0} avatarSafe hidden={frame < 90} />
    </Ink>
  );
};

const RolesScene: React.FC<{duration: number}> = ({duration}) => {
  const roles = [
    ['销售外呼', '先写待审名单'],
    ['招聘寻访', '先别联系任何人'],
    ['广告投放', '先别改预算'],
    ['费用对账', '先别改报销'],
    ['性能排查', '先别动生产'],
    ['缺陷复现', '交步骤包'],
    ['客户健康', '先别改 CRM'],
    ['总管摘要', '先别改会议'],
  ] as const;
  return (
    <Paper duration={duration}>
      <SourceChip text="docs.x.ai/grok-bot/use-cases" />
      <div style={{position: 'absolute', left: 72, top: 56, fontFamily: SERIF, fontSize: 54, color: C.ink}}>
        官网写下的，是这类活
      </div>
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          top: 160,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 18,
        }}
      >
        {roles.map(([title, sub], index) => (
          <Card key={title} title={title} sub={sub} delay={10 + index * 8} accent={index > 5 ? C.blue : C.coral} />
        ))}
      </div>
      <CaptionRibbon sceneIndex={1} />
    </Paper>
  );
};

const ExamplesScene: React.FC<{duration: number}> = ({duration}) => {
  return (
    <Paper duration={duration}>
      <SourceChip text="x.ai/news/introducing-grok-bot" />
      <div style={{position: 'absolute', left: 72, top: 56, fontFamily: SERIF, fontSize: 50, color: C.ink}}>
        他们内部也是这样分的
      </div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 170, display: 'grid', gridTemplateColumns: '1.1fr 1fr 1fr', gap: 20}}>
        <Card title="销售 Bot" sub="去客户系统写跟进，邮件草稿留着等你批。" delay={8} />
        <Card title="运营 Bot" sub="办入职，处理收件箱里的发票。" delay={22} accent={C.blue} />
        <Card title="工程 Bot" sub="在产品界面复现缺陷，再交给下一只。" delay={36} accent={C.gold} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          bottom: 120,
          background: C.ink,
          color: C.paper,
          borderRadius: 16,
          padding: '22px 28px',
          fontFamily: SANS,
          fontSize: 36,
        }}
      >
        上面再放一个总管拆任务。你不当传话筒。
      </div>
      <CaptionRibbon sceneIndex={2} />
    </Paper>
  );
};

const VersusScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const left = interpolate(frame, [8, 28], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const right = interpolate(frame, [40, 60], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <Ink duration={duration}>
      <div style={{position: 'absolute', inset: 0, display: 'flex'}}>
        <div style={{flex: 1, padding: '80px 56px', opacity: left, borderRight: '1px solid rgba(255,255,255,.08)'}}>
          <div style={{fontFamily: MONO, fontSize: 22, color: C.blue, letterSpacing: 2}}>CODE AGENT</div>
          <div style={{marginTop: 18, fontFamily: SERIF, fontSize: 64, color: C.paper, lineHeight: 1.12}}>主场是仓库</div>
          <div style={{marginTop: 28, fontFamily: SANS, fontSize: 34, color: '#d5dee6', lineHeight: 1.5}}>
            改接口
            <br />
            补测试
            <br />
            交出修改
          </div>
        </div>
        <div style={{flex: 1, padding: '80px 56px', opacity: right}}>
          <div style={{fontFamily: MONO, fontSize: 22, color: C.coral, letterSpacing: 2}}>GROK BOT</div>
          <div style={{marginTop: 18, fontFamily: SERIF, fontSize: 64, color: C.paper, lineHeight: 1.12}}>放在真工具前面</div>
          <div style={{marginTop: 28, fontFamily: SANS, fontSize: 34, color: '#d5dee6', lineHeight: 1.5}}>
            网页、后台、邮箱草稿
            <br />
            做完再等你批准
            <br />
            工程接到复现和步骤包
          </div>
        </div>
      </div>
      <CaptionRibbon sceneIndex={3} />
    </Ink>
  );
};

const DemoScene: React.FC<{duration: number}> = ({duration}) => {
  return (
    <Paper duration={duration}>
      <div style={{position: 'absolute', left: 72, top: 56, fontFamily: SERIF, fontSize: 52, color: C.ink, width: 880}}>
        规则只有一句
      </div>
      <div style={{position: 'absolute', left: 72, top: 150, fontFamily: SANS, fontSize: 34, color: C.mute, width: 900, lineHeight: 1.45}}>
        做一款小猫躲避。各自打开自己的窗口。谁先活过十五秒谁赢。必须真的上手玩。
      </div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 340, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20}}>
        <Card title="做游戏" sub="只交能玩的一页，不替他们玩。" delay={12} />
        <Card title="红队" sub="自己窗口里真玩，报存活秒数。" delay={24} />
        <Card title="蓝队" sub="另一块屏幕同步开打。" delay={36} accent={C.blue} />
      </div>
      <CaptionRibbon sceneIndex={4} />
    </Paper>
  );
};

const ScreensScene: React.FC<{duration: number}> = ({duration}) => {
  return (
    <Ink duration={duration}>
      <div style={{position: 'absolute', left: 64, top: 48, fontFamily: SERIF, fontSize: 48, color: C.paper}}>
        三块屏幕同时亮
      </div>
      <div style={{position: 'absolute', left: 64, right: 64, top: 140, display: 'flex', gap: 22}}>
        <WindowPane name="阿码 · 做游戏" body="还在改关卡。激光从右边扫过来。" delay={8} tone="code" />
        <WindowPane name="红猫 · 开打" body="已经在躲。群聊里准备报秒数。" delay={20} tone="red" />
        <WindowPane name="蓝猫 · 开打" body="另一块屏幕也挤进去了。" delay={32} tone="blue" />
      </div>
      <CaptionRibbon sceneIndex={5} />
    </Ink>
  );
};

const CloseScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  return (
    <Ink duration={duration}>
      <div style={{position: 'absolute', left: 96, top: 160, width: 1720}}>
        <div style={{fontFamily: SERIF, fontSize: 58, color: C.paper, lineHeight: 1.2}}>
          游戏只为让你看见交接。
          <br />
          <Soft>不是官网推荐的办公场景。</Soft>
        </div>
        <div
          style={{
            marginTop: 48,
            fontFamily: SANS,
            fontSize: 40,
            color: '#d7e0e7',
            lineHeight: 1.45,
            opacity: interpolate(frame, [90, 120], [0, 1], clamp),
          }}
        >
          官网要的是一队人，在客户系统、邮箱、后台里把一单活做完。
          <br />
          改代码，继续用代码 Agent。
        </div>
      </div>
      <CaptionRibbon sceneIndex={6} />
    </Ink>
  );
};

const SignoffScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const mark = interpolate(frame, [40, 90], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <Ink duration={duration}>
      <AvatarPlate src="avatar-signoff.mp4" move="signoff" />
      <PlaceholderNote />
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 220,
          height: 220,
          marginLeft: -110,
          marginTop: -110,
          borderRadius: '50%',
          overflow: 'hidden',
          opacity: mark,
          transform: `scale(${interpolate(frame, [40, 100], [0.86, 1.18], clamp)})`,
          boxShadow: '0 20px 60px rgba(0,0,0,.35)',
          zIndex: 20,
        }}
      >
        <Img src={staticFile('assets/images/outro-avatar.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 86,
          textAlign: 'center',
          fontFamily: SERIF,
          fontSize: 42,
          color: C.paper,
          zIndex: 21,
        }}
      >
        我是野菜人，下期视频见。拜了个拜。
      </div>
      <CaptionRibbon sceneIndex={7} hidden />
    </Ink>
  );
};

const SCENES = [HookScene, RolesScene, ExamplesScene, VersusScene, DemoScene, ScreensScene, CloseScene, SignoffScene];

export const MainChapter: React.FC<{sceneIndex: number; durationInFrames: number}> = ({
  sceneIndex,
  durationInFrames,
}) => {
  const Scene = SCENES[sceneIndex];
  return <Scene duration={durationInFrames} />;
};
