import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { ShirtFold, FRAMES, FPS } from "./episodes/shirt/ShirtFold";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="ShirtFold" component={ShirtFold} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
    <Composition id="ShirtFoldDebug" component={ShirtFold} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false, debugSync: true }} />
  </>
);
