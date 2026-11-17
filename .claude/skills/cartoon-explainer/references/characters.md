### Character construction

Build an original reusable SVG/React rig with separate head, hair, brows, eyelids, pupils, mouth, torso, upper/lower arms, hands, upper/lower legs, feet and accessories. Use local joint coordinates with consistent shoulder, elbow, hip and knee pivots. Use an SVG viewBox and transform groups so scaling does not alter proportions. Keep clothing colors and identifying features consistent across shots.

Use rounded line caps, strong silhouettes, readable hands and restrained outlines. Give the protagonist a distinctive hairstyle, outfit and accessory. Produce a reference sheet with front, three-quarter and side views; avoid mirroring asymmetric accessories incorrectly. Add foreground contact shadows to anchor feet.

Expose a component interface equivalent to:

`Character({id, x, y, scale, facing, pose, expression, gazeTarget, mouthShape, blink, handProp, expressionWeight})`.

Implement named poses: idle, walk, point, explain, lean, inspect, startled, celebrate, sit and hold-object. Interpolate joint rotations with easing. Make walk motion proportional to translation, with feet contacting the floor and no continuous sliding. Hide or layer far limbs correctly. Give pointing gestures a specific target. Keep held props attached to the hand transform.

### Expressions

| State | Brows and eyes | Mouth and body |
|---|---|---|
| Neutral | Relaxed brows, focused pupils | Closed relaxed mouth, upright posture |
| Curious | One raised brow, gaze at object | Small open mouth, slight forward lean |
| Confused | Uneven inward brows, short glance | Asymmetric mouth, head tilt |
| Surprised | Raised brows, open eyes | Rounded mouth, small recoil |
| Worried | Raised inner brows, tense lids | Narrow open mouth, tucked shoulders |
| Skeptical | Lowered single brow, half-lids | Side mouth, restrained lean |
| Explaining | Attentive eyes, gentle brows | Speech shapes, deliberate open-hand gesture |
| Realization | Brows lift, eyes return to cause | Brief open mouth then smile |
| Relieved | Lids relax, brows settle | Exhale pose and soft smile |
| Happy | Gentle raised cheeks/eyes | Smile and relaxed open posture |

Blend expressions over approximately 7–17 frames, adjusting for dramatic purpose. Avoid randomly cycling expressions. Add anticipation before major actions and a brief settle afterward. Use head direction and gaze to lead the viewer to the relevant object before a reveal. Avoid excessive bouncing and constant camera movement.

Schedule deterministic blinks with varied intervals around 2.5–6 seconds, each lasting roughly 5–8 frames at 50 fps. Adjust for acting; do not blink during every key reveal. Seed any variation with character and shot IDs.

### Speech animation

Support closed/rest, open-A, wide-E, rounded-O/U and pressed-M/B/P mouth shapes. If real phoneme alignment exists, map its timestamps to shapes. Otherwise use amplitude-derived opening plus manually timed closures for an approximate talking effect. Mark that method as approximate. For voiceover where characters are not speaking, keep their mouths in acting poses instead of making everyone talk.

### Environment depth

Use background, midground and foreground layers, a consistent horizon, contact shadows, coherent light direction and scene-specific props. Parallax layers may move at different rates during camera moves. Use original SVG scenery for the local baseline; optional Blender renders can supply camera-consistent environments. Complex 3D backgrounds require additional modeling and render time and are not guaranteed from one prompt.
