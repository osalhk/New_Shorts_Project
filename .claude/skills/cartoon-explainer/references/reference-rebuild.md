# Reference → timing map → original rebuild (workflow)

Use this to learn a high-retention Short's *rhythm* and rebuild it with **original** characters, art, script and voice. Never copy another creator's characters, artwork, script wording or voice.

1. **Probe**: ffprobe for size, fps and duration. Measure loudness with `loudnorm print_format=json` (integrated, true peak, LRA) and run `silencedetect` to find pauses.
2. **Frames**: Remotion's bundled ffmpeg has no fps/scale/select filters, so seek-extract one frame per 0.1 s (`-ss t -frames:v 1`). Compute PIL frame differences to find cut and motion peaks. Make 0.5 s contact sheets with `scripts/contact_sheet.py` and view them.
3. **Audio**: get word timings with ElevenLabs Scribe (`creative_transcribe_audio`; costs credits). Run a Python RMS/HF-transient pass per 50 ms to find SFX hits that are not speech, and the bed level.
4. **Write `reference-analysis.md`**: format, voice profile (WPM, gaps, emphasis), shot grammar, overlay vocabulary, caption style, sound design, and a timing-map table of slot → beat → visual → SFX.
5. **Original script**: fit the same beat count and slots. Fact-check it.
6. **Voice**: `creative_list_voices` (expressive, "not theatrical"), then eleven_v4 with sparse tags such as [playful], [whispers] and [laughs]. Download the take and detect pauses to get segment timings.
7. **Audio script** (`scripts/coin-audio.ts` is the template): word timings drive one `EV` event table. The same table places SFX and drives picture events, so sound and motion share frames. Mix with `TARGET=-14 ADIR=… SRC=premix scripts/ep2-mix.sh`.
8. **Picture** (`src/episodes/coin-toss/CoinToss.tsx` is the template): a shot list with camera keys, a punch-in on each cut, highlight meshes on body parts, 2D overlays projected from 3D points (`project`), and captions of 1–3 words with no box.
9. **Verify**: ffprobe frames, loudness within ±1 LU, stills of every shot, and an event-diff table against the reference.
