// Adapted from the exact video-shotcraft blur-slide demo.
// The calibrated timing and three-channel motion are preserved; copy and design tokens are inputs.
import React from "react";
import { DesignStage, E, lerp, seg, useT } from "../fixtures/Motion";

export const BLUR_SLIDE_DURATION = 114;

export type BlurSlideProps = {
  headlineGroups: string[];
  supportGroups: string[];
  background: string;
  foreground: string;
  support: string;
  accent: string;
};

const Line: React.FC<{
  groups: string[];
  tLine: number;
  gap: number;
  dy: number;
  style: React.CSSProperties;
  accent?: string;
}> = ({ groups, tLine, gap, dy, style, accent }) => (
  <div style={{ display: "flex", gap: "0.32em", ...style }}>
    {groups.map((group, index) => {
      const progress = seg(tLine, index * gap, index * gap + 0.32, E.outCubic);
      return (
        <span
          key={`${group}-${index}`}
          style={{
            display: "inline-block",
            opacity: progress,
            transform: `translateY(${lerp(progress, dy, 0)}px)`,
            filter: `blur(${(1 - progress) * 10}px)`,
            color: accent && index === groups.length - 1 ? accent : undefined
          }}
        >
          {group}
        </span>
      );
    })}
  </div>
);

export const BlurSlide: React.FC<BlurSlideProps> = ({
  headlineGroups,
  supportGroups,
  background,
  foreground,
  support,
  accent
}) => {
  const t = useT();
  return (
    <DesignStage bg={background} raster="zoom">
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          gap: 16,
          overflow: "hidden",
          padding: "0 38px"
        }}
      >
        <Line
          groups={headlineGroups}
          tLine={seg(t, 0.06, 0.62)}
          gap={headlineGroups.length > 5 ? 0.035 : 0.055}
          dy={40}
          accent={accent}
          style={{
            fontWeight: 900,
            fontSize: 34,
            lineHeight: 1.15,
            fontFamily: '"Songti SC", STSong, serif',
            color: foreground,
            letterSpacing: "-0.5px"
          }}
        />
        <Line
          groups={supportGroups}
          tLine={seg(t, 0.34, 0.9)}
          gap={0.04}
          dy={26}
          style={{
            fontWeight: 500,
            fontSize: 14,
            lineHeight: 1.4,
            fontFamily: '"Hiragino Sans GB", "PingFang SC", sans-serif',
            color: support
          }}
        />
      </div>
    </DesignStage>
  );
};
