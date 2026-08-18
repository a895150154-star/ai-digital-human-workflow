import React from "react";
import { Composition } from "remotion";
import { BLUR_SLIDE_DURATION, BlurSlide, type BlurSlideProps } from "./shotcraft/typography/BlurSlide";

const blurSlideDefaults: BlurSlideProps = {
  headlineGroups: ["国产 AI", "真的追上来了吗"],
  supportGroups: ["先看能力", "再看边界"],
  background: "#111a22",
  foreground: "#fffaf2",
  support: "#aebdca",
  accent: "#ff6b4a"
};

export const Root: React.FC = () => (
  <>
    <Composition
      id="ShotcraftBlurSlide"
      component={BlurSlide}
      durationInFrames={BLUR_SLIDE_DURATION}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={blurSlideDefaults}
    />
  </>
);
