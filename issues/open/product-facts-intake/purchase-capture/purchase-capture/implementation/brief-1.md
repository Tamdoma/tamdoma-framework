# Worker brief 1: ecommerce case in capture-website.ts (U1)

## 1. Goal

Add the `ecommerce` capture case to the existing website-lane driver (plan D1, D4-D9): a disposable `ecommerce-website` blueprint consumer runs real prep, the batch writer on product pages, then a real `write-review-copy` route `website` review, keeping every artifact and writing a deterministic `verdict.md`.

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-capture-u1` (files below are relative to it). Commit only your owned files.

## 2. Numbered acceptance criteria

1. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce` parses, runs the planned flow and records under `ecommerce/good/` (live run is a later unit; your job is a correct, compiling implementation).
2. `--records <name>` seeds `ecommerce/records/<name>/` as the consumer's `.spec/shared/business/products/`; `--prep-only` ends the run after prep (no batch-lane, no writer, no review) keeping prep artifacts; `--page-variant <name>` overwrites matching written pages from `ecommerce/pages/<name>/` before the review's before-record; `--fixture <name>` makes the gate check `ecommerce/<name>/` instead of `ecommerce/` itself. `--prep-only` + `--page-variant` is rejected; every flag is rejected for non-ecommerce cases; `ecommerce` refuses `+` chaining like `rewrite`.
3. `checkEcommerceFixture` runs before `createReplayConsumer` and `fail()`s naming each missing required file: `business/products/catalog-overview.md`, `business/business/info.md`, `business/brand/voice.md`, `inputs/ia/ia.md`, `inputs/meta-mapping.md`, `inputs/writer-objective.md`, dir `inputs/wireframes`.
4. Required exports with these exact signatures:

```ts
export const ECOM_TARGET: WorkspaceTarget            // {workspace: 'website', blueprint: 'ecommerce-website'}
export const ECOM_PROJECT = 'granite-run-supply'
export const ECOM_PRODUCTS_REL = BUSINESS_REL + '/products'
export const ECOM_CONTENT_REL = WS_REL + '/deliverables/writing/pages/' + ECOM_PROJECT
export const ECOMMERCE_ROOT: string                  // path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/ecommerce')
export function checkEcommerceFixture(dir: string): void
export function copyEcommerceRecords(consumerRoot: string, variantDir: string): void
export function applyEcommercePageVariant(consumerRoot: string, variantDir: string): string[]
```

