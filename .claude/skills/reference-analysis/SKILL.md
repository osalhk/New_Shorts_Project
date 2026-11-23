---
name: reference-analysis
description: Use when the user gives a reference video (Short/Reel/TikTok) to study or re-create — frame-by-frame breakdown of style, cuts/transitions, camera moves (pan/zoom/roll), motion/easing, facial expressions, overlays, captions, VO, music bed and SFX, turned into a beat table that drives the new short. Proven on 04-shirt-fold.
version: 1.0.0
---

# Reference video → measured breakdown → our short

Don't eyeball a reference: measure it, then look at the frames the numbers point to. The reusable script is
`04-shirt-fold/scripts/analyze-reference.py`. Copy it into the new short's `scripts/`.

## 1. Set up (Windows / any machine)
- Copy the video into `NN-slug/reference/` and gitignore `reference/` (it is the user's file and must not be committed).
- Use a Python venv with `opencv-python numpy pillow` (`D:\works\youtube shorts\.venv-analysis` on the Arc PC). OpenCV reads MP4 directly, and `cv2.UMat` optical flow runs on the GPU via OpenCL.
- Get the audio with Remotion's bundled ffmpeg (no system ffmpeg needed): `npx remotion ffmpeg -i reference/x.mp4 -vn -ac 1 -ar 22050 -c:a pcm_s16le reference/x.wav`.
- Run `python -I scripts/analyze-reference.py reference/x.mp4 reference/analysis reference/x.wav`. A 30 s clip takes about 1 min.

## 2. What the script gives you
| Output | Use |
|---|---|
| `frames/fNNNN.jpg` (every frame, 360 px) | close look at any moment |
| `grid_1fps.jpg`, `grid_3fps.jpg`, `grid_10fps_NN.jpg` (labelled f/time) | read the story, then the motion between beats |
| `cuts` in `summary.json` + `cut_NN.jpg` | hard cut vs whip vs multi-frame transition (histogram-diff spike vs local median) |
| `frames.csv`: `flow_mean`, `tx, ty, scale, rot` | motion energy (ease shapes, holds) and camera pan/zoom/**roll** per frame (LK + RANSAC similarity) |
| `motion_peaks` | action accents. Compare them with the word times: in 04 they led their words by 0.3–0.5 s |
| `audio_onsets`, `audio_env_db_250ms` | SFX hits vs consonants (spectral centroid), VO level vs bed level |

Run ElevenLabs STT (`scribe_v1`, `timestamps_granularity=word`, `tag_audio_events=true`) on the WAV to get the narration with word times.
Measure the noise floor inside word gaps (p5 RMS per 2 s): about 17 dB under the VO means a soft bed; near silence means no music.

## 3. Read it (in this order)
1. **1 fps grid:** the story beats, style (render look, palette, set), overlays and caption style.
2. **Cut list:** if it shows 0 cuts, the camera glides continuously, which matches our standing rule.
3. **Camera table:** sum `tx/ty/scale/rot` per 0.5 s. Look for push-ins (scale > 1.2), pull-outs, roll used as style, and **holds**: flow below 0.5 px/f during hand actions. In 04 the camera moved *between* actions and held *during* them.
4. **10 fps grids** around each transition and each expression change: count the frames for transitions, expressions, and the anticipation and settle of a move.
5. **Audio:** list the VO words, measure the bed level, and map each onset to a visible event or to a consonant.

## 4. Write `docs/reference-analysis.md`
Cover: source specs, style, overlays, captions, narration with word times, a beat table (t, beat, picture, measured camera, overlay),
the motion vocabulary (glide lengths, holds, roll range, overlay draw-on times), sound, and **"our take"**.
Our take lists what we keep, and what changes because of our cast, LEARNINGS or the user's decisions.

## 5. Decisions to ask (only these)
- Tone: match the reference, or keep the project's tone rules? In 04 the user said **match the reference**.
- Voice: follow the reference (VO or none)? The narrator itself is our choice (see CLAUDE.md).
Everything else (story, beats, camera language) follows the reference and the project rules without asking.

## 6. Then build with `shorts-master`
Keep the reference's narration (word for word when re-creating). Keep its beat order, its camera rhythm (glide between actions, hold on
them, roll), and its overlay language. Our cartoon cast adds faces: give the reactions an expression key, and add reaction vocals
in narration pauses when the user wants engagement (see the 04 LEARNINGS).
