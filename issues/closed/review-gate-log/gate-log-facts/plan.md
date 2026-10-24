# Plan: gate-log-facts

## Acceptance criteria (brief, verbatim)

1. After a successful verify run, the written gate log parses through `parseLogFacts` with the dispatch context built by `contextFromHandoff` for the gate handoff and skill `test-audit-satellite-network` as DONE with complete coverage. Before the change the same parse throws the unresolved `skill` fact.
2. The same written log still carries the stamp's `gate_handoff_id` and `repairs` count, and contains no `HALT:` or `status: failed` text.
3. A successful run whose envelope lists repairs still writes `result: DONE`, and `batch-lane.ts repair` against that gate handoff accepts the log and stages repair handoffs.
4. `rendered-review-verify.md` step 6 and the `gate_handoff_path` input description name the facts log the script writes and tell the worker not to write its own.

Brief/design conflicts: none found. The design's two `Open for the plan:` items resolve as:

- Whole-file `JSON.parse` readers of the gate log: none in shipped code. Every shipped reader goes through `readLogFacts`/`parseLogFacts` or the `HALT:`/`status:\s*failed` regexes. The one JSON reader is the fixture assertion `run-fixtures.ts` in the `gate accepts` case (`readJsonFile` on `gate.log.json`), replaced in this leaf.
- `work.items` on the gate handoff: absent. The fixture `reviewGateHandoff` and the replay-built `runGatePhase` handoffs carry no `work` key, and `network-review-verify` is not `parallelizable`, so `unit_ids` resolves to `[]` and omitting `units` is valid under the log-facts contract.

## Decisions

