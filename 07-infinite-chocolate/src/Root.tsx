import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { Chocolate, FRAMES, FPS } from "./episodes/chocolate/Chocolate";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Chocolate" component={Chocolate} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
    <Composition id="ChocolateDebug" component={Chocolate} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false, debugSync: true }} />
  </>
);
