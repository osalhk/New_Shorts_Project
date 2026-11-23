import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { Shirt, FRAMES, FPS } from "./episodes/shirt/Shirt";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Shirt" component={Shirt} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
    <Composition id="ShirtDebug" component={Shirt} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false, debugSync: true }} />
  </>
);
