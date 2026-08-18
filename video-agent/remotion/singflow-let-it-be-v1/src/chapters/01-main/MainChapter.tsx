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
import {captions} from './narrations';
import {SCENES, TOTAL_FRAMES} from './timing';

const C = {
  shell: '#E9EDF2',
  surface: '#FBFCFE',
  surface2: '#FFFFFF',
  ink: '#101318',
  ink2: '#34404F',
  muted: '#758195',
  rule: '#D8DEE8',
  accent: '#1769FF',
  mint: '#84B4B5',
  mintDeep: '#507C83',
  warm: '#B87858',
};

const FONT = 'Inter, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif';
const MONO = 'SFMono-Regular, Menlo, Monaco, monospace';

const HOOK_ENHANCEMENT_END = 180;

const HOOK_SFX = [
  // Premise reveal: the first editorial phrase starts resolving from blur.
  {from: 4, src: 'assets/audio/sfx/transition-soft.mp3', volume: 0.1, durationInFrames: 38},
  // Problem turn: the first pronunciation diagnosis replaces the premise.
  {from: 35, src: 'assets/audio/sfx/swoosh-quick.mp3', volume: 0.08, durationInFrames: 28},
  // Product lockup: SINGFLOW begins its final settle.
  {from: 123, src: 'assets/audio/sfx/click-camera.mp3', volume: 0.07, durationInFrames: 12},
] as const;

const appear = (frame: number, start = 0, duration = 18) =>
  interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

const rise = (frame: number, start = 0, distance = 42) =>
  interpolate(frame, [start, start + 22], [distance, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

const sceneOpacity = (frame: number, duration: number) =>
  Math.min(
    interpolate(frame, [0, 10], [0, 1], {extrapolateRight: 'clamp'}),
    interpolate(frame, [duration - 10, duration], [1, 0], {extrapolateLeft: 'clamp'}),
  );

const StudioBackground: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: C.shell,
      backgroundImage:
        'linear-gradient(rgba(32,45,63,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(32,45,63,.04) 1px, transparent 1px)',
      backgroundSize: '56px 56px',
    }}
  >
    <AbsoluteFill style={{background: 'radial-gradient(circle at 70% 35%, rgba(132,180,181,.20), transparent 42%)'}} />
  </AbsoluteFill>
);

