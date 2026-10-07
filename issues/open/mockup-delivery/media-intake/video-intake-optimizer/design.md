# Design: video-intake-optimizer

## Binding decisions, verbatim

### mockup-delivery/forks/video.md (Video as a supported asset)

#### Taken
Operator 2026-10-06: Round 7 "1a - ... in general videos should be allowed, not just the videos without sound | 2 - ... really good automated process. Same as like images ... | 3 - This depends on what type of video. | 4a |", Round 7b "02 | q2 2a | q3 a |".

Reason (operator): video is a normal site asset, shrunk automatically at intake like photos, with quality kept good for viewing.

- Scope: background and content video, role declared per use by the orchestrator from the brief. Uncertain role never gets the sound-removing recipe.
- Intake step inside info-gathering, same approval rule as photos. Originals untouched. Managed pool media/web/videos/ with map binding use id, source hash, role, audio tracks, recipe version, output hash, poster, captions and text alternative. Project-local ffmpeg/ffprobe declared in package.json and proven, no system fallback.
- Recipes (starting policies, quality decided by an agent-judged rendered comparison with the original): H.264 MP4 yuv420p +faststart, orientation first, max 1920 px wide, never enlarged, never trimmed or cropped, lower source frame rates kept. Background: no audio, max 30 fps, CRF 23 medium. Content: audio AAC 128 kb/s (compatible AAC stream-copied), source fps up to 60, CRF 20 slow. Poster generated if missing with the photo recipe. HDR, high bit depth, alpha and unusual audio hold approval with a named remedy.
- Size (O2): 25 MiB per mockup file (all admitted types, inclusive) end to end.
  - Lens: MOCKUP_MAX_UPLOAD_BYTES 26214400 in workers/api/wrangler.toml:29,63, DEFAULT_MOCKUP_MAX_UPLOAD_BYTES (handlers/mockups.ts:17), stale 10MB comments, docs/api.md:108-110, docs/operations.md:33, openapi.json:1717 (also lists .vtt), tests/unit/v1-mockups.test.ts:43-47 and mockups-roundtrip.test.ts:54.
  - Framework: LENS_MOCKUP_MAX_FILE_BYTES (integrations/lens/shared.ts:579), integrations/lens/README.md:141, design-create-mockup kit/contracts.md:44,75, build/variant-builder.md:84, prep/variant-planner.md:207 allowlist.
  - Tests: accept at 26,214,400 bytes, reject one byte above (framework rejects before network), two max files plus a companion split across batches. Batch bounds 200 files and 50 MiB unchanged. deploy-core.ts:2366 gzip cap untouched.
  - Lens limit deployed and proven before the framework limit rises. Output over 25 MiB holds approval with triage (shorter source or changed requirement). Never re-squeezed to fit.
- Captions (2a): companion WebVTT per content use with language, label, video revision and hash, staged with its video, native `<track kind="captions">`. `.vtt` text/vtt admitted by Lens MOCKUP_CONTENT_TYPES, framework lists, static-http.mjs, selected-artifact inventory and site copier. `.mp4`/`.webm` admitted by framework lists. The single authority is extension-authority.
- Embedded subtitles: text tracks of the explicitly selected language convert to WebVTT. Image-based tracks hold with a request for a companion WebVTT. No OCR.
- Missing captions (3a): no speech-to-text tool. A content video with sound holds approval until a named operator or client listening review, tied to the audio track and video revision, records whether speech or meaningful sound occurs and that supplied captions cover the whole track, including speakers and relevant sounds. The agent checks cue structure, timing and rendered track behavior only. Unknown meaning invokes the ask path.
- Silent meaningful content video: its text alternative is rendered or linked on the page through composition and build, not only recorded.
- A later caption or alternative creates a new intake revision. Existing reviewed bundles stay unchanged, and affected review evidence is invalidated.
- Playback (Q3 by role): background is muted inline loop, autoplay only with motion allowed and on screen, persistent pause, reduced motion shows poster with no automatic video requests, denial keeps poster plus play. Content is poster plus native controls, user-started, sound allowed, preload metadata as a measured hint.
- Proof (4a): automated playback probe per use in local rendered review, role-specific states, denial separate from decode failure, unknowns recorded. No Lens simulation suite.
- Pending pre-handoff proof: real-identity upload of a disposable ~20 MiB MP4 and a .vtt to a disposable Lens project, read-back of bytes, MIME and range response, delete and absence read-back. Proves transport only. Pending proof: ffmpeg provisioning in a project environment.

