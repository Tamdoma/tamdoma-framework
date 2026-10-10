# Design: mockup-asset-bundle

## Binding decisions, verbatim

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

Exclusions from these decisions:
- Q3 photo optimization in intake belongs to photo-intake-optimizer. This leaf consumes its managed tree and map and the "current result" check.
- Video bundling belongs to mockup-video-delivery, which extends this leaf's bundle and adapter with a typed video group.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth surface. Self-contained loading is browser behavior, so criterion 1 uses a real load with a request log in consumer-local Playwright (headless Chromium, trace on, no video), per the standing design (A,B). The existing rendered review path (blepsis) stays the product review and is not the acceptance harness. A smaller check would miss runtime URL resolution.
- Model stage (A,B): this leaf changes the mockup builder and assembler instructions (delivery paths, no binary writes, the dropped media_path rule). It records the criterion 1 walk once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer`, a Sonnet 5.5 `claude -p` parent, and children running each dispatched skill's declared frontmatter model/effort (`claude-opus-5-5`/`medium` for `design-create-mockup` and `design-variant-batch`), verified by `checkChildTier` against the manifest pin at capture and replay. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Property: workers reference staged delivery paths and write no binary. Replay: the recording is replayed in the blocking selftest through the real staging, provenance map and adapter. A later change to the builder or assembler instructions triggers re-recording. Recordings are never hand-patched.
- #127 is a bug fix: show P1 failing on a compliant mockup before and passing after.
- Negative cases kept: worker binary write (consequence: unreviewed bytes), pool rerun changing a bundle (consequence: reviewed evidence invalidated), adapter re-resolving to the pool (consequence: the site ships different bytes than the client approved).
- Chain: the adapter is site-media-publisher's input. This leaf owns its interface and the mockup bundle stage of the media spine (the media chain spine below) (A,B).

## Leaf architecture
Owned surfaces:
- Prep staging in design-create-mockup prep (`.claude/skills/design-create-mockup/subroutines/prep/`) for blueprint and Direct mode, reading the managed tree from `.spec/shared/business/media/web/`.
- Delivery folder layout `<mockup>/assets/photos/...` and provenance map `<mockup>/assets/provenance.json`: `{files: [{delivered_path, source_path, derivative_hash, kind: photo | logo}]}`.
- Assembler and inline flow rule removal, `.claude/skills/design-create-mockup/SKILL.md:206`.
- Bundle-to-build adapter module under `.claude/skills/_shared/` exporting a lookup from reviewed bundle to `{delivered_path, derivative_hash, bytes}`.
- Worker binary-write refusal in the mockup worker write lane.

Exclusions: optimizer (photo-intake-optimizer), video (mockup-video-delivery), public site copy (site-media-publisher), satellite photo contract.

Dependencies: photo-intake-optimizer.

## Media chain spine (A,B, G1 review F6)

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test lives under `.claude/hooks/tests/`. The first stage-owning leaf to merge creates it. Each later stage-owning leaf adds its stage and deletes the stand-in its stage replaces.

Model stages replay recorded real runs. Each recording is made once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer`, a Sonnet 5.5 `claude -p` parent, and children running each dispatched skill's declared frontmatter model/effort (`claude-opus-5-5`/`medium` for `design-create-mockup` and `design-variant-batch`), verified by `checkChildTier` against the manifest pin at capture and replay. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Each recording carries source, revision, date and capture command. A leaf that changes a model stage's instructions re-records that stage. Recordings are never hand-patched.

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
