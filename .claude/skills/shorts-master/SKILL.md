---
name: shorts-master
description: Generate narrated vertical YouTube Shorts, Reels, and TikTok videos with Remotion. Covers scripting, storyboarding, audio timing, 2D or 3D animation, character hands, captions, preview, and final video export.
---

# Short Video Production

Turn one idea into a clear, engaging vertical short. Follow the production stages below, entering at the relevant stage when editing an existing video. This master consolidates the video-generation guidance from the project's specialist skills; use the linked sources only for implementation details needed by the current task.

## 1. Scope and project defaults

Before planning, read the repository's [CLAUDE.md](../../../CLAUDE.md), [LEARNINGS.md](../../../LEARNINGS.md), and the target short's README and learnings. Current user instructions override project defaults. Project rules and measured learnings override generic recommendations in specialist references.

| Setting | Default for this repository |
| --- | --- |
| Format | Vertical 9:16, 1080 x 1920, 30 fps |
| Duration | About 25–41 seconds; follow the user's requested length |
| Story | One core idea and one clear payoff |
| Staging | One continuous scene; eased camera glides and readable spatial relationships |
| Explanation | Show the mechanism directly through visible actions or comparisons |
| Tone | Curious, mysterious, or serious; follow project audio guidance |
| Characters | Present the action; narration is voice-over, without lip-sync |
| Captions | Readable phrases with active-word highlighting |
| Ending | Complete final sentence and short music outro; visual loop where appropriate |

Use motion, a revealing action, a camera move, or a caption emphasis to renew attention without replacing the project's continuous scene with a hard-cut montage. Do not add a CTA unless it serves the requested video.

If the idea is underspecified, infer reasonable creative choices from the request and existing work. Clarify only decisions that materially affect the result. Choose a suitable narrator using project guidance rather than asking the user to choose a voice.

## 2. Project structure

Each new short gets the next available `NN-slug/` folder and builds independently.

```text
NN-slug/
|-- README.md                 Status, run commands, composition names, asset locations
|-- LEARNINGS.md              Work journal and retrospective
|-- docs/
|   `-- plan.md               Script, storyboard, timing, style, milestones
|-- src/
|   |-- index.ts              Remotion entry point
|   |-- Root.tsx              Composition registration
|   |-- episodes/<slug>/      Episode scenes, script, timeline, acting
|   |-- lib/                  Animation and timing helpers
|   |-- overlay/              Captions and typography
|   |-- three/                3D stage, character, and reusable props when needed
|   `-- shorts/               Episode composition and shared types
|-- scripts/
|   |-- audio/                Voice, alignment, mix, timeline, sync checks
|   `-- contact_sheet.py      Visual inspection helper when available
|-- public/                   Fonts, voice, music, SFX, images, models
|-- out/                      Ignored previews, stills, exports, subtitles
|-- package.json
|-- remotion.config.ts
`-- tsconfig.json
```

Use the existing project templates and reusable implementation from the most recent short. Inspect files before copying; the repository may have been cloned partially. Copy only the reusable pieces needed by this video. Keep each short self-contained: no imports from another short's folder. Retain required existing rendering fixes such as `GpuFinish` and `smoothArms` when reusing the 3D stage and cast.

Keep credentials in ignored environment files. Keep renders and regenerable bundles in `out/`. Add a new short to the root README index.

## 3. Script and storyboard

Write the script before detailed animation. State the video's single takeaway in one sentence, then build an arc around it.

| Beat | Purpose | Visual treatment |
| --- | --- | --- |
| Hook | Create a clear question or promise immediately | Strong opening image and short readable hook; avoid a fade from black |
| Setup | Establish only the context needed to understand the action | Show the subject, important props, and their relationship |
| Demonstration | Reveal the mechanism in concrete steps | One meaningful action per beat; slow down where understanding needs time |
| Payoff | Resolve the opening question | Show the result directly and allow it to register |
| Ending | Finish the thought and close the piece | Complete narration, brief music outro, optional visual return to the opening |

Remove introductions, repeated explanations, and actions that do not advance the idea. Use one consistent analogy for an abstract mechanism. Estimate narration length at roughly 2–2.3 words per second for planning only; final timing comes from the recorded voice.

Write `docs/plan.md` with:

- Core idea, audience, duration, tone, and visual style.
- Exact narration, divided into clear action beats.
- For every beat: narration, visible action, camera/framing, caption, and audio cue.
- Assets needed and how they will be obtained or generated.
- A small consistent palette, type scale, and motion style.
- Milestones: audio mix, blocking preview, polish, final export.