Foreclosed: decorative-only video; system ffmpeg fallback; trimming or quality reduction to fit limits; 10 MiB bound (O1); external media origin (O3); burned-in captions (2b); speech-to-text drafts (3b); agent judging sound meaning without an audio input route.

Door proofs (A,B): ffmpeg-local passed 2026-10-06 (ffmpeg-static 5.3.0 and ffprobe-static 3.1.0). Lens transport passed 2026-10-07 on the retained Lens Upload Verification project with a 7,733,855-byte MP4 (bytes, video/mp4, 206 Range, delete and absence read back) under the current 10 MiB production limit. The ~20 MiB MP4 and .vtt part runs as Lens leaf mockup-limits-and-types criterion 5 after its deploy, and LENS_MOCKUP_TYPES_REVISION is set only after it passes.

### mockup-delivery/forks/bundle.md (Mockup asset bundle)

#### Taken
Operator 2026-10-06: "1a | 2a | 3 -  These need to be shrunk automatically by a process. Turn to webp, max reduce to acceptable quality level (whatever the standard is), reduce to max 1920px width if bigger. In fact, this needs to be done as a subphase of the info gathering phase, not in this phase. |"

Reason (operator): photo shrinking is automatic and belongs to intake, not to mockups.

Final shape: slots/bundle-final-shape.md, revised as slots/bundle-final-shape-r2.md after B checks slots/bundle-final-check-B.md (F1-F10) and slots/bundle-final-check-r2-B.md (F11-F13), all accepted as binding.

- Q1-1a: each mockup delivery folder is self-contained (photos under its own assets/, prefix-safe relative URLs), with a source-to-delivery provenance map. Review, refine and publish use the delivery copy. Both assemblers, the inline page flow and SKILL.md:206 drop the "src resolves under media_path" rule.
- Q2-2a: mockup prep stages the declared photo pool before parallel builds (blueprint and Direct mode); workers write delivery paths and never write binaries.
- Q3 photo optimization in intake: an automatic step inside `info-gathering` before its checkpoint approval, in the four blueprints with that phase. Approval refuses without a current complete optimization result. One optimizer script with a narrow write entry in business-write-gate.ts (output tree and map only).
  - Originals stay untouched in media/photos/. Managed output tree `.spec/shared/business/media/web/photos/` holds exactly the current eligible set (retired derivatives removed) plus logos copied byte-for-byte; downstream media_path points there. Map at media/web/photo-map.json (source path/hash, recipe version, output path/hash, oriented dimensions, bytes). Deterministic unique output names per source path. README mappings and filename references resolve through the map. Generated files are never read as originals.
  - Current = exact source membership + source hash + recipe version + verified output hash. Outputs and map publish as one completed revision; failed work never satisfies approval.
  - Recipe: EXIF orientation first; cap width 1920 px after orientation, never upscale; WebP quality 80 (sharp default, index.d.ts:1421), alphaQuality 100, sRGB, metadata stripped. sharp added to package.json. Leaf tests cover transparency, CMYK and 16-bit inputs.
  - Inputs jpg, jpeg, png, tif, tiff, webp, avif. HEIC, animated images and multipage TIFF are not converted. Unsupported uploads hold approval and go through accepted-residue triage: the orchestrator names each file and the fix (export as JPEG), the operator answers fix or proceed without it. A pool of only unsupported files is never an empty-intake success.
- Mockups receive optimized bytes; no mockup-time resizing. The Lens per-file size check stays a mechanical pre-review check.
- A later pool rerun never changes an existing mockup bundle. The site build carries the reviewed derivative through a bundle-to-build adapter keyed by derivative path/hash, never re-resolving to the current pool file. Satellite keeps its own photo contract and is out of scope.

Foreclosed: outside media root with mount maps (1b); post-build path rewriting (2b); stop-and-ask for oversize photos (3a); mockup-time resizing; in-place replacement of originals.

