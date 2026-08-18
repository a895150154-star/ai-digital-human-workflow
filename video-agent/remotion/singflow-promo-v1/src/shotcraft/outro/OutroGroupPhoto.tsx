// Adapted from video-shotcraft template/src/aifl/live/SceneOutroLive.tsx
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {PageCam, type CamKey} from '../../lib/PageCam';
import layout from '../../live-layout.json';
import {theme} from '../../theme';

const SERIF = 'ui-serif, "Songti SC", STSong, Georgia, serif';
const LETTERS = 'SINGFLOW'.split('');
const FLY_EASE = Easing.bezier(0.34, 1.4, 0.44, 1);
const CRANE_EASE = Easing.bezier(0.3, 0, 0.2, 1);

type FlyEl = {
  key: string;
  file: string;
  w: number;
  h: number;
  cx: number;
  cy: number;
  scale: number;
  rot: number;
  dx: number;
  dy: number;
  radius: number;
  cue: number;
};

const ELS: FlyEl[] = [
  {key: 'hud', file: 'hud.png', w: 720, h: 141, cx: 960, cy: 160, scale: 0.92, rot: 0, dx: 0, dy: -160, radius: 14, cue: 4},
  {key: 'p1', file: 'phrase1.png', w: 242, h: 71, cx: 280, cy: 360, scale: 1.15, rot: -6, dx: -420, dy: 0, radius: 10, cue: 7},
  {key: 'p2', file: 'loop-phrase.png', w: 280, h: 71, cx: 1640, cy: 340, scale: 1.2, rot: 5, dx: 420, dy: 0, radius: 10, cue: 10},
  {key: 'p3', file: 'phrase3.png', w: 154, h: 71, cx: 240, cy: 720, scale: 1.25, rot: 4, dx: -360, dy: 220, radius: 10, cue: 13},
  {key: 'panel', file: 'settings-panel.png', w: 220, h: 150, cx: 1680, cy: 700, scale: 1.15, rot: -4, dx: 380, dy: 180, radius: 12, cue: 16},
  {key: 'rail', file: 'lyric-rail.png', w: 220, h: 360, cx: 300, cy: 900, scale: 0.72, rot: 3, dx: -300, dy: 280, radius: 12, cue: 19},
  {key: 'split', file: 'split-words-editor.png', w: 520, h: 85, cx: 1500, cy: 900, scale: 0.95, rot: -2, dx: 360, dy: 240, radius: 12, cue: 22},
  {key: 'speed', file: 'speed-control.png', w: 196, h: 54, cx: 760, cy: 200, scale: 1.1, rot: -2, dx: 0, dy: -200, radius: 8, cue: 25},
  {key: 'line', file: 'multi-line1.png', w: 295, h: 43, cx: 1180, cy: 980, scale: 1.05, rot: 2, dx: 200, dy: 220, radius: 8, cue: 28},
];

const DUST = Array.from({length: 20}, (_, i) => ({
  x: (i * 439 + 137) % 1920,
  y0: (i * 613 + 271) % 1080,
  rise: 0.3 + (i % 5) * 0.11,
  swayAmp: 9 + (i % 4) * 5,
  swayFreq: 0.022 + (i % 3) * 0.008,
  phase: (i * 0.83) % (Math.PI * 2),
  size: 2 + (i % 3) * 0.5,
  opacity: 0.15 + ((i * 7) % 5) * 0.05,
}));

const CAM: CamKey[] = [{frame: 0, cx: 960, cy: 700, zoom: 0.75}];

