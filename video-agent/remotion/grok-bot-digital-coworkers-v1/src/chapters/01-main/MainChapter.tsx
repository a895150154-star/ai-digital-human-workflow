import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {CAPTIONS} from './captions';

const C = {
  ink: '#111923',
  ink2: '#192634',
  paper: '#f4f0e7',
  white: '#fffdf8',
  coral: '#ff6b4a',
  coralSoft: '#ffd3c6',
  blue: '#7da9c4',
  blue2: '#b7d1dd',
  muted: '#73818d',
  green: '#8bd19a',
  yellow: '#f0c05a',
  red: '#ed5d60',
  line: 'rgba(17,25,35,.16)',
};

const FONT = "Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif";
const MONO = "'SFMono-Regular', Menlo, Consolas, monospace";
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.2, 0.75, 0.25, 1);

type CaptionCue = {from: number; to: number; text: string};

const LEGACY_CAPTIONS: CaptionCue[][] = [
  [
    {from: 12, to: 104, text: 'Grok Bot 刚上线，最意外的不是更会聊天——'},
    {from: 112, to: 210, text: '而是它直接配上了一台云端电脑。'},
    {from: 212, to: 338, text: '云端桌面、持续在线、自动执行，再配上一群二十四小时不下班的 AI 助手。'},
  ],
  [
    {from: 10, to: 150, text: '传统 AI：你问一句，它答一句。'},
    {from: 152, to: 296, text: 'Grok Bot：你交代一句，它跑到另一台电脑上把事情办完。'},
    {from: 298, to: 442, text: '浏览器、网站和软件，不再只是回答，而是直接动手。'},
  ],
  [
    {from: 10, to: 145, text: 'Bot 在共享云端电脑里打开浏览器、处理网页、使用常用软件。'},
    {from: 147, to: 290, text: '哪怕你的电脑已经合上，它仍然继续工作。'},
    {from: 292, to: 426, text: '做完以后，再回来找你。'},
  ],
  [
    {from: 10, to: 148, text: '研究客户、起草邮件、处理入职、提取收据，再安排一个写代码。'},
    {from: 150, to: 330, text: '最后放个“总管”，专门拆任务、盯进度、调度其他 Bot。'},
    {from: 332, to: 502, text: '它们自己拉群、自己分工，只有判断题才回来问老板。'},
  ],
  [
    {from: 8, to: 132, text: 'Grok Bot 不是只给工程师用的专用 Agent。'},
    {from: 134, to: 284, text: '研究、邮件、运营、行政、工程，只要能在电脑上完成，它都想接过去。'},
    {from: 286, to: 397, text: '与其说是工具，不如说是一群数字同事。'},
  ],
  [
    {from: 10, to: 142, text: '以前招一个聪明 AI，电脑、账号和流程还得你准备。'},
    {from: 144, to: 320, text: '现在马斯克连电脑都配上了：你只管交任务、收结果。'},
  ],
  [
    {from: 8, to: 146, text: '你甚至可以让 Grok Bot 拆解它自己。'},
    {from: 148, to: 316, text: '多助手怎么分工、任务怎么调度、Bot 怎么通信，全都画成架构图。'},
    {from: 318, to: 470, text: '画完以后，它还能顺手写一套角色提示词。'},
  ],
  [
    {from: 8, to: 130, text: '别人还在猜它怎么工作，它已经主动开始讲清楚自己了。'},
    {from: 132, to: 230, text: '模型没开源，但架构、分工和提示词都交代了。'},
    {from: 232, to: 308, text: '这何尝不是一种开源。'},
  ],
  [
    {from: 10, to: 150, text: '丢给它一个网站，它会查资料、分析页面、生成代码。'},
    {from: 152, to: 306, text: '没有现成接口，它也能按页面一步步做完。'},
    {from: 308, to: 442, text: '以前我们研究接口怎么接，现在它选择直接上手点。'},
  ],
  [
    {from: 10, to: 150, text: '它真正有意思的地方，不是模型分数又高了多少。'},
    {from: 152, to: 276, text: '而是把 AI 从聊天窗口里拽出来，给它安排了一台电脑。'},
    {from: 278, to: 367, text: '你以为是聊天工具，打开却发现里面坐着一整家公司。'},
  ],
  [
    {from: 10, to: 150, text: '落到使用上，云端电脑把电脑、账号和流程一起配好了。'},
    {from: 152, to: 286, text: '但每月大约二百美元的账单也很真实。'},
    {from: 288, to: 427, text: '不便宜，但买的是一整套办公能力——以官方页面为准。'},
  ],
  [
    {from: 8, to: 122, text: '刚看到每月大约二百美元，第一反应通常是不便宜。'},
    {from: 124, to: 244, text: '但这次买的不是一个聊天窗口，而是一间一直开着的办公室。'},
    {from: 246, to: 352, text: '价格摆在明面上，值不值，先看你有没有那么多事要交给它。'},
  ],
  [
    {from: 8, to: 130, text: '以前订阅 AI，像是买了一个脑子；这一次，更像是租了一间办公室。'},
    {from: 132, to: 262, text: '里面坐着一群不睡觉的数字同事。'},
    {from: 264, to: 380, text: '他们是来解放生产力，还是解放钱包？看看下个月那张账单再说。'},
  ],
];

const sceneOpacity = (frame: number, duration: number) =>
  interpolate(frame, [0, 14, Math.max(15, duration - 14), duration], [0, 1, 1, 0], clamp);

const useScaledFrame = (duration: number, designDuration: number) =>
  useCurrentFrame() * designDuration / duration;

const SectionLabel: React.FC<{text: string; dark?: boolean}> = ({text, dark = false}) => (
  <div
    style={{
      position: 'absolute',
      left: 64,
      top: 44,
      zIndex: 80,
      fontFamily: MONO,
      fontSize: 24,
      lineHeight: 1,
      letterSpacing: 2.2,
      color: dark ? 'rgba(255,255,255,.72)' : C.muted,
      textTransform: 'uppercase',
    }}
  >
    {text}
  </div>
);

const SourceChip: React.FC<{text: string; right?: number; top?: number}> = ({text, right = 56, top = 48}) => (
  <div
    style={{
      position: 'absolute',
      right,
      top,
      zIndex: 90,
      border: '1px solid rgba(255,255,255,.22)',
      background: 'rgba(9,14,19,.82)',
      color: '#f4f6f7',
      borderRadius: 999,
      padding: '11px 18px',
      fontFamily: MONO,
      fontSize: 20,
      letterSpacing: 1,
      boxShadow: '0 12px 35px rgba(0,0,0,.18)',
    }}
  >
    {text}
  </div>
);