- `copyEcommerceRecords` `fail()`s when `variantDir` or `variantDir/catalog-overview.md` is absent, else deletes `consumerRoot/ECOM_PRODUCTS_REL` and copies the variant contents in its place.
- `applyEcommercePageVariant` writes every `*.md` file of `variantDir` over the same basename found under `consumerRoot/ECOM_CONTENT_REL` (scan `**/*.md`); when a variant file matches nothing `fail()` names the file. Returns the written consumer-relative rels sorted.
5. Full-run case dir keeps `review/{before,before.json,after,log.md,check.json,diff.txt}` plus `review/planted-page.json` (`{files: [<written rels>]}`) only when a page variant ran, `artifacts/business/` = the consumer `.spec/shared/business` tree via `record()`, and `verdict.md` (see step 6). Prep-only runs keep `artifacts/business/` too.
6. `meta.json` session rows gain `model_usage` and `tier_check` for every case (old recordings untouched; the shape is additive).
7. Every existing case compiles and behaves byte-identically: all new function params optional, `writeRecording` gains an optional record-business flag, `capture-failure-layouts.test.ts` needs no change.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — host file; `runHappy` is the flow to mirror for `runEcommerce`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `runSession(consumer, target, spec)`, `SessionOutcome`, `recordSession`, `record`, `fail`, `log`, `REPLAY_TEST_RELS`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts` — its `review()` step (record → session → after → log → check → diff) is the pattern for the ecommerce review stage.
- `.claude/workflow/scripts/lib/phase-capture.ts` — `CaptureTarget`, `record`, `writeSpecRoots`, `writeWorkspaceState`.
- `skill-file: /home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts`.

`capture-shared.ts`:
- `SessionOutcome` gains `tier: TierCheck` (import type `TierCheck` from session-trace); `runSession` sets it to the `checkChildTier` result it already computes.

`capture-website.ts`:
- `REPLAY_TEST_RELS` lives in capture-shared — add `'.claude/hooks/tests/capture-ecommerce.test.ts'` there.
- Add `'ecommerce'` to `CASES`; `CASE_PIN['ecommerce'] = 'sonnet-5-5-high'`. Reject `+` with ecommerce (`ecommerce runs alone`).
- `runSession` wrapper and `runSlots` gain optional `target: WorkspaceTarget = TARGET`; pass the case's target.
- `seedConsumer`: ecommerce seeds `ecommerce/business` → `BUSINESS_REL` (then `copyEcommerceRecords` when `--records`), `ecommerce/inputs` → `ECOM_INPUTS_REL = '.temp/ecommerce-inputs'`, `writeSpecRoots(root, ECOM_TARGET)`, `mkdirSync(ECOM_CONTENT_REL)`, stub `ECOM_SPEC_DIR_REL/_batch-assignments.candidate.yaml` (`batches: []`), `writeWorkspaceState(root, ECOM_TARGET, 'content-writing-prep')`. `ECOM_SPEC_DIR_REL = WS_REL + '/context/writing/' + ECOM_PROJECT + '/unit-specs'`; `ECOM_HANDOFF_DIR_REL` reuses `HANDOFF_DIR_REL` (same workspace).
- `ecommercePrepHandoff()`: same handoff shape as `prepHandoff` but `id: 'ecommerce-prep-001'`, `blueprint: 'ecommerce-website'`, inputs `ia_path: abs(ECOM_INPUTS_REL) + '/ia/ia.md'`, `wireframes_path: abs(ECOM_INPUTS_REL) + '/wireframes'`, `meta_mapping_path: abs(ECOM_INPUTS_REL) + '/meta-mapping.md'`, `spec_output_path`/`spec_path`/`batch_assignments_path`/`output_path`/`business_data_path`/`brand_voice_path` (voice exists), `business_type: 'ECOMMERCE'`, `business_scope: 'ECOMMERCE'`, `has_ecommerce: true`, `project: ECOM_PROJECT`; outputs `deliverable_dir: abs(ECOM_CONTENT_REL) + '/'`, `log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-granite-run-supply-prep.md'`. `verified_inputs` covers every path input.
- `runEcommerce(run, opts)` mirrors `runHappy`: prep session (label `prep`, skill/pin `write-content`, phase `content-writing-prep`) → assert `manifest.yaml` + `_batch-assignments.yaml` → `batch-lane create` with label `ecommerce-writing` and objective `abs(ECOM_INPUTS_REL) + '/writer-objective.md'` (scripts logged) → `runSlots` → `batch-lane sync`. Then `--prep-only` returns; else apply `applyEcommercePageVariant` when `--page-variant`, run the review stage, write `verdict.md`.
- Review stage mirrors `capture-local.ts` `review()` but records into buffers consumed by `writeRecording` (see below): `check-review-edit.ts record website <ECOM_CONTENT_REL abs> <root>/.temp/review-ecommerce.before.json` → `runSession` with `reviewHandoff(ecomLane, root, 'website', reviewRel)` — import from `capture-review` — where `ecomLane` is built at run time:
  ```ts
  { target: ECOM_TARGET, phase: 'content-writing-review', project: ECOM_PROJECT,
    copyRootRel: ECOM_CONTENT_REL, checkTargetRel: ECOM_CONTENT_REL,
    writerHandoffRel: batchRels[0],
    extraInputs: { business_data_path: abs(BUSINESS_REL) + '/' },
    place: () => {} }
  ```
  (`reviewHandoff`'s signature is `reviewHandoff(lane: LaneConfig, consumer, laneName, handoffRel)` — landing in the sibling unit; call it that way.)
  Then `check-review-edit.ts check` (record status+output), `git diff --no-index before after`, review log recorded from handoff `outputs.log_path`.
- Recording: `writeRecording(dir, run)` gains `recordBusiness?: boolean` via `CaseRun.ecommerce?: { review?: {...}, verdict?: string }` — simplest legal shape: `runEcommerce` stores `record()`-ready data or writes `review/` + `verdict.md` into `run.caseDir` only inside `writeRecording`'s call path. Implement it however is smallest, but the artifacts must land only under `artifacts/`/`review/`/`verdict.md` of the case dir (prep-only: no `review/`, no `verdict.md`).
- `verdict.md` content: `git rev-parse HEAD` (spawnSync in the repo root), ISO `recorded_at`, the capture command line, then one row per product page (`product-pages/*.md` under `ECOM_CONTENT_REL`): for each of `sale_quantity`, `storage_handling`, `bundle_fulfilment` read the record's `purchase_facts.<fact>` — `state: known` → `present` when the whitespace-normalized `value` appears in the page body before `<!-- METADATA -->`, else `absent`; `not_applicable` → `n/a`. Include each record slug and each fact name literally in the file.
- `writeMeta`: session rows add `model_usage: o.model_usage` and `tier_check: o.tier` for all cases.
- `main()`: parse `--records`, `--prep-only`, `--page-variant`, `--fixture` (all `argValue`); reject each for non-ecommerce cases; ecommerce forces single-case (`--case ecommerce` alone). Case dir name: `'good'` for the bare run, the variant name for `--records`/`--page-variant`. Update the header doc comment: new case description and usage lines.
- `checkEcommerceFixture(dir)` before `createReplayConsumer` in `capture()` — for ecommerce only, `dir = ECOMMERCE_ROOT` or `path.join(ECOMMERCE_ROOT, <fixture-flag>)`; `fail()` names each missing required path.
- Seed-time assertions: `--records` resolves `path.join(ECOMMERCE_ROOT, 'records', <name>)` (fail when absent); `--page-variant` resolves `path.join(ECOMMERCE_ROOT, 'pages', <name>)`.

## 5. Do-not, reasons and exceptions

- Do NOT create a new capture script file — the case lives in `capture-website.ts` (plan D1). Exception: none.
- Do NOT run any live `claude` session or the `--case ecommerce` run itself — real launches are a later unit; any live run would fail: the `ecommerce` fixture dir is a sibling unit landing separately. Exception: `--help`/usage-only invocations that launch nothing.
- Do NOT touch tests, `capture-local.ts`, `capture-review.ts`, `replay.ts`, or the fixture tree — owned by sibling units; `reviewHandoff` is called per the signature above. Exception: none — return a mismatch if the signature differs at cherry-pick.
- Do NOT add deps, comments on unchanged code, or refactors.
- Reasons: disjoint ownership keeps wave-1 cherry-picks clean; the only exception is a revised brief from A.

## 6. Ordered steps

1. `capture-shared.ts`: `SessionOutcome.tier` + set it in `runSession`; add the test file to `REPLAY_TEST_RELS`.
2. `capture-website.ts`: constants, `checkEcommerceFixture`, `copyEcommerceRecords`, `applyEcommercePageVariant`, `ecommercePrepHandoff`, `ecomLane` builder, `runEcommerce`, `runCase` dispatch, `seedConsumer` ecommerce branch, `main()` flags, `writeMeta` fields, `writeRecording` business/review/verdict emission, header comment.
3. `bun run hooks:typecheck` and `bun run skills:typecheck` clean (or the file's existing typecheck entry point).
4. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case happy` must not be run live; instead assert usage output prints `ecommerce` and `bun ... --case ecommerce --fixture broken` exits non-zero naming `catalog-overview.md` (this launches nothing — the gate runs before `createReplayConsumer`).
5. Commit your owned files.

Advisory size: 2 files, under ~30 turns.

## 7. Commands

- `bun run hooks:typecheck` (typecheck)
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --fixture broken` — expect exit 1, error names `catalog-overview.md` (runs the gate only, no sessions).
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case bogus` — usage error lists `ecommerce`.
- `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts -t 'fixture gate'` — the two broken-fixture expects may pass once the fixture lands; recording describes will fail (recordings are a later unit): report, do not chase.
- Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

- Compiles clean; usage/gate runs behave per criteria 1-3; commit id returned.
- Report with the four fill-in lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
