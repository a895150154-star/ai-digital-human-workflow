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
  useVideoConfig,
} from 'remotion';
import {narrations} from './narrations';
import {
  avatarTimings,
  captions,
  FPS,
  sceneTimings,
  secondsToFrames,
  segmentTimings,
} from './timing';

if (narrations.length !== segmentTimings.length) {
  throw new Error(`Narration/timing mismatch: ${narrations.length} vs ${segmentTimings.length}`);
}

const C = {
  shell: '#07090d',
  surface: '#11151c',
  surface2: '#171d27',
  text: '#eef3f8',
  text2: '#cbd6e2',
  mute: '#7d8a99',
  rule: '#2b3545',
  amber: '#ffb454',
  coral: '#ff6b4a',
  cyan: '#74bfd2',
  green: '#73d6a2',
  red: '#ff6767',
};

const sans = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif';
const serif = '"Songti SC", "STSong", serif';
const mono = '"SFMono-Regular", "SF Mono", "JetBrains Mono", monospace';

const sceneFrames = Object.fromEntries(
  sceneTimings.map((scene) => [scene.id, {start: secondsToFrames(scene.start), end: secondsToFrames(scene.end)}]),
) as Record<string, {start: number; end: number}>;

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

const Grid: React.FC<{opacity?: number}> = ({opacity = 0.55}) => (
  <AbsoluteFill
    style={{
      opacity,
      backgroundImage:
        'linear-gradient(rgba(116,191,210,.055) 1px, transparent 1px), linear-gradient(90deg, rgba(116,191,210,.045) 1px, transparent 1px)',
      backgroundSize: '48px 48px',
      maskImage: 'radial-gradient(circle at 50% 45%, black 0%, transparent 90%)',
    }}
  />
);

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        'radial-gradient(circle at 50% 40%, transparent 22%, rgba(0,0,0,.2) 62%, rgba(0,0,0,.72) 100%)',
      pointerEvents: 'none',
    }}
  />
);

const SourceTag: React.FC<{children: React.ReactNode; dark?: boolean}> = ({children, dark = true}) => (
  <div
    style={{
      position: 'absolute',
      top: 60,
      right: 72,
      padding: '11px 16px',
      border: `1px solid ${dark ? 'rgba(255,255,255,.16)' : 'rgba(17,26,34,.14)'}`,
      borderRadius: 6,
      color: dark ? C.text2 : '#29333c',
      background: dark ? 'rgba(7,9,13,.66)' : 'rgba(255,250,242,.88)',
      fontFamily: mono,
      fontSize: 22,
      letterSpacing: '.02em',
      zIndex: 9,
    }}
  >
    {children}
  </div>
);

const AiDisclosure: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      top: 54,
      left: 64,
      zIndex: 40,
      color: C.text2,
      fontFamily: sans,
      fontSize: 23,
      letterSpacing: '.08em',
      padding: '10px 16px',
      background: 'rgba(7,9,13,.66)',
      border: '1px solid rgba(255,255,255,.14)',
      borderRadius: 6,
      backdropFilter: 'blur(16px)',
    }}
  >
    AI数字人｜非本人实时出镜
  </div>
);

const Caption: React.FC = () => {
  const frame = useCurrentFrame();
  const seconds = frame / FPS;
  const cue = captions.find((item) => seconds >= item.start && seconds < item.end);
  if (!cue) return null;
  const local = seconds - cue.start;
  const opacity = interpolate(local, [0, 0.14, Math.max(0.16, cue.end - cue.start - 0.16), cue.end - cue.start], [0, 1, 1, 0], clamp);
  const y = interpolate(local, [0, 0.22], [18, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <div
      style={{
        position: 'absolute',
        left: 170,
        right: 170,
        bottom: 40,
        zIndex: 90,
        display: 'flex',
        justifyContent: 'center',
        opacity,
        transform: `translateY(${y}px)`,
      }}
    >
      <div
        style={{
          whiteSpace: 'pre-line',
          textAlign: 'center',
          color: '#fff',
          fontFamily: sans,
          fontWeight: 650,
          fontSize: 54,
          lineHeight: 1.24,
          letterSpacing: '.012em',
          textShadow: '0 3px 14px rgba(0,0,0,.9)',
          background: 'rgba(7,9,13,.62)',
          border: '1px solid rgba(255,255,255,.10)',
          borderRadius: 10,
          padding: '13px 26px 15px',
          backdropFilter: 'blur(16px)',
          boxShadow: '0 14px 36px rgba(0,0,0,.32)',
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};

const SceneShell: React.FC<{id: string; children: React.ReactNode; bg?: string}> = ({id, children, bg = C.shell}) => {
  const frame = useCurrentFrame();
  const timing = sceneFrames[id];
  if (frame < timing.start || frame >= timing.end) return null;
  const local = frame - timing.start;
  const duration = timing.end - timing.start;
  const opacity = interpolate(local, [0, 10, duration - 10, duration], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{background: bg, opacity, overflow: 'hidden'}}>
      {children}
    </AbsoluteFill>
  );
};

const FullVideo: React.FC<{src: string; darken?: number; scaleTo?: number; position?: string; playbackRate?: number}> = ({
  src,
  darken = 0.22,
  scaleTo = 1.08,
  position = 'center',
  playbackRate = 1,
}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const scale = interpolate(frame, [0, durationInFrames], [1.01, scaleTo], clamp);
  return (
    <AbsoluteFill>
      <OffthreadVideo
        src={staticFile(src)}
        muted
        playbackRate={playbackRate}
        style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: position, transform: `scale(${scale})`}}
      />
      <AbsoluteFill style={{background: `linear-gradient(90deg, rgba(7,9,13,${darken + 0.26}) 0%, rgba(7,9,13,${darken}) 58%, rgba(7,9,13,${darken + 0.12}) 100%)`}} />
      <Vignette />
    </AbsoluteFill>
  );
};

const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.hook.start;
  return (
    <SceneShell id="hook">
      <Grid opacity={0.34} />
      <div style={{position: 'absolute', right: 105, top: 185, width: 620, color: C.text, zIndex: 8}}>
        <div style={{fontFamily: mono, color: C.cyan, fontSize: 25, letterSpacing: '.13em', marginBottom: 18}}>MODEL UPDATE / 2026.08.14</div>
        <div style={{fontFamily: sans, fontWeight: 820, fontSize: 108, lineHeight: .98, letterSpacing: '-.055em'}}>GLM-5.3</div>
        <div style={{display: 'flex', gap: 10, marginTop: 25}}>
          {['又', '又', '又', '又'].map((word, index) => {
            const p = interpolate(local, [70 + index * 15, 82 + index * 15], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.5))});
            return (
              <div key={index} style={{fontFamily: serif, fontWeight: 800, fontSize: 82, color: index === 3 ? C.coral : C.amber, opacity: p, transform: `translateY(${(1 - p) * 40}px) scale(${0.7 + p * 0.3})`}}>
                {word}
              </div>
            );
          })}
        </div>
        <div style={{fontFamily: serif, fontWeight: 800, fontSize: 86, marginTop: -8}}>更新了</div>
      </div>
    </SceneShell>
  );
};

const CodeReleaseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.codeRelease.start;
  const switchAt = secondsToFrames(8.3);
  const evidenceOpacity = interpolate(local, [switchAt - 14, switchAt + 10], [0, 1], clamp);
  const brollOpacity = 1 - evidenceOpacity;
  const scan = interpolate(local, [0, switchAt], [70, 860], clamp);
  return (
    <SceneShell id="codeRelease">
      <AbsoluteFill style={{opacity: brollOpacity}}>
        <FullVideo src="assets/video/scene-02-code-and-release.mp4" darken={0.25} position="center 44%" />
        <div style={{position: 'absolute', left: 110, top: 175, width: 780, color: C.text}}>
          <div style={{fontFamily: serif, fontWeight: 760, fontSize: 84, lineHeight: 1.04}}>会写代码<br />也开始会找漏洞</div>
          <div style={{height: 4, width: 450, background: C.coral, marginTop: 26}} />
        </div>
        <div style={{position: 'absolute', left: scan, top: 0, bottom: 0, width: 3, background: C.cyan, boxShadow: '0 0 28px rgba(116,191,210,.9)'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: evidenceOpacity, background: '#f2f0e9'}}>
        <div style={{position: 'absolute', left: 110, top: 86, bottom: 120, width: 870, overflow: 'hidden', borderRadius: 8, boxShadow: '0 30px 80px rgba(17,26,34,.22)'}}>
          <Img src={staticFile('assets/images/zhihu-zhipu-glm-5-3-article.png')} style={{width: 870, height: 'auto', transform: 'translateY(-10px)'}} />
        </div>
        <div style={{position: 'absolute', left: 1070, top: 205, width: 700, color: '#111a22'}}>
          <div style={{fontFamily: mono, fontSize: 25, color: '#647786', letterSpacing: '.12em'}}>RELEASE BOUNDARY</div>
          <div style={{fontFamily: serif, fontSize: 88, fontWeight: 800, lineHeight: 1.08, marginTop: 20}}>模型先发布<br /><span style={{color: C.coral}}>权重再等两周</span></div>
          <div style={{fontFamily: sans, fontSize: 35, lineHeight: 1.5, marginTop: 32, color: '#3c4b56'}}>先做安全评估<br />再完成模型加固</div>
        </div>
        <SourceTag dark={false}>智谱发布文｜2026-08-14</SourceTag>
      </AbsoluteFill>
    </SceneShell>
  );
};

const QuestionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.question.start;
  const q = interpolate(local, [16, 52], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <SceneShell id="question">
      <Grid opacity={0.4} />
      <div style={{position: 'absolute', right: 100, top: 220, width: 760, color: C.text, zIndex: 8, transform: `translateX(${(1 - q) * 42}px)`, opacity: q}}>
        <div style={{fontFamily: serif, fontWeight: 800, fontSize: 78, lineHeight: 1.12}}>编程模型为什么会<br /><span style={{color: C.amber}}>顺带学会网络攻防？</span></div>
        <div style={{marginTop: 36, display: 'flex', alignItems: 'center', gap: 18, fontFamily: mono, fontSize: 30, color: C.cyan}}>
          <span>CODE</span><span style={{height: 1, width: 115, background: C.rule}} /><span>SECURITY</span>
        </div>
      </div>
    </SceneShell>
  );
};

const PostTrainingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.postTraining.start;
  const steps = ['真实任务', '不断尝试', '获得反馈', '独立解决'];
  const progress = interpolate(local, [25, 420], [0, 1], clamp);
  return (
    <SceneShell id="postTraining">
      <Grid opacity={0.72} />
      <SourceTag>MECHANISM / POST-TRAINING</SourceTag>
      <div style={{position: 'absolute', left: 110, top: 105, color: C.text}}>
        <div style={{fontFamily: serif, fontWeight: 800, fontSize: 84}}>基座没变，训练环境变了</div>
        <div style={{fontFamily: mono, fontSize: 28, color: C.mute, marginTop: 14}}>BASE MODEL = SAME / POST-TRAINING = SCALED</div>
      </div>
      <div style={{position: 'absolute', left: 118, right: 118, top: 380, display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        {steps.map((step, i) => {
          const p = interpolate(progress, [i / steps.length, (i + 0.7) / steps.length], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
          return (
            <React.Fragment key={step}>
              <div style={{width: 310, height: 240, border: `1px solid ${i === 3 ? C.amber : C.rule}`, background: i === 3 ? 'rgba(255,180,84,.1)' : C.surface, borderRadius: 8, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: C.text, opacity: p, transform: `translateY(${(1 - p) * 34}px)`, boxShadow: i === 3 ? '0 0 60px rgba(255,180,84,.14)' : '0 24px 80px rgba(0,0,0,.3)'}}>
                <div style={{fontFamily: mono, color: i === 3 ? C.amber : C.cyan, fontSize: 24}}>0{i + 1}</div>
                <div style={{fontFamily: sans, fontWeight: 720, fontSize: 48, marginTop: 18}}>{step}</div>
              </div>
              {i < steps.length - 1 ? <div style={{width: 80, height: 2, background: `linear-gradient(90deg, ${C.cyan}, ${C.amber})`, opacity: p}} /> : null}
            </React.Fragment>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 220, right: 220, bottom: 130, height: 5, background: C.rule}}>
        <div style={{height: '100%', width: `${progress * 100}%`, background: C.amber, boxShadow: '0 0 22px rgba(255,180,84,.65)'}} />
      </div>
    </SceneShell>
  );
};

const LongTasksScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.longTasks.start;
  const items = ['READ PROJECT', 'USE TERMINAL', 'DEBUG', 'FINISH'];
  return (
    <SceneShell id="longTasks">
      <FullVideo src="assets/video/scene-05-long-tasks.mp4" darken={0.34} position="center" />
      <div style={{position: 'absolute', left: 110, top: 120, color: C.text, width: 760}}>
        <div style={{fontFamily: mono, color: C.cyan, fontSize: 26, letterSpacing: '.12em'}}>LONG-HORIZON TASK</div>
        <div style={{fontFamily: serif, fontWeight: 800, fontSize: 86, lineHeight: 1.08, marginTop: 22}}>不只是生成一段代码</div>
      </div>
      <div style={{position: 'absolute', left: 112, top: 440, display: 'flex', flexDirection: 'column', gap: 14}}>
        {items.map((item, i) => {
          const p = interpolate(local, [55 + i * 48, 82 + i * 48], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
          return (
            <div key={item} style={{display: 'flex', alignItems: 'center', gap: 18, opacity: p, transform: `translateX(${(1 - p) * -34}px)`}}>
              <div style={{width: 24, height: 24, borderRadius: 4, background: i === 3 ? C.amber : C.cyan, boxShadow: `0 0 16px ${i === 3 ? C.amber : C.cyan}`}} />
              <div style={{fontFamily: mono, color: C.text, fontSize: 34}}>{item}</div>
            </div>
          );
        })}
      </div>
    </SceneShell>
  );
};

const OverlapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.overlap.start;
  const split = interpolate(local, [95, 220], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <SceneShell id="overlap">
      <FullVideo src="assets/video/scene-06-overlap.mp4" darken={0.36} position="center" playbackRate={0.55} />
      <div style={{position: 'absolute', left: 100, right: 100, top: 104, color: C.text}}>
        <div style={{fontFamily: serif, fontWeight: 800, fontSize: 76}}>同一套动作，两种目标</div>
        <div style={{fontFamily: mono, color: C.mute, fontSize: 26, marginTop: 12}}>READ CODE → RUN PROGRAM → FIND THE GAP</div>
      </div>
      <div style={{position: 'absolute', left: 100, right: 100, top: 410, display: 'flex', gap: 36}}>
        <div style={{flex: 1, height: 260, border: `1px solid rgba(116,191,210,${0.25 + split * 0.7})`, borderRadius: 8, background: 'rgba(7,9,13,.7)', padding: 40, transform: `translateX(${(1 - split) * -80}px)`, opacity: split}}>
          <div style={{fontFamily: mono, color: C.cyan, fontSize: 26}}>DEVELOPER</div>
          <div style={{fontFamily: sans, color: C.text, fontWeight: 760, fontSize: 66, marginTop: 18}}>找到 Bug</div>
          <div style={{fontFamily: sans, color: C.text2, fontSize: 30, marginTop: 10}}>让程序按预期工作</div>
        </div>
        <div style={{flex: 1, height: 260, border: `1px solid rgba(255,103,103,${0.25 + split * 0.7})`, borderRadius: 8, background: 'rgba(7,9,13,.7)', padding: 40, transform: `translateX(${(1 - split) * 80}px)`, opacity: split}}>
          <div style={{fontFamily: mono, color: C.red, fontSize: 26}}>SECURITY</div>
          <div style={{fontFamily: sans, color: C.text, fontWeight: 760, fontSize: 66, marginTop: 18}}>找到漏洞</div>
          <div style={{fontFamily: sans, color: C.text2, fontSize: 30, marginTop: 10}}>可能被攻击者利用的缺口</div>
        </div>
      </div>
    </SceneShell>
  );
};

const Bar: React.FC<{label: string; value: number; color: string; max: number; progress: number}> = ({label, value, color, max, progress}) => (
  <div style={{display: 'flex', alignItems: 'flex-end', gap: 24, height: 440}}>
    <div style={{width: 210, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%'}}>
      <div style={{fontFamily: mono, fontWeight: 800, color, fontSize: 62, marginBottom: 14}}>{(value * progress).toFixed(1)}%</div>
      <div style={{width: 150, height: `${(value / max) * 310 * progress}px`, background: `linear-gradient(180deg, ${color}, ${color}88)`, boxShadow: `0 0 44px ${color}44`, borderRadius: '8px 8px 0 0'}} />
      <div style={{fontFamily: sans, color: C.text2, fontSize: 30, marginTop: 18}}>{label}</div>
    </div>
  </div>
);

const CyberGymScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.cyberGym.start;
  const p = interpolate(local, [25, 135], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const phase = interpolate(local, [185, 370], [0, 1], clamp);
  const nodes = ['漏洞描述', '补丁前代码', 'PoC 测试', '完成复现'];
  return (
    <SceneShell id="cyberGym">
      <Grid opacity={0.8} />
      <SourceTag>智谱公布数据｜CyberGym 官方定义</SourceTag>
      <div style={{position: 'absolute', left: 100, top: 88, color: C.text}}>
        <div style={{fontFamily: mono, color: C.cyan, fontSize: 28}}>CYBERGYM</div>
        <div style={{fontFamily: serif, fontWeight: 800, fontSize: 78, marginTop: 12}}>漏洞复现考试</div>
      </div>
      <div style={{position: 'absolute', left: 110, top: 310, display: 'flex', gap: 42}}>
        <Bar label="GLM-5.3" value={84.5} color={C.amber} max={100} progress={p} />
        <Bar label="GLM-5.2" value={77.2} color={C.cyan} max={100} progress={p} />
      </div>
      <div style={{position: 'absolute', left: 720, right: 100, top: 410, display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        {nodes.map((node, i) => {
          const np = interpolate(phase, [i / nodes.length, (i + .75) / nodes.length], [0, 1], clamp);
          return (
            <React.Fragment key={node}>
              <div style={{width: 215, height: 150, borderRadius: 8, border: `1px solid ${i === 3 ? C.amber : C.rule}`, background: i === 3 ? 'rgba(255,180,84,.1)' : C.surface, color: C.text, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontSize: 34, fontWeight: 700, textAlign: 'center', opacity: np, transform: `translateY(${(1 - np) * 28}px)`}}>{node}</div>
              {i < nodes.length - 1 ? <div style={{width: 42, height: 2, background: C.cyan, opacity: np}} /> : null}
            </React.Fragment>
          );
        })}
      </div>
    </SceneShell>
  );
};

const ExploitGymScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.exploitGym.start;
  const p = interpolate(local, [20, 215], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const countA = Math.round(105 * p);
  const countB = Math.round(29 * p);
  return (
    <SceneShell id="exploitGym">
      <Grid opacity={0.68} />
      <SourceTag>智谱公布数据｜2 小时预算</SourceTag>
      <div style={{position: 'absolute', left: 110, top: 95, color: C.text}}>
        <div style={{fontFamily: mono, color: C.red, fontSize: 28}}>EXPLOITGYM</div>
        <div style={{fontFamily: serif, fontWeight: 800, fontSize: 76, marginTop: 12}}>更接近完整漏洞利用</div>
      </div>
      <div style={{position: 'absolute', left: 110, right: 110, top: 350}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 24, marginBottom: 70}}>
          <div style={{width: 180, color: C.text2, fontFamily: sans, fontSize: 34}}>GLM-5.3</div>
          <div style={{height: 58, width: `${p * 1140}px`, maxWidth: 1140, background: `linear-gradient(90deg, ${C.coral}, ${C.amber})`, boxShadow: '0 0 36px rgba(255,107,74,.3)'}} />
          <div style={{fontFamily: mono, color: C.amber, fontWeight: 800, fontSize: 70}}>{countA}</div>
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 24}}>
          <div style={{width: 180, color: C.text2, fontFamily: sans, fontSize: 34}}>GLM-5.2</div>
          <div style={{height: 58, width: `${p * 315}px`, maxWidth: 315, background: C.cyan, boxShadow: '0 0 26px rgba(116,191,210,.25)'}} />
          <div style={{fontFamily: mono, color: C.cyan, fontWeight: 800, fontSize: 70}}>{countB}</div>
        </div>
      </div>
      <div style={{position: 'absolute', right: 120, bottom: 160, color: C.mute, fontFamily: mono, fontSize: 30}}>BUDGET 02:00:00</div>
    </SceneShell>
  );
};

const CaveatScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.caveat.start;
  const cut = secondsToFrames(6.44);
  const stockOpacity = interpolate(local, [cut - 5, cut + 12], [0, 1], clamp);
  return (
    <SceneShell id="caveat">
      <AbsoluteFill style={{opacity: stockOpacity}}>
        <FullVideo src="assets/video/scene-09-caveat.mp4" darken={0.42} position="center" />
        <div style={{position: 'absolute', left: 110, top: 150, width: 800, color: C.text}}>
          <div style={{fontFamily: serif, fontSize: 84, lineHeight: 1.08, fontWeight: 800}}>评测环境<br /><span style={{color: C.amber}}>≠ 普通聊天窗口</span></div>
          <div style={{fontFamily: sans, fontSize: 34, color: C.text2, marginTop: 28, lineHeight: 1.5}}>专门安全任务中的结果<br />还要等待后续公开测试</div>
        </div>
        <div style={{position: 'absolute', right: 130, top: 380, width: 520, height: 240, border: `1px solid ${C.rule}`, borderRadius: 8, background: 'rgba(7,9,13,.72)', padding: 42}}>
          <div style={{fontFamily: mono, color: C.red, fontSize: 25}}>BOUNDARY</div>
          <div style={{fontFamily: sans, color: C.text, fontSize: 48, fontWeight: 800, marginTop: 18}}>不是「一键黑客」</div>
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};

const LimitScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.limit.start;
  const p = interpolate(local, [30, 170], [0, 1], clamp);
  const chain = ['发现', '复现', '利用', '持久化'];
  return (
    <SceneShell id="limit">
      <FullVideo src="assets/video/scene-10-limit.mp4" darken={0.48} position="center" />
      <div style={{position: 'absolute', left: 100, top: 105, color: C.text}}>
        <div style={{fontFamily: serif, fontWeight: 800, fontSize: 78}}>提升明显，但不是全线领先</div>
        <div style={{fontFamily: sans, color: C.text2, fontSize: 32, marginTop: 18}}>越深入完整利用链，差距越明显</div>
      </div>
      <div style={{position: 'absolute', left: 140, right: 140, top: 500, display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        {chain.map((item, i) => {
          const active = p > i / chain.length;
          const broken = i >= 2;
          return (
            <React.Fragment key={item}>
              <div style={{width: 260, height: 140, borderRadius: 8, border: `1px solid ${broken ? C.red : C.cyan}`, background: 'rgba(7,9,13,.75)', opacity: active ? 1 : .3, color: C.text, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 760, fontSize: 46}}>{item}</div>
              {i < chain.length - 1 ? <div style={{width: 110, height: 3, background: broken ? `repeating-linear-gradient(90deg, ${C.red} 0 14px, transparent 14px 26px)` : C.cyan, opacity: active ? 1 : .25}} /> : null}
            </React.Fragment>
          );
        })}
      </div>
    </SceneShell>
  );
};

const DualUseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.dualUse.start;
  const split = interpolate(local, [20, 115], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const panel = interpolate(local, [12, 42], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const scan = interpolate(local, [26, 112], [0, 1], clamp);
  const avatar05 = avatarTimings[4];
  const avatar05IsVisible = frame >= secondsToFrames(avatar05.start) && frame < secondsToFrames(avatar05.end);
  const capabilities = [
    ['SCAN', '读懂代码结构'],
    ['TRACE', '追踪数据路径'],
    ['DECIDE', '生成行动方案'],
  ];
  return (
    <SceneShell id="dualUse">
      <Grid opacity={0.82} />
      <div style={{position: 'absolute', left: 110, top: 100, color: C.text}}>
        <div style={{fontFamily: serif, fontSize: 84, fontWeight: 800}}>同一种能力，两种方向</div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 265,
          width: 700,
          height: 515,
          padding: '34px 38px',
          border: `1px solid ${C.rule}`,
          borderRadius: 12,
          background: 'linear-gradient(135deg, rgba(23,29,39,.96), rgba(10,14,20,.88))',
          boxShadow: '0 24px 70px rgba(0,0,0,.28)',
          opacity: panel,
          transform: `translateY(${(1 - panel) * 28}px)`,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <div style={{fontFamily: mono, color: C.cyan, fontSize: 24, letterSpacing: '.08em'}}>SHARED CAPABILITY</div>
          <div style={{fontFamily: mono, color: C.mute, fontSize: 20}}>MODEL / CORE</div>
        </div>
        <div style={{fontFamily: serif, color: C.text, fontWeight: 800, fontSize: 52, marginTop: 22}}>代码理解与推理</div>
        <div style={{height: 1, background: C.rule, margin: '28px 0 20px'}} />
        <div style={{display: 'flex', flexDirection: 'column', gap: 13}}>
          {capabilities.map(([label, text], index) => {
            const p = interpolate(local, [34 + index * 14, 56 + index * 14], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
            return (
              <div key={label} style={{position: 'relative', height: 78, display: 'flex', alignItems: 'center', gap: 22, padding: '0 22px', border: '1px solid rgba(116,191,210,.16)', borderRadius: 7, background: 'rgba(116,191,210,.045)', overflow: 'hidden', opacity: p, transform: `translateX(${(1 - p) * -24}px)`}}>
                <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(0, scan - index * .12) * 100}%`, background: 'linear-gradient(90deg, rgba(116,191,210,.13), transparent)', opacity: .7}} />
                <div style={{position: 'relative', width: 90, fontFamily: mono, color: C.cyan, fontSize: 21}}>{label}</div>
                <div style={{position: 'relative', fontFamily: sans, color: C.text2, fontWeight: 650, fontSize: 32}}>{text}</div>
                <div style={{position: 'relative', marginLeft: 'auto', width: 9, height: 9, borderRadius: 99, background: index === 2 ? C.amber : C.green, boxShadow: `0 0 15px ${index === 2 ? C.amber : C.green}`}} />
              </div>
            );
          })}
        </div>
      </div>

      {!avatar05IsVisible ? (
        <>
          <svg width="1920" height="1080" style={{position: 'absolute', inset: 0, zIndex: 1, overflow: 'visible'}}>
            <path d="M 810 522 C 872 522, 902 445, 975 445" fill="none" stroke={C.cyan} strokeWidth="3" opacity={panel * .7} />
            <path d="M 975 445 C 1080 445, 1130 335, 1248 335" fill="none" stroke={C.red} strokeWidth="4" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - split} />
            <path d="M 975 445 C 1080 445, 1130 700, 1248 700" fill="none" stroke={C.green} strokeWidth="4" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - split} />
          </svg>
          <div style={{position: 'absolute', left: 960, top: 430, zIndex: 4, width: 30, height: 30, borderRadius: 99, background: C.amber, boxShadow: '0 0 30px rgba(255,180,84,.8)'}} />
        </>
      ) : null}
      <div style={{position: 'absolute', right: 120, top: 220, zIndex: 3, width: 540, height: 230, border: `1px solid ${C.red}`, borderRadius: 8, padding: 40, background: 'rgba(28,15,18,.96)', opacity: split, transform: `translateX(${(1 - split) * 70}px)`}}>
        <div style={{fontFamily: mono, color: C.red, fontSize: 27}}>OFFENSE</div>
        <div style={{fontFamily: sans, color: C.text, fontWeight: 800, fontSize: 58, marginTop: 20}}>寻找攻击入口</div>
      </div>
      <div style={{position: 'absolute', right: 120, top: 585, zIndex: 3, width: 540, height: 230, border: `1px solid ${C.green}`, borderRadius: 8, padding: 40, background: 'rgba(12,26,24,.96)', opacity: split, transform: `translateX(${(1 - split) * 70}px)`}}>
        <div style={{fontFamily: mono, color: C.green, fontSize: 27}}>DEFENSE</div>
        <div style={{fontFamily: sans, color: C.text, fontWeight: 800, fontSize: 58, marginTop: 20}}>提前发现并修复</div>
      </div>
    </SceneShell>
  );
};

const ConclusionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.conclusion.start;
  const words = ['会写代码', '判断意图', '安全跟得上'];
  const diagram = interpolate(local, [205, 238], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const nodes = [
    {label: '能力', detail: 'CAPABILITY', x: 308, y: 145, color: C.cyan},
    {label: '意图', detail: 'INTENT', x: 118, y: 375, color: C.amber},
    {label: '安全', detail: 'SAFETY', x: 498, y: 375, color: C.green},
  ];
  return (
    <SceneShell id="conclusion">
      <Grid opacity={0.45} />
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 205,
          width: 780,
          height: 610,
          border: `1px solid ${C.rule}`,
          borderRadius: 12,
          background: 'linear-gradient(145deg, rgba(17,21,28,.96), rgba(7,9,13,.78))',
          boxShadow: '0 24px 70px rgba(0,0,0,.3)',
          overflow: 'hidden',
          opacity: diagram,
          transform: `translateX(${(1 - diagram) * -34}px)`,
        }}
      >
        <div style={{position: 'absolute', left: 36, top: 30, fontFamily: mono, color: C.cyan, fontSize: 23, letterSpacing: '.08em'}}>EVALUATION TRIAD</div>
        <div style={{position: 'absolute', right: 36, top: 30, fontFamily: mono, color: C.mute, fontSize: 20}}>CODE → TRUST</div>
        <svg width="780" height="610" style={{position: 'absolute', inset: 0}}>
          <path d="M 390 258 L 210 432 L 570 432 Z" fill="rgba(116,191,210,.035)" stroke="rgba(116,191,210,.34)" strokeWidth="3" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - diagram} />
          <circle cx="390" cy="385" r="84" fill="rgba(7,9,13,.82)" stroke={C.rule} strokeWidth="2" />
          <circle cx="390" cy="385" r={62 + Math.sin(local / 14) * 3} fill="none" stroke="rgba(255,180,84,.25)" strokeWidth="2" />
        </svg>
        <div style={{position: 'absolute', left: 322, top: 346, width: 136, textAlign: 'center'}}>
          <div style={{fontFamily: mono, color: C.amber, fontSize: 19}}>MODEL</div>
          <div style={{fontFamily: serif, color: C.text, fontWeight: 800, fontSize: 38, marginTop: 4}}>可信</div>
        </div>
        {nodes.map((node, index) => {
          const p = interpolate(local, [218 + index * 10, 246 + index * 10], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.2))});
          return (
            <div key={node.label} style={{position: 'absolute', left: node.x, top: node.y, width: 164, height: 116, borderRadius: 58, border: `1px solid ${node.color}`, background: 'rgba(7,9,13,.94)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 28px ${node.color}22`, opacity: p, transform: `scale(${.82 + p * .18})`}}>
              <div style={{fontFamily: serif, color: C.text, fontWeight: 800, fontSize: 38}}>{node.label}</div>
              <div style={{fontFamily: mono, color: node.color, fontSize: 15, letterSpacing: '.06em', marginTop: 3}}>{node.detail}</div>
            </div>
          );
        })}
        <div style={{position: 'absolute', left: 36, right: 36, bottom: 26, display: 'flex', alignItems: 'center', gap: 14}}>
          <div style={{height: 1, flex: 1, background: C.rule}} />
          <div style={{fontFamily: mono, color: C.text2, fontSize: 20, letterSpacing: '.06em'}}>能力不是终点，可信才是</div>
          <div style={{height: 1, flex: 1, background: C.rule}} />
        </div>
      </div>
      <div style={{position: 'absolute', right: 110, top: 150, width: 700, color: C.text}}>
        <div style={{fontFamily: mono, color: C.cyan, fontSize: 27}}>HOW TO EVALUATE</div>
        <div style={{fontFamily: serif, fontWeight: 800, fontSize: 76, lineHeight: 1.08, marginTop: 20}}>以后评价编程模型<br />要多看两件事</div>
        <div style={{marginTop: 38, display: 'flex', flexDirection: 'column', gap: 16}}>
          {words.map((word, i) => {
            const p = interpolate(local, [45 + i * 72, 72 + i * 72], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
            return (
              <div key={word} style={{height: 96, display: 'flex', alignItems: 'center', gap: 22, padding: '0 28px', border: `1px solid ${i === 0 ? C.rule : C.amber}`, background: i === 0 ? C.surface : 'rgba(255,180,84,.08)', borderRadius: 7, opacity: p, transform: `translateX(${(1 - p) * 45}px)`}}>
                <div style={{fontFamily: mono, color: i === 0 ? C.mute : C.amber, fontSize: 26}}>0{i + 1}</div>
                <div style={{fontFamily: sans, fontWeight: 760, fontSize: 46}}>{word}</div>
              </div>
            );
          })}
        </div>
      </div>
    </SceneShell>
  );
};

const SignoffScene: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - sceneFrames.signoff.start;
  const p = interpolate(local, [0, 24], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <SceneShell id="signoff" bg="#fffaf2">
      <AbsoluteFill style={{background: 'radial-gradient(circle at 25% 45%, rgba(255,180,84,.2), transparent 42%), #fffaf2'}} />
      <div style={{position: 'absolute', left: 250, top: 210, width: 430, height: 430, borderRadius: 999, overflow: 'hidden', border: '10px solid #fff', boxShadow: '0 30px 80px rgba(17,26,34,.16)', opacity: p, transform: `scale(${.9 + p * .1})`}}>
        <Img src={staticFile('assets/images/outro-avatar.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      <div style={{position: 'absolute', left: 790, top: 260, color: '#111a22', opacity: p, transform: `translateX(${(1 - p) * 50}px)`}}>
        <div style={{fontFamily: sans, color: C.coral, fontSize: 28, letterSpacing: '.13em', fontWeight: 750}}>CREATOR</div>
        <div style={{fontFamily: serif, fontSize: 108, fontWeight: 900, marginTop: 12}}>野菜人</div>
        <div style={{height: 4, width: 460, background: C.amber, margin: '22px 0 28px'}} />
        <div style={{fontFamily: sans, fontSize: 46, lineHeight: 1.48, color: '#3d4a55'}}>下期视频见<br />拜了个拜</div>
      </div>
    </SceneShell>
  );
};

const AvatarClip: React.FC<{index: number; purpose: string; align?: 'left' | 'center'}> = ({index, purpose, align = 'left'}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const scale = interpolate(frame, [0, durationInFrames], [1.01, 1.065], clamp);
  const x = interpolate(frame, [0, durationInFrames], [align === 'left' ? -1.5 : 0, align === 'left' ? -4 : -1], clamp);
  return (
    <AbsoluteFill style={{background: C.shell}}>
      <OffthreadVideo
        src={staticFile(`assets/video/avatar-${String(index).padStart(2, '0')}.mp4`)}
        muted
        style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', transform: `translateX(${x}%) scale(${scale})`}}
      />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, transparent 35%, rgba(7,9,13,.18) 58%, rgba(7,9,13,.82) 100%)'}} />
      <div style={{position: 'absolute', left: 60, bottom: 165, color: C.text2, fontFamily: mono, fontSize: 21, letterSpacing: '.1em', padding: '8px 12px', border: '1px solid rgba(255,255,255,.16)', background: 'rgba(7,9,13,.52)', borderRadius: 5}}>{purpose}</div>
    </AbsoluteFill>
  );
};

const AvatarOverlays: React.FC = () => (
  <>
    {avatarTimings.map((clip, index) => (
      <Sequence key={clip.id} from={secondsToFrames(clip.start)} durationInFrames={secondsToFrames(clip.end - clip.start)}>
        <AvatarClip index={index + 1} purpose={clip.role.toUpperCase()} align="left" />
        {index === 0 ? <AiDisclosure /> : null}
      </Sequence>
    ))}
  </>
);

const Sfx: React.FC = () => {
  const events = [
    {time: 2.7, file: 'typewriter-hit-hard.mp3', volume: .2},
    {time: 7.04, file: 'transition-tech-slide.mp3', volume: .16},
    {time: 15.4, file: 'data-scan.mp3', volume: .13},
    {time: 24.88, file: 'impact-deep-whoosh.mp3', volume: .14},
    {time: 31.06, file: 'machine-activate-short.mp3', volume: .13},
    {time: 47.81, file: 'ui-select-modern.mp3', volume: .16},
    {time: 61.64, file: 'gear-lock-metallic.mp3', volume: .13},
    {time: 79.0, file: 'data-scan.mp3', volume: .15},
    {time: 96.64, file: 'bass-hit-short.mp3', volume: .16},
    {time: 107.69, file: 'air-woosh-quick.mp3', volume: .12},
    {time: 130.66, file: 'transition-tech-slide.mp3', volume: .13},
    {time: 141.71, file: 'shimmer-sparkle-sweep.mp3', volume: .11},
    {time: 155.45, file: 'ui-select-modern.mp3', volume: .14},
  ];
  return (
    <>
      {events.map((event, index) => (
        <Sequence key={index} from={secondsToFrames(event.time)}>
          <Audio src={staticFile(`assets/audio/sfx/${event.file}`)} volume={event.volume} />
        </Sequence>
      ))}
    </>
  );
};

export const GLM53CybersecurityVideo: React.FC<{withBgm?: boolean}> = ({withBgm = true}) => (
  <AbsoluteFill style={{background: C.shell}}>
    <HookScene />
    <CodeReleaseScene />
    <QuestionScene />
    <PostTrainingScene />
    <LongTasksScene />
    <OverlapScene />
    <CyberGymScene />
    <ExploitGymScene />
    <CaveatScene />
    <LimitScene />
    <DualUseScene />
    <ConclusionScene />
    <SignoffScene />
    <AvatarOverlays />
    <Audio src={staticFile('assets/audio/narration-fish-final.wav')} volume={1} />
    {withBgm ? <Audio src={staticFile('assets/audio/bgm/house-vibez.mp3')} volume={0.065} loop /> : null}
    <Sfx />
    <Caption />
  </AbsoluteFill>
);

export const GLM53Cover: React.FC = () => (
  <AbsoluteFill style={{background: C.shell, color: C.text, fontFamily: sans, overflow: 'hidden'}}>
    <Grid opacity={0.8} />
    <div style={{position: 'absolute', left: 70, top: 74, fontFamily: mono, color: C.cyan, fontSize: 24, letterSpacing: '.14em'}}>GLM-5.3 / CYBERSECURITY</div>
    <div style={{position: 'absolute', left: 70, right: 70, top: 190, fontFamily: serif, fontSize: 102, lineHeight: 1.03, fontWeight: 900}}>
      会写代码之后<br />它开始<span style={{color: C.coral}}>找漏洞</span>
    </div>
    <div style={{position: 'absolute', left: 70, top: 540, display: 'flex', gap: 20}}>
      <div style={{padding: '22px 26px', border: `1px solid ${C.amber}`, borderRadius: 8, background: 'rgba(255,180,84,.1)'}}>
        <div style={{fontFamily: mono, fontSize: 25, color: C.mute}}>CYBERGYM</div>
        <div style={{fontFamily: mono, fontSize: 78, fontWeight: 900, color: C.amber, marginTop: 8}}>84.5%</div>
      </div>
      <div style={{padding: '22px 26px', border: `1px solid ${C.coral}`, borderRadius: 8, background: 'rgba(255,107,74,.08)'}}>
        <div style={{fontFamily: mono, fontSize: 25, color: C.mute}}>EXPLOITGYM</div>
        <div style={{fontFamily: mono, fontSize: 78, fontWeight: 900, color: C.coral, marginTop: 8}}>105</div>
      </div>
    </div>
    <div style={{position: 'absolute', left: 70, right: 70, bottom: 220, height: 220, borderLeft: `6px solid ${C.amber}`, paddingLeft: 34, display: 'flex', alignItems: 'center'}}>
      <div style={{fontFamily: serif, fontSize: 58, lineHeight: 1.2, fontWeight: 760}}>编程能力越强<br />安全边界越重要</div>
    </div>
    <div style={{position: 'absolute', left: 70, bottom: 74, fontFamily: sans, fontSize: 31, color: C.text2}}>野菜人｜AI 模型观察</div>
    <div style={{position: 'absolute', right: -120, bottom: -120, width: 500, height: 500, borderRadius: 999, border: `2px solid ${C.cyan}`, opacity: .18}} />
  </AbsoluteFill>
);
