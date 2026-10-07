# Design: photo-intake-optimizer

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
- bundle Q1-1a, Q2-2a, "Mockups receive optimized bytes" and the bundle-to-build adapter belong to mockup-asset-bundle.
- accepted-residue in full belongs to residue-triage. This leaf raises one triage problem per unsupported upload and reads the answer.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth or network surface. sharp is a local library already resolved in the lockfile, so no outside call is involved.
- The optimizer is proven at its CLI boundary with real image fixtures generated in the test (transparency, CMYK, 16-bit, EXIF rotation, unsupported formats). Expected dimensions and hashes are computed independently of the optimizer.
- The approval refusal is proven through the real checkpoint approval path, and the write entry through `bun run hooks:selftest`.
- Negative cases kept: interrupted run (consequence: half a pool approved), retired derivative left behind (consequence: a deleted photo shipped), unsupported-only pool (consequence: supplied photography silently dropped).
- Chain: the managed tree and map are inputs to mockup-asset-bundle, video-intake-optimizer and image-slot-assignment. This leaf's map format is the single definition they read. This leaf owns the photo intake stage of the media spine (the media chain spine below), which runs real and is created by this leaf when it merges first (A,B).

## Leaf architecture
Owned surfaces:
- Optimizer script under `.claude/skills/_shared/scripts/` with one entry point invoked from the info-gathering step. It publishes outputs and map as one completed revision (stage then swap) and removes retired derivatives.
- Map file `.spec/shared/business/media/web/photo-map.json`: `{revision, recipe_version, entries: [{source_path, source_hash, output_path, output_hash, width, height, bytes, kind: photo | logo}], excluded: [{source_path, reason, action}]}`.
- Approval refusal in the info-gathering checkpoint path for the four blueprints (`.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`) and the checkpoint code that approves it.
- Narrow write entry in `.claude/hooks/validation/business-write-gate.ts`.
- `media_path` consumers switched to the managed tree (`.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`, `.claude/skills/_shared/subroutines/media/resolve-assets.md`, `.claude/skills/design-create-mockup/subroutines/prep/page-planner.md`, `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`) and README mapping resolution through the map.
- `sharp` declared in package.json dependencies.

Exclusions: video (video-intake-optimizer), bundle staging and adapter (mockup-asset-bundle), slot assignment (image-slot-assignment), satellite photo contract (out of scope by the bundle Taken).

Dependencies: residue-triage (triage problem and operator answer for unsupported uploads).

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