- D1: `verify-rendered-review.ts` writes `outputs.log_path` as a facts log: `---\nskill: test-audit-satellite-network\nresult: DONE\ncoverage: complete\n---\n` followed by the existing JSON stamp line and trailing newline. The skill name is a module constant `GATE_LOG_SKILL`; the frontmatter block is a constant written with the existing `writeFile` call after `runPerNetwork`. No other frontmatter keys (`status:` must not appear in frontmatter; the body's `"status":"completed"` matches neither consumer regex).
- D2: The fixture `reviewGateHandoff` gains the production-shaped fields `skill: 'test-audit-satellite-network'`, `mode: 'blueprint'`, `blueprint: 'satellite-network-v2'`, `phase: 'network-review-verify'`, so the test builds the context from the handoff rather than restating the expected skill name. Phase resolution returns null offline (no orchestrator state in scratch), which leaves `entries` empty and is harmless: `checkContext` only reads `context.skill` and `context.unit_ids` here.
- D3: The `gate accepts` fixture case replaces `readJsonFile` on the gate log (encodes the JSON-only bug) with: `parseLogFacts(logContent, contextFromHandoff(parseHandoffFile(gatePath).handoff, gateHandoff.skill))` asserting `outcome === 'DONE'` and `coverage.kind === 'complete'` (criterion 1), plus `removeFrontmatter` body assertions: `JSON.parse` of the body line gives `gate_handoff_id === 'rendered-review-gate-' + networkId` and `repairs === 2`, and the whole content lacks `HALT:` and `/status:\s*failed/i` (criterion 2).
- D4: Criterion 3 is already exercised by the existing `seeded P2 fail flows gate1 envelope through batch-lane repair to gate2 accepted-empty` case, which spawns the real `batch-lane.ts repair` against the gate handoff this leaf now writes as a facts log. No new machinery; the case's `repair.status === 0` assertion proves acceptance.
- D5: `rendered-review-verify.md` edits only: `gate_handoff_path` description appends that the script writes `outputs.log_path` as the log-facts contract log and the worker writes no second log; step 6 names the same. No version bump: no rule bumps subroutine or skill versions on content edits (`test:schema-version-bumps` covers `.claude/schemas/` only; SKILL.md and its description are untouched).
- D6: `runGatePhase` in `run-satellite-live-replay.ts` and `run-satellite-update-replay.ts` (the only two definitions; cadence-capture imports the live-replay one) writes its synthesized JSON stamp to `receiptLogAbs` whenever the script-declared `scriptLogAbs` is absent — and `verify-rendered-review.ts` writes `outputs.log_path` which resolves to `receiptLogAbs`, so the driver unconditionally overwrites the produced log. This leaves replays exercising a different log than live dispatch. Both bodies get a preserve guard: when `receiptLogAbs` already exists (the script wrote it), the driver skips the synthesized write. A failed run (`run.code !== 0`) still writes the failed stamp before throwing, unchanged.
- D7: No change to `log-facts.ts`, `advance-phase.ts`, `batch-lane.ts`, `skill-completion.ts`, `validate-phase-sequence.ts`, or `deliverable-verification.ts`. Their readers already handle facts logs; the produced file was the only defect.

Open limitation preserved: the `content-verify` gate (`write-satellite-content/scripts/verify-network.ts`) writes no script log (`scriptLogRel: null`), so replay drivers synthesize its log entirely; live flow leaves the gate log to the dispatched worker. That asymmetry predates this leaf and is not fixed here.

## Read-first paths

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the `writeFile` at end of `verifyRenderedReview`.
- `.claude/hooks/infrastructure/log-facts.ts` — `parseLogFacts`, `contextFromHandoff`, `convertJsonLog` (the bug mechanism: JSON logs get `skill: ''`).
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `removeFrontmatter` for body assertions.
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile`.
- `.claude/skills/_shared/scripts/batch-lane.ts` (`repair`, lines ~415–460) — HALT/failed regexes then `parseLogFacts(..., null)`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `reviewGateHandoff` (~2044), `gate accepts` case (~4053), `seeded P2 fail` case (~4140).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — frontmatter `gate_handoff_path`, step 6.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` / `run-satellite-update-replay.ts` — `runGatePhase` script-log/receipt-log branch.
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md` — grounding; no lesson changes this plan.

## Interfaces

All imports exist; nothing new exported:

- `import { parseLogFacts, contextFromHandoff } from '../../../hooks/infrastructure/log-facts';`
- `import { removeFrontmatter } from '../../../hooks/infrastructure/frontmatter-utils';`
- `import { parseHandoffFile } from '../../../hooks/infrastructure/handoff';`

## Waves

Debate off (`debate: "no"`), direct synthesis. Tests for the criteria are written and committed at plan time under U0; implementation waves follow.

### U0 (plan-time, committed by A before any product code)

`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: `reviewGateHandoff` production fields (D2) and the `gate accepts` case assertion replacement (D3). Commit carries `Test-Change` citing brief criterion 1 (the JSON-stamp parse expectation encodes the bug; the new expectations name the facts contract).

U0 red runs recorded at plan time: `check criterion-1-2-gate-accept: 1` and `check criterion-4-subroutine-doc: 1` (logs under `implementation/`); `check criterion-3-batch-lane-repair: 0` confirms the pre-existing green proof path.

### Wave 1 (2 units, disjoint paths, no shared test resource)

- U1 owns `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` and `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (D1, D5; also the file-header comment "stamps the gate handoff log" → writes the log-facts contract log).
- U3 owns `.claude/workflow/scripts/run-satellite-live-replay.ts` and `.claude/workflow/scripts/run-satellite-update-replay.ts` (D6 preserve guard).

Shared test resource: U1's proof fixture is self-contained per case; U3 has no fixture case (replay drivers have no unit coverage; verified by typecheck). No unit needs another's output.

## Criterion proofs

| # | Observation | Boundary | Before → After | Command | Size | Rerun trigger |
|---|-------------|----------|----------------|---------|------|----------------|
| 1 | `parseLogFacts` over the real written gate log with `contextFromHandoff(gateHandoff, 'test-audit-satellite-network')` returns `DONE` + `coverage complete` | real `verifyRenderedReview` over the staged fixture network, then the real parser | throws `UnresolvedLogFacts` (`skill` is "" but dispatched is `test-audit-satellite-network`) → returns DONE/complete. Red shown: `check criterion-1-2-gate-accept: 1 …/check-criterion-1-2-gate-accept-1792570764331-2274821.log` (`log-facts-unresolved: skill is "" but the dispatched skill is "test-audit-satellite-network"`) | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'gate accepts'` | minutes | any edit to `verify-rendered-review.ts` write, `log-facts.ts`, or the fixture case |
| 2 | body JSON parses to `gate_handoff_id`/`repairs`; no `HALT:`/`status: failed` | same log file, `removeFrontmatter` body | same case, same command (before: unreachable — parse throws first, same red log) | same command | minutes | same as 1 |
| 3 | `batch-lane.ts repair` exit 0 and stages one repair handoff | real `batch-lane.ts repair` spawn against the produced log | case exists and was green before on the JSON stamp (`check criterion-3-batch-lane-repair: 0 …/check-criterion-3-batch-lane-repair-1792570773336-2275190.log`); after-change it parses the facts log green | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'seeded P2 fail'` | minutes | edits to `batch-lane.ts`, the write, or the case |
| 4 | subroutine text names the facts log and the no-second-log rule | file text | grep misses → grep hits. Red shown: `check criterion-4-subroutine-doc: 1 …/check-criterion-4-subroutine-doc-1792570776052-2275456.log` | `sh -c 'grep -q "log-facts contract log" .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md && grep -q "no second log" .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md'` | seconds | edits to `rendered-review-verify.md` |

No model, browser, network, or env values are used; `akrogon status gate-log-facts` shows `env_names: []` and no `Missing:` lines.

## Docs

- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — `gate_handoff_path` description + step 6 (U1).
- `verify-rendered-review.ts` header comment — names the facts log (U1).
- No other agent or human doc affected: `satellite-network-v2.md`, `runbook.md`, the log-facts contract text and hooks docs describe the consumer side, which is unchanged.
