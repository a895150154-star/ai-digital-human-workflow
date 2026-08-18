import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  Loop,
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
  ink: '#111A22',
  paper: '#FFFAF2',
  white: '#fffdf8',
  coral: '#FF6B4A',
  blue: '#7891A5',
  gold: '#FFD166',
  mute: '#73818d',
  green: '#73d6a2',
  red: '#ed5d60',
};

const SANS = '"Hiragino Sans GB", "PingFang SC", "Noto Sans SC", sans-serif';
const SERIF = '"Songti SC", "STSong", serif';
const MONO = '"SFMono-Regular", Menlo, Consolas, monospace';
const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const ease = Easing.bezier(0.2, 0.75, 0.25, 1);

const fade = (frame: number, duration: number) =>
  interpolate(frame, [0, 10, Math.max(12, duration - 10), duration], [0, 1, 1, 0], clamp);

const BlurWord: React.FC<{text: string; delay: number; size: number; color?: string; serif?: boolean}> = ({
  text,
  delay,
  size,
  color = C.ink,
  serif = false,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 20], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <span
      style={{
        display: 'inline-block',
        marginRight: '0.28em',
        fontFamily: serif ? SERIF : SANS,
        fontSize: size,
        fontWeight: 820,
        color,
        opacity: p,
        transform: `translateY(${(1 - p) * 40}px)`,
        filter: `blur(${(1 - p) * 10}px)`,
        letterSpacing: -1.2,
      }}
    >
      {text}
    </span>
  );
};

const Soft: React.FC<{children: React.ReactNode; wide?: boolean}> = ({children, wide = false}) => (
  <span
    style={{
      display: 'inline-block',
      padding: wide ? '8px 22px' : '6px 16px',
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
  tone?: 'dark' | 'light';
}> = ({sceneIndex, avatarSafe = false, hidden = false, tone = 'dark'}) => {
  const frame = useCurrentFrame();
  if (hidden) return null;
  const cue = CAPTIONS[sceneIndex].find((item) => frame >= item.from && frame < item.to);
  if (!cue || cue.hideIfTitle) return null;
  const opacity = interpolate(frame, [cue.from, cue.from + 8, cue.to - 8, cue.to], [0, 1, 1, 0], clamp);
  const y = interpolate(frame, [cue.from, cue.from + 10], [16, 0], {...clamp, easing: ease});
  const light = tone === 'light';
  return (
    <div
      style={{
        position: 'absolute',
        zIndex: 100,
        left: avatarSafe ? 1120 : 160,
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
          maxWidth: avatarSafe ? 700 : 1580,
          color: light ? C.paper : '#fffdf8',
          fontFamily: SANS,
          fontSize: avatarSafe ? 40 : 50,
          fontWeight: 760,
          lineHeight: 1.24,
          textAlign: avatarSafe ? 'left' : 'center',
          padding: avatarSafe ? '12px 20px' : '12px 26px',
          borderRadius: 8,
          background: light ? 'rgba(17, 26, 34, 0.9)' : 'rgba(50, 72, 90, 0.84)',
          boxShadow: light ? '0 10px 24px rgba(17, 26, 34, 0.28)' : '0 12px 30px rgba(56, 79, 98, 0.4)',
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};

const SideCard: React.FC<{
  kicker: string;
  title: React.ReactNode;
  note?: string;
  accent?: string;
  delay?: number;
}> = ({kicker, title, note, accent = C.coral, delay = 4}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: frame - delay, fps, config: {damping: 14, stiffness: 160}});
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        background: C.paper,
        color: C.ink,
        border: `2.5px solid ${C.ink}`,
        boxShadow: '12px 12px 0 rgba(17,26,34,0.92)',
        padding: '28px 32px 30px 38px',
        opacity: enter,
        transform: `translateY(${(1 - enter) * 34}px) rotate(${-1.6 + enter * 0.6}deg)`,
        transformOrigin: 'left bottom',
      }}
    >
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 12, background: accent}} />
      <div style={{fontFamily: MONO, fontSize: 18, letterSpacing: 2.2, color: C.blue}}>{kicker}</div>
      <div style={{fontFamily: SERIF, fontSize: 50, fontWeight: 900, lineHeight: 1.14, marginTop: 12}}>{title}</div>
      {note ? (
        <div style={{marginTop: 14, fontFamily: SANS, fontSize: 28, fontWeight: 700, color: C.mute}}>{note}</div>
      ) : null}
      <div style={{marginTop: 18, width: 76, height: 7, borderRadius: 8, background: accent}} />
    </div>
  );
};

