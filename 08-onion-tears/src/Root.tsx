import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { FPS, FRAMES, OnionTears } from "./episodes/onion/Episode";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Onion" component={OnionTears} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
    <Composition id="OnionDebug" component={OnionTears} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false }} />
  </>
);
