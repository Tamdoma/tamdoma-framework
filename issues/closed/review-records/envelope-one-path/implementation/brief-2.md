# Brief 2: writer + docs + all callers (plan U2, wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/envelope-one-path-u2` (detached at the leaf head). Run `bun install --frozen-lockfile --backend=copyfile` there first (the worktree has no node_modules; without it Bun resolves sharp from the global cache and hangs rasterising any SVG).

## 1. Goal

Make `verify-rendered-review.ts` read the network id only from the gate handoff's `inputs.network_id`, remove and write the repairs envelope at the one canonical path `reviewEnvelopePath(networkRoot)` (landed on this head: `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` exports `reviewEnvelopePath(networkRoot: string): string` = `join(networkRoot, '08-review', 'repairs.json')`), drop `gateRunDir`, stamp `envelope.repairs.length`, and update every caller and doc. Plan decisions D2, D3, D4, D5, D6, D10, D11, D12.

## 2. Acceptance criteria

1. `verifyRenderedReview(gateHandoffPath: string): Promise<RenderedReviewEnvelope>`. The `networkId` parameter goes. `readGateHandoff` refuses a handoff whose `inputs.network_id` is missing or not a non-empty string with the existing `INVALID_GATE_HANDOFF` halt. CLI `main` takes exactly one arg `<gate_handoff_path>` (usage line updated).
2. After a valid handoff parses and before `rerunComparison`, the writer removes `reviewEnvelopePath(networkRoot)` (force-rm). A refusal on an invalid handoff happens before removal and never deletes a prior envelope.
3. The envelope write is `writeJsonAtomic(reviewEnvelopePath(networkRoot), envelope, ENVELOPE_SCHEMA)`; the `gateRunDir` import and its `outputs.*` fallbacks are gone.
4. The design-acceptance `review_record` is `path.relative(networkRoot, reviewEnvelopePath(networkRoot))`.
5. The gate log stamp line carries `repairs: envelope.repairs.length` (design entries included); `result: DONE` stays.
6. Every call site compiles: `verifyRenderedReview(gatePath)` one arg; every `network-review-verify` gate handoff in fixtures/scripts carries `inputs.network_id` and is blueprint-shaped (no `outputs.report_dir`/`run_dir`).
7. `subroutines/phases/rendered-review-verify.md` and the skill `SKILL.md` input row match the new command and envelope semantics.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — writer; `gateRunDir` write ~1127, stamp ~1208, `main` ~1216, usage line ~12.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — landed `reviewEnvelopePath` + `networkArtifactRoot`.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `gateReceiptDirs`/`gateRunDir` shapes (do not edit).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `reviewGateHandoff` ~2297, `expectVerifyHalt` ~2487, `stageReviewNetwork`, all `verifyRenderedReview(` call sites.
- `.claude/hooks/tests/satellite-review-spine.test.ts` — `gateHandoff` ~205.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `chainGateHandoff` ~1079, call ~1154.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts` — gate handoff ~701, call ~709.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `runGatePhase` ~1162 (spawn ~1207, `report_dir` ~1200), review-leg call sites ~1718/1769.
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — own `runGatePhase` ~782 (spawn ~821), review-leg ~1465/1790.
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — its `runGatePhase` + review leg ~1061.
- `.claude/workflow/scripts/record-homepage-chain.ts` — `REVIEW_VERIFY_SCRIPT` usage and gate leg ~1086/1136.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`, `SKILL.md` row ~54.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Must land first: U1 (already on this head — `reviewEnvelopePath` is exported; `satellite-review-records.ts` imports it).

