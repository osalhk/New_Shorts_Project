### Reference analysis and mode selection

The supplied images show blocky 3D office characters, a crowd in a dimensional outdoor scene, and a separate flat cartoon character style. These are observed visual properties, not proof of a specific renderer or generating model. Default to `blocky-3d`. Select `hybrid-cartoon` explicitly for the round-face style. Do not mix unrelated character proportions within an episode. Do not reproduce platform UI, usernames or income claims from the reference screenshots.

In blocky-3d mode, use a beveled box head, original hair masses, independent eyebrows, eye whites/pupils/lids and mouth pieces slightly offset from the face to prevent depth flicker. Use pivoted 3D limbs and attached props. Prefer original outfits and proportions. In hybrid-cartoon mode, use the original SVG rig described in characters.md, either as a 2D overlay or as textures/billboards with explicit depth ordering. Choose whether a face should track the camera or remain oriented with the head; do not accidentally rotate facial features away from their geometry.

### Repository analysis and selected Skills

Source catalog: https://github.com/zhuyansen/awesome-claude-video-skills

The catalog is a directory of independent projects, not a single installable production engine. Its end-to-end comparison used a 15-second promo, not a two-minute acted character film. Its timing and security labels are maintainer claims and do not prove suitability for this project. The selections below are based on upstream README/Skill inspection, not an end-to-end execution test.

Required: https://github.com/remotion-dev/skills — official Remotion authoring, composition, captions, docs and rendering guidance. Use its best-practices entry and relevant task-specific Skills. These supply workflow knowledge; they do not include finished character models.

Recommended: https://github.com/iart-ai/webgl-animation-skills — prioritize `threejs-animation`; use `shader-glsl` or `particle-system` only for relevant shots. Adapt interactive/browser animation examples to deterministic frame time before export.

Recommended: https://github.com/iart-ai/explainer-video-skills — use `explainer-video` for narrative structure and synchronization. Its short-duration defaults need an explicit 120-second override. Use diagram guidance only when the explanation benefits from it.

Recommended: https://github.com/iart-ai/tiktok-video-skills — use `short-form-video` and `caption-animation` for vertical pacing and subtitles. Duration and frame-rate settings in this production pack take precedence over upstream defaults. Do not infer that a stated retention target is guaranteed.

Optional style reference: https://github.com/PHANTOMTONYT/motion-design-skills — select only `3d-toy-character` if a rounded toy look is desired, or `hand-drawn-cartoon` for a separate drawn look. These use HyperFrames, with Three.js for the toy style. They are not drop-in Remotion renderer instructions. Retain their original files as references and author a project-specific adaptation. The toy style's rounded shapes differ from the blocky screenshots; retain this project's blocky silhouette when that mode is selected. Do not add HyperFrames merely to consume its style guidance.

Optional alternative: https://github.com/JohnHeibel/ClaudeAnimationBase — p5.js/p5.brush cartoon starter with expression and shot-inspection resources. It uses a different visual approach and rendering workflow. Keep it as a separate experimental project; do not add p5 rendering to the default Three.js composition. Its watercolor rendering can be slow on integrated graphics.

Optional service toolkit: https://github.com/digitalsamba/claude-code-video-toolkit — broader production tooling including voice/image/video workflows. Some generation routes require cloud GPU accounts and usage costs despite open-source model code. Keep those routes disabled in the no-new-paid-service workflow. Use a separate workspace if trying this full toolkit.

### Fetch plan for Claude Code

Inspect existing .claude/skills first. Fetch the following one at a time from the project directory, select Claude Code and project-local placement when prompted, and record exactly which files and revisions were installed:

```bash
npx skills add remotion-dev/skills
npx skills add iart-ai/webgl-animation-skills
npx skills add iart-ai/explainer-video-skills
npx skills add iart-ai/tiktok-video-skills
```

Use installer discovery/help to select only the needed Skills when supported; do not invent CLI flags. If a pack cannot be installed, read its current official installation instructions and report the failure accurately. Avoid duplicate copies with the same skill name. Record upstream URLs, resolved commit hashes when obtainable, license files, included scripts and installation dates in production/skill-lock.json. Preserve upstream attribution and licenses for any reused code.

For the optional style reference, clone to a separate reference directory after checking that it does not already exist:

```bash
git clone https://github.com/PHANTOMTONYT/motion-design-skills.git vendor-references/motion-design-skills
```

Read `3d-toy-character/SKILL.md` as art-direction guidance. Do not activate its HyperFrames workflow in the default project. If copying or adapting its licensed content into project files, preserve its license and attribution and document the adaptation. Prefer an original project Skill that links to upstream instructions instead of duplicating whole packs.

### Extra libraries and tools

