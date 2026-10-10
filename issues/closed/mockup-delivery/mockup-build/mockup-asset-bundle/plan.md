# Plan: mockup-asset-bundle

Direct synthesis (debate: no). Brief and design agree; no conflict to record.

## Decisions

- D1: Bundle layout. Every mockup delivery folder is self-contained: photos at `<output_path>/assets/photos/`, logos at `assets/` with the other staged binaries, provenance at `<output_path>/assets/provenance.json` shaped `{files: [{delivered_path, source_path, derivative_hash, kind}]}`. `delivered_path` is bundle-relative (`assets/photos/<subdir>/<name>`); `source_path` is the photo-map entry's `source_path`; `derivative_hash` is the photo-map `output_hash` re-verified against staged bytes; `kind` is the photo-map `kind` (`photo` | `logo`). Files already under `assets/` before staging runs (prep-copied brand logo, client fonts) join provenance as `kind: 'asset'` entries with `source_path` equal to `delivered_path` and `derivative_hash` computed on the staged bytes — every staged file is hash-bound for the adapter. Review, refine, and publish all use this delivery copy.
- D2: One staging module `mockup-bundle.ts` under `.claude/skills/_shared/scripts/` owns prep staging: `stageMockupBundle(specRoot, outputPath)` checks the optimization result is current (exact source membership + source hash + `RECIPE_VERSION` + verified output bytes, same bar as `validate-photo-intake.ts`), runs the optimizer CLI (`bun .claude/skills/_shared/scripts/photo-intake-optimizer.ts --spec-root <specRoot>`) when it is not, then copies every map entry (logos byte-for-byte) into `assets/photos/` preserving the source subdirectory shape and writes `provenance.json` covering the photo-map entries plus every file already under `assets/` (see D1 `kind: 'asset'`). Staging is idempotent and runs after prep's asset copies. Logos keep their original extension, so byte-identical and hash-bound to the map (criterion 4). A failed optimizer run propagates; prep never builds on a stale pool.
- D3: The adapter `resolveReviewedBundle(bundleDir, provenance)` under the same module returns `{delivered_path, derivative_hash, bytes}` per map entry, keyed by `delivered_path` + `derivative_hash`. Bytes come from the reviewed bundle folder only, never re-resolved to the pool. A missing entry or hash mismatch raises the named error `MOCKUP_BUNDLE_DERIVATIVE_MISSING`. `kind` is typed `string` in the adapter so mockup-video-delivery extends it.
- D4: `media_path` keeps its resolution contract (input-resolution.md auto-resolves to the managed tree) but its consumption contract changes: it is prep's declared photo pool input only. The "src resolves under media_path" rule is deleted from `SKILL.md:212` and every producer, assembler, checker, template, and the inline page flow listed under units. In its place: HTML references only bundle-relative `assets/` URLs; every `<img src>` resolves inside the delivery folder.
- D5: Worker binary-write refusal lands in `validateWritePath` (`validate-orchestrator-work.ts`): when `caller.agentId` is set and the path is inside a live declared output window (`matchDeclaredOutputWindow`), a file extension in the binary subset of `LENS_MOCKUP_CONTENT_TYPES` — every key minus `.html .css .js .mjs .json .vtt` — is refused with a named block. Binary bytes reach the bundle only through prep staging. No Bash allowance: workers already may not use Bash.
- D6: Blueprint and Direct-mode prep stage identically: `prep/variant-planner` (Step 4 asset copies) and `prep/page-planner` (Step 4.5) call `stageMockupBundle` before writing assignments and manifest. The Direct-mode whole-skill page flow (`phases/whole-skill-page-mockups`) calls the same module where it loads media context. `asset_paths` in unit work items carries every staged delivery file, so workers reference `assets/photos/...` by list, never resolve `media_path` and never write binaries.
- D7: Recorded walk (brief 8): one recording script `record-mockup-bundle.ts` rebuilds the trusted consumer `.temp/proof-34b/consumer` via `createAcceptanceConsumer`, seeds two source photos + a logo, runs the optimizer real, then launches one `claude -p` walk per launchSkillSession (`skipPermissions: false`, Sonnet 5.5 `claude -p` parent) covering prep → batch builder → assembler for a two-design variant set. The required child pin is each dispatched skill's declared frontmatter model/effort — `claude-opus-5-5`/`medium` for `design-create-mockup` and `design-variant-batch` — read from the skill manifest at capture and replay, never derived from the transcript under test; capture fails on a tier mismatch. It then serves the produced delivery folders and loads each under the review root and a `/<slug>/<design>/` prefix with consumer-local Playwright (`@playwright/test`, headless chromium, `trace: on`, no video; spec under `.claude/workflow/scripts/e2e/`, `serveStatic` shared helper, request log captured server-side). Committed artifacts: `session.json`, child transcripts, and the request log per folder/prefix under `.claude/hooks/tests/fixtures/mockup-bundle/recordings/` plus a README (model, date, source revision, capture command). Recordings are never hand-patched; instruction changes re-record.
- D8: Media spine stage 4 lands inside `media-intake-spine.test.ts`: the committed recorded delivery is replayed through the real chain — committed source photos and pool logo feed `runPhotoIntake`, the recorded brand-logo copy lands under `assets/`, `stageMockupBundle` + `resolveReviewedBundle` run real, and the recorded HTML pages and assignments are validated against the staged tree (every asset reference resolves inside the folder and every photo matches a provenance `delivered_path`; a broken reference fails the replay). The builder/assembler recordings are replayed (dispatch ids, `checkChildTier` against the skills' declared frontmatter pin, no binary-path writes in transcripts, staged-path references present). The `stage-4-mockup-bundle.standin.json` fixture and its STANDINS entry are deleted. Committed fixture additions: source intake photos/logo, one copy of the shared staged `assets/` tree, and the recorded per-variant HTML. Restart boundary: stage 4 has no long-run restart; the recording script is the resumable part (`--no-rebuild` convention).
- D9: Criterion 7 proof is a static test asserting no producer/assembler/checker in `design-create-mockup` (and the named kit docs) states the media_path resolution rule. Folded into the new `mockup-bundle.test.ts`.
- D10: `assets_root: "assets"` font delivery stays; photos join the same assets tree. Nothing is resized at mockup time; the Lens 25 MiB per-file check stays mechanical.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `learnings/LESSONS.md`
- `.claude/skills/design-create-mockup/SKILL.md` (rule row :212, inputs :44)
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` (Step 4 asset copies :217-224, assignments :312)
- `.claude/skills/design-create-mockup/subroutines/prep/page-planner.md` (Step 4.5 media context :111-116, assignments :174)
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md` (inline media rule :215)
- `.claude/skills/design-create-mockup/subroutines/build/{variant-builder.md,page-builder.md}` (:135 assets, :160-165 media_path resolution)
- `.claude/skills/design-create-mockup/subroutines/finalize/{variant-assembler.md,page-assembler.md}` (path-correctness checks :108-109, :152-153, :159-161, :205)
- `.claude/skills/design-create-mockup/kit/{contracts.md:115,quickref.md:23,pattern-mockup-template.html:176}`
- `.claude/skills/design-variant-batch/SKILL.md` (worker lane: Read/Write only, `asset_paths` reads)
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (PhotoMap, RECIPE_VERSION, outputRelPath, CLI)
- `.claude/hooks/validation/validate-photo-intake.ts` (currency bar), `.claude/hooks/validation/validate-orchestrator-work.ts` (worker write lane :355-375), `.claude/hooks/validation/business-write-gate.ts` (declared-window writes)
- `.claude/hooks/tests/media-intake-spine.test.ts` + `.claude/hooks/tests/fixtures/media-intake/` (spine, stand-ins)
- `.claude/hooks/tests/composition-spine.test.ts` + `fixtures/composition-spine/recordings.json` (recording replay idiom)
- `.claude/workflow/scripts/record-composition-spine.ts`, `lib/session-trace.ts`, `lib/context-acceptance-consumer.ts` (recording infra, CONSUMER_ROOT)
- `.claude/skills/_shared/libraries/static-http.mjs` (loopback server, request log), `.claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs` (Playwright idiom)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (`failed_requests`, `root_absolute_refs` P1 fields)
- `.claude/workflow/orchestrator/input-resolution.md:146-156` (media_path owner)
- `integrations/lens/mockup-types.ts` (LENS_MOCKUP_CONTENT_TYPES, 25 MiB cap), `integrations/lens/README.md` "Mockup mirror upload"

## Interfaces

- `stageMockupBundle(specRoot: string, outputPath: string): { staged: number; provenance_path: string; pool_revision: string }` — new, `mockup-bundle.ts`.
- `resolveReviewedBundle(bundleDir: string): { files: { delivered_path, source_path, derivative_hash, kind: string, bytes: Buffer }[] }` — new, same module; throws `MOCKUP_BUNDLE_DERIVATIVE_MISSING` naming `delivered_path`.
- `provenance.json`: `{files: [{delivered_path, source_path, derivative_hash, kind}]}` — owned by this leaf; mockup-video-delivery adds a typed video group, site-media-publisher consumes the adapter.
- Reused unchanged: `runPhotoIntake`, `PhotoMap`, `PHOTO_MAP_REL`, `MANAGED_PHOTOS_REL`, `RECIPE_VERSION` from `photo-intake-optimizer.ts`; `serveStatic`; `launchSkillSession`, `checkChildTier`; `createAcceptanceConsumer`, `CONSUMER_ROOT`; `LENS_MOCKUP_CONTENT_TYPES`.
- Hook seam: `matchDeclaredOutputWindow(normalized)` inside `validateWritePath` — no new state, no new hook.

## Acceptance (before tests)

- AC1 (brief 1): two staged delivery folders loaded over loopback from review root and `/<slug>/<design>/` resolve every photo inside the folder; zero requests escape; recorded once with the changed instructions, evidence committed.
- AC2 (brief 2): `provenance.json` covers every staged file; each delivered file's sha256 equals its `derivative_hash`.
- AC3 (brief 3): assignments/manifest list staged `assets/photos/...` paths before batch dispatch; a worker Write to a binary extension under a declared output window is refused; a non-current pool triggers the optimizer instead of staging.
- AC4 (brief 4): staged logo bytes are byte-identical to `media/photos/` sources and hash-bound in the map.
- AC5 (brief 5): rerunning the optimizer after a source photo changes leaves an existing bundle's bytes byte-identical.
- AC6 (brief 6): adapter returns reviewed bytes for every map entry; with the pool file replaced it still returns the reviewed bytes; a missing derivative raises the named error.
- AC7 (brief 7): no `design-create-mockup` producer, assembler, checker, or kit doc teaches src-under-`media_path`.
- AC8 (brief 8): recording carries session.json + transcripts + request log with model/date/revision/command; spine replay shows staged-path references and zero binary writes.
- AC9 (brief 9): `media-intake-spine.test.ts` runs the real stage 4 and the stand-in is deleted.

## Units

### Wave 1 (disjoint paths, no shared fixture, no deps)

- U1 bundle module. Owns: `.claude/skills/_shared/scripts/mockup-bundle.ts` (new). Covers D2/D3, AC2/AC4/AC5/AC6 logic.
- U2 worker binary refusal. Owns: `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/tests/business-write-process.test.ts` (refusal case). Covers D5, AC3 refusal.
- U3 instruction + doc sweep. Owns: `design-create-mockup/SKILL.md`, `kit/{contracts.md,quickref.md,pattern-mockup-template.html}`, `subroutines/prep/{variant-planner.md,page-planner.md}`, `subroutines/build/{variant-builder.md,page-builder.md}`, `subroutines/finalize/{variant-assembler.md,page-assembler.md}`, `subroutines/phases/whole-skill-page-mockups.md`. Covers D4/D6 wording, AC7.

### Wave 2 (needs U1 module + U3 instructions)

- U4 recording. Owns: `.claude/workflow/scripts/record-mockup-bundle.ts` (new), `.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs` (new), `.claude/hooks/tests/fixtures/mockup-bundle/` (new, recordings + README). Shared resource: the trusted consumer path `.temp/proof-34b/consumer` (mutex in `createAcceptanceConsumer`). Covers D7, AC1 evidence, AC8 capture. Requires a clean worktree (consumer builds from HEAD) — runs after U1/U3 land or with `--no-rebuild` on a prebuilt consumer.

### Wave 3 (needs U1, U2, U4)

- U5 spine stage 4 + leaf tests. Owns: `.claude/hooks/tests/media-intake-spine.test.ts`, `.claude/hooks/tests/mockup-bundle.test.ts` (new), `.claude/hooks/tests/fixtures/media-intake/` (delete `stage-4-mockup-bundle.standin.json`, update STANDINS). Covers AC2-AC7, AC9.

### Repair round 1 (check.fix)

- U6 review repairs F1-F3 (review-B.md): absorb pre-existing `assets/` files into provenance in `mockup-bundle.ts` (F3); read the required child pin from each skill's declared frontmatter in `record-mockup-bundle.ts` and the spine replay instead of deriving it from the transcript (F2); commit the recorded delivery (sources, staged `assets/` tree, recorded HTML) and replay it through the real optimize → stage → adapter chain in stage 4, including a broken-reference negative (F1). Owns: `.claude/skills/_shared/scripts/mockup-bundle.ts`, `.claude/workflow/scripts/record-mockup-bundle.ts`, `.claude/hooks/tests/media-intake-spine.test.ts`, `.claude/hooks/tests/mockup-bundle.test.ts`, `.claude/hooks/tests/fixtures/mockup-bundle/delivery/` (new), fixture README. Plan.md amended by A (D1/D2/D7/D8, this unit).

## Docs affected

- `.claude/skills/design-create-mockup/SKILL.md` — rule row and `media_path` input description.
- `.claude/skills/design-create-mockup/kit/{contracts.md,quickref.md,pattern-mockup-template.html}` — path-correctness check, input table, template comment.
- `.claude/skills/design-create-mockup/subroutines/**` — the six files listed in U3.
- `.claude/hooks/tests/photo-intake-resolve.test.ts` — consumer-doc assertions stay valid (planners still name `media/web/photos` + `photo-map.json`); verify, adjust only if wording moved the literals.
- No other agent or human doc states the media_path rule: blueprint phase text names the optimizer run, `input-resolution.md` owns resolution, `resolve-assets.md`/`media-asset-preparation.md` concern `public/` copy for `dev-build-astro` and keep working.

## Proof map

- AC1: committed request log + `mockup-bundle.spec.mjs` re-check against fixture bundles (replay: `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts` asserts the recorded log shows no escape). Live re-proof: `npx playwright test .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs --trace=on` driven by `record-mockup-bundle.ts`. Catches URL escape / prefix breakage. Size: live minutes, replay seconds. Rerun when builder/assembler instructions or the adapter change (re-record for instruction changes).
- AC2/AC4: `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts` — real `stageMockupBundle` over a sharp-generated pool; every delivered file's sha256 equals its map entry; logo byte-identity vs source. Catches provenance drift and logo conversion. Seconds. Rerun when staging changes.
- AC3: same file (staged paths present in a fixture assignments doc; stale pool triggers optimizer; empty/other edge states) + `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts` (worker binary Write refused). Catches prep-before-build inversion and silent binary writes. Seconds. Rerun when prep docs or the write gate change.
- AC5: `mockup-bundle.test.ts` — source photo mutates, optimizer reruns to a new revision, existing bundle bytes unchanged. Catches bundle re-resolution to the pool. Seconds.
- AC6: `mockup-bundle.test.ts` — adapter round-trip, post-replacement integrity, named missing-derivative error. Catches pool re-resolution. Seconds.
- AC7: `mockup-bundle.test.ts` static assertion over `design-create-mockup` surfaces. Catches rule resurrection. Seconds.
- AC8/AC9: `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` — stage 4 real, recordings replayed with tier pin, stand-in deleted. Catches stubbed spine and hand-patched evidence. Minutes (stage 1 real optimize). Rerun when the bundle module, adapters, or spine fixtures change.
- Full: `bun run hooks:selftest` (the blocking `selftest` check). Catches cross-test regressions. Minutes. Rerun before handoff.

## Credentials

Design names no credential variables. `akrogon status mockup-asset-bundle` shows no `Missing:` lines. No human-only blocker.

## Open limitation

The Playwright escape check runs live only at recording time; the selftest replays the committed request log plus a static URL-containment scan of the delivered HTML. A runtime URL a page emits only via client JS and that is absent from markup would need the live re-proof path.