Owned paths (this unit only):
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`
- `.claude/skills/test-audit-satellite-network/SKILL.md` (the `phases/rendered-review-verify` table row)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`
- `.claude/hooks/tests/satellite-review-spine.test.ts`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts`
- `.claude/workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`

Shared test resource: none (each fixture makes its own temp roots).

Concrete changes:

- `verify-rendered-review.ts`: signature to `(gateHandoffPath: string)`; inside, `const gateHandoff = readGateHandoff(gateHandoffPath)`, `const networkId = <non-empty-string check>` then `const networkRoot = networkArtifactRoot(networkId)`; add to `readGateHandoff` (or right after it, one line) the `INVALID_GATE_HANDOFF` refusal when `!isRecord(value.inputs) || typeof value.inputs.network_id !== 'string' || value.inputs.network_id === ''`; `rmSync(reviewEnvelopePath(networkRoot), { force: true })` after handoff validation, before `rerunComparison`; envelope write through `reviewEnvelopePath(networkRoot)`; drop `gateRunDir` import; `review_record` via `path.relative`; stamp `repairs: envelope.repairs.length`; `main` one-arg; usage text updated; header comment's `<network_root>/08-review/repairs.json` claim stays accurate.
- `run-fixtures.ts`: `reviewGateHandoff` becomes blueprint-shaped — remove `outputs.report_dir` (keep `inputs`, `outputs.log_path`); every `verifyRenderedReview(networkId, <gatePath>)` call site drops the first argument (all ~20 sites, including the new red-first cases at ~5576/5596/5600/6415 and `expectVerifyHalt`'s internal call); the T1a blueprint case and `blueprintAdvancePhaseCase` need no changes (already committed red-first).
- `verify-rendered-review.test.ts`: the two new T5a tests call `verifyRenderedReview(gatePath)` with one arg.
- `satellite-review-spine.test.ts`: `gateHandoff` `skill` → `'test-audit-satellite-network'`; `inputs: { network_id: networkId }`; drop `outputs.report_dir`; the three call sites drop `kase.network_id`.
- `run-fixture-network.ts` `chainGateHandoff`: add `inputs: { network_id: CHAIN_NETWORK_ID }` (it already has no `report_dir`); call site drops `CHAIN_NETWORK_ID`.
- `rendered-pairs-test.ts`: gate handoff gains `inputs: { network_id: PAIR_NET }`; call drops `PAIR_NET`.
- Replay scripts (`run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`): add a flag on `runGatePhase`'s input (e.g. `canonicalEnvelope?: boolean`). When set: omit `outputs.report_dir` from the written handoff and spawn `[input.gateScript, handoffAbs]` (no `networkId` arg). `inputs`/`verified_inputs` stay as they are (they already carry `network_id`). Set the flag only on `phaseName === 'network-review-verify'` legs. Where a review leg builds `scriptRepairsAbs` as a literal `path.join(paths.artifactRoot, '08-review', 'repairs.json')`, import `reviewEnvelopePath` from `.claude/workspaces/seo/satellite-network/lib/network-paths` (relative import matching the file's existing import style) and derive it; leave `content-verify` legs byte-identical.
- `rendered-review-verify.md`: command becomes `bun .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts <gate_handoff_path>`; the `inputs.required` `network_id` entry is removed (the script reads the id from the handoff's `inputs.network_id`); remove the `outputs.report_dir` "should name" sentence from `gate_handoff_path`'s description; `repairs_envelope` description becomes: `<network_root>/08-review/repairs.json (absent on a HALT before the envelope write; a failure after the write leaves this run's envelope, re-verified on the next run)`.
- `SKILL.md` row ~54: drop `network_id` from the verify row's input list (keep `gate_handoff_path`).

## 5. Do-not, reasons and exceptions

- Write or edit no test expectation: the planned red-first tests are committed; if one is wrong or stays red once your code is correct, return a mismatch with evidence. Call-site signature updates and handoff-shape updates in test files are required edits, not test edits — do them.
- Do not touch `gateReceiptDirs`, `gateRunDir`, `advance-phase.ts`, `batch-lane.ts`, `resolve-gate.ts`, `gather-network-state.ts`, `discard-update.ts`, `satellite-trial-ledger.ts` — other units own them; `gateRunDir` stays for other gates.
- Do not change `result: DONE` or any halt name other than the specified `INVALID_GATE_HANDOFF` reuse.
- Do not widen the handoff contract (no new fields); `inputs.network_id` already exists in fixture handoffs.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `verify-rendered-review.ts` (AC1–AC5). Run `bun run hooks:typecheck` — expect red until callers are fixed.
3. Update `run-fixtures.ts` (`reviewGateHandoff`, all call sites) and `verify-rendered-review.test.ts` call sites (AC6).
4. Update `satellite-review-spine.test.ts`, `run-fixture-network.ts`, `rendered-pairs-test.ts` (AC6, D10).
5. Update the four replay/record scripts (AC6, D11).
6. Update `rendered-review-verify.md` and `SKILL.md` (AC7).
7. `bun run hooks:typecheck` green; run the commands in section 7.
8. Commit as one commit; `Test-Change:` trailers for each changed test file you edited (naming what changed and that no existing expectation changed).

Advisory size: about 11 files and under 50 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'blueprint-shaped handoff writes'` (planned T1a: expect PASS after your change)
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'halted rerun leaves no repairs envelope'` (T2: expect PASS)
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'gate log stamp counts design repairs'` (T4: expect PASS)
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'advance-phase closes network-review-verify'` (T1b: still RED here — U3's receipt-dirs rule lands in a sibling unit; do not repair it, note it in the report)
- `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` (T5a: expect all pass)
- `bun run hooks:typecheck`

If a planned test stays red for a cause in your diff, repair your code; if red for a cause outside your unit (T1b's missing receipt dir), record it as unverified-below.

## 8. Done-when, evidence and report

AC1–AC7 met, typecheck green, T1a/T2/T4/T5a green via run-check, T1b red only for the sibling unit's missing receipt rule. Commit ID + short log in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