| Layer | Packages/tools | Why and limits |
|---|---|---|
| Core composition | react, react-dom, remotion, @remotion/cli | Timeline, scene sequencing and local rendering |
| 3D integration | three, @react-three/fiber, @remotion/three, @types/three | Scenes and integration through ThreeCanvas |
| Useful helpers | @react-three/drei | Geometry, asset-loading and lighting helpers; use only helpers that support deterministic capture |
| Transitions/captions | @remotion/transitions, @remotion/captions | Scene connectors and subtitle data processing |
| Optional polish | @react-three/postprocessing, postprocessing | Restrained bloom, depth of field and other effects; validate export compatibility |
| Media inspection | FFmpeg, ffprobe | Mixing, encoding and output checks |
| Optional asset authoring | Blender | Custom rigs, GLB assets or demanding pre-rendered shots |
| Optional local speech/alignment | An installed engine and compatible aligner | Check hardware needs and individual model/voice commercial licenses |

Use current peer-dependency requirements to choose React, Fiber, Three.js and helpers. Keep all @remotion packages on the same supported version. Do not blindly install the newest incompatible packages together. Do not add postprocessing, physics, GSAP, p5, MoviePy and a second rendering engine by default. Keep a lockfile and make expensive effects optional.

No MCP server is needed to connect these JavaScript libraries. Use a configured MCP only where it adds a concrete capability, such as Blender operation or a deliberately selected hosted service. CLI-based Blender asset generation is also possible.

### 3D timing and rendering contract

Set durationInFrames=6000, fps=50, width=1080 and height=1920. This equals 3000 playback frames per minute. Render throughput depends on GPU/CPU, scene complexity and encoder settings; measure it.

Use ThreeCanvas from @remotion/three. Calculate scene-local seconds as localFrame / fps. Animate every transform, material and camera from that time. Avoid accumulated delta time, requestAnimationFrame loops and real-time controls for exported animation. If using AnimationMixer, seek to the exact requested time, including correct clip blending and local offsets. Sequence inside the 3D canvas must use layout="none". Keep HTML captions in an appropriate overlay outside the 3D canvas.

Load GLB models, fonts and textures before rendering their frames. Localize approved assets and preserve their licenses to avoid remote loading failures during export. Precompute simulation results or use analytic/seeded effects for scrubbable animation; a live physics world must not depend on frames rendering in order. If using temporal postprocessing, verify stable results under random-access rendering or disable it.

For crowds, use instancing for compatible repeated geometry and deterministic variations. Use genuinely compatible rigged/instanced animation techniques for complex walking crowds; simple InstancedMesh alone does not solve arbitrary skeletal animation. Prototype a small crowd first and measure memory and frame time. Use 1–2K textures initially, bounded particle counts, selective shadows and modest postprocessing. Avoid piling every cinematic effect onto every shot.

Use broad key/fill lighting and a separation light where appropriate; maintain a coherent direction and ground contact. Favor perspective wide/medium/close-up coverage rather than constant orbiting. Focus viewers on one causal action. Outdoor crowds need readable staging and lighting, while office close-ups need acting and carefully positioned props. Render facial expressions in a reference sheet before committing to the full episode.

Implement eye targets, blink timing, eyebrow tilt, closed/speaking mouth shapes and expression blending. Store emotional events separately from speech. Procedural expressions should animate the mesh geometry or morph controls actually present; no assumption that imported models support facial animation. Time motion in seconds and convert to frames so the change from 30 to 50 FPS does not speed up acting.

Validate a representative preview at final FPS with reduced dimensions first. Then test one representative final-resolution shot with the chosen WebGL renderer and effects before the full two-minute render. Consult current @remotion/three guidance for headless GL settings. Render with measured concurrency suitable for available memory. Preserve checkpoints and source; report actual render speed and final output properties.

### Updated launch prompt

```text
Read this entire production pack, including stack-and-skills.md.
Create its seven project-local Skill files and fetch the four selected upstream
Skill packs using their documented project-local install routes.
Record what was installed, source URLs and resolved revisions; do not claim an
installation succeeded if it did not. Resolve conflicting engine defaults:
Remotion owns timing/rendering; Three.js owns the dimensional visuals.

Build a 120-second, 1080x1920, 50 FPS, 6000-frame original educational episode.
Default mode: blocky-3d, inspired only by the broad visual traits in my images.
Topic: Why railway tracks must account for thermal expansion.
Use the master prompt's full research, narration and delivery requirements.
Create expressive 3D characters, consistent environments, motivated camera
shots, synchronized captions, narration support and continuous scene staging.
Prototype 10–15 seconds, inspect and improve it, then finish the full episode.
Use local rendering and my recording or a verified commercially usable local
voice. Missing narration means an explicitly labeled silent preview.
Keep optional hosted generators disabled and do not upload or spend money.
Deliver the actual editable project, video status, scripts, sources,
asset licenses, Skill manifest, subtitles and quality report.
```

### Technical sources checked on 2026-11-10

The upstream links above describe each project's capabilities. Additional implementation references:

- https://www.remotion.dev/docs/three
- https://www.remotion.dev/docs/ai/skills
- https://github.com/pmndrs/drei
- https://react-postprocessing.docs.pmnd.rs/introduction

This document is an authored selection and integration plan. It does not claim to contain downloaded upstream repositories, a tested combined implementation, or a generated final film.
