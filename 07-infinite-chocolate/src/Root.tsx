import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { Sheriff, FRAMES, FPS } from "./episodes/sheriff/Sheriff";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Sheriff" component={Sheriff} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
    <Composition id="SheriffDebug" component={Sheriff} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false, debugSync: true }} />
  </>
);
