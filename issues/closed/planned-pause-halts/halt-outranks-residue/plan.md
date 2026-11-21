# Plan: halt-outranks-residue

Base: `9a0712d9a` (AKROGON_BASE). Worktree: `/home/ivan/.akrogon/worktrees/framework/halt-outranks-residue`. Serial-solo: one unit, one wave.

## Read first

- `.claude/hooks/posttool/skill-completion.ts:264-270` (ordered outcome comment), `:307-346` (log facts, `logFailure`, residue triage via `recordLeftoverProblems`, `residueExcused`), `:347-352` (`signal`, gate-skip reason, not owned), `:374-391` (`failureEvidence`, `recordDispatchSkillFailure`, `recordUnattributedFailureProblem`), `:412-431` (result chain).
- `.claude/hooks/infrastructure/halt-signal.ts` (`matchHaltSignal`: `HALT:` at column 0, or `status: failed`).
- `.claude/hooks/infrastructure/hook-state-tracking.ts:1021` (`recordDispatchFailure` writes `failure_evidence`).
- `.claude/hooks/infrastructure/residue-triage.ts:183` (problem id = kind, location, obligation, log hash), `:288` (`recordAnswer`), `:589` (`residueDisposition`).
- `.claude/hooks/tests/completion-result-notice.test.ts` (block `halt outranks residue`).
- `.claude/workflow/orchestrator.md:93,95` and `.claude/workflow/orchestrator/halt.md:34` (consumers of the HALT code).
- Grounding: `docs/reference-index.md` → `.claude/hooks/AREA.md:17` (halt-signal). Lessons: no `learnings/LESSONS.md` line covers this ordering. Gap: `akrogon.yaml` names no `grounding.index`; the index above was taken from the sibling leaf positional-fork-completion's plan.

## Decisions

- **D1 Halt outranks residue.** Add one value after `signal` (`:348`): `const haltOutranksResidue = logFailure?.code === 'LOG_RESIDUE' && signal?.kind === 'halt';`. The result chain's log-failure arm (`:417`) skips when `logFailure.code === 'LOG_RESIDUE' && (residueExcused || haltOutranksResidue)`, so the existing HALT arm reports `blocked: HALT` with the halt line as detail, the log path, and `argsPath`/missing inputs when `recordSkillHalt` names them. Only `LOG_RESIDUE` is outranked and only by `kind: 'halt'`: `LOG_RESULT_FAILED`, `LOG_FACTS_UNRESOLVED` and a `status: failed` line keep today's order.
- **D2 Failure evidence names the halt line.** `failureEvidence` (`:374`) drops `logFailureEvidence` when `residueExcused || haltOutranksResidue`, so the existing `signal.line` branch supplies it and `recordDispatchSkillFailure` writes the halt line to `failure_evidence`.
- **D3 Triage unchanged.** `recordLeftoverProblems` and the excuse logic (`:318-337`), the gate-skip reason (`:348-352`) and `recordUnattributedFailureProblem` stay as they are. Traced: residue problems are filed with `dispatchKey` before `recordUnattributedFailureProblem` runs, and that function returns when any problem already carries the dispatch key (`:536`), so the new `failureEvidence` value files no extra dispatch-failure problem. Gates still skip with the residue evidence as reason, because `gateSkipReason` reads `logFailureEvidence` first.
- **D4 Code comment.** Update the comments at `:264-270` and `:307-310` to say a HALT line outranks residue coverage. No other text changes.
- **D5 Shared lines with leaf positional-fork-completion** (now at merge). It adds a positional pass arm below GATE_UNRUN and a `positional completion` test block in the same test file. This leaf's block uses its own fixture skill name `test-result-halt-positional` so the two blocks do not collide. D1 needs a log (`LOG_RESIDUE`), so it cannot change a log-less positional completion; criterion 4's case holds under either merge order. The second to merge rebases and keeps both blocks green.

Brief/design conflict: none. The design has no `Open for the plan:` questions. Settled design item (accepted residue plus HALT already reports HALT) kept with one fixture.

## Done-criteria, proofs and conditions

No model stage, no recording, no paid or live call, no credentials (`akrogon status` shows no `Missing:` lines). Size: seconds (~0.3s). Rerun trigger: any change to `skill-completion.ts`, `halt-signal.ts`, `residue-triage.ts` filing, or the test file.

P1 = `akrogon run-check --name c-notice -- bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts`
P2 = `akrogon run-check --name c-typecheck -- bun run hooks:typecheck`

Boundary for every criterion: `completeDispatch` with a seeded dispatch record, a real log file and `terminalEvidence`, observed through the queued notice line, the returned line, `failure_evidence` on the record and `readTriageProblems()`. Both channels (background, foreground) run per case.

