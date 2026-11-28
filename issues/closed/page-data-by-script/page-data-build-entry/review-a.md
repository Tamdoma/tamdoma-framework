---
leaf: page-data-build-entry
slot: A
phase: check.review
base: 6f9bc0712d15292f87b78b2014af7df16f345afa
head: 08b396f074617b2a8828e286793d4f132d497f87
verdict: fix
date: 2026-11-25
---

# Review A: page-data-build-entry (initial)

Reviewed diff `6f9bc0712d..08b396f074` in the leaf worktree against brief,
design, plan, report and live contracts.

## Verification evidence

- `akrogon verify` on the reviewed head: receipt `cd8be6e2-e3b6-4e0e-91e1-e5e6a94ab578`
  reused by tree equality (`tree=7723c5e35fbe...`), `bun run framework:verify:cheap` exit 0.
  Note: the configured cheap lane does not include `hooks:selftest`, so the leaf's own
  test files are not covered by that receipt.
- Own runs on the reviewed head, all green:
  - `bun test --isolate ./.claude/hooks/tests/page-data-build-entry.test.ts` — 11 pass, 0 fail
    (astro builds confirmed real: a bare scratch astro build here takes ~0.4s, so the ~1s
    per-entry-test timings are plausible; dist output exists).
  - `bun test --isolate ./.claude/hooks/tests/page-data-build-entry-docs.test.ts` — 26 pass, 0 fail.
  - `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 313 pass, 0 fail.
  - `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` — 106 pass, 0 fail.
  - `bun test --isolate ./.claude/hooks/tests/extract-template-family-spine.test.ts` — 3 pass, 0 fail.
  - `node .claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` — all PASS.
- Golden regeneration spot-check: `extract-script/plumbing.json` diff is exactly
  `+ "derived": true` plus its preceding comma — honest regeneration, no smuggled content.
- Serial-solo wave record, budget record (no paid sessions) and the documented
  `targeted/missing-fields` deviation match the diff: design line 190 scopes that
  removal to remove-agent-extraction, so the retained file is correct.
- Offer lane freeze pins verified green in the docs test; offer write-backs retained.

## Fixes

### F1 — build-time derivation never receives a component map, so the build entry halts on every composition-bearing website build

`extract-template-family.ts` (line ~169) halts `INVALID_INPUT: missing required
--component-map` for any write-mode composition run without the flag.
`build-entry.ts` accepts `--component-map` and forwards it, and
`derive-page-data.ts` falls back to `<project>/component-library/_component-map.json`
only when that file exists. But:

- No call site passes the flag: `build-verify.md`'s entry command, `whole-skill-default.md`
  Phase 15's entry command, `content-extraction.md`'s direct-run command, `parallel.md`'s
  rewrite-lane command and the three website blueprints' `development-build-verify` input
  bindings (the leaf's own diff) all omit it.
- Nothing in the real pipeline writes `_component-map.json` into `<project>/component-library/`.
  The only writers of that path are test fixtures (`blueprint-fixture.ts:382`,
  `record-composition-spine.ts:502`, the leaf harness's `makeScenario`). Production binds
  `component_library_path` to `/.spec/.../design/components/[project]/` — the design
  deliverable dir outside the project (`local-business-website.md:246`).
- Even the prep-lane input that could feed it (`prep/derive-page-data.md`'s optional
  `component_map`) is unbound in every website blueprint (grep of all three blueprints
  for `component_map` in `inputs:` returns nothing).

Realistic source: any real website build through `development-build-verify` — every one
carries template families, hence composition runs. Consequence today: the entry fails at
`page-data-derivation` with `DERIVE_FAILED`/`INVALID_INPUT` before the build, so the leaf's
core promise (criterion 1, one command builds the site) never completes. The behavioral
harness passes only because its fixture plants `<project>/component-library/_component-map.json`
by hand (page-data-build-entry.test.ts `makeScenario`), masking exactly this gap — the same
shape of vacuousness plan risk R5 warned about. Criterion hit: done-criterion 1.

### F2 — the entry accepts no `--bundle-root` and no call site passes `--design-system`, so publish halts SITE_MEDIA_MAP_STALE on bundle- or design-logo-using sites

`site-media-publisher.ts publish` recomputes the full plan and halts
`SITE_MEDIA_MAP_STALE` when it differs from the committed map (publisher line ~895).
The plan's inputs include `--bundle-root` (bundle files enter the plan only when it is
bound — `collect` line ~34) and `--design-system` (the declared brand logo enters the plan
through `declaredBrandRefs`). `build-entry.ts` accepts `--design-system` but no call site
passes it (build-verify.md and whole-skill-default.md commands omit it; blueprints bind
`design_system_path` only on `development-render-verify`, not `development-build-verify`),
and `--bundle-root` is accepted nowhere in the chain: `parseArgs` rejects unknown flags,
`derive-page-data`/publish invocation never receives it, and `build-verify.md` does not
even declare a `bundle_path` input.

Realistic source: any real site whose media plan includes bundle assets (the mockup-review
bundle lane exists precisely for production use — `bundle_path` is a documented skill input,
`SKILL.md` line ~62) or whose design system declares a logo (standard). The map for such a
site is committed at prep with bundle/design-system inputs; the build-time recompute without
them produces a smaller plan, the canonical JSON differs, and the entry halts at
`media-publish` before derivation or build. Consequence today: the build entry cannot run
on the common site shape. The harness again masks this: it runs the fixture `map` command
without a bundle or design system, so map and recompute trivially agree. Criterion hit:
done-criterion 1 (the ordering chain never reaches the build).

### F3 — `whole-skill-default.md`'s inline data phases still write derivation-owned page data while its Phase 15 now derives at build

The leaf rewired only Phase 15's build command in `phases/whole-skill-default.md` (diff
confirmed: 10 changed lines, all in the build section). The rest of the file still instructs:

- Phase 4D step 3 (line ~636): read `src/data/services/<slug>.ts`, **add `galleryImages`,
  update `heroImage`** — with no lane rule. The same file's Phase 15 now unconditionally
  derives census units at build, so an agent following this route writes exactly the
  derivation-owned files this leaf declares read-only, contradicting done-criterion 3's
  "these steps no longer write page data" inside a lane the leaf owns.
- Phase 4C still hand-writes `src/data/services/` `.ts` modules (`_types.ts`, `_registry.ts`,
  per-slug data) that nothing derives and nothing sweeps — derivation writes `.json` files
  alongside them, leaving two divergent page-data systems in one project for page assembly
  to read inconsistently.
- Phase 4D.5 still instructs the image write-back normalize/derive steps
  (`images: SectionImage[]`, `image = images[0]`) verbatim with no lane scoping.
- Phase 15's command passes `--writer-content`/`--compositions` unconditionally, but both
  are optional inputs of this route; a no-writer legacy run halts `INVALID_INPUT` where it
  previously built.

Realistic source: the default route is the live fallback for whole-build dispatches (an
unscoped `dev-build-astro` handoff resolves to it). Consequence today: mid-pipeline writes
into files the leaf contract says are read-only, a mixed .ts/.json data tree, and wasted or
misleading halt-recovery work. This lane's data production was never reworked in the plan,
and the plan affected-docs list named this file only for the build command — but the leaf
changed the build mechanics of this lane, and criterion 3's no-write rule is now violated
by its own instructions. Criterion hit: done-criterion 3.

## Nits

- N1 — coverage gaps in the behavioral harness: the custom-page, status-unit invocation
  paths of the runner are never exercised end-to-end (secondary is; the custom path is
  what most edited pages take), `--analytics`/`--forms` passthrough is unpinned, and no
  test drives an assignment-manifest *binding change* (only alt text). Deferred per the
  review rule (extra cases and coverage gaps are Nits): the exercised template path covers
  the shared mechanism. Promotion evidence: a defect traceable to the custom/status
  invocation construction, e.g. `join(args.compositions, 'custom', ...)`.
- N2 — `media-asset-integration`/`team-data-integration` inputs are not consumed by
  derivation (`galleryImages`/`heroImage`/per-location `providers` are outside the derived
  schema by design line K5). Deferred: the design says inputs are read "if wanted" and the
  derived schema is deliberate, so the steps' validation in the website lane is vestigial
  but not wrong. Promotion evidence: a page template that actually renders
  `data.galleryImages`/top-level `heroImage`/`providers` in the composition-driven lane.
- N3 — intra-file test ordering coupling: the criterion-5 test depends on the writer page
  broken by the previous test in the same describe. Bun runs file tests in order, so this
  passes today. Promotion evidence: any runner change shuffling or isolating test order.
- N4 — `page-data-build-entry-docs.test.ts` header comment describes image-prop-wiring
  fixture movement and `_secondary-units.txt` in the writer directory; neither matches what
  shipped (fixtures passed unmoved; the file lives in the compositions dir). Cosmetic;
  no behavioral consequence.
- N5 — `edit_evidence` presence in targeted-round handoffs is contract-required but not
  validator-enforced (the validator checks shape only when present). Deferred: presence
  enforcement belongs to the round contracts and `check-review-edit`. Promotion evidence:
  a closed derived-target round lacking evidence entirely.

## Non-findings checked and cleared

- Sweep semantics match design: `.json`-only, top-level `derived` marker, `shared/` and
  underscore-segment exclusions, file-never-folder deletion, sweep only after all sets pass,
  members recorded pre-set so failures never sweep. `shared/team-directory.json` is
  correctly not derivation-owned (team Step 6 unchanged per design line 177).
- Offer lane: `--offer-slug` skips publish+derivation in the entry, CSP compile and build
  still run, matching the frozen lane's pre-leaf build behavior.
- `finalize/coverage.md`'s `approved-page-data.js save` retained — correct: design Q6
  assigns its removal to remove-agent-extraction.
- `rebuild.md`, deploy, handover, EmDash surfaces untouched as scoped.
- `derive-page-data.ts` writes no input-directory files (staging fallback for a missing
  `_secondary-units.txt`) and its invocation set matches the pre-leaf prep doc's semantics
  (secondary/status omit composition-only flags; assignment manifest only on composition runs).
- Validator `validateEditEvidence` is shape-only as planned; repo-relative forward-slash
  rule enforced; backslash/`..`/leading-slash rejected.
- No abandoned-run cleanup needed for this review: no capture pair was produced by this
  seat; the implement-phase kill was recovered in `implementation/cleared-first-verify-attempt.md`.
