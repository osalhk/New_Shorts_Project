import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { FPS, FRAMES, GrilledCheeseHotDog, HotdogCover } from "./episodes/hotdog/Episode";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Hotdog" component={GrilledCheeseHotDog} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
    <Composition id="HotdogDebug" component={GrilledCheeseHotDog} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false }} />
    {/* dev: full-body wide view (legs/steps check) */}
    <Composition id="HotdogWide" component={GrilledCheeseHotDog} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false, wide: true, captions: false }} />
    <Composition id="HotdogCover" component={HotdogCover} durationInFrames={1} fps={FPS} width={1080} height={1920} />
  </>
);
