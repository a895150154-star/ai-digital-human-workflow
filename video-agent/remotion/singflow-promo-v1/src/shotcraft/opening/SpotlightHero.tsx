// Adapted from video-shotcraft template/src/aifl/live/SceneOpen.tsx
// Brand lockup skipped (shot 1 already did titles). Macro grammar kept.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {PageCam, type CamKey} from '../../lib/PageCam';
import layout from '../../live-layout.json';
import {theme} from '../../theme';

const SERIF = 'ui-serif, "Songti SC", STSong, Georgia, serif';
const CARD = layout.hero.hud;
const MCX = CARD.x + CARD.w / 2;
const MCY = CARD.y + CARD.h / 2;
const RADIUS = 22;
const PATCH = theme.paper;
const SLOT = theme.accent;
const BEAM_CORE = 'rgba(255,248,232,0.98)';
const POP_EASE = Easing.bezier(0.2, 1.25, 0.3, 1);
const RESEAT_EASE = Easing.bezier(0.4, 0, 0.3, 1.05);
const PUSH_EASE = Easing.bezier(0.35, 0, 0.2, 1);

const CAM_KEYS: CamKey[] = [
  {frame: 0, cx: 960, cy: 540, zoom: 0.82, rotX: 0, rotY: 0, rotZ: 0, persp: 1200},
  {frame: 28, cx: 960, cy: 540, zoom: 0.82, rotX: 0, rotY: 0, rotZ: 0, persp: 1200},
  {frame: 44, cx: MCX - 30, cy: MCY, zoom: 1.42, rotX: 7, rotY: 22, rotZ: 2, persp: 1200},
  {frame: 180, cx: MCX - 30, cy: MCY, zoom: 1.4, rotX: 7, rotY: 22, rotZ: 2, persp: 1200},
];

