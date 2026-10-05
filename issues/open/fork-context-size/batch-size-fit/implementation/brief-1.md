# Brief U1: fit engine + batch-lane wiring

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-size-fit-u1` (detached at the leaf HEAD; run `bun install` there first if `node_modules` is absent).

## 1. Goal

Make batch prep and dispatch size-aware (leaf `batch-size-fit`, plan D1–D4, brief done-criteria 1, 3, 4, 5). You own the shared fit engine and every change inside `batch-lane.ts`; a later worker writes the spine tests, so your acceptance is the real-CLI behavior described in section 2 plus a deliberate-break demo.

Plan decisions (verbatim contract):
- D1: new `.claude/skills/_shared/scripts/batch-size-fit.ts` exports `fitSlot(opts)` and `refusalLine(...)`. `fitSlot` builds the candidate handoff JSON with the exact object `emitHandoffs` serializes (one shared constructor — extract it, never duplicate it), writes it to a `mkdtempSync` file, runs `buildSlotRender` from `./context-build`, then `checkFit` from `./context-pages` on the render text. Returns `{status:'ok', size, pagesNeeded}` or `{status:'fail', reason, size, pagesNeeded, unit?}`.
- Reason mapping: the shared-overhead probe (candidate handoff with empty `work.items`) failing fit → `handoff-over-limit` with `batch=shared`; a one-item batch failing fit → `unit-over-limit` with `unit=<unit_id>`; otherwise the checkFit reason (`context-over-limit`, `line-over-page`, `handoff-over-limit` when the raw handoff text is over 280,000).
- D2: `batch-lane.ts fit <manifest> <batch-assignments> <skill> [--objective <file>] [--log-dir <rel>] [--phase <s>] [--id-prefix <s>] [--round <n>]` — check only, writes nothing (no assignments, manifest, handoff or sidecar). Loads manifest + assignments exactly like `create`, runs `validatePartition`, computes per-batch `work.items` with `create`'s identical item rule (drop `status`, rebase `path`/`output_path`, skip written/review_only units — extract that shared rule too, never duplicate it), runs the overhead probe once, then `fitSlot` per emitted batch. Success: stdout `batch=<id> pages=<n> size=<n>` per batch, exit 0. First failure: one structured stderr refusal line, exit 1.
- D3: `emitHandoffs` backstop — inside the existing stage-then-publish flow, before `afterStage`/copy: overhead probe once, then `fitSlot` on the same handoff object about to be serialized. First failure → refusal line, exit 1 via the existing `fail()`/`batch-lane:` prefix; stage discarded so nothing publishes.
- D4: repair chunking by size AND count — `repair`'s per-group chunking becomes largest fitting prefix in stable order: greedily take items while the candidate batch passes `fitSlot` and count is under `units_per_batch`; cut at the first non-fit item or at the cap, continue from it. A first-in-batch item that fails fit refuses `unit-over-limit` naming its `unit_id`. Run the overhead probe once before chunking.
- Refusal line format (all three emitters): `reason=<word> skill=<worker> batch=<batch_id>|shared [unit=<unit_id>] size=<n> pages_needed=<n> max_pages=10`, one line, printed under the existing `batch-lane:` prefix via `fail()`. `refusalLine` in `batch-size-fit.ts` owns the string; do not edit `context-pages.ts` or `context-build.ts`.
- `buildSlotRender(slotName, handoffPath)` ignores `slotName` and resolves absolute non-marker temp paths verbatim — pass `'fit-probe'` and the staged temp file. `checkFit` takes `{skill, route|null, batch|null, handoffText, text}`; pass `skill=<worker>`, `batch=<batch_id>` (`shared` for the probe), `route: null`.
- `fit` flag defaults when flags absent: objective = `Produce every unit the handoff carries.\n`, id-prefix = `fit`, round = `1`, log-dir = `/.spec/orchestrator/logs`, phase = `prep`. When callers pass them, the construction must byte-match what `create`/`emitHandoffs` would emit for the same inputs.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/_shared/scripts/batch-lane.ts fit <manifest> <assignments> <worker>` on a fixture batch that fits prints `batch=... pages=<n> size=<n>` lines and exits 0; the manifest and assignments files are byte-identical after, and no files appear elsewhere.
2. The reported `pages` equals the real pager's page count for the rendered slot: build a fixture handoff by running `create` on the same inputs into a temp handoff dir, run `inject-context.ts --render <slot> <handoff> --page 1..10` (any slot name; it is ignored), and the count of pages whose body is non-empty equals `pages`. Demonstrate this for one real worker (`write-batch` or `dev-extract-batch`) and paste both numbers in your report.
3. `create` with a candidate batch whose render exceeds 10 pages (fixture: a unit whose `spec_path`/`reads` file is ~290,000 chars so `batch.inject.create` injects it, or several large units) exits 1 with the `context-over-limit` refusal line and the handoff dir stays empty (no published handoff of that run).
4. `repair` with a group whose items overflow mid-prefix cuts at the first non-fit item (size bound) and still honors the count cap; a repair unit alone over the limit exits 1 `unit-over-limit` naming its `unit_id`.
5. A single create unit alone over the limit refuses `unit-over-limit unit=<id>`; the empty-items overhead probe over the limit refuses `handoff-over-limit batch=shared` (build that case with a temp worker skill whose SKILL.md body is huge — see `slot-render.test.ts` `writeTempSkill` for the pattern).
6. `fit` with a multi-unit oversize batch prints `context-over-limit` naming that `batch=<batch_id>`; with a singleton it prints `unit-over-limit unit=<id>`.

