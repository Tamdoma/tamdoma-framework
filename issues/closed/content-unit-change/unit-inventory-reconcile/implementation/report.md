# Implementation report: unit-inventory-reconcile

Base: `e9c38efadb2057b2a565df0aacf99289a03a387c` (AKROGON_BASE at implement end)
Committed head: `d8183e6d0ffa98448b5abb90f97b84b20966a359`

## Refreshes

- Pre-implementation: prior base `a6afdb2771`, new base `5d509bb677`; prior head `d149abf006`, new head `763a73040b`.
- Implement end: prior base `5d509bb677`, new base `e9c38efadb`; prior head `5d759ccbd0`, new head `d8183e6d0f`.

## Changed files and reasons

- `.claude/skills/_shared/scripts/batch-lane.ts` (commit `7b3b792438`, worker u1; `cbc2749159` A): new `reconcile` subcommand — validation-first (unknown retire id, duplicate/existing add id, retained→retired link guard exempting the `rewrite.unit_ids` set), staged successors `<path>.reconcile-next`, internal `probeFit`/`fitSlot` check against the staged pair, `transferInventory` inside its store lock, rename publish, spec `batch:` blocks, retired page+spec deletion, printed add+mark id set. `jsonBatchId` helper added in `loadDeclaredBatches` so string batch ids (`b-g2-1`) survive `batchHandoffJson`'s `JSON.parse(jqRender(batch_id))`; previously-working inputs unchanged.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (commit `9727fba859`, worker u2): `--units <id>[,<id>...]` on `record`/`check`, website only; resolves ids to `units[].path` via `manifest.yaml` beside the target, fail-closed (unknown id, missing manifest, missing page → non-zero before any write); `recordLane` filters the website scan. No selection = unchanged behavior.
- `.claude/hooks/tests/batch-lane-reconcile.test.ts` (commit `1f84edf678`, planned): 7 criterion tests over a 3-unit completed fixture in a scratch repo.
- `.claude/hooks/tests/check-review-edit-selection.test.ts` (commit `1f84edf678`, planned): 3 tests for selection record/check, whole-dir guard, unknown-id refusal.
- `.claude/skills/write-content/subroutines/prep/init-manifest.md`, `prep/extract-unit-specs.md`, `targeted/apply-change.md`, `write-content/SKILL.md`, `write-review-copy/subroutines/lanes/website.md` (commit `d8183e6d0f`, worker u3): route instructions — optional `retire_unit_ids`/`add_unit_ids`, reconcile invocation with `--skill write-batch`, printed-set dispatch and empty-set skip, add-spec rule, assignments-immutability-through-reconcile, review `--units` selection.
- `cbc2749159` (A): removed the worker's unbriefed added-page stub — an added unit's page is written by the `rewrite --units` dispatch, not reconcile.
- `511b8e5977` (A, test correction): criterion 1 fixture expects `d`'s page absent after reconcile — the brief writes it through `rewrite --units`; `Test-Change:` trailer carried.

## Worker returns folded in

- u1 (`sa-1`, commit `956b7b9563` → cherry-picked `7b3b792438`): reconcile implementation, 7/7 tests green, typecheck clean. Worker limitation noted: printed handoff ids for string batch ids render the JSON-quoted form (`b"b-g2-1"`) since `batchHandoffJson` owns id construction — cosmetic, handoff content correct.
- u2 (`sa-2`, commit `c189f22319` → cherry-picked `9727fba859`): `--units` selection, 3/3 tests green, typecheck clean.
- u3 (`sa-3`, commit `9ae53b30ec` → cherry-picked `d8183e6d0f`): doc contract, instruction checks 99/99 green, reconcile usage spelling verified.

## Proof results (head `d8183e6d0f` unless noted)

- Criterion 1+2 — `akrogon run-check --name 'reconcile-tests' -- bun test ./.claude/hooks/tests/batch-lane-reconcile.test.ts`: **0**, 7/7 pass. Log `implementation/check-reconcile-tests-1793716355267-923492.log`. Covers publish+partition+fit, transfer carry (c complete / a,d pending), printed set, b's page+spec deletion, all four refusals writing nothing, retire-only empty print.
- Criterion 3 — `akrogon run-check --name 'review-selection-tests' -- bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts`: **0**, 3/3 pass. Log `implementation/check-review-selection-tests-1793716355506-924746.log`.
- Criterion 4 — `akrogon run-check --name 'instruction-checks' -- bun test ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/custom-page-registration.test.ts ./.claude/hooks/tests/thin-admission.test.ts ./.claude/hooks/tests/capture-purchase-facts.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/deliverable-verification.test.ts`: **0**, 99/99 pass. Log `implementation/check-instruction-checks-1793716342962-917538.log`. Doc/usage consistency verified against `batch-lane.ts reconcile` usage output by the worker.
- `akrogon run-check --name 'typecheck' -- bun run hooks:typecheck`: **0**. Log `implementation/check-typecheck-1793716100423-736743.log`.
- `akrogon verify` on head `d8183e6d0f`: **green** (`verify leaf d8183e6d0ffa98448b5abb90f97b84b20966a359: green`), covering the configured `cheap` check.

## One deviation from worker output

The u1 worker added an unbriefed stub creating an empty page for each added unit. Removed in `cbc2749159`: reconcile deletes retired files and writes spec `batch:` blocks; it does not author content — the added unit's page belongs to the `rewrite --units` dispatch. The criterion test was corrected to assert the real contract (commit `511b8e5977`, `Test-Change:` trailer).

## Known limitations

- Doc/route contract is model-facing: no write-content prep recording exists to replay, per the design's stated limit.
- `batch_type` on a mixed-type added chunk takes the first unit's type (write-content units carry none; recorded for review).
- Handoff ids derived from string batch ids render JSON-quoted (`reconcile-r1-b"b-g2-1"`) — cosmetic; `logBasename` sanitizes the log name.

## Unverified criteria

None — all four done-criteria have green proof on the committed head.
