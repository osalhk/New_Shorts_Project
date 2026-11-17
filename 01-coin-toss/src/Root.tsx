import React from "react";
import { Composition } from "remotion";
import { ensureFonts } from "./overlay/fonts";
import { CoinToss, FRAMES as COIN_FRAMES } from "./episodes/coin-toss/CoinToss";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <Composition id="CoinToss" component={CoinToss} durationInFrames={COIN_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
);
