import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { ChocolateRPS, FPS, FRAMES } from "./episodes/rps/Episode";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="RPS" component={ChocolateRPS} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
    <Composition id="RPSDebug" component={ChocolateRPS} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false }} />
  </>
);
