### Scene connectors and continuity

Treat scene connectors as motivated transitions as well as service integrations. Prefer a cut on action, match cut, sound bridge, foreground wipe, gaze-led reveal or short crossfade. Example: a worker points at a rail; cut to a close-up of that same rail; bridge narration across the cut. Preserve object location, character facing and screen direction unless a new establishing shot makes the change clear.

Use approximately 8–25 frame transitions where useful; use hard cuts for clear demonstrations. Do not add a transition merely because a timer elapsed. A camera change, prop movement or expression change can refresh a shot without interrupting explanation. Give viewers time to read diagrams and understand causal movement.

### Captions

Use phrase groups of about 2–6 words, at most two lines, high contrast and a subtle dark backing or outline. Use an original, commercially licensed font. Start around 56–72 px at 1080-wide export and visually adjust. Keep key text roughly within x=80–900 and y=180–1500 as a starting safe area; inspect on a phone because YouTube overlays vary. Keep faces and explanation labels clear.

Create timings from the recorded narration or a verified alignment/transcription step. When timings are estimated from text, label them provisional and regenerate after audio arrives. Highlight important words sparingly. Include a separate SRT or VTT file and validate Unicode and punctuation.

### Audio

Prefer user-recorded narration for a no-new-service-cost workflow. Support WAV or another verified readable audio format. Maintain a natural, clear speaking pace with short pauses before reveals. Do not clone another creator's voice.

Use subtle original or appropriately licensed ambience and effects. Keep music below speech, automate ducking where needed, and avoid startling peaks. A practical delivery target is around -16 to -14 LUFS integrated with true peaks no higher than -1 dBTP; these are production targets, not a claimed YouTube requirement. Measure the actual mix rather than claiming a target was reached. If no music is available, use a clean narration mix.

Check sound licensing for commercial YouTube use. Generate simple effect tones locally if useful. Do not mistake a sound synchronization connector for a license to use its library.

### Render approach

Use one composition with durationInFrames=6000, fps=50, width=1080 and height=1920. Implement the API supported by the installed Remotion version. Ensure all Remotion packages have compatible versions. Use frame-derived transformations and seeded effects. Register the composition with a stable ID such as CartoonExplainer.

Render a low-resolution short preview first, then the full vertical composition locally. Deliver H.264 MP4 with yuv420p and AAC audio when narration exists. Check actual stream details rather than assuming encoder defaults. FFmpeg can inspect, transcode and mix media; it does not generate a finished story or detailed artwork by itself.
