# Video as a supported asset

## Question
Q1: Is video supported end to end (mockup, Lens, media staging, rendered coverage), or refused at the producer?

### Carries
- media-delivery consumes this answer (B D04).

## Findings
- A F6.4 and B C03-Q2/C18-Q2: support needs source/poster semantics, Lens MIME, staging to public/video and coverage that checks video, not img.
- Round 7 exchange (2026-10-06): A view slots/video-A.md, B blind round slots/video-B.md, merged slots/video-merged.md (B rebuttal F1-F4 applied), rebuttal slots/video-rebuttal-B.md.
- Q1 1a decorative silent video end to end (A,B). Q2 2a intake MP4 derivative alongside photos (A,B), toolchain project-local and proven. Q3 3a conditional muted autoplay with pause and reduced-motion poster (A,B). Q4 4a automated playback probe in local review (A,B).
- Operator 2026-10-06 verbatim: "1a - We also need to allow other types of videos if they will be used as a part of some feature like a gallery or something. So yes, in general videos should be allowed, not just the videos without sound | 2 - I'm leaning towards A, but this has to be done with a really good automated process. Same as like images. The uality needs to be still good for viewing, especially the background image videos, but for normal videos they should be shrunk optimally not to lose quality as much. Whatever the research says. | 3 - This depends on what type of video. | 4a |"
- Proposed shape slots/video-final-shape.md, B check slots/video-final-check-B.md. Accepted from the check (A,B):
  - Two roles per use (not per file): background (silent, CRF 23 medium, max 30 fps) and content (sound kept, CRF 20 slow, source fps up to 60). Settings are starting policies; a rendered comparison against the original, judged by the agent, decides quality.
  - The orchestrator records each use's role from the brief before optimizing. Uncertain role never gets the sound-removing recipe. Map binds use id, source hash, role, audio tracks, recipe version, output hash, poster and captions.
  - HDR, high bit depth, alpha and unusual audio hold approval with a named remedy, same as HEIC for photos. Never trimmed, cropped or re-squeezed to fit a size limit.
  - A typed video group goes through inventory, compositions, staging and the build adapter. Videos are never `images[]`.
  - Playback probe per role: content covers user play, pause, seek, sound and caption cues. Background covers reduced motion (no automatic video requests), pause persistence and denial vs decode failure.
  - Silent meaningful content video needs a text alternative (WCAG 1.2.1). Speech or meaningful sound needs synchronized captions (1.2.2).
- Open for operator (Round 7b): size limit, caption form, missing-caption source.
- Round 7b operator 2026-10-06 verbatim: "02 | q2 2a | q3 a |" (O2, 2a, 3a). Shape slots/video-final-shape-r2.md, B check slots/video-final-check-r2-B.md F7-F11, all applied below (A,B).

## Taken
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

## Door proofs (2026-10-06)
- ffmpeg-local: passed.
  - Setup: in a scratch project, `bun add ffmpeg-static ffprobe-static` with `trustedDependencies: ["ffmpeg-static"]`. This installed ffmpeg-static 5.3.0 (ffmpeg 7.0.2-static) and ffprobe-static 3.1.0 (ffprobe 4.0.2-static). Both paths resolved from node_modules, and no system binary was used.
  - Result: ffmpeg encoded a 20-second 1280x720 h264+aac mp4 with +faststart (7,733,885 bytes, sha256 3f9bdeb8...). ffprobe read the h264 and aac streams and a duration of 20.0 seconds.
  - Cleanup: the scratch project was deleted.
  - Limits: ffprobe-static ships ffprobe 4.0.2, so the leaf picks and pins the package pair and records the versions. Tested on linux x64 only.
- lens-video: passed 2026-10-07, run by B in Codex on "Lens Upload Verification" (id 012e1556-e25e-45c8-8630-233b30214988). Identity was `LENS_PROJECT_API_KEY_PROD` from the framework .env, against Lens 84f6433 production.
  - Upload: a direct `POST /v1/projects/<id>/mockups` multipart request with field `videos/proof.mp4`, sending 7,733,855 bytes made by system ffmpeg. It returned 201 with written [videos/proof.mp4]. The framework list `LENS_MOCKUP_EXTENSIONS` does not admit .mp4 yet, which is why the call went direct.
  - Served read: 200 with content-type video/mp4 and Accept-Ranges bytes. The body was 7,733,855 bytes with sha256 equal to the local file (d98b6f4b…). A request with `Range: bytes=0-1023` returned 206, Content-Range `bytes 0-1023/7733855` and 1024 bytes.
  - Cleanup: `DELETE ?path=videos/proof.mp4` returned 200. The list then showed 0 files and the served path returned 404.
  - Limits: the file stayed under the production `MOCKUP_MAX_UPLOAD_BYTES` of 10485760, so the run does not test the proposed 25 MiB limit, oversized rejection, .vtt, browser playback or framework-side admission.
- lens-deploy (G4): passed for discovery and validation.
  - Dry-runs: `bun run deploy --dry-run` in lens workers/api and workers/mockups (wrangler 4.63.0, `--env production`, Lens 84f6433a3) both bundled and listed their production bindings, then exited.
  - Authenticated read: `wrangler deployments list` read `tamdoma-lens-api-production` (latest 2026-09-22) and `tamdoma-lens-mockups-production` (latest 2026-07-24) with the operator's wrangler OAuth login (the framework .env holds no Cloudflare token). The same identity deployed and deleted a Worker on this account (csp-authority/forks/csp-owner.md door proofs).
  - Limits: no production deploy was run. A dry-run does not prove that D1 or R2 bindings resolve at deploy time.
