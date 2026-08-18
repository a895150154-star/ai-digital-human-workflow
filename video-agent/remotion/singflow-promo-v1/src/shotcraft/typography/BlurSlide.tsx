// Adapted from the exact video-shotcraft blur-slide demo.
// The calibrated timing and three-channel motion are preserved; copy and design tokens are inputs.
import React from "react";
import { useCurrentFrame } from "remotion";
import { DesignStage, E, lerp, seg } from "../fixtures/Motion";

export const BLUR_SLIDE_DURATION = 114;

export type BlurSlideProps = {
  headlineGroups: string[];
  headlineLine2?: string[];
  supportGroups: string[];
  background: string;
  foreground: string;
  support: string;
  accent: string;
  durationFrames?: number;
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
  headlineLine2,
  supportGroups,
  background,
  foreground,
  support,
  accent,
  durationFrames = BLUR_SLIDE_DURATION
}) => {
  const frame = useCurrentFrame();
  const t = Math.min(1, frame / Math.max(1, durationFrames - 1));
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
          tLine={seg(t, 0.06, 0.48)}
          gap={headlineGroups.length > 5 ? 0.035 : 0.055}
          dy={40}
          style={{
            fontWeight: 900,
            fontSize: 28,
            lineHeight: 1.15,
            fontFamily: '"Songti SC", STSong, serif',
            color: foreground,
            letterSpacing: "-0.5px"
          }}
        />
        {headlineLine2 ? (
          <Line
            groups={headlineLine2}
            tLine={seg(t, 0.22, 0.68)}
            gap={0.05}
            dy={36}
            accent={accent}
            style={{
              fontWeight: 900,
              fontSize: 32,
              lineHeight: 1.15,
              fontFamily: '"Songti SC", STSong, serif',
              color: foreground,
              letterSpacing: "-0.5px"
            }}
          />
        ) : null}
        <Line
          groups={supportGroups}
          tLine={seg(t, 0.42, 0.92)}
          gap={0.04}
          dy={26}
          style={{
            fontWeight: 500,
            fontSize: 16,
            lineHeight: 1.4,
            fontFamily: '"Hiragino Sans GB", "PingFang SC", sans-serif',
            color: support
          }}
        />
      </div>
    </DesignStage>
  );
};