export const OutroGroupPhoto: React.FC = () => {
  const frame = useCurrentFrame();
  const duration = 180;
  const blur = interpolate(frame, [0, 24], [0, 14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.4, 1),
  });
  const rule = interpolate(frame, [110, 122], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.3, 0, 0.2, 1),
  });
  const tag = interpolate(frame, [120, 132], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fadeOut = interpolate(frame, [duration - 12, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const recede = interpolate(frame, [90, 98], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const craneT = interpolate(frame, [0, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: CRANE_EASE,
  });
  const pushT = interpolate(frame, [40, duration], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const camScale = 1.06 - 0.06 * craneT + 0.035 * pushT;
  const camTilt = 4 * (1 - craneT);
  const sweepX = interpolate(frame, [2, 14], [-700, 2020], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.6, 1),
  });
  const sweepOpacity = interpolate(frame, [2, 5, 11, 14], [0, 0.12, 0.12, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const stageLight = interpolate(frame, [90, 98, 106], [0, 0.5, 0.25], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const vignette = interpolate(frame, [90, 102], [0, 0.1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ruleExt = interpolate(frame, [110, 118], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.3, 0, 0.2, 1),
  });
  const ruleExtFade = interpolate(frame, [118, 124], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const wordSpacing = interpolate(frame, [114, 118], [-0.01, 0.005], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.3, 0, 0.2, 1),
  });

  return (
    <AbsoluteFill style={{opacity: fadeOut, background: theme.paper}}>
      <AbsoluteFill
        style={{
          transform: `perspective(1400px) rotateX(${camTilt}deg) scale(${camScale})`,
          transformOrigin: '50% 45%',
        }}
      >
        <PageCam src="textures/live/hero-full.png" pageH={layout.hero.pageH} keys={CAM} blur={blur} saturate={0.9} />
        <AbsoluteFill
          style={{
            background: `radial-gradient(1200px 800px at 50% 48%, rgba(243,239,230,0.82), rgba(243,239,230,0.55) 60%, rgba(243,239,230,0.35))`,
            pointerEvents: 'none',
          }}
        />
        <AbsoluteFill style={{pointerEvents: 'none'}}>
          {ELS.map((el) => {
            if (frame < el.cue) return null;
            const t = interpolate(frame, [el.cue, el.cue + 12], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: FLY_EASE,
            });
            const opacity = interpolate(frame, [el.cue, el.cue + 3], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const x = el.dx * (1 - t);
            const y = el.dy * (1 - t);
            const rot = el.rot * (2 - t);
            const scale = el.scale * (1.12 - 0.12 * t);
            const air = Math.max(0, 1 - t);
            const shadow =
              air > 0.01
                ? `0 ${10 + 26 * air}px ${24 + 46 * air}px rgba(30,25,18,${0.16 + 0.1 * air}), 0 2px 6px rgba(30,25,18,.08)`
                : '0 10px 24px rgba(30,25,18,.16), 0 2px 6px rgba(30,25,18,.08)';
            const linT = interpolate(frame, [el.cue, el.cue + 12], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const showGhost = linT > 0.05 && linT < 0.95;
            const glow = interpolate(frame, [el.cue + 12, el.cue + 18], [0.35, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const showGlow = frame >= el.cue + 12 && frame < el.cue + 18;
            const glowR = el.w * el.scale * 0.5;

            return (
              <div key={el.key}>
                {showGhost ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: el.cx - el.w / 2,
                      top: el.cy - el.h / 2,
                      width: el.w,
                      height: el.h,
                      transform: `translate(${x + el.dx * 0.08}px, ${y + el.dy * 0.08}px) rotate(${rot}deg) scale(${scale})`,
                      transformOrigin: 'center center',
                      borderRadius: el.radius,
                      overflow: 'hidden',
                      opacity: 0.2 * Math.max(0, 1 - linT),
                      filter: 'blur(8px)',
                    }}
                  >
                    <Img src={staticFile(`textures/live/${el.file}`)} style={{position: 'absolute', inset: 0, width: el.w, height: el.h, display: 'block'}} />
                  </div>
                ) : null}
                <div
                  style={{
                    position: 'absolute',
                    left: el.cx - el.w / 2,
                    top: el.cy - el.h / 2,
                    width: el.w,
                    height: el.h,
                    transform: `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${scale})`,
                    transformOrigin: 'center center',
                    borderRadius: el.radius,
                    overflow: 'hidden',
                    boxShadow: shadow,
                    opacity: opacity * (1 - 0.12 * recede),
                    filter: `saturate(${1 - 0.08 * recede})`,
                  }}
                >
                  <Img src={staticFile(`textures/live/${el.file}`)} style={{position: 'absolute', inset: 0, width: el.w, height: el.h, display: 'block'}} />
                </div>
                {showGlow ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: el.cx - glowR,
                      top: el.cy - glowR,
                      width: glowR * 2,
                      height: glowR * 2,
                      borderRadius: '50%',
                      background: `radial-gradient(circle, ${theme.gold}, transparent 70%)`,
                      opacity: glow,
                      mixBlendMode: 'multiply',
                    }}
                  />
                ) : null}
              </div>
            );
          })}
        </AbsoluteFill>
      </AbsoluteFill>

      <AbsoluteFill style={{pointerEvents: 'none'}}>
        {DUST.map((d, i) => {
          const y = (((d.y0 - frame * d.rise) % 1080) + 1080) % 1080;
          const x = d.x + Math.sin(frame * d.swayFreq + d.phase) * d.swayAmp;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: d.size,
                height: d.size,
                borderRadius: '50%',
                background: theme.gold,
                opacity: d.opacity,
              }}
            />
          );
        })}
      </AbsoluteFill>

      {sweepOpacity > 0 ? (
        <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay'}}>
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: sweepX - 300,
              width: 600,
              background: 'linear-gradient(90deg, rgba(255,244,224,0), rgba(255,244,224,1) 50%, rgba(255,244,224,0))',
              opacity: sweepOpacity,
            }}
          />
        </AbsoluteFill>
      ) : null}
      {stageLight > 0 ? (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: 'radial-gradient(700px 360px at 960px 470px, rgba(255,246,228,0.95), rgba(255,246,228,0.35) 55%, rgba(255,246,228,0) 75%)',
            opacity: stageLight,
          }}
        />
      ) : null}
      {vignette > 0 ? (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: 'radial-gradient(1400px 900px at 50% 50%, rgba(62,48,32,0) 55%, rgba(62,48,32,0.7) 100%)',
            opacity: vignette,
          }}
        />
      ) : null}

      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', pointerEvents: 'none'}}>
        <div style={{textAlign: 'center'}}>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 118,
              fontWeight: 600,
              color: theme.ink,
              letterSpacing: `${wordSpacing}em`,
              display: 'flex',
            }}
          >
            {LETTERS.map((ch, i) => {
              const delay = Math.round(48 + i * 5);
              const t = interpolate(frame, [delay, delay + 8], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.bezier(0.2, 0.75, 0.3, 1),
              });
              return (
                <span
                  key={i}
                  style={{
                    opacity: t,
                    transform: `translateY(${(1 - t) * 28}px) scale(${1.35 - 0.35 * t})`,
                    filter: `blur(${(1 - t) * 8}px)`,
                    display: 'inline-block',
                    whiteSpace: 'pre',
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </div>
          <div style={{position: 'relative', height: 6, width: 260, margin: '34px auto 0'}}>
            <div style={{position: 'absolute', inset: 0, borderRadius: 3, background: theme.accent, transform: `scaleX(${rule})`}} />
            {ruleExt > 0 && ruleExtFade > 0 ? (
              <>
                <div style={{position: 'absolute', top: 2.5, height: 1, right: '100%', width: 190 * ruleExt, background: theme.accent, opacity: ruleExtFade}} />
                <div style={{position: 'absolute', top: 2.5, height: 1, left: '100%', width: 190 * ruleExt, background: theme.accent, opacity: ruleExtFade}} />
              </>
            ) : null}
          </div>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 28,
              color: theme.ink,
              marginTop: 22,
              opacity: tag,
            }}
          >
            从一句开始，唱顺整首
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