Keep story information visible long enough to understand. Prefer physical demonstrations over decorative overlays. Route camera moves around characters and props so the important action remains visible.

## 4. Narration, audio, and the shared timeline

Produce and verify the narration before locking animation timing.

1. Choose the voice from project guidance: Callum for curious mystery/trick narration; Liam for energetic practical or kitchen demonstrations, unless the user requests another direction.
2. Generate or record the exact script with the project's audio tools. Verify the take with speech-to-text; correct dropped or changed words before building on it.
3. Obtain real word/character alignment for that exact take. Never distribute sentence timing evenly across words.
4. Build the shared timeline using the existing `script.ts` → `timeline.json` pipeline. Visual actions, captions, SFX, and music automation must use the same timing source.
5. Layer voice, restrained music, ambience, and action SFX. Match tone to the story. Use the project's audio checks and mix targets, including approximately −14 LUFS and a true-peak ceiling of −1 dBTP where its tooling supports verification.
6. Review the audio-only mix at the project's approval milestone before detailed picture work.

Place a contact sound on the moment its action completes. End risers on their target word or reveal. Leave music long enough for a complete outro. If the voice take changes, regenerate alignment and rebuild the timeline rather than shifting caption offsets by eye.

## 5. Build the Remotion composition

Use the installed project's Remotion APIs and existing conventions. Register the composition in `Root.tsx`, define its dimensions, fps, and duration, and keep input props explicit. Derive data-dependent duration from the shared timeline rather than maintaining conflicting values by hand.

Drive every visible animation from the current frame and video configuration:

```tsx
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

export const Reveal = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const progress = interpolate(frame, [0, 0.4 * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return <div style={{opacity: progress}}>The visible mechanism</div>;
};
```

- Use frame-based interpolation, springs, and timeline cues for movement and reveals.
- Avoid wall-clock timers, CSS transitions, unseeded randomness, and realtime animation loops in rendered motion.
- Keep fonts, models, images, and audio available to the renderer; use the project's asset loading conventions.
- Maintain one type system, color meaning, and motion vocabulary throughout the video.
- Make changes readable without turning every word or object into an attention effect.
- Start Remotion Studio as soon as the composition runs and verify that the intended composition loads. Keep the preview available during iteration.

For a 2D short, use the same story, timing, typography, and review stages; omit the 3D rigging stage below.

## 6. Optional 3D scenes and character performance

Use this stage only when the video needs 3D scenes or characters.

### Camera and scene

Compose for vertical depth. Put important work zones in front of or behind one another when side-by-side placement makes them too small. Check the camera's path for occlusion, clipping, and misleading views of the physical mechanism. Keep materials and lighting consistent and limit effects that obscure the action.

Derive transforms from the Remotion frame. For GLTF clips or mixers, evaluate the animation at the requested render time rather than advancing it from realtime delta. Reuse geometry/materials where appropriate and release resources when the scene is disposed.

### Hands, arms, and gestures

When characters touch props or gesture, follow the project's `character-hands` recipe:

- Attach MacroHands to the Character arm rig and use `smoothArms`; hide the original hands when replacing them.
- Solve each hand against the animated shoulder position, including torso motion and character scale.
- Clamp reach to the real arm length and limit wrist bend using the established solver; move an unreachable target or prop rather than detaching a hand.
- Preserve fingertip contact while solving the wrist orientation.
- Smooth hand and camera tracks in time so motion does not stop at every key. Keep fast intentional gestures separate from the smoothing pass.
- Stagger finger motion and add restrained breathing, eye movement, and expression changes.
- Aim readable gestures toward the shot's camera. Avoid end-on views that hide fingers or contact.

Use the existing implementation for exact rig constants and coordinate systems. Do not guess replacement values. Run `scripts/check-hands.ts` when present, and inspect contact and gesture frames before rendering a video.

## 7. Captions and vertical layout

Use measured word timestamps from the exact voice take. Keep phrase grouping and active-word selection separate: the phrase stays readable while its current spoken word highlights.

