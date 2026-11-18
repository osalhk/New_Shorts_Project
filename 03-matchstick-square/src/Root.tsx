import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { Matchstick, FRAMES, FPS } from "./episodes/matchstick/Matchstick";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Matchstick" component={Matchstick} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
    <Composition id="MatchstickDebug" component={Matchstick} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false, debugSync: true }} />
  </>
);
