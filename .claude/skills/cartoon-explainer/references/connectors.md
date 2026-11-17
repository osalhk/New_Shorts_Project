### Tool and connector discovery

Before use, check CLI executable availability and versions, inspect project package metadata, and list configured Claude Code tools/MCP servers using supported commands for that installation. Consult `claude --help` and current official documentation if uncertain. Record capability status without printing credentials. Do not install an unknown third-party MCP server solely because its name sounds relevant.

| Capability | Default implementation | Optional integration | Missing-tool fallback |
|---|---|---|---|
| Research | Available web tools and primary documentation | User-configured research connector | Draft with explicit unverified claims |
| Characters | React and original SVG | Verified image tool for original assets | Draw vectors in code |
| Backgrounds | Layered original SVG | Blender CLI/Python or verified image service | Simpler original vector scenery |
| Animation/export | Local Remotion | Verified renderer MCP if actually configured | Report dependency issue and preserve source |
| Speech | User recording | Installed local speech engine or selected voice API | Labeled silent preview |
| Alignment | Existing local aligner/transcriber | Verified transcription API | Estimated captions marked provisional |
| Sound | Original generated effects/user assets | Licensed sound library connector | Clean narration without music |
| Generative video | Disabled | User-selected documented provider API/MCP | Code-driven animation |
| Upload | Manual YouTube Studio | YouTube Data API with user OAuth | Prepare metadata and local files |

For every optional integration record provider, official docs URL, actual tool name or API operation, authentication requirements, supported inputs/outputs, pricing checked date, commercial-use terms, rate limits and test result. Test with the smallest useful request only after any spending is explicitly authorized. Do not equate an existing Claude subscription with credits for other providers.

Seedance or any similarly named service is optional: verify the actual vendor, model/version, documented endpoint, account access and regional availability. Do not fabricate a “Seedance MCP” or assume a connector exists. If the user mentions another product name, verify its identity before configuring it.

### Adapter contract

Define a provider-neutral project interface, then implement adapters only for verified services:

- `capabilities()` returns supported operations and verified limits.
- `estimate(request)` returns known estimated cost, or unknown; never substitute zero for unknown.
- `submit(request)` accepts task type, approved source assets, style constraints, duration, aspect ratio, seed where supported, and output destination.
- `status(jobId)` returns queued/running/succeeded/failed using the provider's real states mapped to this contract.
- `collect(jobId)` downloads confirmed outputs and records provenance and license information.

Respect providers without asynchronous jobs; do not force fictitious polling endpoints. Preserve resumable job IDs, use bounded exponential retry for transient failures, obey rate limits, avoid duplicate billed submissions, and report failures. Store secrets in local environment configuration excluded from Git; never embed keys into client-side code or the Skill.

For generated character clips, supply a reference sheet when supported, consistent appearance details, a precise action, camera and scene description. Request only capabilities actually supported by the selected service. Inspect for identity drift, hands, clothing changes and unwanted text. Composite captions in Remotion afterward.

### Upload connector

Manual upload is the baseline. An optional YouTube adapter needs user OAuth and current official API documentation. Prepare title, description, audience declaration, visibility and any relevant synthetic-content disclosure for review. Do not upload or publish under a video-production-only request. Do not guess channel identity, mark content made for kids solely because it is cartoon, or promise monetization. If later authorized to upload, verify exact destination and desired visibility.

### Official starting references

- Remotion creation: https://www.remotion.dev/docs/
- Remotion Agent Skills: https://www.remotion.dev/docs/ai/skills
- Official Skill install command documented at preparation time: `npx skills add remotion-dev/skills`. Use project-local placement and inspect installer options for Claude Code. Do not overwrite the custom Skill.
- Remotion licensing: https://www.remotion.dev/docs/license/pricing
- Blender: https://www.blender.org/ and https://docs.blender.org/api/current/
- FFmpeg and ffprobe: https://ffmpeg.org/ffmpeg.html and https://ffmpeg.org/ffprobe.html
- YouTube upload API: https://developers.google.com/youtube/v3/docs/videos/insert
- YouTube monetization policy: https://support.google.com/youtube/answer/1311392

Tool versions and hosted service terms change. Recheck current official documentation when implementing. Remotion listed a free license for individuals and organizations up to three people when this pack was prepared on 2026-11-09; verify eligibility against current terms. Blender is free/open source; downloaded models, fonts and audio may carry separate licenses.