Deliberate-break demo (new behavior needs one red test): temporarily make `fitSlot` measure `PAGE_COUNT - 1` pages (or similar) and show criterion 2's page-count equality or criterion 3's refusal fails; then revert. Paste both results in the report.

## 3. Read-first list

- `.claude/skills/_shared/scripts/batch-lane.ts` — whole file; the emit loop (lines ~165-210), `create` item computation (~lines 286-310), `repair` chunking (~lines 370-390).
- `.claude/skills/_shared/scripts/context-build.ts` — `buildSlotRender`, `buildContext`, `BuildResult`.
- `.claude/skills/_shared/scripts/context-pages.ts` — `checkFit`, `PAGE_COUNT`, `PAGE_SIZE`, `PAGE_USABLE`, `pageBodies`, `FitFailure` (read-only).
- `.claude/skills/_shared/scripts/repairs-envelope.ts` and `check-batch-reads.ts` — repair parsing, `deriveUnitMode`.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — fixture harness to copy for your local verification (do not edit this file).
- `.claude/hooks/tests/slot-render.test.ts` — `writeTempSkill` pattern and the worker `batch:` frontmatter keys.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — laziness rules.

Existing pattern to copy: `emitHandoffs`'s `mkdtempSync` staging + `finally` cleanup is the pattern for `fitSlot`'s temp handoff file.

## 4. Change list and needed interfaces

Owns only:
- `.claude/skills/_shared/scripts/batch-size-fit.ts` (new)
- `.claude/skills/_shared/scripts/batch-lane.ts` (extracted shared constructor + item rule, `fit` subcommand, backstop, repair chunking, usage text)

Interfaces you must produce (wave-2 workers depend on the CLI text exactly):
- `fitSlot(opts: { workerSkill: string; batchId: unknown; units: Unit[]; handoffFields: { objective: string; blueprint: string; phase: string; manifestRel: string; assignmentsRel: string; outdirRel: string; logDirRel: string; idPrefix: string; round: string; pool: number; }; now?: ... }): FitSlotResult` — shape the internals sensibly; the names above are guidance, the behavior contract in section 2 is binding.
- `refusalLine(f: {reason: string; skill: string; batch: string; unit?: string; size: number; pagesNeeded: number}): string` producing the D1/D2 format.
- `batch-lane.ts` usage text gains the `fit` line.

Must land first: nothing (wave 1). Shared test resource: none — a later unit owns `.claude/hooks/tests/`.

## 5. Do-not, reasons and exceptions

- Do not edit `context-build.ts`, `context-pages.ts`, `inject-context.ts`, `repairs-envelope.ts`, `check-batch-reads.ts`, any SKILL.md, any subroutine doc, `package.json`, or anything under `.claude/hooks/` — peer leaf owns the pager, docs/scripts and the spine test belong to other units; exception: a revised brief from A.
- Do not change `emitHandoffs`'s JSON shape, staging, ordering or printed output beyond the refusal path — consumers (`advance-phase.ts`, tests) pin it.
- Do not add a `fit` result cache or estimate path — the design requires the real builder/pager only.
- Do not commit anything under `issues/` — leaf artifacts live in the registered checkout only.
- Restated: if the plan's construction rules conflict with what `emitHandoffs` actually serializes, or `fitSlot` cannot be made exact, return a mismatch with evidence to A instead of improvising.

## 6. Ordered steps

1. Read batch-lane.ts fully; write the two extractions (`batchHandoffJson`, the emitted-items computation) so `create`/`repair`/`emitHandoffs` use them unchanged, then verify `create` and `repair` behave identically on a small fixture (use the `batch-lane-fixtures.test.ts` harness by hand; a temp test or shell script under `$TMPDIR`, not committed).
2. Write `batch-size-fit.ts` (`fitSlot`, `refusalLine`) with the exact-object handoff staging (criterion 1, 2, 5, 6 wiring).
3. Add the `fit` subcommand + usage line (criteria 1, 2, 6).
4. Wire the `emitHandoffs` backstop (criterion 3) and repair size chunking (criterion 4).
5. Run the deliberate-break demo; revert.
6. Update `create`'s `emitHandoffs` calls unchanged otherwise; run your fixture verification for every criterion and paste outputs.

Advisory size: ~2 files, under ~40 turns.

## 7. Commands

Changed-tests command (run inside your worktree with `cd`):

`AKROGON_BASE=f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1 bun run hooks:parity && bun run contracts:verify`

Also required evidence (not part of test_changed): the fixture CLI runs in section 2 — `fit` on fitting and oversize pools, `create` refusal with empty publish dir, `repair` prefix cut, and the deliberate-break pair. Write them as throwaway scripts or direct shell under `$TMPDIR`; do not commit test files.

## 8. Done-when, evidence and report

Done when: both files implement the section-2 contract, the changed-tests command passes in your worktree, each criterion 1-6 shows a pasted command + result, and the deliberate-break red run is shown and reverted. Commit your chunk on the worktree's detached HEAD (one commit; message `feat(batch-size-fit): <what>` style following repo convention) and return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
