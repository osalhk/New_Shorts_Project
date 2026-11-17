### Production design

Use one central question, a concrete protagonist or demonstration, a causal explanation and a satisfying payoff. Make every scene add information or advance the story. Aim for 250–280 English words initially; measure the actual read and rewrite for natural delivery. Do not force a voice into 120 seconds by extreme speeding or pad with long holds.

Use this exact timing envelope as a starting structure, subdividing into 20–28 shots as needed:

| Time | Story task | Visual task |
|---|---|---|
| 0–3 | Establish a surprising problem | Immediate clear action and an expressive reaction |
| 3–12 | Ask the central question | Establish character, object and setting |
| 12–28 | Set up the everyday expectation | Show a concrete example |
| 28–48 | Explain the first causal step | Animate the mechanism, not decorative text |
| 48–70 | Introduce the complication | Show a consequence and character reaction |
| 70–92 | Reveal the solution | Demonstrate how it changes the outcome |
| 92–110 | Explain the important nuance | Compare cases or correct a misconception |
| 110–120 | Resolve and reward attention | Return to the opening image with new meaning |

For the railway pilot: use an original fictional maintenance worker and passenger. Show a rail warming and expanding with visibly labeled exaggeration; show why uncontrolled stress can be a problem; contrast joints with continuous welded rail and its engineered management. Avoid instructions for approaching real tracks, touching infrastructure or performing rail maintenance. Use source-supported facts without invented incident statistics or unsupported universal temperature thresholds.

Create these production outputs:

- `production/brief.json`: topic, audience, duration, fps, dimensions, budget mode, narration mode.
- `production/research.md`: claim, primary source URL, exact supporting detail, confidence and access date.
- `production/narration.txt`: final spoken text only.
- `production/scenes.json`: scene boundaries, shots, narration, characters, props, expressions, camera, transitions and sound cues.
- `production/assets.csv`: asset ID, local path, creator/source, license, attribution, commercial-use status.
- `production/capabilities.md`: tool availability, verified connectors and fallback decisions.
- `src/`: editable composition, reusable characters, environments, captions and scene components.
- `out/`: preview, final MP4, SRT/VTT, metadata and quality report.

Store scene boundaries as integer frames. Use `[startFrame,endFrame)` intervals. At 50 fps, total composition duration is 6000 frames. Scene intervals must cover the full timeline without accidental gaps or double counting. Allow deliberate visual/audio overlap on separate tracks. A transition consumes frames already included in scene timing.

Suggested scene record fields: `id`, `startFrame`, `endFrame`, `narration`, `backgroundId`, `characterTracks`, `propTracks`, `cameraTrack`, `transitionIn`, `soundCues`, `captionIds`, `sourceClaimIds`. Character tracks contain timestamped pose, expression, gaze and speech events. Validate that every referenced ID exists.
