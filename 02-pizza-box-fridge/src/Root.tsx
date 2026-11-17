import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { PizzaBox, FRAMES, FPS } from "./episodes/pizza-box/PizzaBox";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="PizzaBox" component={PizzaBox} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
    <Composition id="PizzaBoxDebug" component={PizzaBox} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: false, debugSync: true }} />
  </>
);
