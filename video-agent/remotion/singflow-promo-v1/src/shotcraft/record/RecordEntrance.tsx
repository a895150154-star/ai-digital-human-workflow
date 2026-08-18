import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {PageCam, type CamKey} from '../../lib/PageCam';
import layout from '../../live-layout.json';
import {theme} from '../../theme';
import {PaperTitleCard} from '../typography/PaperTitleCard';

const TITLE_END = 55;
const CARD = layout.record.cutouts.card;
const CAM: CamKey[] = [
  {frame: 0, cx: 960, cy: 540, zoom: 0.92},
  {frame: 36, cx: CARD.x + CARD.w / 2, cy: CARD.y + CARD.h / 2, zoom: 1.35},
  {frame: 125, cx: CARD.x + CARD.w / 2, cy: CARD.y + CARD.h / 2, zoom: 1.42},
];

export const RecordEntrance: React.FC = () => {
  const frame = useCurrentFrame();
  const pageIn = interpolate(frame, [TITLE_END - 6, TITLE_END + 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const hires = interpolate(frame, [TITLE_END + 8, TITLE_END + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{background: theme.paper}}>
      {frame < TITLE_END + 2 ? (
        <PaperTitleCard
          duration={TITLE_END}
          words={[{text: '录下'}, {text: '这一句', accent: true}, {text: '对比原唱'}]}
          sub="当前句录唱"
        />
      ) : null}
      {pageIn > 0 ? (
        <AbsoluteFill style={{opacity: pageIn}}>
          <PageCam src="textures/live/record-full.png" pageH={layout.record.pageH} keys={CAM} ease={Easing.bezier(0.33, 0, 0.15, 1)}>
            <Img
              src={staticFile(`textures/live/${CARD.file}`)}
              style={{
                position: 'absolute',
                left: CARD.x,
                top: CARD.y,
                width: CARD.w,
                height: CARD.h,
                opacity: hires,
                display: 'block',
              }}
            />
          </PageCam>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
