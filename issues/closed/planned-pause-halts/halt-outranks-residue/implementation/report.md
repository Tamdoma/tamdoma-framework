# Implementation report: halt-outranks-residue

Mode: serial-solo (plan has one unit, one wave), A implemented with no workers. No grants, no paid or live runs, no credentials.

Base: `9a0712d9a` (AKROGON_BASE, equal to `origin/main` at refresh; refresh moved nothing). Head: `e823b7065`.

Commits:
- `0347844ac` test(skill-completion): a HALT line outranks residue coverage (planning; `Test-Change:` trailer for the added block).
- `e823b7065` fix(skill-completion): a HALT line outranks residue coverage.

## Changed files

- `.claude/hooks/posttool/skill-completion.ts`
  - D1: `haltOutranksResidue = logFailure?.code === 'LOG_RESIDUE' && signal?.kind === 'halt'`. The log-failure arm of the result chain skips for it, so the existing HALT arm reports `blocked: HALT`.
  - D2: `failureEvidence` drops the residue evidence for it, so the dispatch record's `failure_evidence` is the halt line.
  - D3: residue triage filing, gate-skip reason and `recordUnattributedFailureProblem` untouched.
  - D4: the two ordering comments state that a HALT line outranks residue coverage.

## Proofs (all on `e823b7065` content; product diff identical before commit)

| Criterion | Test | Command | Result |
|---|---|---|---|
| 1, 2, 3, 4, 5, 6, settled excused case | block `halt outranks residue` + existing `PARTIAL with residue` / record-less cases in `completion-result-notice.test.ts` | `akrogon run-check --name c-notice -- bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts` | 35 pass, 0 fail. `check c-notice: 0 implementation/check-c-notice-1795104523053-222082.log` |
| typecheck | — | `akrogon run-check --name c-typecheck -- bun run hooks:typecheck` | `check c-typecheck: 0 implementation/check-c-typecheck-1795104530613-222183.log` |

Red-before evidence is in `plan.md` (base red for 1, 5, 6; violation reds V1, V2, V3 for 3, 2 and the excused case).

Neighboring completion tests, run as targeted checks for the touched code (all exit 0):
- `residue-gate-runner.test.ts` 21 pass: `implementation/check-n-residue-gate-runner-1795104534485-222692.log`
- `subagent-stop-completion.test.ts` 11 pass: `implementation/check-n-subagent-stop-completion-1795104537814-222894.log`
- `manual-phase-close.test.ts` 26 pass: `implementation/check-n-manual-phase-close-1795104539146-224122.log`
- `phase-aware-residue.test.ts` 13 pass: `implementation/check-n-phase-aware-residue-1795104539663-224376.log`

`akrogon verify` on `e823b7065`: green (`cheap` check). Wall time 23s.

## Docs

None affected (per plan). `orchestrator.md:93,95`, `halt.md` and `invoke-contract.md:120` do not state the residue/HALT order.

## Limitations

- Provision's pause wording and halt codes belong to leaf provision-pause-halt-codes; model adherence stays unproven here.
- A planned wait still reads `blocked: HALT <code>` and keeps its residue triage entries until a re-run supersedes them (design cost).
- Shared lines with leaf positional-fork-completion: whichever merges second rebases; both test blocks use distinct fixture skill names.