export const SpotlightHero: React.FC = () => {
  const frame = useCurrentFrame();

  const macroIn = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.3, 0, 0.2, 1),
  });

  const spotEase = Easing.bezier(0.4, 0, 0.3, 1);
  const spotX = interpolate(frame, [4, 8, 16, 22, 28, 44], [25, 25, 70, 42, 50, 50], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: spotEase,
  });
  const spotY = interpolate(frame, [4, 8, 16, 22, 28, 44], [30, 30, 45, 60, 67, 50], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: spotEase,
  });
  const spotOn = interpolate(frame, [2, 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const poolBase = interpolate(frame, [20, 32, 44], [620, 420, 360], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.3, 1),
  });
  const poolPulse = interpolate(frame, [32, 36, 41], [0, 0.06, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const poolRx = poolBase * (1 + poolPulse);
  const poolRy = poolBase * 0.8 * (1 + poolPulse);
  const vignette = interpolate(frame, [20, 32, 44], [0.16, 0.34, 0.42], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dofStrength = interpolate(frame, [32, 44, 54, 64], [0, 9, 9, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rise = interpolate(frame, [44, 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: POP_EASE,
  });
  const reseat = interpolate(frame, [108, 126], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: RESEAT_EASE,
  });
  const lift = rise * (1 - reseat);
  const bob = Math.sin(((frame - 54) / 40) * Math.PI * 2) * 4 * lift;
  const z = 110 * lift + bob;
  const landed = frame >= 126;
  const press = interpolate(frame, [122, 125, 126], [1, 0.997, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shadow = `0 ${8 * lift}px ${10 + 12 * lift}px rgba(40,30,20,${0.18 * lift}), 0 ${46 * lift}px ${90 * lift}px rgba(40,30,20,${0.22 * lift})`;
  const slotVis = Math.min(1, rise * 2) * (1 - reseat);
  const landPulse = interpolate(frame, [122, 126, 130], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slotEdge = Math.min(1, 0.4 * (1 - reseat)) + landPulse * 0.6;

  const beam1Prog = interpolate(frame, [56, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.linear,
  });
  const beam1On = frame >= 55 && frame <= 71;
  const beam2Prog = interpolate(frame, [76, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.4, 1),
  });
  const beam2On = frame >= 75 && frame <= 97;
  const beamTrail = interpolate(frame, [96, 108], [0.35, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bw = CARD.w + 6;
  const bh = CARD.h + 6;
  const hiresIn = interpolate(frame, [32, 38], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const outT = interpolate(frame, [175, 180], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.5, 0, 0.6, 1),
  });

  return (
    <AbsoluteFill style={{backgroundColor: theme.paper, opacity: 1 - outT}}>
      <AbsoluteFill style={{opacity: macroIn}}>
        <PageCam
          src="textures/live/hero-full.png"
          pageH={layout.hero.pageH}
          keys={CAM_KEYS}
          ease={PUSH_EASE}
          dof={{focusY: 240, strength: dofStrength}}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 8,
              background: 'rgba(255,255,255,0.85)',
              filter: 'blur(6px)',
              opacity: 0.6 * Math.min(1, lift + Math.max(0, (frame - 32) / 16)),
              pointerEvents: 'none',
            }}
          />
          <div style={{transformStyle: 'preserve-3d'}}>
            {slotVis > 0.02 ? (
              <div
                style={{
                  position: 'absolute',
                  left: CARD.x - 2,
                  top: CARD.y - 2,
                  width: CARD.w + 4,
                  height: CARD.h + 4,
                  background: PATCH,
                  borderRadius: RADIUS,
                  boxShadow: `inset 0 0 26px rgba(255,107,74,${0.12 * slotEdge})`,
                  opacity: slotVis,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: RADIUS,
                    border: `1.5px solid ${SLOT}`,
                    opacity: slotEdge,
                    pointerEvents: 'none',
                  }}
                />
              </div>
            ) : null}
            <div
              style={{
                position: 'absolute',
                left: CARD.x,
                top: CARD.y,
                width: CARD.w,
                height: CARD.h,
                transform: `translateZ(${z}px) scale(${press})`,
                transformOrigin: 'center center',
                transformStyle: 'preserve-3d',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: RADIUS,
                  overflow: 'hidden',
                  boxShadow: landed ? 'none' : shadow,
                }}
              >
                <Img
                  src={staticFile(`textures/live/${CARD.file}`)}
                  style={{position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block'}}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(160deg, rgba(255,255,255,0.5), transparent 40%)',
                    opacity: lift * hiresIn,
                    pointerEvents: 'none',
                  }}
                />
              </div>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: RADIUS,
                  boxShadow: `inset 0 0 0 1px rgba(255,255,255,${0.7 * lift})`,
                  pointerEvents: 'none',
                }}
              />
              {(beam1On || beam2On) && lift > 0.4 ? (
                <svg
                  width={bw}
                  height={bh}
                  viewBox={`0 0 ${bw} ${bh}`}
                  style={{
                    position: 'absolute',
                    left: -3,
                    top: -3,
                    overflow: 'visible',
                    pointerEvents: 'none',
                    opacity: beam1On ? 1 : 0.62,
                    filter: `drop-shadow(0 0 6px ${theme.accent}) drop-shadow(0 0 18px rgba(255,240,210,0.55))`,
                  }}
                >
                  <rect
                    x={2}
                    y={2}
                    width={bw - 4}
                    height={bh - 4}
                    rx={RADIUS}
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth={beam1On ? 5 : 3.5}
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray="0.14 1"
                    strokeDashoffset={-(beam1On ? beam1Prog : beam2Prog)}
                  />
                  <rect
                    x={2}
                    y={2}
                    width={bw - 4}
                    height={bh - 4}
                    rx={RADIUS}
                    fill="none"
                    stroke={BEAM_CORE}
                    strokeWidth={beam1On ? 2.5 : 1.75}
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray="0.14 1"
                    strokeDashoffset={-(beam1On ? beam1Prog : beam2Prog)}
                  />
                </svg>
              ) : null}
              {beamTrail > 0.01 ? (
                <div
                  style={{
                    position: 'absolute',
                    inset: -3,
                    borderRadius: RADIUS + 3,
                    border: `1.5px solid ${theme.accent}`,
                    opacity: beamTrail,
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
            </div>
          </div>
          {frame >= 56 && frame <= 126
            ? (() => {
                const noteIn = interpolate(frame, [56, 66], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.bezier(0.2, 0.75, 0.3, 1),
                });
                const noteOut = interpolate(frame, [112, 122], [1, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                const noteVis = noteIn * noteOut;
                const noteZ = 92 + Math.sin(((frame - 56) / 44) * Math.PI * 2) * 3;
                const hl = interpolate(frame, [70, 82], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.bezier(0.3, 0, 0.2, 1),
                });
                return (
                  <div style={{transformStyle: 'preserve-3d', pointerEvents: 'none'}}>
                    <div
                      style={{
                        position: 'absolute',
                        left: 80,
                        top: 560,
                        width: 230,
                        transform: `translateZ(${noteZ}px) translateY(${(1 - noteIn) * 26}px)`,
                        opacity: noteVis,
                        filter: `blur(${(1 - noteIn) * 4}px)`,
                      }}
                    >
                      <div
                        style={{
                          fontFamily: SERIF,
                          fontSize: 42,
                          fontWeight: 600,
                          color: theme.ink,
                          lineHeight: 1.16,
                        }}
                      >
                        一个词组，
                      </div>
                      <div style={{position: 'relative', display: 'inline-block'}}>
                        <div
                          style={{
                            position: 'absolute',
                            left: -5,
                            top: '12%',
                            bottom: '4%',
                            width: `calc(${hl} * (100% + 10px))`,
                            background: theme.mint,
                            borderRadius: 4,
                          }}
                        />
                        <div
                          style={{
                            position: 'relative',
                            fontFamily: SERIF,
                            fontStyle: 'italic',
                            fontSize: 42,
                            fontWeight: 600,
                            color: theme.ink,
                            lineHeight: 1.16,
                          }}
                        >
                          一口动作
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            : null}
        </PageCam>
        <AbsoluteFill
          style={{
            background: `radial-gradient(${poolRx}px ${poolRy}px at ${spotX}% ${spotY}%, rgba(255,241,214,0.42), rgba(255,241,214,0.10) 45%, rgba(70,56,38,${vignette * spotOn}) 100%)`,
            pointerEvents: 'none',
            opacity: spotOn,
          }}
        />
        <AbsoluteFill
          style={{
            background: `radial-gradient(300px 220px at ${spotX - 6}% ${spotY + 10}%, rgba(255,246,228,0.18), transparent 70%)`,
            pointerEvents: 'none',
            opacity: spotOn * 0.7,
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
