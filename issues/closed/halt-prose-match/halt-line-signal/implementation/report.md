# Implementation report: halt-line-signal

Base: `2b844bbd1fa65049cd532eee95f3c1e36601a85e` (`add issues`, origin/main at pass start and end — refresh found no movement).
Committed head: `d0697a9640` (`fix(halt-line-signal): gate-log assertion and AREA.md use the one matcher`).

## Changed files and reasons

| Commit | Files | Why |
| --- | --- | --- |
| `33b9ef8dce` (tests, pre-product) | `.claude/hooks/tests/halt-signal.test.ts` (new), `gate-repair-verdict.test.ts`, `gate-repairs-adapter.test.ts`, `hook-runtime-overhead.test.ts`, `satellite-trial-ledger.test.ts` | Plan-commit criterion proofs, committed before product code with `Test-Change:` trailers. |
| `844ed151a8` (U1) | `.claude/hooks/infrastructure/halt-signal.ts` | The one exported matcher (D1, D2): `HALT:` at column 0 → `kind 'halt'`, whole trimmed `status: failed` → `kind 'failed'`, earliest line wins, raw line returned. |
| `ae3fe588d6` (U2) | `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/posttool/posttool-core.ts` | Completion veto and `analyzeToolOutput` read the matcher (D3, D4); ladder picks code from `signal.kind`; missing-input names come from `signal.line` only; `HALT_MISSING_INPUT_PATTERN` deleted. |
| `c9afc2477c` (U3) | `.claude/skills/_shared/scripts/batch-lane.ts` | `repair` gate-log rule uses the matcher before `parseLogFacts` (D5). |
| `3be2c37a5f` (U4) | `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` | `admittedOutcome` halt/failed branches via matcher; `status: partial`/`result: FAILED|PARTIAL` branch kept (D6). |
| `70144aadee` (A test corrections) | `gate-repairs-adapter.test.ts`, `gate-repair-verdict.test.ts` | Planned-test fixes: prose gate-log fixture rewritten in the facts frontmatter format (old Coverage-line shape lacks the required `## Summary` region); `resetRepoRootCache()` added to both completion describe teardowns (leaked `cachedRepoRoot` bound the deleted temp root — diagnosed by the U2 worker). `Test-Change:` trailers on the commit. |
| `d0697a9640` (U5) | `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, `.claude/hooks/AREA.md` | Gate-log assertion uses the matcher (D7); AREA.md gains one Key-files line (D8). |

Waves per plan: W1 U1 → W2 {U2, U3, U4} (3 parallel workers, disjoint files and test files) → W3 U5. Each worker committed in a detached worktree; commits cherry-picked onto the lane; every worker worktree removed.

## Criterion proof results (all on the final head)

- `check halt-signal-final: 0` — 17/17: matcher contract + all five file scans + kept/out-of-scope pattern pins.
- `check completion-boundary-w2: 0` — 23/23: #545 prose passes with no `failure_evidence` recorded (live dispatch asserted `completion_outcome 'passed'`, `failure_evidence` undefined); lowercase `halt:`, mid-line `HALT:`, embedded `status: failed` pass; HALT `[scope]` field, line-2-after-`Log:` HALT, handback `HALT:`-then-`status: failed` → HALT, whole-line `status: failed` → STATUS_FAILED, no-log HALT → HALT not NO_LOG, unbracketed MISSING_INPUT → null field.
- `check tool-output-final: 0` — 7/7: `[a, b]` names from the HALT line; lowercase/other-line/unbracketed MISSING_INPUT → `halt: null`.
- `check repair-gate-log-w2: 0` — 30/30: no-facts HALT log and `status: failed` log → `GATE_LOG_HALTED`; DONE/complete log with "no halt:" prose → handoffs emitted.
- `check trial-ledger: 0` (worker run `check trial-ledger-u4: 0`) — 15/15: `HALT:`/`status: partial`/`result: FAILED`/`result: PARTIAL`/`status: failed` logs → `failed`; "no halt:" and mid-line `HALT:` prose → `ok`.
- `check gate-assertion-final: 0` — `PASS rendered-review gate accepts failing reviews into one repair entry per site` against the real `gate.log.json` through the converted assertion.
- `akrogon verify` → `verify leaf d0697a9640091e47aa9829abf8ca8deebc0e6a62: green`.

Red-on-base evidence and the five temp-edit demonstrations (first-line-only, latest-match, NO_LOG arm order, pre-parse ordering, dropped kept branch) are recorded in `plan.md`; all temp edits were reverted before the test commit.

## Mismatches during implementation

- W2-U2 returned a mismatch for a cross-describe `cachedRepoRoot` leak in the test file (not a product defect). Resolved by A's `Test-Change` correction above; the unit's product diff was unchanged.
- W2-U3 returned a mismatch for the same planned-test defect class: the prose gate-log fixture was unparseable under the log-facts contract. Same correction commit.

## Commands run (all through `akrogon run-check` unless noted)

`akrogon verify` (fresh-checkout checks, green above); the six criterion run-checks above; the four wave-run `check <label>-uN` lines cited in worker returns; `bun install --frozen-lockfile --backend=copyfile` in each worktree.

## Known limitations

- A column-0 `HALT:` inside a quoted example still matches (accepted by the locked design, B's standing dissent).
- Trailing `\r` on a `status:` line is unmatched; no writer emits CRLF (noted in plan.md).
- `batch-lane.ts` and `run-fixtures.ts` sit outside every tsconfig; covered by their runtime tests and `lint` inside `checks.cheap` (green inside `akrogon verify`).

Unverified criteria: none. No env values, grants or external calls were needed (`readiness.yaml` inputs/produces/grants empty; `akrogon status` `Missing:` empty).