| # | Observable result | Test (block `halt outranks residue`) | Proof | Red at plan |
|---|---|---|---|---|
| 1 | PARTIAL residue log + `HALT: <CODE>` → `blocked: HALT`, notice names `<CODE>` and log path, not LOG_RESIDUE | `a PARTIAL residue log with HALT reports HALT naming the code and log…` | P1 | yes, base: `implementation/check-plan-red-notice-1795104396338-200734.log` |
| 2 | Same completion files the same triage problems as a plain LOG_RESIDUE completion | `a residue log with HALT records the same triage problems…` (compares kind/obligation/acceptable per dispatch) | P1 | guard (green on base); violation red below |
| 3 | Residue, no HALT → LOG_RESIDUE; FAILED + HALT → LOG_RESULT_FAILED; unresolved facts + HALT → LOG_FACTS_UNRESOLVED; residue + `status: failed` → LOG_RESIDUE | existing `PARTIAL with residue` and record-less cases; new `a FAILED log with HALT…`, `an unresolved-facts log with HALT…`, `a residue log with a failed status and no HALT…` | P1 | guard; violation red below |
| 5 | Residue + `HALT: REVIEW_EVIDENCE_MISSING` → `blocked: HALT` naming it | `a residue log with HALT: REVIEW_EVIDENCE_MISSING still blocks HALT…` | P1 | yes, same base log |
| 6 | Dispatch `failure_evidence` is the halt line | `the dispatch failure evidence of a residue log with HALT names the halt line…` | P1 | yes, same base log |
| 4 | Positional completion (no handoff, no log) + HALT → `blocked: HALT` | `a positional completion with no handoff and no log reporting HALT blocks HALT…` | P1 | guard (green on base) |
| settled | Accepted-current residue + HALT → `blocked: HALT` | `an accepted residue with HALT reports HALT…` | P1 | guard; violation red below |

All: P2 green after the change (test file typechecks on base: `implementation/check-plan-typecheck-1795104445336-207857.log`).

Intended change sketch (D1+D2, three lines) applied temporarily and discarded: all 35 cases green, `implementation/check-plan-intended-green-1795104409920-201885.log`.

### Conditions checked

- **C-a (criterion 3: only residue is outranked, only by HALT).** D1 could over-reach. Violation V1: `haltOutranksResidue = logFailure !== null && signal !== null`. Red: `implementation/check-plan-red-v1-overreach-1795104420460-203765.log` (FAILED+HALT, unresolved+HALT, residue+status-failed fail on both channels; 6 fail).
- **C-b (criterion 2: triage filing unchanged).** D1/D2 run in the same `completeDispatch` call as the filing. Violation V2 (design-rejected B variant): skip `recordLeftoverProblems` when the output holds a HALT. Red: `implementation/check-plan-red-v2-triage-1795104426255-205047.log` (triage case fails both channels). An extra dispatch-failure problem would change the same per-dispatch shape; traced reason it cannot happen in D3.
- **C-c (settled: excused residue keeps reporting HALT).** Violation V3: log-failure arm ignores `residueExcused`. Red: `implementation/check-plan-red-v3-excused-1795104436779-207631.log` (accepted-residue case fails both channels).
- **C-d (criterion 4: positional HALT).** D1 requires `logFailure.code === 'LOG_RESIDUE'`, which needs a log on disk; a log-less positional completion has `logFailure === null`, so D1 cannot reach it. Traced reason, no violation edit.
- **C-e (criterion 6: evidence).** D2 decides the recorded value; criterion 6's case fails on base (residue evidence recorded) and passes only with D2.

Environment note: the first P1 run failed to load `js-yaml` (dependencies not installed in the worktree; `implementation/check-plan-red-notice-1795104392474-199621.log`). The configured `setup` (`bun install --frozen-lockfile --backend=copyfile`) fixed it; not a leaf cause.

## Checklist

Wave 1 (serial-solo, A implements):
- U1 owns `.claude/hooks/posttool/skill-completion.ts` (D1, D2, D4). Test file already committed. Prereq: none. Proof: P1, P2.

Docs: none affected. `orchestrator.md:93,95`, `halt.md` and `invoke-contract.md:120` describe HALT handling and notice shape without stating the residue/HALT order, and stay true.

## Open limitation

Provision's own pause text and halt codes belong to leaf provision-pause-halt-codes; model adherence to that wording stays unproven here (design). A planned wait still reads `blocked: HALT <code>` and keeps its residue triage entries until a re-run supersedes them (design cost).
