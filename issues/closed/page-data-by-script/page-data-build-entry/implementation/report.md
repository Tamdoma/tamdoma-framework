# Implementation report: page-data-build-entry

## Scope

Serial-solo implementation (no workers, no sub-briefs) of the approved plan:
one framework build entry command owns every website-lane build in strict
order (media publish, full page-data derivation, CSP policy compile, astro
build); derivation owns `src/data` output; post-derivation writes to derived
page data are removed.

- Base: `6f9bc0712d15292f87b78b2014af7df16f345afa` (main at refresh)
- Committed head: `08b396f074617b2a8828e286793d4f132d497f87` (tree-identical to `b4c3f4bdc5`; the last commit is citation-only trailers)
- Main moved to `32ce6d03d3` during implementation (lost-stop leaf, akrogon
  internals only; no overlap with this leaf's surfaces).
- Budget: no paid worker sessions (serial-solo). The only check-level run is
  `akrogon verify`, the sanctioned leaf receipt.

## Changed files and reasons

### New scripts (wave 1)

- `.claude/skills/dev-build-astro/scripts/build-entry.ts` — the one build
  entry: `--project` required; `--writer-content`/`--compositions` required
  unless `--offer-slug` (offer lane skips publish+derivation per the freeze);
  chains media publish, derivation, CSP compile, `npm run build` in strict
  order. `BUILD_ENTRY_STEP_OK <name>` per step, `BUILD_ENTRY_OK` on success,
  `BUILD_ENTRY_FAILED step=<name> exit=<status>` exit 1 on failure.
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` — the shared
  derivation runner: resolves census membership via `family-membership.ts
  check`, runs `extract-template-family.ts` per template family and per
  custom/secondary/status unit, then sweeps stale derivation-owned files
  (files only, `"derived": true` marker, skipping `shared/` and
  underscore-leading segments) after a fully successful run only.

### Behavior changes (waves 1–4)

- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` —
  appends `"derived": true` in write mode before serialization.
- `.claude/skills/dev-build-astro/subroutines/prep/derive-page-data.md` —
  invokes the runner instead of the hand-written extraction loop.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` —
  Step 1 is the build entry; inline CSP compile and bare `npm run build`
  removed; derivation failure ends the run.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` —
  Phase 15 builds through the entry (offer-lane variant documented).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` —
  build command and recovery table route through the entry; CSP evidence
  pre-check wording names the entry's CSP compile step.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` —
  Website Lane direct-run block invokes the runner.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` —
  pre-build CSP prose rewired to the entry's compile step.
- `.claude/workflow/orchestrator/parallel.md` — rewrite lane step 5 builds
  through the entry; `approved-page-data.js save` and the
  `data-extraction-finalize` build wording dropped from the lane (the
  finalize rerun itself is unchanged, remove-agent-extraction scope).
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` —
  Step 5 writes only in offer/satellite lanes; website-lane derived data is
  read-only validation. All halt tokens and the slot recheck preserved.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` —
  Steps 4/4B/5 writes lane-scoped to offer/hand-written lanes; validations
  and reporting unchanged.
- `.claude/skills/dev-build-astro/subroutines/phases/team-data-integration.md` —
  Step 5 lane-scoped the same way; Step 6 shared-directory write unchanged
  (shared/ is outside the census).
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` —
  optional `writer_content_path`/`composition_maps_path` inputs, required
  for a derived page-data target; derived-target round rules (edit the
  source, close through the build entry, `source_files` provenance);
  `edit_evidence` declared in outputs.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` —
  same inputs, outputs declaration, and `edit_evidence.source_files` contract.
- `.claude/hooks/validation/validate-handoff-schema.ts` +
  `.claude/hooks/types/contracts.ts` — `outputs.edit_evidence` entries must
  carry `source_files` as an array of non-empty repo-relative forward-slash
  paths (no leading slash, no `..`, no backslashes) when the field is present.
- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md` —
  `development-build-verify` gains `inputs:` bindings of
  `writer_content_path` and `composition_maps_path` (variants mechanism kept;
  base-required would break the advertising-landing-page lane).

### Test/golden updates (justified in commit trailers)

- `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/` —
  regenerated by rerunning the real derivation (marker only diff).
- `.claude/hooks/tests/fixtures/composition-spine/extract-script/` — same.
- `.claude/hooks/tests/fixtures/reader-consistency/project/src/data/service/` — same.
- `.claude/skills/dev-build-astro/test/buffalo-pages.test.ts` — exact key-set
  assertions gain the `derived` key.
- `.claude/hooks/tests/page-data-guidance.test.ts` — derivation pin names the
  runner `derive-page-data.ts`.
- `.claude/hooks/tests/page-data-build-entry.test.ts` (leaf harness) —
  `_secondary-units.txt` fixture placement corrected to the compositions dir.

## Proof results

All on committed head `b4c3f4bdc5` unless noted; the citation-only commit `08b396f07` on top is tree-identical, so every proof covers the final head.

### Criterion proofs (leaf harness, `bun test ./.claude/hooks/tests/page-data-build-entry.test.ts`)

```
 11 pass, 0 fail — Ran 11 tests across 1 file. [5.59s]
```

- Criterion 1 (one run carries writer edit into build): initial run exits
  zero and derives every census unit; published bytes exist before
  derivation consumed the map; derived JSON carries `/media/` published URL
  form; `dist/_headers` carries the marked CSP region; a writer-page copy
  edit shows in rebuilt HTML with no other command. PASS.
- Criterion 2 (removed unit deleted exactly): exactly the removed unit's
  file deleted, decoys survive byte-identically, deletion by file never
  folder, failed derivation never sweeps. PASS.
- Criterion 3a (assignment alt change propagates with no wiring step): PASS.
- Criterion 5 (derivation failure prevents the build, dist unchanged): PASS.

### Docs pins (`bun test ./.claude/hooks/tests/page-data-build-entry-docs.test.ts`)

```
 26 pass, 0 fail
```

- Criterion 4 (offer freeze): offer-reservation.md, offer-routes.ts,
  advertising-landing-page.md byte-identical to main. PASS.
- Criterion 6 (CSP evidence): post-build-gate pre-check names the entry's
  CSP compile step and the rerun recovery. PASS at doc level (the CSP
  compile itself is write-policy.ts unchanged, invoked by the entry).
- Criterion 7 (blueprint bindings): variants frontmatter + blueprint inputs
  bindings pass. PASS.
- Criterion 8 (no write-back docs): write imperatives absent, derivation
  authority sentences present. PASS.
- Call-site pins: build-verify/whole-skill-default/post-build-gate contain
  `scripts/build-entry.ts` and no bare `npm run build` command lines;
  parallel.md rewrite lane has no `approved-page-data.js save`. PASS.

### Criterion 3b (targeted rounds)

`bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`:
```
 313 pass, 0 fail
```
All 9 edit-evidence source_files shape tests pass (bare string, traversal,
leading slash, backslash, empty, non-string rejected; valid array/object
accepted). Contract docs pins pass. Known limitation below.

### Existing suites

- `bun run hooks:selftest`: exit 0, `5933 pass, 0 fail` (385 files).
- `bun run framework:verify:cheap`: exit 0.
- `composition-spine.test.ts` + `extract-template-family-spine.test.ts`:
  109 pass, 0 fail.
- `buffalo-pages.test.ts` / `buffalo-snapshot.test.ts`: green after golden
  regeneration.
- `verify-image-prop-wiring-fixtures.js`: all PASS unmodified.
- `offer-scoping/run-fixtures.ts`: all PASS unmodified.
- `bun run hooks:typecheck`: clean.

### akrogon verify

`akrogon verify` on committed head in the leaf worktree printed `verify leaf
b4c3f4bdc5d0f851151a0a2e1a8f8a84fba672ff: green`; the receipt run
`cd8be6e2-e3b6-4e0e-91e1-e5e6a94ab578` records the `cheap` check lane exit 0
with its log at `implementation/check-cheap-1795565271965-2079783.log` (the
framework configures `cheap` as the leaf scope's covering check). The rerun
after the citation-only commit reused that receipt by tree equality
(`reuse receipt cd8be6e2... tree=7723c5e3...`). Receipt and run record live
under `/home/ivan/.akrogon/verify-passes/cd8be6e2-e3b6-4e0e-91e1-e5e6a94ab578/`
and `issues/verify-runs.jsonl`; terminal capture at `/tmp/akrogon-verify.log`.

A first verify attempt was killed seconds after start (operator error: dead
output pipe; stopped by direct pid kill rather than `akrogon stop-run`
because no run id was ever readable). Recovery documented in
`implementation/cleared-first-verify-attempt.md` per the abandoned-run rule;
the killed run never reached a check lane.

## Implementation notes

Recorded in `plan.md` `## Implementation notes` (deviations: variants
mechanism for build-verify inputs, marker-scope vs lane-scope resolution,
missing-fields deletion stays with remove-agent-extraction per design line
190, image-prop fixtures needed no move).

## Known limitations and unverified criteria

- Criterion 3b is verified at the contract and validator level: the targeted
  docs declare the inputs, round rules and `edit_evidence.source_files`, and
  the validator rejects malformed shapes. No end-to-end targeted repair
  round was executed or recorded in this leaf (no such recording exists to
  replay; `apply-change-routes.test.ts` checks schema/keys only).
- The sweep only deletes files carrying the `"derived": true` marker. Files
  written before the marker existed for units removed before the first
  entry run are never swept; files of units still in the census are
  overwritten with the marker on the first run. This is the design's
  marker-as-ownership intent.
- Offer-lane census output now carries the marker (shared extraction
  script); the frozen files are byte-identical and the offer write-back
  behavior survives, verified by the freeze pins and offer-scoping fixtures.

## check.fix repair round — 2026-11-25 (slot A)

Reviewed base/head handed off: `6f9bc0712d` → `08b396f074` (verdict `fix`, review-a.md + review-B.md). Post-repair base/head: `880da6e2331fb8b2ff81912cec406ff50b41a10b` (origin/main) → `94e89575bfa0a379082bb255906bfef0038532e6`. Repair mode: delegated worker waves (config `implement: subagents`).

### Plan corrections

Appended to `plan.md` as `## Implementation notes — check.fix corrections, 2026-11-25`, six numbered corrections covering producer media inputs, component-map wiring, map-before-publish ordering, the legacy no-writer lane, Lens closure provenance, and the coverage gate producer-envelope exclusion. No locked decision changed; no criterion weakened.

### Red-first reproduction tests (A's own commits, shown red before repair)

- `647bdbbcb0` production-shaped fixture layout — red: entry passed `.spec` itself as spec-root (SITE_MEDIA_DERIVATIVE_MISSING)
- `2cd3c5d67e` producer media inputs (B F1/A F2) — red: "not in the reviewed bundle (or no --bundle-root was given)"
- `e685b551bc` rebind staleness (B F3) — red: recomputed-map mismatch, assignment rebind unreachable
- `b648fcc6d5` legacy no-writer lane (A F3) — red: INVALID_INPUT on both-absent; exactly-one case green
- `763b276330` Lens provenance (B F5) — red: parser discards source_files, no source root, substance verifier closes a derived-only rewrite
- `34d525fea6` validator deploy-list membership (B F5) — red: evidence paths absent from affected_files accepted
- `3a95e3e22a` + `683d83494e` typed image-prop-wiring fixture migration (B F7, slot B's patch applied verbatim) — red: 7 custom fixtures fail on the orphan scan rejecting the `derived` marker

### Repair waves

- Wave 1 (2 workers, disjoint paths): `d6dcf4b24d` Lens closure provenance — parser retains `source_files` under handoff shape rules, `locateEvidencePaths` emits source-root locations, `closure-proof-input` reads them under the repo root (`--repo-root` or cwd) with containment, validator enforces `edit_evidence[].paths ⊆ affected_files` and excludes source files from the deploy list, apply-site-annotations contract sentence aligned. `36d560fed3` coverage gate — `derived` joins META_KEYS (producer envelope, one word); junkKey probe still reports orphans strict.
- Wave 2 (1 worker): `a47c38db94` entry chain — spec-root returns the repo root; `--bundle-root`/`--map-path` accepted and all producer inputs forwarded to both media invocations; `media-map` step refreshes the committed map immediately before `media-publish`; writer/compositions both-absent = legacy lane (derivation skipped, BUILD_ENTRY_STEP_SKIP), exactly-one stays INVALID_INPUT; dead `<project>/component-library/` fallback deleted from derive-page-data.ts.
- Wave 3 (1 worker): `d4d53b3cef` call-site docs and blueprint bindings — build-verify/whole-skill-default Phase 15/post-build-gate/parallel.md invocations carry `--component-map` and producer inputs with conditional bracketing; prep/derive-page-data.md and content-extraction.md derivation commands unbracketed `--component-map`; targeted apply-change/apply-site-annotations verification invocations carry it; three website blueprints' development-build-verify gain `component_library_path`/`design_system_path`/`bundle_path` bindings; local-business site-client-review gains writer/composition bindings for the annotations fix loop; setup.md pre-build CSP lead-in corrected.
- A's own red-check repair: `94e89575bf` — the wave-3 docs commit declared `component_map` required in prep/derive-page-data.md, a NEW unlisted required-vs-optional conflict under the live vocabulary scan (`input-manifest-vocabulary` fail in the first verify, the leaf's own diff); corrected to variant-required `component_library_path` matching every other derivation call site and the owning skill's website variants.

### Proof on the final head `94e89575bf`

- `akrogon verify` GREEN, receipt run `411d39cf-7ae0-4344-acbd-410f04c4a986` (cheap lane; first attempt `fcb8b2c2` red on the vocabulary conflict above, repaired).
- Targeted battery on the final head via run-check `fix-final-head-proofs2` (exit 0): behavioral 16 pass/0 fail; docs 26/0; validate-handoff-schema 316/0; lens-closure-proof 76/0; image-prop-wiring fixtures all PASS; composition-spine 106/0; extract-template-family-spine 3/0.

### Finding coverage

B F1/A F2 (producer inputs), B F3 (staleness/rebind), A F3 (legacy lane), B F2/A F1 (component-map wiring + `--embed` symmetry + doc invocations), B F5 (provenance chain), B F4 (fix-loop bindings), B F6 (blueprint input bindings + embed sentence), B F7 (typed fixtures + marker exclusion). Nits received no separate work per the check.fix rule. B F7's migration showed the orphan-scan defect and its repair; fixture expectations unchanged otherwise.

### Known limitations

1. The `akrogon verify` receipt covers the cheap lane only (repo-configured); leaf behavioral/spine suites are proven by the direct runs above. Same shape as the original implement receipt.
2. The docs test has no positive pin for `--component-map` in documented invocations; that coherence was verified by the workers' grep inspection plus the behavioral suite exercising the real flags.
3. Mid-pass `akrogon run-check` queued behind another leaf's in-flight land (`halt-record`); no interference, probes resumed after it finished. No abandoned capture pairs: the killed probes never started their runs (no `run` line printed).

## 2026-11-25 check.fix round 2 (B F9 + B F5 residual dispatch boundary)

Slot B's post-repair review handed two findings back: B F9 (the configured media-map destination never reaches derivation) and the residual B F5 (the site_annotations batch repair dispatch carries neither the subroutine's inputs nor its contract, so the built-site annotations round can never execute).

### Plan corrections

Three corrections appended under `## Implementation notes — check.fix corrections round 2, 2026-11-25`: (7) the entry forwards `--map-path` to derivation as `--site-media-map`, derive-page-data.ts gains the optional flag with the default unchanged; (8)+(9) the dispatch repair is kind-scoped — batch-lane.ts copies the six producer input keys from the gate handoff onto `site_annotations` units (envelope-authored keys win), the envelope authors `project_path`/`annotations_path` pass-throughs with `output_dir` at the workspace deliverables root and `path` naming the `_applied-annotations.json` artifact, `local-business-website` binds the producer inputs on `site-client-review`, the batch worker contract names the subroutine write scope, and the annotations subroutine documents batch resolution. Correction 9 is the precise shape.

### Red-first reproductions

- `d94c1f1633` (rebased `e992c74771`) configured map destination at derivation (B F9) — red: `DERIVE_FAILED family service` / `missing required --site-media-map`, the entry publishes to the custom destination then derivation looks only at the default.
- `572bf84ec5` amended to `cde82e965b` (rebased `af061671e6`) dispatch boundary end-to-end (B F5) — red exactly at `item.writer_content_path` undefined in the emitted unit; the amend corrected the test-authored applied-annotations round to the durable `applied-annotations-v1` shape (schema id, round-scoped base_file/page_scope/touched_files, real `annotationFingerprint`, validator-form repo-relative source provenance) after the fix-6 worker returned that mismatch — a test authoring defect, not product behavior.

### Repair wave

One wave, 2 workers, disjoint paths (scripts vs. batch-lane/blueprint/docs):

- `49eb2e6851` (worker `5269262b34`) B F9 — derive-page-data.ts `parseArgs` gains `--site-media-map`; the override replaces the default wholesale and the unchanged existsSync gate applies to whichever path won; build-entry.ts appends `--site-media-map` when `--map-path` is bound. No behavior change without the flag.
- `9bb8fa2ced` (worker `cac91496c7`) B F5 — batch-lane.ts `repair` copies the six producer input keys from gate inputs onto `site_annotations` units, kind-scoped, envelope keys winning; `local-business-website.md` `site-client-review` inputs gain `component_library_path`/`design_system_path`/`bundle_path` verbatim from `development-build-verify`, fix-loop paragraph gains the envelope authoring contract; `dev-assemble-batch/SKILL.md` names the subroutine write scope; `targeted/apply-site-annotations.md` documents the batch resolution of `output_path`/`annotations_path`/`project_path`. The worker returned one valid mismatch (the test-authored round, corrected above in A's seat) with EMIT/AUTHORITY/EXECUTE green under the real machines.

### Proof on the final head `9bb8fa2ced`

- `akrogon verify` GREEN on the rebased head `9bb8fa2cedaa72441745bcc63950f1088a04359c` (rebased onto `7addeb4788`; pre-rebase receipt was green on `f963a4835b`). Cheap-lane receipt as before.
- Targeted battery on the final rebased head via run-check `fix2-final-head-proofs` (exit 0, `check-fix2-final-head-proofs-1795578833289-2341086.log`): annotations-dispatch 2/0 (the end-to-end round executes — real batch emission, bounded writer edit, real build entry with astro build, derived JSON and built HTML carry the new copy, deploy-list cross-check, closure-proof verification through the real parser/locator/verifier); behavioral 17/0; docs 26/0; repair-skill-admission 5/0; batch-lane-fixtures 24/0; batch-size-fit 23/0; validate-handoff-schema 316/0; hooks typecheck exit 0.

### Finding coverage

B F9 (configured map destination reaches derivation) and the residual B F5 (dispatch carries the inputs and contract; the loop executes end to end). No other items were handed back. Nits received no separate work per the check.fix rule.

### Known limitations

1. Same verify-coverage shape as round 1: the receipt covers the cheap lane; the behavioral/dispatch suites are proven by the direct runs above.
2. `site_media_map_path` is copied when a gate binds it, but no current blueprint binds a non-default destination, so that path is mechanism-proven (the copy is key-generic across the six) rather than blueprint-proven.
3. The national-brand and ecommerce blueprints carry no built-site client-review phase; if one is added, the same binding pattern applies but is unwritten.

### Refresh record (round 2)

Rebase onto `origin/main` after the repair commits: prior base `880da6e2331fb8b2ff81912cec406ff50b41a10b`, new base `7addeb4788` (`docs(domain-ready): name both public DNS destinations`); prior head `f963a4835b`, new head `9bb8fa2ced`. Zero overlapping files between the 9 upstream commits and the leaf diff; rebase conflict-free. `akrogon verify` re-run green on the rebased head before this record.
