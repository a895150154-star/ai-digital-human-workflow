// Adapted from video-shotcraft template/src/aifl/live/SceneDetail.tsx
import React from 'react';
import {Easing, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {PageCam, type CamKey} from '../../lib/PageCam';
import layout from '../../live-layout.json';
import {theme} from '../../theme';

const PAGE_H = layout.loop.pageH;
const rows = layout.hero.phrases;
const FLY_EASE = Easing.bezier(0.3, 0, 0.25, 1);
const pageSrc = staticFile('textures/live/loop-full.png');

const CAM: CamKey[] = [
  {frame: 0, cx: 960, cy: 540, zoom: 1.02},
  {frame: 70, cx: 960, cy: 760, zoom: 1.08},
  {frame: 180, cx: layout.loop.phrase.x + layout.loop.phrase.w / 2, cy: layout.loop.phrase.y + layout.loop.phrase.h / 2, zoom: 1.55},
];

export const RowEmbed: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <PageCam src="textures/live/loop-full.png" pageH={PAGE_H} keys={CAM} ease={Easing.bezier(0.33, 0, 0.15, 1)}>
      {rows.map((r, i) => {
        const cue = 12 + i * 9;
        const land = cue + 12;
        const patchOpacity = interpolate(frame, [land, land + 2], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const patch =
          patchOpacity > 0 ? (
            <div
              key={`patch-${i}`}
              style={{
                position: 'absolute',
                left: r.x - 8,
                top: r.y - 4,
                width: r.w + 24,
                height: r.h + 8,
                background: theme.card,
                opacity: patchOpacity,
                zIndex: 1,
                pointerEvents: 'none',
              }}
            />
          ) : null;

        let flyer: React.ReactNode = null;
        if (frame >= cue && frame < cue + 16) {
          const p = interpolate(frame, [cue, cue + 12], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: FLY_EASE,
          });
          const appear = interpolate(frame, [cue, cue + 3], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const scale =
            frame < land
              ? 1.06 - 0.065 * p
              : interpolate(frame, [land, land + 4], [0.995, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.out(Easing.quad),
                });
          const air = 1 - p;
          flyer = (
            <div
              key={`row-${i}`}
              style={{
                position: 'absolute',
                left: r.x,
                top: r.y,
                width: r.w,
                height: r.h,
                borderRadius: 8,
                backgroundColor: theme.card,
                backgroundImage: `url(${pageSrc})`,
                backgroundSize: `1920px ${PAGE_H}px`,
                backgroundPosition: `-${r.x}px -${r.y}px`,
                opacity: appear,
                transform: `perspective(900px) translateY(${-120 * air}px) rotateX(${16 * air}deg) scale(${scale})`,
                boxShadow: `0 ${30 * air}px ${60 * air}px rgba(30,25,18,${0.22 * air}), 0 ${8 * air}px ${16 * air}px rgba(30,25,18,${0.12 * air})`,
                zIndex: 3,
                pointerEvents: 'none',
              }}
            />
          );
        }

        let seam: React.ReactNode = null;
        if (frame >= land && frame < land + 8) {
          const spread = interpolate(frame, [land, land + 5], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const seamOpacity = interpolate(frame, [land, land + 2, land + 8], [1, 1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const seamW = r.w * spread;
          seam = (
            <div
              key={`seam-${i}`}
              style={{
                position: 'absolute',
                left: r.x + (r.w - seamW) / 2,
                top: r.y + r.h - 2,
                width: seamW,
                height: 2,
                background: theme.accent,
                boxShadow: '0 0 6px rgba(255,107,74,0.35)',
                opacity: seamOpacity,
                zIndex: 4,
                pointerEvents: 'none',
              }}
            />
          );
        }

        return (
          <React.Fragment key={r.file}>
            {patch}
            {flyer}
            {seam}
          </React.Fragment>
        );
      })}
    </PageCam>
  );
};