### phase-outcomes/forks/accepted-residue.md (Operator-accepted residue)

#### Taken
Operator 2026-10-06: "1a | 2 - I'm leaning more towards B, but this needs to be automated. I'm not gonna go through every single checker myself. In fact, what I want to do is I want the orchestrator to tell me where the mistake was and then I just answer whether it's good enough so we can go or whether we should fix it. The orchestrator should just suggest to me whether the fix is worth anything or if the whole thing is harmless. | 3a |"
Follow-up 2026-10-06: "1b" (checker complaints are acceptable per occurrence, T4-wide).

Reason (operator): no manual checker review; the orchestrator triages, the operator decides, and a wrong checker never traps the project.

Binding decisions:
- Q1-1a: accepted residue is its own terminal outcome, scoped to named obligations, the artifact revision and the accepting operator. It never impersonates `Coverage: complete` and never skips unrelated gates.
- Q3-3a: recording the acceptance and attempting the allowed transition happen in one checked operation under the state boundary.
- Q2 triage (T1, T2): when a step ends with problems, the orchestrator reports every problem in plain words: what failed, where (artifact path, checker id or residue line), what it affects downstream, and a recommendation of "fix" or "harmless" with the evidence and uncertainty behind it. Unproven harmlessness means recommending a fix. Only the operator's per-problem answer ("good enough" or "fix") creates acceptance; the recommendation is recorded beside it. Batched replies map to listed problems and ambiguous ones stay open. Fix routes to the normal repair or rerun path.
- Q2 scope (T4-wide): both worker-reported leftovers and failed checker complaints are acceptable per occurrence. No per-checker acceptability flag. An accepted checker complaint is recorded as operator-accepted, never as passed. Requires per-finding gate identity (the singleton gate record replaced on write, hook-state-tracking.ts:900-911, becomes per-finding) and an operator-accepted gate/repair branch consulted by Skill admission and close (verification-gate-failure.ts:26-46, advance-phase.ts:347-388).
- Hard breaks (T3, B F1): classified in code from structured facts recorded at their originating boundary (contract or input validity, context delivery, execution, effort), never inferred from checker names or stderr wording, and never offered as acceptable.
- Completeness (B F2): triage keeps every observed problem before compression; the gate runner no longer stops at the first failure or truncates evidence before triage (skill-completion.ts:510-517, 728-741). Checks that did not run are reported as unknown, never as passed.
- Freshness (B F3): each problem has a saved identity and evidence revision. Acceptance rechecks walk, entry, attempt, requirements and artifacts under the state boundary, and a changed artifact or re-entry voids it.
- Unchanged from the round (T5): skipped required checks run against the accepted revision before close; one scope-aware disposition check is read by close, Skill admission and effort reconciliation; acceptance is never recorded as retirement.

Foreclosed: residue stays invalid (1b); leftovers-only acceptance (T4-B); per-checker acceptability flags; orchestrator-created acceptance without an operator answer.

Exclusions from these decisions:
- video: Lens size and type changes belong to Lens leaf mockup-limits-and-types. Framework type list and the 25 MiB constant belong to mockup-type-authority. The typed video group, playback markup, native track, rendered text alternative and playback probe belong to mockup-video-delivery.
- bundle: only the photo recipe and the intake approval rule apply here (posters use the photo recipe). The rest belongs to photo-intake-optimizer and mockup-asset-bundle.
- accepted-residue in full belongs to residue-triage. This leaf raises triage problems and reads answers.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth surface. The project-local ffmpeg and ffprobe are proven by the pre-handoff proof recorded in readiness `proofs`. The leaf's own tests run the real binaries on small generated sources (ffmpeg lavfi test sources with and without audio, an HDR-tagged source, an alpha source, a subtitle track), never on mocked command output.
- Quality is model-judged: the rendered comparison is recorded per output with the agent's judgment. Tests check the recipe settings and that a judgment record exists, and state that visual quality itself stays unproven by tests.
- Negative cases kept: uncertain role (consequence: speech stripped), over-limit output (consequence: Lens upload failure), missing or incomplete captions (consequence: WCAG 1.2.2 failure) (A,B), system fallback (consequence: unreproducible output).
- Chain: the video map is mockup-video-delivery's input. This leaf owns its definition and the video intake stage of the media spine (the media chain spine below) (A,B).
- Listening review (A,B): the Taken requires the review for every content video with sound, including supplied captions, because a well-formed WebVTT cannot show it covers the whole track. The review record binds reviewer, audio track, video revision and caption revision, and a change to any of them invalidates it.
- Model stages (A,B): role recording by the orchestrator and the quality judgment are model work this leaf adds. It records one real run of each with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Property: an uncertain role keeps its audio, and the judgment rejects a known unacceptable output. Replay: recordings replayed in the blocking selftest. A later change to the role or judgment instructions triggers re-recording. Recordings are never hand-patched.
- Cross-repo gate: readiness input LENS_MOCKUP_TYPES_REVISION keeps this leaf from dispatch until the Lens 25 MiB limit and .vtt type are deployed, so the framework never admits what Lens rejects.

