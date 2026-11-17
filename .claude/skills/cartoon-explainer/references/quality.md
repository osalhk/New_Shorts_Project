### Required checks

Validate frontmatter name/description and that every referenced file exists. Parse JSON production files, check asset references, validate every frame interval, ensure the timeline totals 6000 frames and run the project's type check/build. Report the commands actually run and their outcome.

Render a representative 10–15 second section containing character acting, speech if present, a prop interaction, captions and a scene transition. Inspect frames before, during and after expressions and transitions. Inspect the full video's scene boundaries and opening, middle and ending. Use contact sheets to catch continuity issues, but also play motion sections and listen to audio if playback tools are available. State when playback could not be checked.

Verify no clipped faces, deformed rigs, sliding feet, detached props, unreadable text, spelling errors, unintended blank frames, missing assets or accidental animation resets. Check that diagrams communicate the narration and that emotional reactions match events. Check caption timings against actual speech, not script word count alone.

Use ffprobe to verify width, height, codec, pixel format, frame rate, duration and audio stream presence. Inspect the container and stream timelines; require a 120-second composition and investigate export differences beyond approximately one frame. Verify beginning and ending audio, loudness and clipping if audio exists. Do not report the silent preview as upload-ready narrated content.

Record factual support, uncertainty, asset provenance and license restrictions. Preserve original project source and lockfile. Check originality and meaningful educational value, avoiding copied narration, creator identity or repetitive low-value output. Monetization depends on YouTube eligibility and review and is never guaranteed.

### Delivery contract

Provide `out/cartoon-explainer.mp4` only when the finished file exists; otherwise use `out/cartoon-explainer-silent-preview.mp4` and describe what is missing. Include subtitles, metadata suggestions, script, research, assets manifest and `out/quality-report.md`. In the report state tool versions, final duration, output dimensions, render status, narration status, caption timing method, speech animation method, checks performed and unresolved limitations. List actual file paths and concise run/render instructions. Do not claim a connector, asset, preview or upload worked without evidence.