type AvatarMove = 'connect' | 'pullback' | 'judgment' | 'signoff';

const AvatarPlate: React.FC<{src: string; move?: AvatarMove}> = ({src, move = 'connect'}) => {
  const frame = useCurrentFrame();
  const motion = {
    connect: {
      scale: interpolate(frame, [6, 150], [1.05, 1.14], clamp),
      x: interpolate(frame, [0, 150], [-248, -310], clamp),
      y: interpolate(frame, [0, 10, 22], [12, -5, 0], clamp),
      origin: '38% 40%',
    },
    pullback: {
      scale: interpolate(frame, [0, 170], [1.13, 1.02], clamp),
      x: interpolate(frame, [0, 170], [-268, -330], clamp),
      y: interpolate(frame, [0, 170], [-6, 8], clamp),
      origin: '36% 42%',
    },
    judgment: {
      scale: interpolate(frame, [0, 34, 100], [1.03, 1.08, 1.16], clamp),
      x: interpolate(frame, [0, 100], [-300, -348], clamp),
      y: interpolate(frame, [0, 100], [10, -8], clamp),
      origin: '40% 38%',
    },
    signoff: {
      scale: interpolate(frame, [0, 110], [1.05, 1.18], clamp),
      x: interpolate(frame, [0, 110], [-250, -200], clamp),
      y: interpolate(frame, [0, 110], [4, -14], clamp),
      origin: '46% 36%',
    },
  }[move];
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: C.ink}}>
      <div
        style={{
          width: '122%',
          height: '112%',
          transform: `translate(${motion.x}px, ${motion.y}px) scale(${motion.scale})`,
          transformOrigin: motion.origin,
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

const AiDisclosure: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      top: 48,
      left: 56,
      zIndex: 90,
      color: '#e8eef3',
      fontFamily: SANS,
      fontSize: 22,
      letterSpacing: '.06em',
      padding: '10px 16px',
      background: 'rgba(7,9,13,.66)',
      border: '1px solid rgba(255,255,255,.14)',
      borderRadius: 6,
    }}
  >
    AI数字人｜非本人实时出镜
  </div>
);

const Broll: React.FC<{
  src: string;
  darken?: number;
  scaleTo?: number;
  position?: string;
  loopFrames?: number;
}> = ({src, darken = 0.18, scaleTo = 1.08, position = 'center', loopFrames}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const scale = interpolate(frame, [0, durationInFrames], [1.02, scaleTo], clamp);
  const video = (
    <OffthreadVideo
      src={staticFile(`assets/video/${src}`)}
      muted
      style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: position}}
    />
  );
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${scale})`}}>
        {loopFrames ? <Loop durationInFrames={loopFrames}>{video}</Loop> : video}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `linear-gradient(90deg, rgba(17,26,34,${darken + 0.28}) 0%, rgba(17,26,34,${darken}) 55%, rgba(17,26,34,${darken + 0.1}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const OfficialPlate: React.FC<{
  src: string;
  duration: number;
  zoomFrom?: number;
  zoomTo?: number;
  shiftY?: number;
}> = ({src, duration, zoomFrom = 1.04, zoomTo = 1.16, shiftY = -70}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, duration], [zoomFrom, zoomTo], clamp);
  const y = interpolate(frame, [0, duration], [0, shiftY], clamp);
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#f6f7f8'}}>
      <Img
        src={staticFile(`assets/images/${src}`)}
        style={{
          width: '118%',
          height: '118%',
          objectFit: 'cover',
          objectPosition: 'left top',
          transform: `translateY(${y}px) scale(${zoom})`,
          transformOrigin: 'left top',
        }}
      />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(13,20,27,.28) 0%, rgba(13,20,27,.08) 55%, rgba(13,20,27,.22) 100%)'}} />
    </AbsoluteFill>
  );
};

const HookScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, opacity: fade(frame, duration)}}>
      <AvatarPlate src="avatar-hook.mp4" move="connect" />
      <AiDisclosure />
      <div style={{position: 'absolute', left: 1148, top: 210, width: 700, zIndex: 8}}>
        <SideCard
          kicker="LOCAL GPU / OPEN MODEL"
          title={
            <>
              一张 <span style={{color: C.coral}}>5090</span>
              <br />
              能接近 Opus 4.6 吗？
            </>
          }
        />
      </div>
      <CaptionRibbon sceneIndex={0} avatarSafe hidden />
    </AbsoluteFill>
  );
};

const PossibilityScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const demote = interpolate(frame, [28, 62], [0, 1], {...clamp, easing: ease});
  const qualify = spring({frame: frame - 36, fps, config: {damping: 14, stiffness: 140}});
  return (
    <AbsoluteFill style={{background: C.paper, opacity: fade(frame, duration)}}>
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: interpolate(demote, [0, 1], [360, 120]),
          transform: `scale(${interpolate(demote, [0, 1], [1, 0.42])})`,
          transformOrigin: 'left top',
          fontFamily: SERIF,
          fontSize: 128,
          fontWeight: 900,
          color: C.ink,
          letterSpacing: -4,
        }}
      >
        还真有可能
      </div>
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 320,
          fontFamily: SERIF,
          fontSize: 86,
          fontWeight: 860,
          color: C.ink,
          opacity: qualify,
          transform: `translateY(${(1 - qualify) * 28}px)`,
        }}
      >
        至少在<span style={{color: C.coral}}>部分任务</span>上是这样
      </div>
      <CaptionRibbon sceneIndex={1} hidden />
    </AbsoluteFill>
  );
};

const ModelScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const chips = ['文字', '图片', '视频', '深度思考'];
  return (
    <AbsoluteFill style={{background: C.ink, opacity: fade(frame, duration)}}>
      <AbsoluteFill style={{opacity: interpolate(frame, [150, 175], [1, 0], clamp)}}>
        <Broll src="scene-model-intro-pexels.mp4" darken={0.16} position="center 40%" />
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: interpolate(frame, [150, 175], [0, 1], clamp)}}>
        <Broll src="scene-multimodal-pexels.mp4" darken={0.18} position="center" />
      </AbsoluteFill>
      <SourceChip text="概念实拍｜非官方产品界面" />
      <div style={{position: 'absolute', left: 90, top: 160, width: 980, color: '#fff'}}>
        <div style={{fontFamily: MONO, color: C.gold, fontSize: 22, letterSpacing: 2}}>QWEN3.8-27B · APACHE 2.0</div>
        <div style={{marginTop: 22}}>
          {['阿里开源了', 'Qwen3.8-27B'].map((word, i) => (
            <BlurWord key={word} text={word} delay={8 + i * 8} size={86} color="#fff" serif />
          ))}
        </div>
        <div style={{marginTop: 18, fontFamily: SANS, fontSize: 42, fontWeight: 700}}>
          <Soft>只有 270 亿参数</Soft>
        </div>
        <div style={{display: 'flex', gap: 14, marginTop: 36, flexWrap: 'wrap'}}>
          {chips.map((chip, i) => {
            const p = spring({frame: frame - (70 + i * 12), fps, config: {damping: 13, stiffness: 160}});
            return (
              <div
                key={chip}
                style={{
                  padding: '14px 22px',
                  borderRadius: 999,
                  background: i === 3 ? C.coral : 'rgba(255,255,255,.1)',
                  color: i === 3 ? C.ink : '#fff',
                  fontFamily: SANS,
                  fontSize: 32,
                  fontWeight: 760,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 24}px)`,
                }}
              >
                {chip}
              </div>
            );
          })}
        </div>
      </div>
      <CaptionRibbon sceneIndex={2} />
    </AbsoluteFill>
  );
};

const SpecsScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cards = [
    {k: '262,144', s: '原生上下文', n: '26 万 Token'},
    {k: '1,000,000', s: '可扩展上限', n: '最高 100 万'},
    {k: 'Apache 2.0', s: '开源协议', n: '个人 / 企业可二次开发'},
  ];
  return (
    <AbsoluteFill style={{background: C.paper, opacity: fade(frame, duration)}}>
      <div style={{position: 'absolute', right: -80, top: -40, width: 860, height: 420, opacity: 0.18, overflow: 'hidden'}}>
        <Img src={staticFile('assets/images/official-hf-context.png')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      <div style={{position: 'absolute', left: 90, top: 70, fontFamily: MONO, color: C.blue, fontSize: 22, letterSpacing: 2}}>
        CONTEXT / LICENSE
      </div>
      <div style={{position: 'absolute', left: 90, top: 120, fontFamily: SERIF, fontSize: 64, fontWeight: 860, color: C.ink}}>
        能装下多长，以及能不能拿去用
      </div>
      <div style={{position: 'absolute', left: 90, right: 90, top: 280, display: 'flex', gap: 28}}>
        {cards.map((card, i) => {
          const p = spring({frame: frame - (18 + i * 28), fps, config: {damping: 14, stiffness: 130}});
          return (
            <div
              key={card.k}
              style={{
                flex: 1,
                height: 420,
                borderRadius: 28,
                background: i === 2 ? C.ink : C.white,
                color: i === 2 ? '#fff' : C.ink,
                border: `2px solid ${C.ink}`,
                boxShadow: '8px 8px 0 #111A22',
                padding: 36,
                opacity: p,
                transform: `translateY(${(1 - p) * 40}px)`,
              }}
            >
              <div style={{fontFamily: MONO, fontSize: 22, color: i === 2 ? C.gold : C.blue}}>{card.s}</div>
              <div style={{fontFamily: MONO, fontSize: 52, fontWeight: 860, marginTop: 28, color: i === 2 ? C.coral : C.ink}}>
                {card.k}
              </div>
              <div style={{fontFamily: SANS, fontSize: 34, fontWeight: 720, marginTop: 36}}>{card.n}</div>
            </div>
          );
        })}
      </div>
      <CaptionRibbon sceneIndex={3} tone="light" />
    </AbsoluteFill>
  );
};

const HowStrongScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, duration], [1.04, 1.12], clamp);
  return (
    <AbsoluteFill style={{background: C.ink, opacity: fade(frame, duration)}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${zoom})`,
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
        }}
      >
        <div style={{textAlign: 'center'}}>
          <div style={{fontFamily: MONO, color: C.gold, fontSize: 24, letterSpacing: 3}}>HOW STRONG</div>
          <div style={{fontFamily: SERIF, fontSize: 118, fontWeight: 900, marginTop: 18}}>到底有多强</div>
        </div>
      </div>
      <CaptionRibbon sceneIndex={4} hidden />
    </AbsoluteFill>
  );
};

const ScoresScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const qwen = interpolate(frame, [172, 208], [0, 61.7], {...clamp, easing: Easing.out(Easing.cubic)});
  const opus = interpolate(frame, [186, 214], [0, 53.4], {...clamp, easing: Easing.out(Easing.cubic)});
  const toBars = interpolate(frame, [158, 180], [0, 1], {...clamp, easing: ease});
  const punch = interpolate(frame, [360, 390], [0, 1], {...clamp, easing: ease});
  return (
    <AbsoluteFill style={{background: '#0d141b', opacity: fade(frame, duration)}}>
      <OfficialPlate src="official-hf-swebench-table.png" duration={duration} zoomFrom={1.02} zoomTo={1.12} shiftY={-120} />
      <AbsoluteFill style={{background: `rgba(13,20,27,${0.18 + toBars * 0.72})`}} />
      <SourceChip text="一手来源｜Hugging Face Qwen3.8-27B 模型卡" />
      <div style={{position: 'absolute', left: 90, top: 72, color: '#fff', opacity: interpolate(frame, [8, 20], [0, 1], clamp)}}>
        <Soft>
          <div style={{fontFamily: MONO, color: C.gold, fontSize: 22, letterSpacing: 2}}>SWE-BENCH PRO · 官方宣传分</div>
          <div style={{fontFamily: SERIF, fontSize: 52, fontWeight: 860, marginTop: 10}}>先看数字，再看口径</div>
        </Soft>
      </div>
      <div style={{position: 'absolute', left: 120, right: 120, top: 300, opacity: toBars}}>
        {[
          {name: 'Qwen3.8-27B', value: qwen, target: 61.7, color: C.coral},
          {name: 'Claude Opus 4.6', value: opus, target: 53.4, color: C.blue},
        ].map((row) => (
          <div key={row.name} style={{marginBottom: 54}}>
            <div style={{display: 'flex', justifyContent: 'space-between', color: '#fff', fontFamily: SANS, fontSize: 34, fontWeight: 740}}>
              <span>{row.name}</span>
              <span style={{fontFamily: MONO, fontSize: 48, color: row.color}}>{row.value.toFixed(1)}</span>
            </div>
            <div style={{marginTop: 14, height: 28, borderRadius: 20, background: 'rgba(255,255,255,.08)', overflow: 'hidden'}}>
              <div style={{width: `${(row.value / 70) * 100}%`, height: '100%', background: row.color}} />
            </div>
          </div>
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 720,
          textAlign: 'center',
          fontFamily: SERIF,
          fontSize: 72,
          fontWeight: 900,
          color: C.gold,
          opacity: punch,
          transform: `scale(${0.86 + punch * 0.14})`,
        }}
      >
        单看数字，确实很猛
      </div>
      <CaptionRibbon sceneIndex={5} hidden={frame > 360} />
    </AbsoluteFill>
  );
};

const CaveatScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const avatarOut = interpolate(frame, [190, 210], [1, 0], clamp);
  const strike = interpolate(frame, [214, 248], [0, 1], {...clamp, easing: ease});
  return (
    <AbsoluteFill style={{background: C.ink, opacity: fade(frame, duration)}}>
      <div style={{opacity: avatarOut}}>
        <AvatarPlate src="avatar-caveat.mp4" move="pullback" />
        <AiDisclosure />
        <div style={{position: 'absolute', left: 1148, top: 220, width: 700, zIndex: 8}}>
          <SideCard
            kicker="HONEST CAVEAT"
            accent={C.gold}
            title={
              <>
                先别急着说
                <br />
                千问超过了 Claude
              </>
            }
          />
        </div>
      </div>
      {frame >= 200 ? (
        <AbsoluteFill style={{background: C.paper}}>
          <div style={{position: 'absolute', left: 140, top: 220, width: 1640}}>
            <div style={{position: 'relative', fontFamily: SERIF, fontSize: 92, fontWeight: 900, color: C.ink}}>
              千问超过了 Claude
              <div
                style={{
                  position: 'absolute',
                  left: -10,
                  top: '48%',
                  height: 14,
                  width: `${strike * 100}%`,
                  background: C.coral,
                  borderRadius: 8,
                }}
              />
            </div>
            <div style={{marginTop: 48, fontFamily: SANS, fontSize: 46, fontWeight: 720, color: C.ink, maxWidth: 1400}}>
              两边的测试环境和数据版本并不完全相同，61.7 和 53.4 不能直接画等号。
            </div>
          </div>
        </AbsoluteFill>
      ) : null}
      <CaptionRibbon sceneIndex={6} avatarSafe={frame < 200} tone={frame < 200 ? 'dark' : 'light'} />
    </AbsoluteFill>
  );
};

const SplitScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const left = ['知识推理', '长程任务', 'GPQA / HLE'];
  const right = ['编程', '办公自动化', '电脑操作', '多模态'];
  const flip = interpolate(frame, [140, 175], [0, 1], {...clamp, easing: ease});
  return (
    <AbsoluteFill style={{background: C.ink, opacity: fade(frame, duration)}}>
      <div style={{position: 'absolute', inset: 0, opacity: 0.34}}>
        <Broll src="scene-office-broll-pexels.mp4" darken={0.2} />
      </div>
      <div style={{position: 'absolute', left: 80, top: 70, color: '#fff'}}>
        <div style={{fontFamily: MONO, color: C.gold, fontSize: 22}}>BOUNDARY / APPROACH</div>
        <div style={{fontFamily: SERIF, fontSize: 52, fontWeight: 860, marginTop: 12}}>一边让，一边收</div>
      </div>
      <div style={{position: 'absolute', left: 80, top: 240, width: 820, height: 620, borderRadius: 28, background: 'rgba(7,11,15,.78)', padding: 40, boxSizing: 'border-box'}}>
        <div style={{fontFamily: MONO, color: C.blue, fontSize: 24}}>CLAUDE 依然更强</div>
        {left.map((item, i) => {
          const p = spring({frame: frame - (20 + i * 14), fps, config: {damping: 14, stiffness: 150}});
          return (
            <div key={item} style={{marginTop: 36, fontFamily: SANS, fontSize: 42, fontWeight: 760, color: '#fff', opacity: p, transform: `translateX(${(1 - p) * -24}px)`}}>
              {item}
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: 'absolute',
          right: 80,
          top: 240,
          width: 820,
          height: 620,
          borderRadius: 28,
          background: 'rgba(255,107,74,.92)',
          padding: 40,
          boxSizing: 'border-box',
          opacity: 0.35 + flip * 0.65,
        }}
      >
        <div style={{fontFamily: MONO, color: C.ink, fontSize: 24}}>QWEN 开始接近</div>
        {right.map((item, i) => {
          const p = spring({frame: frame - (150 + i * 12), fps, config: {damping: 14, stiffness: 150}});
          return (
            <div key={item} style={{marginTop: 28, fontFamily: SANS, fontSize: 42, fontWeight: 800, color: C.ink, opacity: p, transform: `translateX(${(1 - p) * 24}px)`}}>
              {item}
            </div>
          );
        })}
      </div>
      <CaptionRibbon sceneIndex={7} />
    </AbsoluteFill>
  );
};

const GpuScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [90, 170], [0, 1], {...clamp, easing: ease});
  const warn = interpolate(frame, [270, 310], [0, 1], {...clamp, easing: ease});
  return (
    <AbsoluteFill style={{background: C.ink, opacity: fade(frame, duration)}}>
      <Broll src="scene-gpu-pexels.mp4" darken={0.14} position="center 60%" loopFrames={209} />
      <SourceChip text="消费级显卡实拍｜非官方跑分" />
      <div style={{position: 'absolute', left: 90, top: 140, width: 980, color: '#fff'}}>
        <div style={{fontFamily: MONO, color: C.gold, fontSize: 22}}>RTX 5090 · 32GB GDDR7</div>
        <div style={{fontFamily: SERIF, fontSize: 68, fontWeight: 880, marginTop: 16, lineHeight: 1.12}}>
          4-bit 之后，
          <br />
          才具备本地运行条件
        </div>
        <div style={{marginTop: 40, width: 760}}>
          <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 22}}>
            <span>BF16 ≈ 54GB</span>
            <span>4-bit ≈ 14GB</span>
          </div>
          <div style={{marginTop: 14, height: 22, borderRadius: 20, background: 'rgba(255,255,255,.12)', overflow: 'hidden'}}>
            <div style={{width: `${18 + fill * 30}%`, height: '100%', background: C.coral}} />
          </div>
          <div style={{marginTop: 16, fontFamily: SANS, fontSize: 28, color: C.gold}}>32GB 显存门槛</div>
        </div>
        <div style={{marginTop: 36, fontFamily: SANS, fontSize: 36, fontWeight: 740, opacity: warn}}>
          <Soft>原始高精度装不下，别理解成满血</Soft>
        </div>
      </div>
      <CaptionRibbon sceneIndex={8} />
    </AbsoluteFill>
  );
};

const NotFullScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.paper, opacity: fade(frame, duration)}}>
      <div style={{position: 'absolute', left: 120, top: 280, width: 1680}}>
        <div style={{fontFamily: MONO, color: C.blue, fontSize: 24}}>NOT A SHRINK-WRAPPED OPUS</div>
        <div style={{fontFamily: SERIF, fontSize: 92, fontWeight: 900, color: C.ink, marginTop: 20, lineHeight: 1.12}}>
          这并不是把 Claude Opus 4.6
          <br />
          塞进了一张 <span style={{color: C.coral}}>5090</span>
        </div>
      </div>
      <CaptionRibbon sceneIndex={9} hidden />
    </AbsoluteFill>
  );
};

const HomeScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.ink, opacity: fade(frame, duration)}}>
      <Broll src="scene-home-pexels.mp4" darken={0.2} loopFrames={210} />
      <div style={{position: 'absolute', left: 90, top: 180, width: 1100, color: '#fff', opacity: interpolate(frame, [220, 240], [1, 0], clamp)}}>
        <div style={{fontFamily: MONO, color: C.gold, fontSize: 22}}>CLOUD API → LOCAL DESK</div>
        <div style={{fontFamily: SERIF, fontSize: 70, fontWeight: 880, marginTop: 18, lineHeight: 1.14}}>
          一部分旗舰能力，
          <br />
          现在可以搬回自己的电脑
        </div>
      </div>
      <Sequence from={245}>
        <AvatarPlate src="avatar-judgment.mp4" move="judgment" />
        <AiDisclosure />
        <div style={{position: 'absolute', left: 1148, top: 220, width: 700, zIndex: 8}}>
          <SideCard
            kicker="THE REAL SHIFT"
            title={
              <>
                比多出来的那几分，
                <br />
                更值得关注
              </>
            }
          />
        </div>
      </Sequence>
      <CaptionRibbon sceneIndex={10} avatarSafe={frame >= 245} />
    </AbsoluteFill>
  );
};

const SignoffScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const face = interpolate(frame, [48, 64, 88, 108], [0, 1, 1, 0], clamp);
  const push = interpolate(frame, [70, 126], [1, 8], {...clamp, easing: Easing.in(Easing.cubic)});
  return (
    <AbsoluteFill style={{background: C.ink, opacity: fade(frame, duration)}}>
      <AvatarPlate src="avatar-signoff.mp4" move="signoff" />
      <AiDisclosure />
      <div style={{position: 'absolute', left: 1148, top: 220, width: 700, zIndex: 8, opacity: interpolate(frame, [70, 86], [1, 0], clamp)}}>
        <SideCard kicker="@野菜人" title="我是野菜人" note="下期视频见。拜了个拜。" />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 810,
          bottom: 90,
          width: 300,
          height: 300,
          borderRadius: 999,
          overflow: 'hidden',
          opacity: face,
          transform: `scale(${push})`,
          boxShadow: '0 18px 50px rgba(0,0,0,.35)',
        }}
      >
        <Img src={staticFile('assets/images/outro-avatar.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      <CaptionRibbon sceneIndex={11} hidden />
    </AbsoluteFill>
  );
};

const SCENES = [
  HookScene,
  PossibilityScene,
  ModelScene,
  SpecsScene,
  HowStrongScene,
  ScoresScene,
  CaveatScene,
  SplitScene,
  GpuScene,
  NotFullScene,
  HomeScene,
  SignoffScene,
];

export const MainChapter: React.FC<{sceneIndex: number; durationInFrames: number}> = ({sceneIndex, durationInFrames}) => {
  const Scene = SCENES[sceneIndex];
  return <Scene duration={durationInFrames} />;
};