## Leaf architecture
Owned surfaces:
- Video optimizer script under `.claude/skills/_shared/scripts/`, called by the info-gathering step after the photo optimizer, sharing its stage-then-swap publish and approval refusal.
- Map `.spec/shared/business/media/web/video-map.json`: `{revision, recipe_version, uses: [{use_id, role, source_path, source_hash, audio_tracks, output_path, output_hash, bytes, poster, captions: [{path, hash, language, label}], text_alternative, listening_review?}], holds: [{use_id, reason, remedy}]}`.
- Role record per use written by the orchestrator from the brief before the step runs.
- ffmpeg and ffprobe project-local packages in package.json, resolved by path from node_modules.
- business-write-gate.ts entry for the video tree and map only.
- Caption intake checks: WebVTT parse, cue timing within duration.
- Listening review record `{reviewer, audio_track, video_revision, caption_revision, speech_or_meaningful_sound, captions_cover_whole_track, date}` (A,B).

Exclusions: photo optimizer (photo-intake-optimizer), mockup and site delivery of video (mockup-video-delivery, site-media-publisher), type list (mockup-type-authority), Lens server (mockup-limits-and-types).

Dependencies: photo-intake-optimizer, mockup-type-authority, residue-triage. Readiness input LENS_MOCKUP_TYPES_REVISION.

## Media chain spine (A,B, G1 review F6)

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test lives under `.claude/hooks/tests/`. The first stage-owning leaf to merge creates it. Each later stage-owning leaf adds its stage and deletes the stand-in its stage replaces.

Model stages replay recorded real runs. Each recording is made once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Each recording carries source, revision, date and capture command. A leaf that changes a model stage's instructions re-records that stage. Recordings are never hand-patched.

| Stage | Owner leaf | Runs as |
|---|---|---|
| 1. Photo intake: supplied originals to the managed pool and its map | photo-intake-optimizer | real |
| 2. Video intake: role per use, project-local ffmpeg encode, map entry, listening-review record | video-intake-optimizer | real ffmpeg. The quality judgment replays a recorded real run. |
| 3. Assignment: composition slot audit, then slot checker and assignment manifest | image-slot-assignment | Compose and audit replay recorded real runs. The slot checker and manifest run real. |
| 4. Mockup bundle: builder and assembler, then delivery folders and the build adapter | mockup-asset-bundle | Builder and assembler replay a recorded real walk. Prep staging, provenance map, bundle and adapter run real. |
| 5. Video group: builder output for video uses, then the typed video group through staging and the adapter | mockup-video-delivery | Builder replays a recorded real run. The extension of staging and the adapter runs real. |
| 6. Site publisher: assignment manifest and pool to `public/`, then a fixture Astro build that consumes the URLs | site-media-publisher | real |

Until a stage lands, a committed fixture in the owner's output format stands in and is labelled hand-written.

Rule owners:
- photo-intake-optimizer owns the photo recipe and the pool map format.
- video-intake-optimizer owns the video roles, recipes, map fields and the listening-review rule.
- image-slot-assignment owns the slot audit and the assignment manifest.
- mockup-asset-bundle owns the delivery folder layout and the build adapter interface.
- mockup-video-delivery owns the typed video group in staging and the adapter.
- site-media-publisher owns publishing to `public/`. A newer pool revision never substitutes for the manifest's.
