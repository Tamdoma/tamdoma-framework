# Plan: halt-line-signal

Leaf scope: replace five local `HALT:` / `status: failed` text rules with one exported matcher in hooks infrastructure; no migration, no stored `failure_evidence` clearing (design 3a); `missing-halt` WARN heuristic, `run-internal-gate-function-proof.ts` `HALT_RE` and `check-context-acceptance.ts` `/^HALT:/m` stay untouched.

## Decisions

- D1 — Module home. The matcher lives in a new module `.claude/hooks/infrastructure/halt-signal.ts`, not in `log-facts.ts`: `log-facts.ts` declares "the log body is free prose" and owns frontmatter-fact parsing only, while the matcher reads body prose signals. `batch-lane.ts` and `satellite-trial-ledger.ts` already import infrastructure modules (`frontmatter-utils`, `hash-canonical`, `paths`), so every consumer gets a plain static import. This answers the design's open question.
- D2 — Matcher contract. `export function matchHaltSignal(text: string): { kind: 'halt' | 'failed'; line: string } | null` iterates `text.split('\n')` once and returns the first line that either starts with `HALT:` (case-sensitive, column 0 — the HALT Protocol token is a fixed-format literal) or, trimmed, matches `/^status:\s*failed$/i`. `.line` is the raw untrimmed line so evidence strings stay byte-identical. An indented `HALT:`, lowercase `halt:`, `HALT` without a colon, and `status: failed` inside a longer line all return no match; `status: FAILED` uppercase and `status:  failed` match. Trailing `\r` never reaches consumers (no writer emits CRLF); documented as unhandled input, matching current callers.
- D3 — `completeDispatchResult` (`.claude/hooks/posttool/skill-completion.ts`). `haltOrFailedMatch` becomes `const signal = matchHaltSignal(evidence)`; `gateSkipReason` and `failureEvidence` interpolate `signal.line`; the result ladder picks `HALT` when `signal.kind === 'halt'` else `STATUS_FAILED`. The `logPath === null` arm stays after the halt arm, so a no-log halt keeps code HALT (not NO_LOG). No `HALT:` or `status:` regex remains in the file.
- D4 — `analyzeToolOutput` (`.claude/hooks/posttool/posttool-core.ts`). `halt` is non-null only when `matchHaltSignal(output)` returns `kind === 'halt'` AND `signal.line` itself matches `/MISSING_INPUT:\s*\[([^\]]+)\]`; `missingInputs` splits that line's bracketed list. `HALT_MISSING_INPUT_PATTERN` is deleted. `halt:` lowercase returns `{ halt: null }`; `MISSING_INPUT: [x]` on a different line than the `HALT:` returns `{ halt: null }`; `HALT: MISSING_INPUT units` (no brackets) returns `{ halt: null }` so `recordSkillHalt` yields null field. Exported `{ halt }` shape unchanged.
- D5 — `repair` route (`.claude/skills/_shared/scripts/batch-lane.ts`). `if (matchHaltSignal(gateLog) !== null) fail('GATE_LOG_HALTED:' + logField);` replaces the two `/HALT:/i` / `/status:\s*failed/i` tests, still ordered before `parseLogFacts(gateLog, null)` so a halted log with unparseable facts is refused GATE_LOG_HALTED, never an uncaught `UnresolvedLogFacts`.
- D6 — `admittedOutcome` (`.claude/workflow/scripts/lib/satellite-trial-ledger.ts`). `logFailed = matchHaltSignal(log) !== null || /^(?:status:\s*partial|result:\s*(?:FAILED|PARTIAL))\s*$/im.test(log)`. The `status: partial` / `result: FAILED|PARTIAL` whole-line branch stays local; the `loader` stop gate stays guarded by `logFailed`.
- D7 — `run-fixtures.ts` gate-log assertion (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` ~line 5077) becomes `if (matchHaltSignal(gateLogContent) !== null) fail('matchHaltSignal(gateLogContent) !== null')` with an added import. Neutral conversion — the real `gate.log.json` never carries a signal, and no halt text exists in the fixture spine.
- D8 — `.claude/hooks/AREA.md` Key-files section gains one line naming `halt-signal.ts` (new infrastructure module index upkeep). No other agent or human doc is affected: the SKILL.md halt-protocol text describes what workers emit, and consumer behavior is already described as "HALT or failed".

## Interfaces

- `matchHaltSignal(text: string): { kind: 'halt' | 'failed'; line: string } | null` — `.claude/hooks/infrastructure/halt-signal.ts`.
- `analyzeToolOutput(output, skillName): { halt: { skill: string; missingInputs: string[]; reason: 'missing_input' } | null }` — shape unchanged.
- `CompletionResult` codes `HALT` / `STATUS_FAILED` — unchanged contract.
- Consumers unchanged by design: `recheck-completion.ts` (`'Log: ' + path + '\n' + evidence` feed — why any-line matching is required), `advance-phase.ts`, `residue-triage.ts`, `subagentstop-skill.ts`, `effort-evidence.ts`, `posttool-skill.ts`.

## File/criterion checklist

- W1-U1 (new matcher + unit/scan tests): `.claude/hooks/infrastructure/halt-signal.ts` (new), `.claude/hooks/tests/halt-signal.test.ts` (new). Tests land in the plan commit.
- W2-U2 (completion + analysis readers; needs U1): `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/posttool/posttool-core.ts`, tests already committed in `.claude/hooks/tests/gate-repair-verdict.test.ts` and `.claude/hooks/tests/hook-runtime-overhead.test.ts`.
- W2-U3 (batch-lane gate-log reader; needs U1): `.claude/skills/_shared/scripts/batch-lane.ts`, tests in `.claude/hooks/tests/gate-repairs-adapter.test.ts` (committed in the plan pass — disjoint from U2's test files so U2 and U3 can share the wave).
- W2-U4 (trial-ledger reader; needs U1): `.claude/workflow/scripts/lib/satellite-trial-ledger.ts`, tests in `.claude/hooks/tests/satellite-trial-ledger.test.ts`.
- W3-U5 (fixture assertion conversion + doc line; needs U1; wave cap pushes it past W2's three): `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, `.claude/hooks/AREA.md`.

No shared test resources across units (separate temp roots; no network or paid calls). Sanitizers per unit: `bun run hooks:typecheck` covers the new module, `skill-completion.ts`, `posttool-core.ts`, and the ledger; `bun run lint` (biome over `.claude`) covers `batch-lane.ts` and `run-fixtures.ts`, which no tsconfig checks. The `checks.cheap` gate in the repo config already runs these.

## Criterion → proof map

### Criterion 1 — prose replies pass and record nothing

Observation: in-process `completeDispatchResult` (the real completion entry `posttool`/`subagentstop`/`recheck` feed) returns `outcome 'passed'` over a real DONE/complete facts log when the reply is #545's text, a lowercase `halt:` line start, a mid-line `HALT:`, or `status: failed` inside a longer sentence. Product failure caught: unanchored/case-insensitive matching turns prose into `failure_evidence` and `advance-phase` refuses the gate (#545's verified loss). Before: each input is blocked on base; after: passed. Size: seconds. Rerun trigger: any edit to `halt-signal.ts`, `skill-completion.ts` veto ladder, or matcher import. Tests (gate-repair-verdict.test.ts, describe "criteria 1+2"): four new cases in the existing harness.

### Criterion 2 — real signals still block with same codes

Observation: same entry, same harness; blocked completions keep code `HALT` (bracketed `MISSING_INPUT` field `scope`; unbracketed `MISSING_INPUT` field `null`; `HALT:` on line 2 after `Log: <path>` as `recheck-completion.ts:598` builds it; `HALT:` ahead of a whole `status: failed` line; `HALT:` with no log path resolving) and code `STATUS_FAILED` for a lone whole `status: failed` line. Plus `analyzeToolOutput` directly: `[a, b]` names from a `HALT:` line, `halt: null` for lowercase `halt:` and for a `MISSING_INPUT:` list on a different line. Product failure caught: the narrower matcher drops a real stop or swaps its code. Before/after: all green on base (these prove no regression, the proof a fix never widens what passes *and* never drops a real failure signal). Size: seconds. Rerun trigger: any matcher or ladder edit.

### Criterion 3 — batch-lane and trial-ledger readers

Observation a: `bun .claude/skills/_shared/scripts/batch-lane.ts repair ...` in a scratch repo exits 1 with `GATE_LOG_HALTED:<log>` for a gate log whose body is `HALT: GATE_DOWN` and which carries no parseable facts (no frontmatter — the regex must fire before `parseLogFacts` throws uncaught), and exits 0 emitting repair handoffs for a DONE/complete log whose body says "no halt:" in prose. Product failure caught: the prose word "halt" refuses a passing gate's repairs (#545 downstream), or the moved rule runs after `parseLogFacts` and an unstructured halt crashes the route. Before: halted case green today, prose case red on base; after: both hold. Size: seconds (spawns two bun runs). Tests in gate-repairs-adapter.test.ts.

Observation b: `collectAttempts` against scratch capture dirs reports `outcome 'failed'` for admitted attempts whose logs hold a `HALT:` line, a whole `status: partial`, `result: FAILED`, `result: PARTIAL`, or whole `status: failed` line, and `ok` when the log's only halt text is "no halt:" prose or a mid-line `HALT:`. Product failure caught: a passing trial attempt records failed (or the kept `status: partial`/`result:` branch dies). Before: signal cases green, prose cases red on base. Size: seconds. Tests in satellite-trial-ledger.test.ts.

### Criterion 4 — no surviving copies

Observation: a source scan of the five named files finds no regex literal containing `HALT` or `status:\s*failed`; the ledger keeps exactly its `status: partial` and `result: FAILED|PARTIAL` branches; `run-internal-gate-function-proof.ts` `HALT_RE` and `check-context-acceptance.ts` `/^HALT:/m` are still present. Product failure caught: a second copy drifts from the matcher. Before: red on base (the four live copies exist); after: green. Plus `bun run test:audit-satellite-network -- --only 'accepts failing reviews'` proves the converted `run-fixtures.ts` assertion runs and passes against a real `gate.log.json` (neutral on base, green after). Size: seconds / minutes. Tests in halt-signal.test.ts.

## Condition checks (decision vs done-criterion conditions)

| Condition | Decision | Case | Red evidence |
| --- | --- | --- | --- |
| Halt only at line start | D2 `^HALT:` | `halt:` lowercase at line start, mid-line `HALT:`, indented `HALT:` → passed/null | Base unanchored match (runs red) |
| Earliest matching line across the whole text | D2 split+first | `HALT:` on line 2 after `Log:` → HALT | Temp edit T1: match only `evidence.split('\n')[0]` → NO_LOG-arm… see T1 below |
| HALT ahead of status stays HALT | D2 order / D3 kind | reply `HALT: STOP\nstatus: failed` → code HALT | Temp edit T2: flip kind order in ladder → STATUS_FAILED (red) |
| No-log halt keeps HALT not NO_LOG | D3 arm order | reply `HALT: STOP`, no log path → code HALT | Temp edit T3: `logPath === null` arm moved before the halt arm → NO_LOG (red) |
| Missing-input names from the matched line only | D4 | `HALT: STOP\nMISSING_INPUT: [a]` → `halt: null` | Base unanchored pattern (runs red) |
| Halt rule runs before fact parsing | D5 order | `HALT:` + no frontmatter → GATE_LOG_HALTED exit 1 | Temp edit T4: delete the `if` block → uncaught `UnresolvedLogFacts`, exit ≠1/no GATE_LOG_HALTED (red) |
| `status: failed` is whole-line | D2 trim+anchor | `status: failed was transient` → passed | Base unanchored match (runs red) |
| Kept ledger branches | D6 | `status: partial`, `result: FAILED`, `result: PARTIAL`, `status: failed` lines → failed | Green pins (kept branch could be dropped: temp edit T5 removing the kept regex makes `status: partial` ok — red) |

## Planned red runs (executed on base, all red as designed)

- `check halt-signal: 1` — whole file red: `Cannot find module '../infrastructure/halt-signal'` (new module missing; the criterion-4 scans live inside it and are red with it).
- `check completion-boundary: 1` — 4 fails, all criterion-1 prose cases: #545 text blocked `HALT` (detail "halt: the repairs envelope is empty…"), `halt:`-lowercase blocked `HALT`, mid-line `HALT:` blocked `HALT`, `status: failed` inside a sentence blocked `STATUS_FAILED`. All criterion-2 blocking pins passed on base (HALT field `scope`, line-2 HALT, handback HALT-ahead-of-status, whole-line `status: failed`, no-log HALT, unbracketed MISSING_INPUT null field).
- `check tool-output: 1` — `lowercase halt: is no signal` failed: base pattern returns `{halt: {missingInputs: ['a']}}`.
- `check repair-gate-log: 1` — prose gate log refused `GATE_LOG_HALTED:/.temp/…/prose-complete.md` (base `/HALT:/i` reads "no halt:"); `status: failed` gate-log case passed on base.
- `check trial-ledger: 1` — `no-halt-prose` recorded `failed` instead of `ok` (mid-line HALT prose cases unreachable once first expectation failed — same base cause).
- `check t1-first-line: 1` — first-line-only matching made the line-2 `HALT:` complete `passed`: proves the case catches the any-line condition.
- `check t2-latest-match: 1` — latest-match-wins yielded `STATUS_FAILED` on `HALT: PROVIDER_OUTAGE\nstatus: failed`: proves the handback case catches earliest-line ordering.
- `check t3-nolog-arm: 1` — NO_LOG arm ahead of the halt arms yielded `NO_LOG` on `HALT: PROVIDER_OUTAGE` with no log: proves the case catches the arm order.
- `check t4-halt-order: 1` — without the text rule the halted no-facts log crashed `log-facts-unresolved` instead of `GATE_LOG_HALTED`: proves the case catches the pre-parse ordering.
- `check t5-kept-branch: 1` — without the ledger's whole-line branch `status: partial` recorded `ok`: proves the case catches a dropped kept signal.

All temporary edits reverted; the worktree carries test files only.

## Temporary-edit demonstrations (applied, demonstrated, discarded)

- T1 `.claude/hooks/posttool/skill-completion.ts`: `evidence.split('\n')[0]` fed to the match → line-2 `HALT:` case goes red → reverted.
- T2 same file: `STATUS_FAILED` arm placed before `HALT` → handback case goes red → reverted.
- T3 same file: `logPath === null` arm placed before halt arms → no-log halt case goes red (NO_LOG) → reverted.
- T4 `.claude/skills/_shared/scripts/batch-lane.ts`: gate-log `if` block removed → no-facts halt case goes red → reverted.
- T5 `.claude/workflow/scripts/lib/satellite-trial-ledger.ts`: kept whole-line regex removed → `status: partial` case goes red → reverted.

## Test commit

One commit on `halt-line-signal` before any product code: the new `halt-signal.test.ts` plus the new cases in `gate-repair-verdict.test.ts`, `gate-repairs-adapter.test.ts`, `satellite-trial-ledger.test.ts`, `hook-runtime-overhead.test.ts`, and this `plan.md`. No `Test-Change` trailer needed (new tests only, no existing case rewritten).

## Verification commands

- `akrogon run-check --name halt-signal -- bun test --isolate ./.claude/hooks/tests/halt-signal.test.ts`
- `akrogon run-check --name completion-boundary -- bun test --isolate ./.claude/hooks/tests/gate-repair-verdict.test.ts`
- `akrogon run-check --name repair-gate-log -- bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts`
- `akrogon run-check --name trial-ledger -- bun test --isolate ./.claude/hooks/tests/satellite-trial-ledger.test.ts`
- `akrogon run-check --name tool-output -- bun test --isolate ./.claude/hooks/tests/hook-runtime-overhead.test.ts`
- `akrogon run-check --name gate-assertion -- bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'accepts failing reviews'` (re-run after the `run-fixtures.ts` conversion; base run already observed: `PASS rendered-review gate accepts failing reviews into one repair entry per site`, `check gate-assertion: 0`)

## Risks / notes for review

- R1: `analyzeToolOutput` keeps its "halt object only when bracketed MISSING_INPUT on the same line" semantics; a bare `HALT:` line still yields `halt: null` — unchanged, verified by the no-brackets case.
- R2: `gate.log.json` (the real assertion input) is written by `verifyRenderedReview` and carries no signal text; the converted assertion is neutral. A fixture spine grep found no "halt" prose, so the conversion cannot silently weaken a live guard.
- R3: Standing B dissent accepted by design — a column-0 `HALT:` inside quoted example text still matches. Out of scope here.
- R4: `batch-lane.ts` and `run-fixtures.ts` sit outside every tsconfig; their safety net is the runtime tests plus `bun run lint`.