const CaptionRibbon: React.FC<{sceneIndex: number; avatarSafe?: boolean}> = ({sceneIndex, avatarSafe = false}) => {
  const frame = useCurrentFrame();
  const cue = CAPTIONS[sceneIndex].find((item) => frame >= item.from && frame < item.to);
  if (!cue) return null;
  const opacity = interpolate(frame, [cue.from, cue.from + 10, cue.to - 9, cue.to], [0, 1, 1, 0], clamp);
  const y = interpolate(frame, [cue.from, cue.from + 12], [18, 0], {...clamp, easing: ease});
  return (
    <div
      style={{
        position: 'absolute',
        zIndex: 100,
        left: avatarSafe ? 1470 : 170,
        right: avatarSafe ? 80 : 170,
        bottom: avatarSafe ? 44 : 36,
        display: 'flex',
        justifyContent: avatarSafe ? 'flex-start' : 'center',
        opacity,
        transform: `translateY(${y}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: avatarSafe ? 370 : 1540,
          borderRadius: 18,
          background: avatarSafe ? 'rgba(7,11,15,.88)' : 'rgba(10,15,20,.88)',
          color: '#fff',
          padding: avatarSafe ? '12px 18px 14px' : '17px 28px 19px',
          fontFamily: FONT,
          fontSize: avatarSafe ? 56 : 60,
          fontWeight: 730,
          letterSpacing: -1.4,
          lineHeight: 1.18,
          textAlign: avatarSafe ? 'left' : 'center',
          boxShadow: '0 18px 50px rgba(0,0,0,.24)',
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};

const DotGrid: React.FC<{dark?: boolean}> = ({dark = false}) => (
  <AbsoluteFill
    style={{
      opacity: dark ? 0.22 : 0.32,
      backgroundImage: `radial-gradient(${dark ? 'rgba(255,255,255,.16)' : 'rgba(17,25,35,.18)'} 2px, transparent 2px)`,
      backgroundSize: '42px 42px',
    }}
  />
);

const Check: React.FC<{size?: number; color?: string}> = ({size = 28, color = C.green}) => (
  <div style={{width: size, height: size, borderRadius: 999, background: color, display: 'grid', placeItems: 'center', color: C.ink, fontSize: size * 0.64, fontWeight: 900}}>✓</div>
);

const AiDisclosure: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      left: 36,
      top: 36,
      zIndex: 95,
      borderRadius: 999,
      padding: '10px 16px',
      background: 'rgba(7,11,15,.78)',
      color: '#f4f6f7',
      fontFamily: MONO,
      fontSize: 18,
      letterSpacing: 1,
      border: '1px solid rgba(255,255,255,.22)',
    }}
  >
    AI数字人｜非本人实时出镜
  </div>
);

const AvatarPlate: React.FC<{src: string}> = ({src}) => (
  <AbsoluteFill style={{overflow: 'hidden', background: '#0b1117'}}>
    <OffthreadVideo
      src={staticFile(`assets/video/${src}`)}
      muted
      style={{
        position: 'absolute',
        width: '114%',
        height: '100%',
        objectFit: 'cover',
        transform: 'translateX(-260px) scale(1.04)',
        transformOrigin: 'center center',
      }}
    />
    <AbsoluteFill style={{background: 'linear-gradient(90deg, transparent 0%, transparent 47%, rgba(7,12,17,.72) 61%, #071017 82%)'}} />
    <AiDisclosure />
  </AbsoluteFill>
);

const HookScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const page = interpolate(frame, [370, 414], [0, 1], {...clamp, easing: ease});
  const avatarIntro = interpolate(frame, [0, 14, 216, 230], [0, 1, 1, 0], clamp);
  const comparisonIn = interpolate(frame, [234, 258], [0, 1], {...clamp, easing: ease});
  const comparisonOut = interpolate(frame, [348, 378], [1, 0], clamp);
  const comparison = comparisonIn * comparisonOut;
  const cloudIn = interpolate(frame, [372, 420], [0, 1], {...clamp, easing: ease});
  const pageScale = interpolate(page, [0, 1], [1.08, 1], clamp);
  return (
    <AbsoluteFill style={{background: C.paper, color: C.ink, fontFamily: FONT, opacity: sceneOpacity(frame, duration), overflow: 'hidden'}}>
      <DotGrid />
      <div style={{position: 'absolute', inset: 0, opacity: avatarIntro}}>
        <AvatarPlate src="heygen-opening-cfr.mp4" />
        <div style={{position: 'absolute', left: 1070, top: 138, width: 720, color: '#fff'}}>
          <div style={{fontFamily: MONO, color: C.blue2, fontSize: 23, letterSpacing: 2.2}}>GROK BOT / OPENING</div>
          <div style={{fontSize: 88, lineHeight: 1.02, fontWeight: 860, letterSpacing: -5, marginTop: 30}}>这次，AI<br/>连<span style={{color: C.coral}}>电脑</span><br/>都配上了</div>
          <div style={{marginTop: 34, width: 150, height: 10, borderRadius: 8, background: C.coral}} />
        </div>
      </div>
      {frame >= 234 ? <SectionLabel text="GROK BOT / OPENING" /> : null}
      <div style={{position: 'absolute', inset: 0, opacity: comparison, transform: `scale(${.985 + comparisonIn * .015})`}}>
        <div style={{position: 'absolute', left: 70, top: 130, width: 820, height: 640, borderRadius: 28, overflow: 'hidden', background: '#fff', border: `2px solid ${C.ink}`, boxShadow: '10px 10px 0 rgba(17,25,35,.9)'}}>
          <Img src={staticFile('assets/images/dario-amodei-user.jpg')} style={{width: '100%', height: 525, objectFit: 'cover', objectPosition: '50% 42%'}} />
          <div style={{height: 115, background: '#fff', padding: '18px 26px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 22}}>
            <div style={{fontFamily: MONO, fontSize: 22, color: C.muted, letterSpacing: 1.5}}>CHAT MODEL</div>
            <div style={{marginLeft: 'auto', fontSize: 35, fontWeight: 830}}>问一句答一句</div>
          </div>
        </div>
        <div style={{position: 'absolute', right: 70, top: 130, width: 820, height: 640, borderRadius: 28, overflow: 'hidden', background: C.ink, border: `2px solid ${C.ink}`, boxShadow: '10px 10px 0 rgba(17,25,35,.9)'}}>
          <Img src={staticFile('assets/images/elon-musk-user.jpg')} style={{width: '100%', height: 525, objectFit: 'cover', objectPosition: '50% 34%'}} />
          <div style={{height: 115, background: C.ink, color: '#fff', padding: '18px 26px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 22}}>
            <div style={{fontFamily: MONO, fontSize: 22, color: C.blue2, letterSpacing: 1.5}}>GROK BOT / PRODUCT</div>
            <div style={{marginLeft: 'auto', fontSize: 35, fontWeight: 830, color: C.coral}}>配上云端电脑</div>
          </div>
        </div>
        <div style={{position: 'absolute', left: 904, top: 378, width: 112, height: 112, borderRadius: 999, background: C.coral, border: `5px solid ${C.paper}`, color: C.ink, display: 'grid', placeItems: 'center', fontFamily: MONO, fontSize: 30, fontWeight: 900, boxShadow: '0 16px 35px rgba(17,25,35,.24)'}}>VS</div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 790, textAlign: 'center', fontFamily: MONO, fontSize: 22, color: C.coral, letterSpacing: 1.5}}>口播化转述｜非原话</div>
      </div>

      <div style={{position: 'absolute', left: 78, top: 170, width: 670, opacity: cloudIn, transform: `translateY(${(1 - cloudIn) * 28}px)`}}>
        <div style={{fontFamily: MONO, fontSize: 24, color: C.coral, letterSpacing: 2.2, marginBottom: 20}}>PRODUCT HOOK</div>
        <div style={{fontSize: 91, lineHeight: 1.01, fontWeight: 850, letterSpacing: -5.5}}>这次，AI<br/>连电脑<br/><span style={{color: C.coral}}>都配上了</span></div>
        <div style={{display: 'flex', gap: 14, marginTop: 34, flexWrap: 'wrap'}}>
          {['云端桌面', '持续在线', '自动执行', 'AI 助手 24/7'].map((x) => <div key={x} style={{padding: '13px 18px', border: `2px solid ${C.ink}`, borderRadius: 999, fontSize: 25, fontWeight: 720}}>{x}</div>)}
        </div>
      </div>

      <div style={{position: 'absolute', right: 80, top: 135, width: 1010, height: 650, borderRadius: 28, overflow: 'hidden', background: '#fff', boxShadow: '0 32px 90px rgba(17,25,35,.2)', opacity: page, transform: `translateX(${(1 - page) * 90}px) scale(${pageScale})`}}>
        <Img src={staticFile('assets/images/xai-grok-bot-official.png')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        <div style={{position: 'absolute', inset: 0, border: '2px solid rgba(17,25,35,.12)', borderRadius: 28}} />
      </div>
      {frame >= 370 ? <SourceChip text="一手来源｜x.ai · Aug 11, 2026" /> : null}
      <CaptionRibbon sceneIndex={0} avatarSafe={frame < 230} />
    </AbsoluteFill>
  );
};

const CursorArrow: React.FC<{x: number; y: number; pressed: number}> = ({x, y, pressed}) => (
  <svg width="122" height="142" viewBox="0 0 26 30" style={{position: 'absolute', left: x, top: y, transform: `scale(${1 - pressed * .14})`, transformOrigin: '15% 10%', filter: 'drop-shadow(0 10px 16px rgba(0,0,0,.25))'}}>
    <path d="M4 2 L4 24 L9.5 18.5 L13 27 L16.8 25.4 L13.3 17 L21 17 Z" fill="#fff" stroke={C.ink} strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

const ModeSwitchScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 450);
  const {fps} = useVideoConfig();
  const float = spring({frame, fps, config: {damping: 14, stiffness: 120, mass: .9}});
  const cursor = interpolate(frame, [72, 122], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const click = interpolate(frame, [132, 136, 143], [0, 1, 0], clamp);
  const slide = interpolate(frame, [145, 163], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const reward = spring({frame: frame - 163, fps, config: {damping: 10, stiffness: 220, mass: .6}});
  const chips = ['浏览器', '邮箱', '网站', '软件', '24/7'];
  return (
    <AbsoluteFill style={{background: C.ink, color: '#fff', fontFamily: FONT, opacity: sceneOpacity(frame, 450), overflow: 'hidden'}}>
      <DotGrid dark />
      <SectionLabel text="CHAT → COMPUTER" dark />
      <div style={{position: 'absolute', left: 0, top: 116, width: 1920, textAlign: 'center', fontSize: 68, fontWeight: 780, letterSpacing: -2}}>从“回答问题”，切换到“直接动手”</div>
      <div style={{position: 'absolute', left: 420, top: 332, width: 1080, height: 210, borderRadius: 108, padding: 16, boxSizing: 'border-box', background: '#d9dee2', boxShadow: `0 ${26 - float * 12}px ${80 - float * 25}px rgba(0,0,0,.5)`, transform: `translateY(${(1 - float) * 180}px)`, opacity: Math.min(1, float * 1.4)}}>
        <div style={{position: 'absolute', left: 16 + slide * 524, top: 16, width: 524, height: 178, borderRadius: 90, background: '#fff', boxShadow: '0 8px 26px rgba(0,0,0,.2)'}} />
        <div style={{position: 'relative', display: 'flex', zIndex: 2, height: '100%'}}>
          <div style={{width: 524, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22, fontSize: 66, fontWeight: 780, color: slide < .5 ? C.ink : '#77818a'}}><span style={{fontSize: 70}}>?</span>Chat</div>
          <div style={{width: 524, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22, fontSize: 66, fontWeight: 780, color: slide >= .5 ? C.ink : '#77818a'}}><span style={{display: 'inline-block', transform: `scale(${frame >= 163 ? reward : 0})`, fontSize: 70}}>▣</span>Computer</div>
        </div>
        {frame > 128 && frame < 158 ? <div style={{position: 'absolute', left: 760, top: 40, width: 130 * click, height: 130 * click, borderRadius: 999, border: '5px solid rgba(17,25,35,.5)', opacity: 1 - click, transform: 'translate(-50%,-50%)'}} /> : null}
      </div>
      <CursorArrow x={interpolate(cursor, [0, 1], [1770, 1250])} y={interpolate(cursor, [0, 1], [940, 466])} pressed={click} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center', gap: 18}}>
        {chips.map((chip, i) => {
          const p = spring({frame: frame - (190 + i * 17), fps, config: {damping: 13, stiffness: 160}});
          return <div key={chip} style={{padding: '16px 25px', borderRadius: 16, border: '1px solid rgba(255,255,255,.2)', background: i === 4 ? C.coral : 'rgba(255,255,255,.07)', color: i === 4 ? C.ink : '#fff', fontSize: 31, fontWeight: 720, opacity: p, transform: `translateY(${(1 - p) * 28}px) scale(${.9 + p * .1})`}}>{chip}</div>;
        })}
      </div>
      <CaptionRibbon sceneIndex={1} />
    </AbsoluteFill>
  );
};

const CloudDesktopScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 435);
  const {fps} = useVideoConfig();
  const desk = spring({frame, fps, config: {damping: 18, stiffness: 90}});
  const tasks = [
    ['研究客户', '12 家账户已整理'],
    ['起草邮件', '8 封待批准'],
    ['处理收据', '31 张已归档'],
  ];
  const close = interpolate(frame, [205, 245], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill style={{background: C.paper, color: C.ink, fontFamily: FONT, opacity: sceneOpacity(frame, 435), overflow: 'hidden'}}>
      <DotGrid />
      <SectionLabel text="SHARED CLOUD COMPUTER" />
      <SourceChip text="官方口径｜Bots share a cloud computer" />
      <div style={{position: 'absolute', left: 140, top: 130, width: 1640, height: 690, borderRadius: 32, background: C.ink, boxShadow: '0 38px 90px rgba(17,25,35,.23)', overflow: 'hidden', opacity: desk, transform: `translateY(${(1 - desk) * 70}px) scale(${.96 + desk * .04})`}}>
        <div style={{height: 64, borderBottom: '1px solid rgba(255,255,255,.12)', display: 'flex', alignItems: 'center', padding: '0 28px', gap: 10}}>
          {[C.red, C.yellow, C.green].map((x) => <div key={x} style={{width: 14, height: 14, borderRadius: 20, background: x}} />)}
          <div style={{marginLeft: 20, color: 'rgba(255,255,255,.66)', fontFamily: MONO, fontSize: 20}}>GROK BOT CLOUD DESKTOP · ONLINE</div>
          <div style={{marginLeft: 'auto', color: C.green, fontFamily: MONO, fontSize: 20}}>24 / 7</div>
        </div>
        <div style={{position: 'absolute', left: 34, top: 100, width: 930, height: 520, borderRadius: 22, background: '#f8f8f6', overflow: 'hidden'}}>
          <div style={{height: 58, background: '#ecece8', display: 'flex', alignItems: 'center', padding: '0 22px', color: C.muted, fontSize: 22}}>◀　▶　⟳　　https://workspace.example</div>
          <div style={{padding: 30}}>
            <div style={{fontSize: 31, fontWeight: 790, marginBottom: 24}}>Overnight work queue</div>
            {tasks.map(([task, result], i) => {
              const p = spring({frame: frame - (48 + i * 46), fps, config: {damping: 14, stiffness: 150}});
              const status = frame > 178 + i * 28;
              return <div key={task} style={{height: 102, borderTop: `1px solid ${C.line}`, display: 'flex', alignItems: 'center', gap: 20, opacity: p, transform: `translateY(${(1 - p) * 22}px)`}}><Check color={status ? C.green : C.blue2} /><div style={{fontSize: 27, fontWeight: 720, width: 210}}>{task}</div><div style={{fontSize: 23, color: C.muted}}>{status ? result : '正在处理…'}</div></div>;
            })}
          </div>
        </div>
        <div style={{position: 'absolute', right: 36, top: 100, width: 590, height: 246, borderRadius: 22, background: '#152533', border: '1px solid rgba(125,169,196,.34)', padding: 28, boxSizing: 'border-box'}}>
          <div style={{fontFamily: MONO, color: C.blue2, fontSize: 20}}>INBOX AUTOMATION</div>
          <div style={{fontSize: 34, color: '#fff', fontWeight: 770, marginTop: 20}}>收件箱 → 收据 → 财务归档</div>
          <div style={{marginTop: 26, height: 12, borderRadius: 10, background: 'rgba(255,255,255,.12)', overflow: 'hidden'}}><div style={{height: '100%', width: `${interpolate(frame, [90, 330], [8, 100], clamp)}%`, background: C.coral}} /></div>
        </div>
        <div style={{position: 'absolute', right: 36, bottom: 68, width: 590, height: 240, borderRadius: 22, background: '#fff', padding: 28, boxSizing: 'border-box'}}>
          <div style={{fontFamily: MONO, color: C.muted, fontSize: 20}}>LOCAL LAPTOP</div>
          <div style={{position: 'absolute', left: 90, top: 76, width: 410, height: 110 * (1 - close), borderRadius: '14px 14px 4px 4px', background: '#26323c', transformOrigin: 'bottom', transform: `perspective(600px) rotateX(${close * 84}deg)`, border: '3px solid #8a949c'}} />
          <div style={{position: 'absolute', left: 60, bottom: 42, width: 470, height: 18, borderRadius: 10, background: '#9aa4ab'}} />
          <div style={{position: 'absolute', right: 22, top: 18, color: close > .85 ? C.coral : C.green, fontFamily: MONO, fontSize: 19}}>{close > .85 ? 'CLOSED' : 'OPEN'}</div>
        </div>
      </div>
      <CaptionRibbon sceneIndex={2} />
    </AbsoluteFill>
  );
};

const TeamScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 510);
  const {fps} = useVideoConfig();
  const roles = [
    {label: '研究客户', sub: 'Sales research', icon: '⌕', x: 180, y: 220, color: C.blue},
    {label: '起草邮件', sub: 'Draft email', icon: '✉', x: 180, y: 530, color: C.coral},
    {label: '员工入职', sub: 'Onboarding', icon: '＋', x: 1340, y: 220, color: C.green},
    {label: '收据归档', sub: 'Receipt archive', icon: '▤', x: 1340, y: 530, color: C.yellow},
    {label: '编写代码', sub: 'Engineering', icon: '{ }', x: 760, y: 650, color: C.blue2},
  ];
  const chief = spring({frame: frame - 178, fps, config: {damping: 14, stiffness: 130}});
  const lineGrow = interpolate(frame, [220, 310], [0, 1], {...clamp, easing: ease});
  const group = spring({frame: frame - 355, fps, config: {damping: 13, stiffness: 150}});
  return (
    <AbsoluteFill style={{background: C.ink, color: '#fff', fontFamily: FONT, opacity: sceneOpacity(frame, 510), overflow: 'hidden'}}>
      <DotGrid dark />
      <SectionLabel text="AI COWORKER TEAM" dark />
      <div style={{position: 'absolute', left: 0, top: 95, width: 1920, textAlign: 'center', fontSize: 66, fontWeight: 800, letterSpacing: -2.6}}>一个位置，很多种<span style={{color: C.coral}}>数字同事</span></div>
      <svg width="1920" height="1080" style={{position: 'absolute', inset: 0, opacity: frame > 190 ? .9 : 0}}>
        {roles.map((r) => {
          const x1 = r.x < 900 ? r.x + 310 : r.x;
          const y1 = r.y + 80;
          return <path key={r.label} d={`M ${x1} ${y1} C ${x1 + (960 - x1) * .46} ${y1}, ${960} ${420 + (y1 - 420) * .22}, 960 470`} fill="none" stroke={r.color} strokeWidth="4" strokeDasharray="700" strokeDashoffset={700 * (1 - lineGrow)} opacity=".62" />;
        })}
      </svg>
      {roles.map((r, i) => {
        const p = spring({frame: frame - (36 + i * 28), fps, config: {damping: 13, stiffness: 145}});
        return <div key={r.label} style={{position: 'absolute', left: r.x, top: r.y, width: 400, height: 148, borderRadius: 24, background: 'rgba(255,255,255,.07)', border: `1px solid ${r.color}77`, display: 'flex', alignItems: 'center', padding: '0 28px', boxSizing: 'border-box', gap: 22, opacity: p, transform: `translateY(${(1 - p) * 36}px) scale(${.94 + p * .06})`, boxShadow: '0 20px 45px rgba(0,0,0,.23)'}}><div style={{width: 70, height: 70, borderRadius: 999, background: r.color, color: C.ink, display: 'grid', placeItems: 'center', fontSize: 32, fontWeight: 900}}>{r.icon}</div><div><div style={{fontSize: 33, fontWeight: 780}}>{r.label}</div><div style={{fontFamily: MONO, fontSize: 18, color: 'rgba(255,255,255,.52)', marginTop: 8}}>{r.sub}</div></div></div>;
      })}
      <div style={{position: 'absolute', left: 725, top: 320, width: 470, height: 250, borderRadius: 40, background: C.coral, color: C.ink, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', opacity: chief, transform: `scale(${chief})`, boxShadow: '0 0 90px rgba(255,107,74,.28)'}}>
        <div style={{fontFamily: MONO, fontSize: 20, letterSpacing: 2}}>CHIEF OF STAFF</div>
        <div style={{fontSize: 62, fontWeight: 860, marginTop: 14}}>“总管”</div>
        <div style={{fontSize: 25, fontWeight: 720, marginTop: 12}}>拆任务 · 盯进度 · 调度</div>
      </div>
      <div style={{position: 'absolute', left: 630, top: 622, width: 660, height: 125, borderRadius: 28, background: '#fff', color: C.ink, display: 'flex', alignItems: 'center', padding: '0 30px', boxSizing: 'border-box', gap: 18, opacity: group, transform: `translateY(${(1 - group) * 30}px)`}}><div style={{fontSize: 42}}>💬</div><div><div style={{fontFamily: MONO, fontSize: 18, color: C.muted}}>GROUP CHAT · JUDGMENT CALL</div><div style={{fontSize: 31, fontWeight: 780, marginTop: 7}}>老板，这一步需要你批准。</div></div></div>
      <CaptionRibbon sceneIndex={3} />
    </AbsoluteFill>
  );
};

const GeneralAgentScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 405);
  const {fps} = useVideoConfig();
  const demote = interpolate(frame, [78, 132], [0, 1], {...clamp, easing: ease});
  const roles = [
    ['研究', '⌕', C.blue], ['邮件', '✉', C.coral], ['运营', '↗', C.yellow], ['行政', '▤', C.green], ['工程', '{ }', C.blue2],
  ] as const;
  return (
    <AbsoluteFill style={{background: C.white, color: C.ink, fontFamily: FONT, opacity: sceneOpacity(frame, 405), overflow: 'hidden'}}>
      <DotGrid />
      <SectionLabel text="POSITIONING" />
      <div style={{position: 'absolute', left: 120, top: interpolate(demote, [0, 1], [280, 115]), transform: `scale(${interpolate(demote, [0, 1], [1, .58])})`, transformOrigin: 'left top', fontSize: 112, fontWeight: 880, letterSpacing: -7, whiteSpace: 'nowrap'}}>不是<span style={{position: 'relative', marginLeft: 22}}>工程专用<div style={{position: 'absolute', left: -8, right: -8, top: '52%', height: 13, borderRadius: 8, background: C.coral, transform: `scaleX(${interpolate(frame, [35, 70], [0, 1], {...clamp, easing: ease})})`, transformOrigin: 'left'}} /></span></div>
      <div style={{position: 'absolute', left: 120, top: 245, fontSize: 78, lineHeight: 1.04, fontWeight: 830, letterSpacing: -4, opacity: demote, transform: `translateY(${(1 - demote) * 30}px)`}}>而是一支处理办公事务的<br/><span style={{color: C.coral}}>通用智能体团队</span></div>
      <div style={{position: 'absolute', left: 120, right: 120, top: 520, display: 'flex', gap: 18}}>
        {roles.map(([label, icon, color], i) => {
          const p = spring({frame: frame - (145 + i * 22), fps, config: {damping: 13, stiffness: 150}});
          return <div key={label} style={{flex: 1, height: 170, borderRadius: 24, border: `2px solid ${C.ink}`, background: color, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: p, transform: `translateY(${(1 - p) * 46}px)`, boxShadow: '7px 7px 0 #111923'}}><div style={{fontFamily: MONO, fontSize: 28, fontWeight: 900}}>{icon}</div><div style={{fontSize: 38, fontWeight: 850, marginTop: 12}}>{label}</div></div>;
        })}
      </div>
      <div style={{position: 'absolute', right: 120, top: 335, borderRadius: 999, padding: '13px 22px', background: C.ink, color: '#fff', fontFamily: MONO, fontSize: 22, opacity: interpolate(frame, [230, 255], [0, 1], clamp)}}>只要能在电脑上完成 → 它都想接过去</div>
      <CaptionRibbon sceneIndex={4} />
    </AbsoluteFill>
  );
};

const HandoffScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const avatarStart = 167;
  const avatarIn = interpolate(frame, [avatarStart, avatarStart + 10], [0, 1], {...clamp, easing: ease});
  const avatarFrame = frame - avatarStart;
  const card = spring({frame: avatarFrame - 12, fps, config: {damping: 15, stiffness: 120}});
  const progress = interpolate(avatarFrame, [28, 165], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const done = spring({frame: avatarFrame - 160, fps, config: {damping: 12, stiffness: 170}});
  return (
    <AbsoluteFill style={{fontFamily: FONT, opacity: sceneOpacity(frame, duration), overflow: 'hidden', background: C.paper}}>
      <AbsoluteFill style={{opacity: 1 - avatarIn, background: C.paper, color: C.ink}}>
        <DotGrid />
        <SectionLabel text="BEFORE → HANDOFF" />
        <div style={{position: 'absolute', left: 150, top: 190, width: 610, height: 480, borderRadius: 36, background: '#fff', border: `3px solid ${C.ink}`, boxShadow: '9px 9px 0 #111923', padding: 46, boxSizing: 'border-box'}}>
          <div style={{fontFamily: MONO, fontSize: 22, color: C.muted}}>SMART AI EMPLOYEE</div>
          <div style={{fontSize: 88, marginTop: 42}}>🧠</div>
          <div style={{fontSize: 56, fontWeight: 880, marginTop: 24}}>只给你一个脑子</div>
        </div>
        <div style={{position: 'absolute', left: 900, top: 190, width: 870, height: 480, borderRadius: 36, background: C.ink, color: '#fff', padding: 46, boxSizing: 'border-box'}}>
          <div style={{fontFamily: MONO, fontSize: 22, color: C.blue2}}>YOU STILL PREPARE</div>
          <div style={{display: 'flex', gap: 18, marginTop: 55}}>
            {['电脑', '账号', '工作流程'].map((item, index) => <div key={item} style={{flex: 1, height: 210, borderRadius: 28, background: index === 2 ? C.coral : 'rgba(255,255,255,.08)', color: index === 2 ? C.ink : '#fff', border: '1px solid rgba(255,255,255,.18)', display: 'grid', placeItems: 'center', fontSize: 42, fontWeight: 830}}>{item}</div>)}
          </div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: avatarIn}}>
        <Sequence from={avatarStart} durationInFrames={duration - avatarStart} premountFor={15}>
          <AvatarPlate src="heygen-handoff-cfr.mp4" />
        </Sequence>
        <div style={{position: 'absolute', left: 1060, top: 104, width: 750}}>
          <div style={{fontFamily: MONO, color: C.blue2, fontSize: 23, letterSpacing: 2}}>HAND OFF THE WORK</div>
          <div style={{fontSize: 72, fontWeight: 840, color: '#fff', lineHeight: 1.03, letterSpacing: -4, marginTop: 16}}>连电脑都配上了<br/><span style={{color: C.coral}}>只管交任务</span></div>
          <div style={{marginTop: 32, width: 700, height: 292, borderRadius: 28, background: '#fff', color: C.ink, padding: 28, boxSizing: 'border-box', opacity: card, transform: `translateX(${(1 - card) * 60}px)`}}>
            <div style={{display: 'flex', alignItems: 'center'}}><div style={{fontFamily: MONO, color: C.muted, fontSize: 19}}>TASK / NIGHT RESEARCH</div><div style={{marginLeft: 'auto', color: progress >= .99 ? '#2f8050' : C.coral, fontFamily: MONO, fontSize: 19}}>{progress >= .99 ? 'DONE' : 'WORKING'}</div></div>
            <div style={{fontSize: 31, fontWeight: 790, marginTop: 22}}>研究 20 家潜在客户，并起草跟进邮件</div>
            <div style={{height: 14, borderRadius: 12, background: '#e7e8e8', overflow: 'hidden', marginTop: 28}}><div style={{height: '100%', width: `${progress * 100}%`, background: C.coral}} /></div>
            <div style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 22, color: C.muted, fontSize: 23}}><div style={{transform: `scale(${done})`}}><Check /></div>{progress >= .99 ? '结果已送回 · 等待你批准' : '云端电脑仍在工作…'}</div>
          </div>
        </div>
      </AbsoluteFill>
      <CaptionRibbon sceneIndex={5} avatarSafe={frame >= avatarStart} />
    </AbsoluteFill>
  );
};

const ArchitectureScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 480);
  const {fps} = useVideoConfig();
  const prompt = '把自己的产品架构画出来';
  const typed = Math.min(prompt.length, Math.max(0, Math.floor((frame - 20) / 3.2)));
  const nodes = [
    {label: '总管', x: 810, y: 315, color: C.coral, parent: -1},
    {label: 'Research Bot', x: 300, y: 565, color: C.blue, parent: 0},
    {label: 'Ops Bot', x: 810, y: 565, color: C.green, parent: 0},
    {label: 'Code Bot', x: 1320, y: 565, color: C.yellow, parent: 0},
    {label: '任务队列', x: 170, y: 770, color: C.blue2, parent: 1},
    {label: '群聊通信', x: 810, y: 770, color: C.coralSoft, parent: 2},
    {label: '人类批准', x: 1450, y: 770, color: '#dadde0', parent: 3},
  ];
  const nodeStart = (i: number) => 104 + (i === 0 ? 0 : i < 4 ? 44 + (i - 1) * 18 : 118 + (i - 4) * 18);
  return (
    <AbsoluteFill style={{background: C.paper, color: C.ink, fontFamily: FONT, opacity: sceneOpacity(frame, 480), overflow: 'hidden'}}>
      <DotGrid />
      <SectionLabel text="SELF-DISSECTION" />
      <SourceChip text="体验片段｜示意重建·非官方架构" />
      <div style={{position: 'absolute', left: 350, top: 100, width: 1220, height: 108, borderRadius: 54, border: `3px solid ${typed >= prompt.length ? C.ink : '#b6b7b5'}`, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 42px', boxSizing: 'border-box', fontSize: 37, fontWeight: 720, boxShadow: '0 18px 42px rgba(17,25,35,.1)'}}>
        <span style={{color: C.coral, marginRight: 22}}>✦</span>{prompt.slice(0, typed)}<span style={{opacity: Math.floor(frame / 9) % 2 === 0 ? 1 : 0}}>|</span>
      </div>
      <svg width="1920" height="1080" style={{position: 'absolute', inset: 0}}>
        {nodes.map((n, i) => {
          if (n.parent < 0) return null;
          const p = nodes[n.parent];
          const grow = interpolate(frame, [nodeStart(i) - 14, nodeStart(i) + 8], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
          const x1 = p.x + 150;
          const y1 = p.y + 96;
          const x2 = n.x + 150;
          const y2 = n.y;
          const midY = (y1 + y2) / 2;
          const d = `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
          const len = Math.abs(y2 - y1) + Math.abs(x2 - x1) + 20;
          return <path key={n.label} d={d} fill="none" stroke="#87939b" strokeWidth="5" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - grow)} />;
        })}
      </svg>
      {nodes.map((n, i) => {
        const p = spring({frame: frame - nodeStart(i), fps, config: {damping: 12, stiffness: 165}});
        return <div key={n.label} style={{position: 'absolute', left: n.x, top: n.y, width: 300, height: 96, borderRadius: 20, background: n.color, border: `3px solid ${C.ink}`, boxShadow: '7px 7px 0 rgba(17,25,35,.85)', display: 'grid', placeItems: 'center', fontFamily: i === 0 ? FONT : MONO, fontSize: i === 0 ? 38 : 24, fontWeight: 820, opacity: frame >= nodeStart(i) ? p : 0, transform: `scale(${p})`}}>{n.label}</div>;
      })}
      <div style={{position: 'absolute', right: 110, top: 860, padding: '17px 24px', borderRadius: 16, background: C.ink, color: '#fff', fontSize: 27, fontWeight: 740, opacity: interpolate(frame, [300, 340], [0, 1], clamp)}}>＋ 顺手生成一套角色提示词</div>
      <CaptionRibbon sceneIndex={6} />
    </AbsoluteFill>
  );
};

const DissectionScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const avatarOpacity = interpolate(frame, [210, 221], [1, 0], {...clamp, easing: ease});
  const editorial = interpolate(frame, [218, 244], [0, 1], {...clamp, easing: ease});
  const reveal = interpolate(frame, [245, 320], [0, 1], {...clamp, easing: ease});
  return (
    <AbsoluteFill style={{fontFamily: FONT, opacity: sceneOpacity(frame, duration), overflow: 'hidden', background: C.paper}}>
      <AbsoluteFill style={{opacity: avatarOpacity}}>
        <AvatarPlate src="heygen-dissection-cfr.mp4" />
        <div style={{position: 'absolute', left: 1060, top: 142, width: 730, color: '#fff'}}>
          <div style={{fontFamily: MONO, color: C.blue2, fontSize: 22, letterSpacing: 2}}>SELF-DISSECTION / JUDGMENT</div>
          <div style={{fontSize: 76, fontWeight: 860, lineHeight: 1.03, letterSpacing: -4, marginTop: 30}}>别人还在<span style={{color: C.coral}}>猜黑箱</span><br/>它已经主动<br/>讲清楚</div>
          <div style={{marginTop: 34, width: 150, height: 9, borderRadius: 8, background: C.coral}} />
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: editorial, background: C.paper, color: C.ink}}>
        <DotGrid />
        <SectionLabel text="OPEN SOURCE, IN A STRANGE WAY" />
        <div style={{position: 'absolute', left: 120, top: 180, fontSize: 92, fontWeight: 890, letterSpacing: -5}}>模型<span style={{color: C.red}}>没开源</span></div>
        <div style={{position: 'absolute', left: 120, right: 120, top: 380, display: 'flex', alignItems: 'center', gap: 28}}>
          {['架构', '分工', '提示词'].map((item, index) => {
            const p = interpolate(reveal, [index * .2, Math.min(1, index * .2 + .5)], [0, 1], clamp);
            return <React.Fragment key={item}><div style={{flex: 1, height: 190, borderRadius: 30, border: `3px solid ${C.ink}`, background: [C.blue, C.green, C.coral][index], display: 'grid', placeItems: 'center', fontSize: 56, fontWeight: 880, boxShadow: '8px 8px 0 #111923', opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>{item}</div>{index < 2 ? <div style={{fontSize: 52, color: C.coral, opacity: p}}>＋</div> : null}</React.Fragment>;
          })}
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 720, textAlign: 'center', fontSize: 80, fontWeight: 900, letterSpacing: -4, opacity: interpolate(frame, [325, 370], [0, 1], clamp)}}>这何尝不是<span style={{color: C.coral}}>一种开源</span></div>
      </AbsoluteFill>
      <CaptionRibbon sceneIndex={7} avatarSafe={frame < 222} />
    </AbsoluteFill>
  );
};

const WebsiteBuildScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 450);
  const {fps} = useVideoConfig();
  const scanY = interpolate(frame, [30, 255], [-50, 1080], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const parts = [
    {label: 'NAV', x: 185, y: 145, w: 1550, h: 70, cue: 50, fromX: 0, fromY: -130},
    {label: 'HERO', x: 185, y: 245, w: 900, h: 280, cue: 90, fromX: -360, fromY: 40},
    {label: 'VISUAL', x: 1120, y: 245, w: 615, h: 280, cue: 118, fromX: 360, fromY: 40},
    {label: 'CARD A', x: 185, y: 560, w: 485, h: 210, cue: 150, fromX: -280, fromY: 180},
    {label: 'CARD B', x: 718, y: 560, w: 485, h: 210, cue: 176, fromX: 0, fromY: 220},
    {label: 'CARD C', x: 1250, y: 560, w: 485, h: 210, cue: 202, fromX: 280, fromY: 180},
  ];
  return (
    <AbsoluteFill style={{background: '#081018', color: '#fff', fontFamily: FONT, opacity: sceneOpacity(frame, 450), overflow: 'hidden'}}>
      <DotGrid dark />
      <SectionLabel text="WEBSITE · PAGE WORKFLOW" dark />
      <SourceChip text="概念演示｜非产品 UI 复刻" />
      <div style={{position: 'absolute', left: 0, top: scanY - 120, width: '100%', height: 120, background: 'linear-gradient(180deg,transparent,rgba(125,169,196,.13))', opacity: frame < 280 ? .9 : 0}}><div style={{position: 'absolute', bottom: 0, width: '100%', height: 3, background: '#d5f3ff', boxShadow: '0 0 30px #7da9c4'}} /></div>
      {parts.map((part, i) => {
        const p = spring({frame: frame - part.cue, fps, config: {damping: 13, stiffness: 120}});
        return <div key={part.label} style={{position: 'absolute', left: part.x, top: part.y, width: part.w, height: part.h, borderRadius: 22, border: '1px solid rgba(255,255,255,.16)', background: i === 1 ? C.paper : i === 2 ? '#173043' : 'rgba(255,255,255,.075)', color: i === 1 ? C.ink : '#fff', opacity: frame >= part.cue ? p : 0, transform: `translate(${(1 - p) * part.fromX}px, ${(1 - p) * part.fromY}px) rotate(${(1 - p) * (i % 2 ? -3 : 3)}deg)`, boxShadow: `0 0 ${30 * (1 - Math.abs(p - 1))}px rgba(125,169,196,.45)`, padding: 28, boxSizing: 'border-box', overflow: 'hidden'}}>
          {i === 0 ? <div style={{display: 'flex', alignItems: 'center', height: '100%', gap: 22}}><div style={{fontSize: 30, fontWeight: 850}}>SITE</div><div style={{marginLeft: 'auto', display: 'flex', gap: 28, fontFamily: MONO, color: 'rgba(255,255,255,.62)'}}><span>WORK</span><span>ABOUT</span><span>CONTACT</span></div></div> : null}
          {i === 1 ? <><div style={{fontFamily: MONO, color: C.coral, fontSize: 20}}>GENERATED HERO</div><div style={{fontSize: 55, fontWeight: 850, lineHeight: 1.05, marginTop: 18}}>从网页结构<br/>长出一版新网站</div><div style={{width: 210, height: 14, background: C.coral, borderRadius: 10, marginTop: 28}} /></> : null}
          {i === 2 ? <><div style={{width: 120, height: 120, borderRadius: 30, background: C.coral, margin: '34px auto 0', transform: `rotate(${frame * .25}deg)`}}/><div style={{textAlign: 'center', fontFamily: MONO, color: C.blue2, marginTop: 22}}>HTML · CSS · JS</div></> : null}
          {i >= 3 ? <><div style={{fontFamily: MONO, color: C.blue2, fontSize: 20}}>{part.label}</div><div style={{fontSize: 31, fontWeight: 770, marginTop: 24}}>{['查资料与结构', '按页面一步步做', '生成并交付文件'][i - 3]}</div><div style={{height: 10, width: `${58 + (i - 3) * 15}%`, background: 'rgba(255,255,255,.22)', borderRadius: 10, marginTop: 30}} /></> : null}
        </div>;
      })}
      <div style={{position: 'absolute', left: 520, top: 805, display: 'flex', alignItems: 'center', gap: 18, opacity: interpolate(frame, [250, 295], [0, 1], clamp)}}>
        {['没有现成接口', '没有现成工具'].map((x) => <div key={x} style={{padding: '14px 22px', borderRadius: 999, border: `2px solid ${C.red}`, color: '#fff', fontSize: 28, fontWeight: 760}}>{x}</div>)}
        <div style={{fontSize: 39, color: C.coral}}>→</div>
        <div style={{padding: '16px 26px', borderRadius: 999, background: C.coral, color: C.ink, fontSize: 30, fontWeight: 840}}>按页面做完</div>
      </div>
      <CaptionRibbon sceneIndex={8} />
    </AbsoluteFill>
  );
};

const CompanyScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 375);
  const {fps} = useVideoConfig();
  const explode = interpolate(frame, [70, 150], [0, 1], {...clamp, easing: ease});
  const departments = [
    {name: '研究', x: 220, y: 260, color: C.blue},
    {name: '销售', x: 610, y: 260, color: C.coral},
    {name: '运营', x: 1000, y: 260, color: C.yellow},
    {name: '行政', x: 1390, y: 260, color: C.green},
    {name: '产品', x: 410, y: 540, color: C.blue2},
    {name: '工程', x: 1190, y: 540, color: C.coralSoft},
  ];
  return (
    <AbsoluteFill style={{background: C.paper, color: C.ink, fontFamily: FONT, opacity: sceneOpacity(frame, 375), overflow: 'hidden'}}>
      <DotGrid />
      <SectionLabel text="FROM CHAT TO COMPANY" />
      <div style={{position: 'absolute', left: interpolate(explode, [0, 1], [510, 75]), top: interpolate(explode, [0, 1], [300, 90]), width: interpolate(explode, [0, 1], [900, 330]), height: interpolate(explode, [0, 1], [260, 90]), borderRadius: interpolate(explode, [0, 1], [52, 45]), background: C.ink, color: '#fff', display: 'flex', alignItems: 'center', padding: `0 ${interpolate(explode, [0, 1], [58, 28])}px`, boxSizing: 'border-box', boxShadow: '0 26px 70px rgba(17,25,35,.25)'}}>
        <div style={{fontSize: interpolate(explode, [0, 1], [55, 30]), marginRight: 22}}>✦</div><div style={{fontSize: interpolate(explode, [0, 1], [48, 25]), fontWeight: 760}}>{explode < .55 ? '帮我把这件事办完。' : 'Grok Bot'}</div>
      </div>
      {departments.map((d, i) => {
        const p = spring({frame: frame - (112 + i * 18), fps, config: {damping: 13, stiffness: 145}});
        return <div key={d.name} style={{position: 'absolute', left: d.x, top: d.y, width: 310, height: 190, borderRadius: 24, border: `3px solid ${C.ink}`, background: d.color, boxShadow: '8px 8px 0 rgba(17,25,35,.9)', opacity: explode * p, transform: `translateY(${(1 - p) * 70}px) scale(${.9 + p * .1})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}><div style={{fontFamily: MONO, fontSize: 18}}>DEPARTMENT</div><div style={{fontSize: 50, fontWeight: 880, marginTop: 16}}>{d.name}</div><div style={{display: 'flex', gap: 12, marginTop: 18}}>{[0,1,2].map((n)=><div key={n} style={{width: 25, height: 25, borderRadius: 999, background: C.ink}} />)}</div></div>;
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: 770, textAlign: 'center', fontSize: 77, fontWeight: 880, letterSpacing: -4, opacity: interpolate(frame, [220, 265], [0, 1], clamp)}}>打开聊天工具，里面坐着<span style={{color: C.coral}}>一整家公司</span></div>
      <CaptionRibbon sceneIndex={9} />
    </AbsoluteFill>
  );
};

const ReelDigit: React.FC<{target: number; frame: number; index: number}> = ({target, frame, index}) => {
  const row = 190;
  const start = 45 + index * 13;
  const end = start + 38;
  const turns = 20 + index * 10;
  const pos = interpolate(frame, [0, start, end, end + 10], [0, turns, turns + target + .5, turns + target], {...clamp, easing: Easing.out(Easing.cubic)});
  return <div style={{position: 'relative', width: 145, height: row, overflow: 'hidden'}}><div style={{position: 'absolute', left: 0, top: 0, transform: `translateY(${-(pos % 10) * row}px)`}}>{Array.from({length: 20}).map((_, i) => <div key={i} style={{width: 145, height: row, lineHeight: `${row}px`, textAlign: 'center', fontSize: 180, fontWeight: 900, fontVariantNumeric: 'tabular-nums'}}>{i % 10}</div>)}</div></div>;
};

const PricingScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 435);
  const lock = interpolate(frame, [110, 120, 132], [1, 1.035, 1], clamp);
  const route = interpolate(frame, [170, 245], [0, 1], {...clamp, easing: ease});
  return (
    <AbsoluteFill style={{background: C.white, color: C.ink, fontFamily: FONT, opacity: sceneOpacity(frame, 435), overflow: 'hidden'}}>
      <DotGrid />
      <SectionLabel text="THE BILL" />
      <SourceChip text="用户购买体验｜以实际结算页为准" />
      <div style={{position: 'absolute', left: 0, right: 0, top: 175, textAlign: 'center', fontFamily: MONO, fontSize: 24, color: C.muted, letterSpacing: 2}}>GROK BOT · MONTHLY</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 260, display: 'flex', justifyContent: 'center', alignItems: 'center', transform: `scale(${lock})`}}>
        <div style={{fontSize: 160, fontWeight: 900, marginRight: 22}}>$</div><ReelDigit target={2} frame={frame} index={0}/><ReelDigit target={0} frame={frame} index={1}/><ReelDigit target={0} frame={frame} index={2}/>
      </div>
      <div style={{position: 'absolute', left: 250, right: 250, top: 585, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: route}}>
        {[
          ['公开定价', C.blue], ['按月订阅', C.ink], ['以官方页为准', C.green],
        ].map(([label, color], i) => <React.Fragment key={label}><div style={{width: 330, height: 130, borderRadius: 25, background: color, color: color === C.ink ? '#fff' : C.ink, border: `3px solid ${C.ink}`, display: 'grid', placeItems: 'center', fontSize: 38, fontWeight: 830, boxShadow: '7px 7px 0 rgba(17,25,35,.9)'}}>{label}</div>{i < 2 ? <div style={{fontSize: 60, color: C.coral}}>→</div> : null}</React.Fragment>)}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 760, textAlign: 'center', fontSize: 45, fontWeight: 790, color: C.coral, opacity: interpolate(frame, [245, 285], [0, 1], clamp)}}>能力很完整，价格也不含糊，值不值看自己怎么用</div>
      <CaptionRibbon sceneIndex={10} />
    </AbsoluteFill>
  );
};

const CardStressScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 360);
  const {fps} = useVideoConfig();
  const receipt = spring({frame: frame - 20, fps, config: {damping: 15, stiffness: 125}});
  const refund = spring({frame: frame - 112, fps, config: {damping: 12, stiffness: 160}});
  return (
    <AbsoluteFill style={{background: '#dce6eb', color: C.ink, fontFamily: FONT, opacity: sceneOpacity(frame, 360), overflow: 'hidden'}}>
      <DotGrid />
      <SectionLabel text="THE PRICE / $200" />
      <SourceChip text="官方定价｜以实际结算页为准" />
      <div style={{position: 'absolute', left: 150, top: 180, width: 520, height: 520, background: '#fff', borderRadius: 12, boxShadow: '0 30px 70px rgba(17,25,35,.18)', padding: 44, boxSizing: 'border-box', opacity: receipt, transform: `rotate(${(1 - receipt) * -6}deg) translateY(${(1 - receipt) * 70}px)`}}>
        <div style={{fontFamily: MONO, fontSize: 22, color: C.muted}}>GROK BOT · MONTHLY</div><div style={{fontSize: 52, fontWeight: 850, marginTop: 36}}>月度账单</div><div style={{borderTop: `2px dashed ${C.line}`, marginTop: 32, paddingTop: 32, display: 'flex', justifyContent: 'space-between', fontSize: 31}}><span>订阅</span><span>$200</span></div><div style={{borderTop: `2px dashed ${C.line}`, marginTop: 30, paddingTop: 34, display: 'flex', justifyContent: 'space-between', fontSize: 45, fontWeight: 900}}><span>合计</span><span style={{color: C.coral}}>$200</span></div>
      </div>
      <div style={{position: 'absolute', left: 610, top: 250, width: 600, minHeight: 180, borderRadius: '42px 42px 42px 8px', background: C.coral, color: C.ink, display: 'grid', placeItems: 'center', textAlign: 'center', padding: 34, boxSizing: 'border-box', fontSize: 44, fontWeight: 850, opacity: refund, transform: `scale(${refund})`}}>买的是一间<br/>一直开着的办公室</div>
      <div style={{position: 'absolute', right: 150, top: 205, width: 520, height: 500}}>
        {[0, 1].map((i) => {
          const p = spring({frame: frame - (170 + i * 35), fps, config: {damping: 14, stiffness: 130}});
          const stamp = spring({frame: frame - (220 + i * 38), fps, config: {damping: 10, stiffness: 220}});
          return <div key={i} style={{position: 'absolute', left: i * 28, top: i * 168, width: 480, height: 270, borderRadius: 30, background: i === 0 ? C.ink : '#495965', color: '#fff', border: '2px solid rgba(255,255,255,.2)', boxShadow: '0 30px 65px rgba(17,25,35,.28)', padding: 32, boxSizing: 'border-box', opacity: p, transform: `translateX(${(1 - p) * 100}px) rotate(${i === 0 ? -3 : 4}deg)`}}><div style={{fontFamily: MONO, fontSize: 20, color: 'rgba(255,255,255,.6)'}}>{i === 0 ? 'NOT JUST A CHAT' : 'YOU GET AN OFFICE'}</div><div style={{fontSize: 44, marginTop: 42}}>{i === 0 ? '不是聊天窗口' : '而是云端办公室'}</div><div style={{position: 'absolute', right: 32, bottom: 26, border: `7px solid ${C.coral}`, color: C.coral, fontFamily: MONO, fontSize: 34, fontWeight: 900, padding: '8px 15px', transform: `rotate(-12deg) scale(${stamp})`}}>{i === 0 ? '$200' : '24/7'}</div></div>;
        })}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 790, textAlign: 'center', fontSize: 62, fontWeight: 880, letterSpacing: -2.6, opacity: interpolate(frame, [250, 290], [0, 1], clamp)}}>价格摆在明面上，<span style={{color: C.red}}>值不值先看你怎么用</span></div>
      <CaptionRibbon sceneIndex={11} />
    </AbsoluteFill>
  );
};

const OutroScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useScaledFrame(duration, 390);
  const {fps} = useVideoConfig();
  const items = [
    {label: 'RESEARCH', x: 130, y: 180, dx: -480, dy: -210, color: C.blue},
    {label: 'EMAIL', x: 490, y: 135, dx: -180, dy: -350, color: C.coral},
    {label: 'OPS', x: 1260, y: 135, dx: 220, dy: -330, color: C.green},
    {label: 'ADMIN', x: 1620, y: 180, dx: 500, dy: -210, color: C.yellow},
    {label: 'CODE', x: 140, y: 660, dx: -510, dy: 220, color: C.blue2},
    {label: 'WEB', x: 490, y: 720, dx: -250, dy: 360, color: C.coralSoft},
    {label: 'CHIEF', x: 1260, y: 720, dx: 250, dy: 360, color: C.coral},
    {label: 'APPROVAL', x: 1620, y: 660, dx: 500, dy: 220, color: '#d8dde0'},
  ];
  const title = spring({frame: frame - 118, fps, config: {damping: 13, stiffness: 145}});
  const camera = interpolate(frame, [0, 110, duration], [1.065, 1, 1.025], clamp);
  return (
    <AbsoluteFill style={{background: '#081018', color: '#fff', fontFamily: FONT, opacity: sceneOpacity(frame, 390), overflow: 'hidden'}}>
      <DotGrid dark />
      <div style={{position: 'absolute', left: 310, top: -180, width: 1300, height: 760, borderRadius: '50%', background: 'radial-gradient(ellipse at center, rgba(255,107,74,.22), transparent 68%)', filter: 'blur(20px)'}} />
      <div style={{position: 'absolute', inset: 0, transform: `perspective(1400px) rotateX(${interpolate(frame, [0, 90], [4, 0], clamp)}deg) scale(${camera})`}}>
        {items.map((item, i) => {
          const p = interpolate(frame, [8 + i * 7, 36 + i * 7], [0, 1], {...clamp, easing: Easing.bezier(.34, 1, .44, 1)});
          return <div key={item.label} style={{position: 'absolute', left: item.x, top: item.y, width: 210, height: 120, borderRadius: 22, background: item.color, color: C.ink, border: '3px solid rgba(255,255,255,.8)', display: 'grid', placeItems: 'center', fontFamily: MONO, fontSize: 21, fontWeight: 900, boxShadow: `0 0 ${32 * p}px ${item.color}55`, transform: `translate(${(1 - p) * item.dx}px, ${(1 - p) * item.dy}px) rotate(${(1 - p) * (i % 2 ? 18 : -18)}deg) scale(${.86 + p * .14})`, opacity: p * (frame > 120 ? .82 : 1)}}>{item.label}</div>;
        })}
        <div style={{position: 'absolute', left: 380, top: 270, width: 1160, height: 430, borderRadius: 48, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.15)', boxShadow: '0 40px 110px rgba(0,0,0,.42)', opacity: title, transform: `scale(${title})`, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center'}}>
          <div style={{fontFamily: MONO, fontSize: 24, color: C.blue2, letterSpacing: 3}}>YOU ARE NOT BUYING ONLY A BRAIN</div>
          <div style={{fontSize: 96, fontWeight: 900, letterSpacing: -6, marginTop: 20}}>你租的是<span style={{color: C.coral}}>一间办公室</span></div>
          <div style={{fontSize: 43, fontWeight: 760, marginTop: 24, color: 'rgba(255,255,255,.82)'}}>里面坐着一群不睡觉的数字同事</div>
          <div style={{width: interpolate(frame, [155, 190], [0, 760], clamp), height: 5, background: C.coral, marginTop: 34}} />
        </div>
      </div>
      {Array.from({length: 20}).map((_, i) => {
        const x = (i * 173) % 1920;
        const y = 1080 - ((frame * (1 + (i % 4) * .24) + i * 71) % 1000);
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: 4 + (i % 3), height: 4 + (i % 3), borderRadius: 999, background: i % 2 ? C.coral : C.yellow, opacity: .18 + (i % 5) * .05}} />;
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: 840, textAlign: 'center', fontSize: 43, fontWeight: 770, color: C.blue2, opacity: interpolate(frame, [210, 250], [0, 1], clamp)}}>解放生产力，还是解放钱包？下个月账单见。</div>
      <CaptionRibbon sceneIndex={12} />
    </AbsoluteFill>
  );
};

export const MainChapter: React.FC<{sceneIndex: number; durationInFrames: number}> = ({sceneIndex, durationInFrames}) => {
  switch (sceneIndex) {
    case 0: return <HookScene duration={durationInFrames} />;
    case 1: return <ModeSwitchScene duration={durationInFrames} />;
    case 2: return <CloudDesktopScene duration={durationInFrames} />;
    case 3: return <TeamScene duration={durationInFrames} />;
    case 4: return <GeneralAgentScene duration={durationInFrames} />;
    case 5: return <HandoffScene duration={durationInFrames} />;
    case 6: return <ArchitectureScene duration={durationInFrames} />;
    case 7: return <DissectionScene duration={durationInFrames} />;
    case 8: return <WebsiteBuildScene duration={durationInFrames} />;
    case 9: return <CompanyScene duration={durationInFrames} />;
    case 10: return <PricingScene duration={durationInFrames} />;
    case 11: return <CardStressScene duration={durationInFrames} />;
    case 12: return <OutroScene duration={durationInFrames} />;
    default: return <AbsoluteFill style={{background: C.ink}} />;
  }
};