const TopChrome: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < SCENES.hook.duration || frame >= SCENES.signoff.from) return null;
  return (
    <>
      <div style={{position: 'absolute', left: 54, top: 34, zIndex: 90, fontFamily: MONO, fontSize: 19, letterSpacing: 2.2, color: C.ink2, fontWeight: 800}}>
        SINGFLOW · LET IT BE PRACTICE
      </div>
      <div style={{position: 'absolute', right: 54, top: 35, zIndex: 90, fontFamily: FONT, fontSize: 18, color: C.muted}}>
        产品演示｜真实跟唱
      </div>
      <div style={{position: 'absolute', top: 0, left: 0, width: `${(frame / (TOTAL_FRAMES - 1)) * 100}%`, height: 5, zIndex: 99, background: `linear-gradient(90deg, ${C.mintDeep}, ${C.accent})`}} />
    </>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < HOOK_ENHANCEMENT_END) return null;
  const cue = captions.find((item) => frame >= item.from && frame < item.to);
  if (!cue) return null;
  const local = frame - cue.from;
  const placeLow = frame < 195 || frame >= SCENES.signoff.from;
  const fadeOut = interpolate(frame, [cue.to - 6, cue.to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: placeLow ? undefined : 72, bottom: placeLow ? 64 : undefined, left: 220, right: 220, zIndex: 88, display: 'flex', justifyContent: 'center', opacity: Math.min(appear(local, 0, 6), fadeOut)}}>
      <div
        style={{
          maxWidth: 1300,
          padding: '13px 26px 15px',
          borderRadius: 15,
          background: 'rgba(255,255,255,.91)',
          border: `1px solid ${C.rule}`,
          boxShadow: '0 12px 36px rgba(32,45,63,.15)',
          color: C.ink,
          fontFamily: FONT,
          fontSize: 38,
          lineHeight: 1.25,
          fontWeight: 760,
          textAlign: 'center',
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};

const revealProgress = (frame: number, start: number, duration = 20) =>
  interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

const phaseOpacity = (frame: number, fadeInStart: number, fadeInEnd: number, fadeOutStart: number, fadeOutEnd: number) =>
  Math.min(
    interpolate(frame, [fadeInStart, fadeInEnd], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
    interpolate(frame, [fadeOutStart, fadeOutEnd], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
  );

const BlurPhrase: React.FC<{
  frame: number;
  segments: string[];
  start: number;
  gap?: number;
  dy?: number;
  style?: React.CSSProperties;
}> = ({frame, segments, start, gap = 4, dy = 40, style}) => (
  <div style={{display: 'flex', gap: '0.18em', flexWrap: 'wrap', ...style}}>
    {segments.map((segment, index) => {
      const progress = revealProgress(frame, start + index * gap);
      return (
        <span
          key={`${segment}-${index}`}
          style={{
            display: 'inline-block',
            opacity: progress,
            transform: `translateY(${(1 - progress) * dy}px)`,
            filter: `blur(${(1 - progress) * 10}px)`,
          }}
        >
          {segment}
        </span>
      );
    })}
  </div>
);

const LocalTextMatte: React.FC<{children: React.ReactNode; emphasis?: boolean}> = ({children, emphasis = false}) => (
  <div
    style={{
      display: 'inline-flex',
      alignSelf: 'flex-start',
      padding: emphasis ? '10px 20px 14px' : '8px 16px 11px',
      borderRadius: 18,
      background: emphasis ? 'rgba(50,72,90,.82)' : 'rgba(50,72,90,.74)',
      boxShadow: '0 12px 30px rgba(56,79,98,.38)',
      color: '#FFFAF2',
    }}
  >
    {children}
  </div>
);

const VoicePulse: React.FC<{frame: number}> = ({frame}) => {
  const bars = [0.42, 0.72, 0.95, 0.58, 0.82, 0.48, 0.68, 0.9, 0.55, 0.76, 0.45, 0.64];
  return (
    <div style={{height: 62, display: 'flex', alignItems: 'center', gap: 9}}>
      {bars.map((base, index) => {
        const pulse = 0.78 + 0.22 * Math.sin((frame - 34) * 0.17 + index * 0.82);
        return (
          <div
            key={index}
            style={{
              width: 6,
              height: 48 * base,
              borderRadius: 999,
              background: index % 3 === 1 ? C.warm : '#FFFAF2',
              opacity: 0.82,
              transform: `scaleY(${pulse})`,
            }}
          />
        );
      })}
    </div>
  );
};

const HookSemanticOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame >= HOOK_ENHANCEMENT_END) return null;

  const phase1 = phaseOpacity(frame, 0, 7, 28, 43);
  const phase2 = phaseOpacity(frame, 29, 42, 105, 121);
  const phase3 = phaseOpacity(frame, 112, 126, 169, HOOK_ENHANCEMENT_END);
  const problemOne = revealProgress(frame, 44, 18);
  const problemTwo = revealProgress(frame, 71, 18);
  const underline = interpolate(frame, [132, 157], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{zIndex: 70, pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 58,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          fontFamily: MONO,
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: 2.4,
          color: C.ink2,
          opacity: appear(frame, 2, 12),
        }}
      >
        <span style={{width: 10, height: 10, borderRadius: 999, background: C.mintDeep, boxShadow: '0 0 0 6px rgba(80,124,131,.14)'}} />
        SINGFLOW · VOICE PRACTICE
      </div>

      <div style={{position: 'absolute', left: 92, top: 204, display: 'flex', flexDirection: 'column', gap: 10, opacity: phase1}}>
        <LocalTextMatte>
          <BlurPhrase
            frame={frame}
            segments={['英文', '歌词']}
            start={5}
            style={{fontFamily: FONT, fontSize: 72, lineHeight: 1, fontWeight: 760, letterSpacing: -3}}
          />
        </LocalTextMatte>
        <LocalTextMatte emphasis>
          <BlurPhrase
            frame={frame}
            segments={['都认识']}
            start={12}
            style={{fontFamily: FONT, fontSize: 116, lineHeight: 1, fontWeight: 940, letterSpacing: -6}}
          />
        </LocalTextMatte>
      </div>

      <div style={{position: 'absolute', left: 92, top: 170, width: 590, opacity: phase2}}>
        <LocalTextMatte>
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div style={{fontFamily: FONT, fontSize: 34, fontWeight: 820}}>但一唱起来……</div>
            <VoicePulse frame={frame} />
          </div>
        </LocalTextMatte>
        <div style={{marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14}}>
          {[
            {label: '发音不准', progress: problemOne},
            {label: '连读生硬', progress: problemTwo},
          ].map((item, index) => (
            <div
              key={item.label}
              style={{
                display: 'flex',
                width: 430,
                alignItems: 'center',
                gap: 18,
                padding: '13px 20px 16px',
                borderRadius: 18,
                background: index === 0 ? 'rgba(184,120,88,.90)' : 'rgba(50,72,90,.84)',
                border: '1px solid rgba(255,250,242,.3)',
                boxShadow: '0 16px 42px rgba(40,55,70,.25)',
                color: '#FFFAF2',
                opacity: item.progress,
                transform: `translateX(${(1 - item.progress) * -46}px) scale(${0.97 + item.progress * 0.03})`,
                filter: `blur(${(1 - item.progress) * 8}px)`,
              }}
            >
              <span style={{fontFamily: MONO, fontSize: 21, opacity: 0.74}}>0{index + 1}</span>
              <span style={{fontFamily: FONT, fontSize: 62, lineHeight: 1, fontWeight: 920, letterSpacing: -3}}>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{position: 'absolute', left: 92, top: 190, width: 650, opacity: phase3}}>
        <LocalTextMatte>
          <BlurPhrase
            frame={frame}
            segments={['我开发的', '产品']}
            start={116}
            gap={4}
            dy={26}
            style={{fontFamily: FONT, fontSize: 38, lineHeight: 1.15, fontWeight: 760}}
          />
        </LocalTextMatte>
        <div style={{marginTop: 12, display: 'inline-flex', flexDirection: 'column'}}>
          <LocalTextMatte emphasis>
            <BlurPhrase
              frame={frame}
              segments={['SINGFLOW']}
              start={122}
              gap={4}
              style={{fontFamily: FONT, fontSize: 102, lineHeight: 1, fontWeight: 950, letterSpacing: -6}}
            />
          </LocalTextMatte>
          <div
            style={{
              height: 8,
              margin: '11px 18px 0',
              borderRadius: 999,
              background: `linear-gradient(90deg, ${C.mintDeep}, ${C.accent})`,
              transformOrigin: 'left center',
              transform: `scaleX(${underline})`,
            }}
          />
        </div>
        <div style={{marginTop: 15, fontFamily: FONT, fontSize: 36, fontWeight: 760, color: C.ink2, letterSpacing: 0.2}}>
          英文歌跟唱练习工具
        </div>
      </div>

      <div style={{position: 'absolute', right: 38, top: 34, padding: '8px 13px', borderRadius: 999, background: 'rgba(16,19,24,.62)', color: '#fff', fontFamily: FONT, fontSize: 17, fontWeight: 760}}>
        AI 数字人
      </div>
    </AbsoluteFill>
  );
};

const ScreenStage: React.FC<{
  video: string;
  hold?: string;
  videoFrames: number;
  muted?: boolean;
  volume?: number;
  inset?: boolean;
  label?: string;
}> = ({video, hold, videoFrames, muted = true, volume = 1, inset = true, label}) => {
  const frame = useCurrentFrame();
  const stageStyle: React.CSSProperties = inset
    ? {position: 'absolute', left: 70, right: 70, top: 122, bottom: 58, borderRadius: 28}
    : {position: 'absolute', inset: 0};
  return (
    <div style={{...stageStyle, overflow: 'hidden', background: C.surface2, border: inset ? '1px solid rgba(16,19,24,.08)' : undefined, boxShadow: inset ? '0 40px 120px rgba(53,72,96,.22)' : undefined}}>
      {hold ? <Img src={staticFile(hold)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.035)'}} /> : null}
      <Sequence durationInFrames={videoFrames}>
        <OffthreadVideo muted={muted} volume={volume} src={staticFile(video)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.035 + frame * 0.000018})`}} />
      </Sequence>
      {label ? (
        <div style={{position: 'absolute', left: 24, bottom: 22, padding: '9px 15px', borderRadius: 999, background: 'rgba(16,19,24,.78)', color: '#fff', fontFamily: FONT, fontSize: 19, fontWeight: 760}}>{label}</div>
      ) : null}
    </div>
  );
};

const TalkingHeadWindow: React.FC<{src: string; label?: string}> = ({src, label}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute',
        zIndex: 62,
        right: 42,
        bottom: 230,
        width: 300,
        height: 210,
        overflow: 'hidden',
        borderRadius: 18,
        background: '#dfe8ea',
        border: '4px solid rgba(255,255,255,.96)',
        boxShadow: '0 18px 48px rgba(30,48,62,.26)',
        opacity: appear(frame, 5, 16),
        transform: `translateY(${rise(frame, 5, 24)}px)`,
      }}
    >
      <OffthreadVideo muted src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 54%', transform: 'scale(1.22) translateY(-2%)'}} />
      {label ? <div style={{position: 'absolute', left: 10, bottom: 9, padding: '5px 9px', borderRadius: 999, background: 'rgba(16,19,24,.76)', color: '#fff', fontFamily: FONT, fontSize: 14, fontWeight: 760}}>{label}</div> : null}
    </div>
  );
};

const FeaturePill: React.FC<{children: React.ReactNode; tone?: 'mint' | 'blue' | 'warm'}> = ({children, tone = 'mint'}) => {
  const color = tone === 'blue' ? C.accent : tone === 'warm' ? C.warm : C.mintDeep;
  return (
    <div style={{display: 'inline-flex', padding: '9px 16px', borderRadius: 999, background: `${color}16`, border: `1px solid ${color}55`, color, fontFamily: FONT, fontSize: 20, fontWeight: 820}}>{children}</div>
  );
};

const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const switchAt = HOOK_ENHANCEMENT_END;
  const crossfade = interpolate(frame, [switchAt - 2, switchAt], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const baseAvatarScale = interpolate(frame, [0, switchAt], [1.005, 1.035], {extrapolateRight: 'clamp'});
  const enhancementScale = interpolate(frame, [0, 70, 140, HOOK_ENHANCEMENT_END], [0, 0.008, 0.012, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const makeSpaceX = interpolate(frame, [0, 36, 150, HOOK_ENHANCEMENT_END], [0, 34, 52, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const avatarScale = baseAvatarScale + enhancementScale;
  const fadeOut = interpolate(frame, [SCENES.hook.duration - 10, SCENES.hook.duration], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{opacity: fadeOut, background: '#fff', overflow: 'hidden'}}>
      <Sequence durationInFrames={HOOK_ENHANCEMENT_END}>
        <OffthreadVideo muted src={staticFile('assets/video/avatar-hook-v9-original-voice.mp4')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: `translateX(${makeSpaceX}px) scale(${avatarScale})`, opacity: 1 - crossfade}} />
      </Sequence>
      <Sequence from={switchAt - 2} durationInFrames={SCENES.hook.duration - switchAt + 2}>
        <OffthreadVideo muted src={staticFile('assets/video/screen-intro.mp4')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.035)', opacity: crossfade}} />
      </Sequence>
      <HookSemanticOverlay />
      {frame >= HOOK_ENHANCEMENT_END && frame < switchAt ? <div style={{position: 'absolute', right: 38, top: 34, padding: '8px 13px', borderRadius: 999, background: 'rgba(16,19,24,.62)', color: '#fff', fontFamily: FONT, fontSize: 17, fontWeight: 760}}>AI 数字人</div> : null}
      <Audio src={staticFile('assets/audio/talking-head-01-original-trim-v7.wav')} volume={1} />
      {HOOK_SFX.map((sfx) => (
        <Sequence key={`${sfx.from}-${sfx.src}`} from={sfx.from} durationInFrames={sfx.durationInFrames}>
          <Audio src={staticFile(sfx.src)} volume={sfx.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const PainScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{opacity: sceneOpacity(frame, SCENES.pain.duration)}}>
      <ScreenStage video="assets/video/screen-intro.mp4" hold="assets/video/screen-intro-hold.jpg" videoFrames={360} inset={false} />
      <TalkingHeadWindow src="assets/video/talking-head-02-v1.mp4" />
      <Audio src={staticFile('assets/video/talking-head-02-v1.mp4')} />
    </AbsoluteFill>
  );
};

const InputScene: React.FC = () => {
  const frame = useCurrentFrame();
  const label =
    frame < 60
      ? '本机曲库'
      : frame < 150
        ? '上传 MP3 · 贴歌词'
        : frame < 270
          ? '拆成能点的词组'
          : '循环 · 拆分 · 降速';
  return (
    <AbsoluteFill style={{opacity: sceneOpacity(frame, SCENES.input.duration)}}>
      <ScreenStage
        video="assets/video/screen-input-flow.mp4"
        hold="assets/video/screen-input-flow-hold.jpg"
        videoFrames={406}
        inset={false}
      />
      <Audio src={staticFile('assets/audio/input-onboard-v2.wav')} />
      <div style={{position: 'absolute', left: 95, top: 150, zIndex: 70}}>
        <FeaturePill tone={frame < 150 ? 'mint' : 'blue'}>{label}</FeaturePill>
      </div>
    </AbsoluteFill>
  );
};

const PhraseDemo: React.FC<{video: string; hold: string; videoFrames: number; responseAudio: string; responseFrames: number; label: string}> = ({video, hold, videoFrames, responseAudio, responseFrames, label}) => {
  const frame = useCurrentFrame();
  const responding = frame >= videoFrames;
  return (
    <AbsoluteFill>
      <StudioBackground />
      <ScreenStage video={video} hold={hold} videoFrames={videoFrames} muted />
      <Audio src={staticFile(video)} volume={0.9} />
      <Sequence from={videoFrames} durationInFrames={responseFrames}>
        <Audio src={staticFile(responseAudio)} volume={0.95} />
      </Sequence>
      <div style={{position: 'absolute', left: 95, top: 150, zIndex: 70, display: 'flex', gap: 12, alignItems: 'center'}}>
        <FeaturePill tone={responding ? 'blue' : 'mint'}>{responding ? '我跟唱' : '原唱'}</FeaturePill>
        <div style={{fontFamily: FONT, color: C.ink, fontSize: 46, fontWeight: 900}}>{label}</div>
      </div>
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const explain = 293;
  const phrase1 = 210;
  const phrase2 = 219;
  const phrase3 = 201;
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={explain}>
        <ScreenStage video="assets/video/screen-loop-explain.mp4" hold="assets/video/screen-loop-explain-hold.jpg" videoFrames={explain} inset={false} />
        <TalkingHeadWindow src="assets/video/talking-head-03-v1.mp4" />
        <Audio src={staticFile('assets/video/talking-head-03-v1.mp4')} />
      </Sequence>
      <Sequence from={explain} durationInFrames={phrase1}><PhraseDemo video="assets/video/screen-phrase-01.mp4" hold="assets/video/screen-phrase-01-hold.jpg" videoFrames={102} responseAudio="assets/audio/follow-02.m4a" responseFrames={108} label="When I find" /></Sequence>
      <Sequence from={explain + phrase1} durationInFrames={phrase2}><PhraseDemo video="assets/video/screen-phrase-02.mp4" hold="assets/video/screen-phrase-02-hold.jpg" videoFrames={102} responseAudio="assets/audio/follow-01.m4a" responseFrames={117} label="myself in times" /></Sequence>
      <Sequence from={explain + phrase1 + phrase2} durationInFrames={phrase3}><PhraseDemo video="assets/video/screen-phrase-03.mp4" hold="assets/video/screen-phrase-03-hold.jpg" videoFrames={84} responseAudio="assets/audio/follow-03.m4a" responseFrames={117} label="of trouble" /></Sequence>
    </AbsoluteFill>
  );
};

const AdjustScene: React.FC = () => {
  const narrationFrames = 807;
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{opacity: sceneOpacity(frame, SCENES.adjust.duration)}}>
      <Sequence durationInFrames={narrationFrames}>
        <Sequence durationInFrames={330}><ScreenStage video="assets/video/screen-adjust-a.mp4" hold="assets/video/screen-adjust-a-hold.jpg" videoFrames={330} label="调整词组" inset={false} /></Sequence>
        <Sequence from={330} durationInFrames={narrationFrames - 330}><ScreenStage video="assets/video/screen-adjust-b.mp4" hold="assets/video/screen-adjust-b-hold.jpg" videoFrames={146} label="分别试听" inset={false} /></Sequence>
        <Audio src={staticFile('assets/audio/split-mvp-v3-web-a.mp3')} />
      </Sequence>
      <Sequence from={narrationFrames} durationInFrames={363}>
        <StudioBackground />
        <ScreenStage video="assets/video/screen-combined.mp4" hold="assets/video/screen-combined-hold.jpg" videoFrames={186} muted />
        <Audio src={staticFile('assets/video/screen-combined.mp4')} volume={0.9} />
        <Sequence from={186} durationInFrames={177}><Audio src={staticFile('assets/audio/follow-04.m4a')} volume={0.95} /></Sequence>
        <div style={{position: 'absolute', left: 95, top: 150, zIndex: 70, display: 'flex', gap: 14, alignItems: 'center'}}><FeaturePill tone={frame - narrationFrames >= 186 ? 'blue' : 'mint'}>{frame - narrationFrames >= 186 ? '我跟唱' : '组合后原唱'}</FeaturePill><div style={{fontFamily: FONT, color: C.ink, fontSize: 43, fontWeight: 900}}>完整第一句</div></div>
      </Sequence>
    </AbsoluteFill>
  );
};

const SpeedScene: React.FC = () => {
  const narrationFrames = 338;
  const gapFrames = 8;
  const slowOriginalFrames = 207;
  const slowResponseFrames = 204;
  const slowFrames = slowOriginalFrames + gapFrames + slowResponseFrames;
  const normalOriginalFrames = 138;
  const normalResponseFrames = 165;
  const normalFrames = normalOriginalFrames + gapFrames + normalResponseFrames;
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{opacity: sceneOpacity(frame, SCENES.speed.duration)}}>
      <Sequence durationInFrames={narrationFrames}>
        <Sequence durationInFrames={210}><ScreenStage video="assets/video/screen-speed-menu.mp4" hold="assets/video/screen-speed-menu-hold.jpg" videoFrames={210} label="调整速度" inset={false} /></Sequence>
        <Sequence from={210} durationInFrames={128}><ScreenStage video="assets/video/screen-normal-menu.mp4" hold="assets/video/screen-normal-menu-hold.jpg" videoFrames={128} label="回到完整一句" inset={false} /></Sequence>
        <TalkingHeadWindow src="assets/video/talking-head-05-v1.mp4" />
        <Audio src={staticFile('assets/video/talking-head-05-v1.mp4')} />
      </Sequence>
      <Sequence from={narrationFrames} durationInFrames={slowFrames}>
        <StudioBackground />
        <ScreenStage video="assets/video/screen-slow.mp4" hold="assets/video/screen-slow-hold.jpg" videoFrames={slowOriginalFrames} muted inset={false} />
        <Audio src={staticFile('assets/video/screen-slow.mp4')} volume={0.9} />
        <Sequence from={slowOriginalFrames + gapFrames} durationInFrames={slowResponseFrames}><Audio src={staticFile('assets/audio/follow-05.m4a')} volume={1} /></Sequence>
        <div style={{position: 'absolute', left: 95, top: 150, zIndex: 70}}><FeaturePill tone={frame - narrationFrames >= slowOriginalFrames + gapFrames ? 'blue' : 'mint'}>{frame - narrationFrames >= slowOriginalFrames + gapFrames ? '我跟唱 · 75%' : '原唱 · 75%'}</FeaturePill></div>
      </Sequence>
      <Sequence from={narrationFrames + slowFrames} durationInFrames={normalFrames}>
        <StudioBackground />
        <ScreenStage video="assets/video/screen-normal.mp4" hold="assets/video/screen-normal-hold.jpg" videoFrames={normalOriginalFrames} muted inset={false} />
        <Audio src={staticFile('assets/video/screen-normal.mp4')} volume={0.9} />
        <Sequence from={normalOriginalFrames + gapFrames} durationInFrames={normalResponseFrames}><Audio src={staticFile('assets/audio/follow-06.m4a')} volume={1} /></Sequence>
        <div style={{position: 'absolute', left: 95, top: 150, zIndex: 70}}><FeaturePill tone={frame - narrationFrames - slowFrames >= normalOriginalFrames + gapFrames ? 'blue' : 'mint'}>{frame - narrationFrames - slowFrames >= normalOriginalFrames + gapFrames ? '我跟唱 · 100%' : '原唱 · 100%'}</FeaturePill></div>
      </Sequence>
    </AbsoluteFill>
  );
};

const MultiScene: React.FC = () => {
  const narrationFrames = 272;
  const originalFrames = 366;
  const gapFrames = 8;
  const responseFrames = 361;
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{opacity: sceneOpacity(frame, SCENES.multi.duration)}}>
      <Sequence durationInFrames={narrationFrames}>
        <ScreenStage video="assets/video/screen-multi-select.mp4" hold="assets/video/screen-multi-select-hold.jpg" videoFrames={272} label="选择两到三句" inset={false} />
        <TalkingHeadWindow src="assets/video/talking-head-06-v1.mp4" />
        <Audio src={staticFile('assets/video/talking-head-06-v1.mp4')} />
      </Sequence>
      <Sequence from={narrationFrames} durationInFrames={originalFrames + gapFrames + responseFrames}>
        <StudioBackground />
        <ScreenStage video="assets/video/screen-multi-play.mp4" hold="assets/video/screen-multi-play-hold.jpg" videoFrames={originalFrames} muted inset={false} />
        <Audio src={staticFile('assets/video/screen-multi-play.mp4')} volume={0.9} />
        <Sequence from={originalFrames + gapFrames} durationInFrames={responseFrames}><Audio src={staticFile('assets/audio/follow-07.m4a')} volume={1} /></Sequence>
        <div style={{position: 'absolute', left: 95, top: 150, zIndex: 70}}><FeaturePill tone={frame - narrationFrames >= originalFrames + gapFrames ? 'blue' : 'mint'}>{frame - narrationFrames >= originalFrames + gapFrames ? '我连续跟唱' : '原唱连续播放'}</FeaturePill></div>
      </Sequence>
    </AbsoluteFill>
  );
};

const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{opacity: sceneOpacity(frame, SCENES.outro.duration)}}>
      <ScreenStage video="assets/video/screen-intro.mp4" hold="assets/video/screen-intro-hold.jpg" videoFrames={360} inset={false} />
      <TalkingHeadWindow src="assets/video/talking-head-07-v1.mp4" />
      <Audio src={staticFile('assets/video/talking-head-07-v1.mp4')} />
    </AbsoluteFill>
  );
};

const SignoffScene: React.FC = () => (
  <AbsoluteFill style={{background: '#fff'}}>
    <OffthreadVideo muted src={staticFile('assets/video/avatar-outro-v6.mp4')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    <div style={{position: 'absolute', right: 38, top: 34, padding: '8px 13px', borderRadius: 999, background: 'rgba(16,19,24,.62)', color: '#fff', fontFamily: FONT, fontSize: 17, fontWeight: 760}}>AI 数字人</div>
    <Audio src={staticFile('assets/audio/outro-final-v6.wav')} volume={1} />
  </AbsoluteFill>
);

export const SingflowVideo: React.FC = () => (
  <AbsoluteFill style={{fontFamily: FONT, background: C.shell, overflow: 'hidden'}}>
    <Sequence from={SCENES.hook.from} durationInFrames={SCENES.hook.duration}><HookScene /></Sequence>
    <Sequence from={SCENES.pain.from} durationInFrames={SCENES.pain.duration}><PainScene /></Sequence>
    <Sequence from={SCENES.input.from} durationInFrames={SCENES.input.duration}><InputScene /></Sequence>
    <Sequence from={SCENES.loop.from} durationInFrames={SCENES.loop.duration}><LoopScene /></Sequence>
    <Sequence from={SCENES.adjust.from} durationInFrames={SCENES.adjust.duration}><AdjustScene /></Sequence>
    <Sequence from={SCENES.speed.from} durationInFrames={SCENES.speed.duration}><SpeedScene /></Sequence>
    <Sequence from={SCENES.multi.from} durationInFrames={SCENES.multi.duration}><MultiScene /></Sequence>
    <Sequence from={SCENES.outro.from} durationInFrames={SCENES.outro.duration}><OutroScene /></Sequence>
    <Sequence from={SCENES.signoff.from} durationInFrames={SCENES.signoff.duration}><SignoffScene /></Sequence>
    <TopChrome />
    <Captions />
  </AbsoluteFill>
);