| Element | Production rule |
| --- | --- |
| Phrase duration | At least about 1 second; target about 1.5 seconds when the narration allows |
| Text layout | One readable phrase, at most two lines; avoid rapid 1–3 word flashes |
| Highlight | One accent color for the active word; a few selected keywords may use the project accent |
| Typeface | Bold sans-serif with high contrast and outline/shadow where needed |
| Size | Start around 56–80 px at 1080 x 1920; inspect on a phone-sized preview |
| Position | Keep captions away from the demonstrated action and inside the safe area |
| Animation | Frame-driven entrance or subtle emphasis; no distracting repeated bouncing |

Use a central 900 x 1400 region as an initial layout guide at 1080 x 1920, reserving roughly 120 px at the top and right and 320 px at the bottom for platform UI. This is a starting guide: inspect the intended platform layout and avoid overlap with faces, hands, props, and important labels.

For Remotion caption helpers, use the installed `@remotion/captions` data model and confirm the expected fields. Keep timestamps in the same timebase as the audio. Sample frames immediately before, during, and after a word transition to verify the highlight. Generate burned-in captions and sidecar `.srt` from the same timing source for final delivery.

## 8. Preview and quality checks

Follow the repository's milestones: approved audio mix → blocking preview → polish → final export. A request for a preview does not automatically request a final encode.

Before each video render:

1. Render stills at the opening, every meaningful action/contact beat, the payoff, and the final frame.
2. Inspect them directly or in a contact sheet. Check framing, continuity, hand attachment, text clipping, safe areas, and whether each action matches the spoken line.
3. Run available hand and audio-sync checkers. Investigate visible pose jumps, missed contacts, and drift before encoding.
4. Verify the exact requested topic and shipped props, rather than checking only placeholder defaults.
5. Use the project's rendering playbook for the actual machine. Preserve GPU completion handling where required and avoid assuming another laptop's GPU settings apply.

Keep previously approved versions recoverable before large reworks. Record user feedback, measured values, and fixes in the short's learning journal.

## 9. Export and deliver

When an export is requested or an agreed render milestone is reached, render to the short's ignored `out/` folder. Run commands from that short's project directory and substitute its actual entry point and composition ID.

```text
npx remotion compositions src/index.ts
npx remotion still src/index.ts <CompositionId> out/hook.png --frame=0
npx remotion render src/index.ts <CompositionId> out/short.mp4
```

Use the project's supported CLI flags and GPU settings. Render a lower-resolution blocking preview before a costly final render when the milestone calls for it.

Final delivery checks:

- MP4 plays from beginning to end with the expected dimensions, fps, and duration.
- Narration is complete and audible; music and SFX do not mask it or clip.
- Captions match the narration, remain readable, and have a matching `.srt`.
- The physical explanation is clear; contacts and camera moves are continuous.
- Ending is complete, with no unintended black tail or cut-off music.
- Project README identifies the composition, run/render commands, and output paths.

Provide the output paths and any material limitation. Report checks as passed only after actually running or observing them. At an approved version or delivery, complete the retrospective and merge reusable findings into root LEARNINGS.md.

## Specialist references for video generation

These ten sources contribute to the workflow above. Open the relevant skill and only the supporting references needed for the current production stage. Resolve paths inside a source skill relative to that skill's directory.

| Source | Use for |
| --- | --- |
| [sound-design](../sound-design/SKILL.md) | **Narration, hook line, reaction vocals, SFX/music prompts, energy arc, levels, mastering** (approved recipe) |
| [reference-analysis](../reference-analysis/SKILL.md) | **Start here when the user supplies a reference video:** measured frame-by-frame breakdown → beat table |
| [short-form-video](../short-form-video/SKILL.md) | Hook, single-idea storytelling, retention, loop planning, vertical composition |
| [explainer-video](../explainer-video/SKILL.md) | Narration, storyboard, mechanism demonstration, consistent scene design |
| [caption-animation](../caption-animation/SKILL.md) | Timestamped phrase/word animation and subtitle output |
| [character-hands](../character-hands/SKILL.md) | Exact project rig, reach/contact solver, smooth hand performance |
| [threejs-animation](../threejs-animation/SKILL.md) | 3D scenes, cameras, GLTF animation, resource management |
| [remotion-create](../remotion-create/SKILL.md) | New video project or composition setup |
| [remotion-markup](../remotion-markup/SKILL.md) | Frame-driven layout, media, visual animation, effects |
| [remotion-captions](../remotion-captions/SKILL.md) | Caption data and Remotion caption helpers |
| [remotion-studio](../remotion-studio/SKILL.md) | Running and checking the composition preview |
| [remotion-render](../remotion-render/SKILL.md) | Still images, preview renders, and final video export |
