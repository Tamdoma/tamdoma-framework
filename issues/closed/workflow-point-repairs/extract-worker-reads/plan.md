# Plan: extract-worker-reads

Debate off (`debate: no`); synthesized directly from brief.md and design.md against the live tree at HEAD `09f8b8047`.

## Decisions

- **D1 — `context_paths` is written once, in Step 4.5, for every manifest unit.** `compute-content-batch-assignments.md` gains a rule: every agent unit carries `context_paths: <repo-relative string[]>` containing (a) the page's composition map — `custom/<slug>.json` for `custom` units, `templates/<family>.json` for `family` representative units, no entry for `secondary` units — and (b) `<data-root>/meta-lookup.json` when that file exists on disk (`src/data/shared/meta-lookup.json`, or `src/offers/<slug>/data/meta-lookup.json` when `offer_slug` is bound). Every unit carries the key even when the list is empty: `check-batch-reads` demands presence (`missing required key context_paths`) and element existence; an empty list is a legal declared state.
- **D2 — `meta-lookup.json` is listed only when the file exists.** `prep/shared-data-prepass.md:188` writes it only when `meta_mapping_path` was provided, and prep runs after the pre-pass, so existence is known at write time. Sites without a meta mapping keep `context_paths` valid instead of failing create on a file that legitimately never exists. This narrows the brief's "meta-lookup.json on every unit" to every unit on a site that has the file — the file's own conditional write is the authority. Criterion-1 and criterion-3 fixtures provide `meta_mapping_path`, so the file is listed there.
- **D3 — `dev-extract-batch` declares `context_paths` for all three modes.** Frontmatter becomes `reads.create: [spec_path, context_paths]`, `reads.review: [spec_path, path, context_paths]`, `reads.repair: [spec_path, path, context_paths]`, and Turn 1 reads every entry of each `work.items[].context_paths` beside `spec_path`/`path` in the same parallel read. No `batch.inject` entries are added: reads declare worker-side Reads, not injected bodies.
- **D4 — `check-batch-reads.ts`, `batch-lane.ts` and `context-build.ts` need no code change.** `check-batch-reads.ts` already handles list-valued read entries (each element must exist, since `fe45d4f07`), fails `missing required key context_paths` when the key is absent (criterion 2's named error), and runs inside `emitHandoffs` for create, repair and review items. `createBatchItems` (`batch-size-fit.ts`) spreads the whole manifest unit, so `context_paths` reaches `work.items` unchanged. `context-build.ts:287` independently fails `batch-missing-read` at dispatch.
- **D5 — repair findings carry `context_paths` through the existing passthrough.** `test-verify/subroutines/verify/content-extraction-coverage.md` resolves a failing data file to its manifest unit and the unit supplies the finding's keys; the line gains `context_paths` so `gate-repairs emit` spreads it into the repairs entry and `batch-lane repair` (`{ ...e }` passthrough) delivers it to `reads.repair`. The producer-side doc must emit under the same condition the consumer demands (learnings 2026-09-27 conditional-record deadlock).
- **D6 — the live proof reuses the trusted-consumer driver pattern.** A committed driver `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` rebuilds `.temp/proof-34b/consumer` from the leaf worktree HEAD via `createAcceptanceConsumer` (`lib/context-acceptance-consumer.ts`, trust is read-only, whole-folder rebuild), seeds a minimal extraction fixture (one CUSTOM page, one family representative, one SECONDARY page, composition maps, writer content, meta-mapping), dispatches `dev-build-astro` route `data-extraction-prep` through `launchSkillSession` with `skipPermissions: false`, runs `batch-lane create`, then launches one `meta-batch-slot-6` (sonnet group) session on the emitted CUSTOM-unit handoff with `skipPermissions: false`. The script asserts the written data file's component IDs and section keys match the custom composition and `meta.title`/`meta.description` match `meta-lookup.json`, and records model, date, capture argv and session output as evidence.

## Read-first

- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — Step 4.5 manifest write, Step 4.6 fit, offer-scoped paths
- `.claude/skills/dev-extract-batch/SKILL.md` — `batch.reads` frontmatter (:21-24), Turn 1/2 (:51-57)
- `.claude/skills/_shared/scripts/check-batch-reads.ts` — list-valued entry check (:72-79), `missing required key` (:43-44)
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `createBatchItems` spread passthrough (:83-107)
- `.claude/skills/_shared/scripts/context-build.ts` — `batch-missing-read` dispatch check (:285-292)
- `.claude/skills/_shared/scripts/gate-repairs.ts` + `repairs-envelope.ts` — findings→envelope→repair-unit passthrough (`{ ...e }`)
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` — repairs mapping, manifest-unit resolution (:55-70)
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` — conditional meta-lookup write (:188, :195)
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — meta-lookup consumption (:156), worker read discipline (:125)
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — dev-extract-batch create/repair fixtures to extend
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`, `lib/session-trace.ts`, `run-context-acceptance.ts` — consumer rebuild + `launchSkillSession` + `skipPermissions:false` pattern
- `.claude/skills/_shared/constants/batch-slot-pool.json` — sonnet group members (`meta-batch-slot-6..10`)

## Interfaces

- Manifest unit gains `context_paths: string[]` (repo-relative paths, same convention as `spec_path`; leading `/.`-rooted or bare repo-relative both resolve through `resolveUnderRepo`).
- `check-batch-reads` on any mode: missing key → `check-batch-reads: unit <id> mode <mode> missing required key context_paths`; missing element → `... key context_paths path not found: <path>`.
- `meta-batch-slot-6` is the worker child model: its `model: claude-sonnet-5-5`/`effort: high` pin both dispatches the worker through a sonnet pool member and satisfies `workerPoolCapacity` for `dev-extract-batch`.

## Checklist (waves)

### Wave 1 — declarations, producer docs, tests (3 units, disjoint)

- **U1** `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`: Step 4.5 gains the `context_paths` rule (D1, D2) with the per-class composition entries and the meta-lookup existence condition; offer-scoped note updates the data-root; the YAML example gains one `context_paths:` line per unit class; the Validation Checklist gains one item. Criterion: the doc names all three unit classes, the existence condition, and the offer-scoped meta path.
- **U2** `.claude/skills/dev-extract-batch/SKILL.md`: frontmatter `reads` gains `context_paths` on create/review/repair (D3); Turn 1 names `context_paths` entries in the parallel read. No other batch skill changes. Criterion: `reads.create`/`review`/`repair` each list `context_paths` and Turn 1 names it.
- **U3** `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`: the manifest-unit resolution paragraph supplies `context_paths` in addition to `unit_id`/`path`/`spec_path` (D5). Criterion: the resolution text names `context_paths` as unit-supplied.

### Wave 2 — checker tests (1 unit, needs U2's frontmatter to pass)

- **U4** `.claude/hooks/tests/batch-lane-fixtures.test.ts`: dev-extract fixtures gain real `context_paths` files — create manifest units carry a composition path + a meta-lookup file; the repair envelope entry carries `context_paths`; new negative tests: (a) create unit without the key exits 1 naming `missing required key context_paths`; (b) review-only unit with a missing element fails naming the path; (c) repair unit without the key fails naming it. Criterion: (a)-(c) fail at HEAD (before U2) and pass after; the updated positive cases stay green. The test-fails-first requirement is criterion 2's own.

### Wave 3 — live proof (1 unit, needs W1+W2 committed at leaf HEAD)

- **U5** `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` committed, then run per D6: rebuild consumer from leaf HEAD, seed fixture (CUSTOM+family+SECONDARY, composition maps, writer deliverable, meta-mapping), run `data-extraction-prep`, `batch-lane create`, one sonnet-slot `launchSkillSession` worker run on the CUSTOM unit, assert component/section/meta agreement, record evidence under `.temp/extract-worker-reads-proof/` and the run facts in the leaf report. Criterion: the written data file's component IDs and section keys match `custom/<slug>.json` and `meta` matches `meta-lookup.json`; the report records model, date, capture command and output.

Shared test resource: U5 alone touches `.temp/proof-34b/consumer`; U4 uses `.temp/batch-lane-fixtures-test/` only.

## Doc impact

- `compute-content-batch-assignments.md` — Step 4.5 rule + example + checklist (U1).
- `dev-extract-batch/SKILL.md` — frontmatter + Turn 1 (U2).
- `test-verify/subroutines/verify/content-extraction-coverage.md` — findings resolution (U3).
- `.claude/hooks/tests/context-loading-coverage.md` — regenerated by `scan-context-loading.ts` if context tables drift; no manual edit.
- No agent docs affected; `parallel.md`'s passthrough wording already covers `context_paths`.

## Verification

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. `context_paths` written per class, carried into `work.items` | U5 driver output asserting emitted `work.items[].context_paths`; inspect manifest + handoff JSON under `.temp/extract-worker-reads-proof/` | wrong per-class composition entry, dropped key in `createBatchItems`, offer-scoped path regression | minutes (live prep run) | Step 4.5 rule or `createBatchItems` change |
| 2. `check-batch-reads` refuses missing entry/key naming the path | `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` (negative cases a-c; fails before U2 lands) | dropped list-element existence check, missing-key passthrough | seconds | reads declaration or `check-batch-reads` change |
| 3. real worker uses declared reads on one CUSTOM unit | `bun .claude/workflow/scripts/run-extract-worker-reads-proof.ts` then the report's recorded evidence (model, date, argv, output) | reads declared but unreached, meta/section mismatch, wrong launch mode | minutes-hours (two live model calls) | SKILL.md Turn 1, composition or meta-lookup contract change; re-run driver |
| Suite gates | `bun run hooks:parity && bun run contracts:verify`; merge runs `bun run framework:verify` (`merge_checks`) | frontmatter/contract drift, parity regressions | seconds / hours | any touched file |

Restart boundaries: U5's prep session, `batch-lane create`, and the worker session are separate steps; a failed worker launch reruns alone after the cause is fixed, and the consumer rebuild is whole-folder and idempotent.

## Implementation notes

- 2026-10-07 (U2 refinement): `dev-extract-batch` repinned `claude-opus-5-5/medium` → `claude-sonnet-5-5/high`. Criterion 3's "worker child on Sonnet 5.5" is unreachable otherwise: `evaluateDispatch` (`effort-guard.ts:103`) blocks any slot whose pin differs from the worker's, and only sonnet slots carry sonnet. The repin also moves `parallel_max` from the opus group's capacity to the sonnet group's (5 either way, no behavioral change). Refines D3's surface, not the locked reads contract.
- 2026-10-07 (U5 refinement): the driver runs `extract-template-family.ts` before `batch-lane create` (Step 3 ordering: the review unit's `path` is script-written and `reads.review` checks existence), and seeds the fixture family as `services` so manifest `path` and `src/data/<family>/` agree.

## Notes

- No conflict between brief and locked design beyond D2's documented narrowing.
- No credentials required: the design names no env vars and `akrogon status` shows no `Missing:` lines. The proof runs `claude` through the already-trusted consumer path.
- Open limitation: the `data-extraction-prep` session and the worker session are two live model calls whose wall time is unknown; the consumer trust entry at `.temp/proof-34b/consumer` is operator-owned and its absence stops the run with the printed `ConsumerTrustError` action.
- Dependency: the live proof needs sibling `point-fixes` #144's Write lane for `.spec` context manifest/assignments writes inside the consumer when `data-extraction-prep` runs — if the prep session HALTs on a refused Write, that lane is the cause, not this leaf.
- SECONDARY units exist in the fixture because pages with no composition map classify `secondary` under Step 1 rule 1(c); the fixture's writer manifest and composition set are chosen so at least one page has no map.

## Implementation notes (slot A, implement phase)

- The U2 frontmatter change required a repin: `slot-worker-pin-mismatch` (effort-guard.ts) rejects `dev-extract-batch` at `claude-opus-5-5`/`medium` on sonnet slots. `dev-extract-batch` pins `claude-sonnet-5-5`/`high` (the meta-batch-slot-6..10 group pin); `skill-effort-pins` SONNET_HIGH and `contracts-verify` EFFORT_ORACLE updated (oracle basis `.claude/workflow/effort-pins/dev-extract-batch.md`); `batch-size-fit` LIST_KEYS gained `context_paths`.
- The live proof surfaced and closed point-fixes #144 ahead of that leaf: `validate-spec-path.ts` `buildWorkspaceContextPatterns`/`buildRootContextPatterns` now carry a Write lane for `context/[category]/[project]/{_content-batch-assignments[.candidate],manifest}.yaml`; `batch-assignment-staging.test.ts` covers it. Without the lane `compute-content-batch-assignments` cannot publish `_content-batch-assignments.yaml`.
- The proof consumer runs isolated at `<evidence-dir>/consumer` (the shared `CONSUMER_ROOT` is wiped by concurrent context-acceptance runs); trust is pre-accepted via `acceptConsumerTrust`. The emitted worker handoff gets `skipped_phases` stamped in-place before the slot dispatch (phase-sequence).
- Evidence: `implementation/evidence.json` + `implementation/proof-run.log` — 19/19 checks, consumer revision 85256c78d (lane HEAD), worker session 1ce90710 on `meta-batch-slot-6` (claude-sonnet-5-5/high, claude 2.1.292, 2026-10-07).

## check.fix notes (slot A, 2026-10-07)

- F2 resolved by keeping the #144 lane and reconciling the design: design.md's exclusion now records that the lane landed here because the live proof surfaced it as a hard runtime dependency; point-fixes should treat #144 as satisfied at HEAD.
- The F1 rerun also required a real coordination mechanism, not just timing luck: `createAcceptanceConsumer` now serializes every consumer rebuild on a PID lock (`<consumerRoot>.lock`) held for the process lifetime, so a concurrent consumer run waits instead of wiping mid-session. `run-context-acceptance` and this driver inherit it unchanged.
- Rerun on the trusted consumer: `implementation/evidence.json` — 19/19 checks, consumer revision `5e1661da3` (HEAD at rerun), consumer_root `.temp/proof-34b/consumer` (the trusted shared root), worker session `7da89da7` on `meta-batch-slot-6` (claude-sonnet-5-5/high), wall 179s.
