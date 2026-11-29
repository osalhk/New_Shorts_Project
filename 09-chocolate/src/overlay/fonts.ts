import { continueRender, delayRender, staticFile } from "remotion";

/** Noto Sans (SIL Open Font License 1.1), bundled locally in public/fonts. */
export const fontFamily = "NotoSansLocal, sans-serif";
/** Premium caption faces (Noto, SIL OFL 1.1). */
export const displayFamily = "NotoSansDisplayLocal, NotoSansLocal, sans-serif";
export const monoFamily = "NotoSansMonoLocal, monospace";
export const serifFamily = "NotoSerifDisplayLocal, serif";

let loaded = false;
export const ensureFonts = () => {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("Loading Noto fonts");
  const faces = [
    new FontFace("NotoSansLocal", `url(${staticFile("fonts/NotoSans-ExtraBold.ttf")})`, { weight: "800" }),
    new FontFace("NotoSansLocal", `url(${staticFile("fonts/NotoSans-Black.ttf")})`, { weight: "900" }),
    new FontFace("NotoSansDisplayLocal", `url(${staticFile("fonts/NotoSansDisplay-SemiBold.ttf")})`, { weight: "600" }),
    new FontFace("NotoSansDisplayLocal", `url(${staticFile("fonts/NotoSansDisplay-Bold.ttf")})`, { weight: "700" }),
    new FontFace("NotoSansMonoLocal", `url(${staticFile("fonts/NotoSansMono-Medium.ttf")})`, { weight: "500" }),
    new FontFace("NotoSerifDisplayLocal", `url(${staticFile("fonts/NotoSerifDisplay-Italic.ttf")})`, { weight: "400", style: "italic" }),
  ];
  Promise.all(faces.map((f) => f.load()))
    .then((fs) => {
      fs.forEach((f) => document.fonts.add(f));
      continueRender(handle);
    })
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
};
