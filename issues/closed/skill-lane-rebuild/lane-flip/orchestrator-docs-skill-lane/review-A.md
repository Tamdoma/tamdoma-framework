# Review A: orchestrator-docs-skill-lane

- Base: `5627bf042482a42b976dfb16f2b64bd348b8754f`
- Reviewed head: `70b482939` (`docs(orchestrator): rewrite workflow docs for the Skill lane`)
- Phase: `check.review` (initial review, slot A; `debate: no`, no positions/rebuttal expected)

## Verification evidence

| Check | Result |
|---|---|
| `grep -rn 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/` | no output, exit 1 (criterion 1 pass) |
| `grep -rn 'SPAWN OVERRIDE\|SPAWN GRANT\|PROCEED\|disable-model-invocation\|spawn-gate\|library-injection' invoke-contract.md orchestrator.md` | no output, exit 1 |
| `invoke-contract.md` Step 6 | states Skill tool + handoff-path argument; `lane: script` = two Bash calls (criterion 2 pass) |
| `parallel.md` | prep/execution/finalize phases, contiguous `units_per_agent_per_round` batches, `parallel_max` concurrency-only, one dispatch message per round, one status line per completed batch, re-dispatch pending only (criterion 3 pass) |
| `implementation/leaf-log.md` | agent-only-docs list verbatim ("none"), baseline 9 / post-change 9 coverage counts, L1–L6 recorded (criterion 4 pass) |
| `bun run docs:check-merge-recipe-coverage` | 9 `"passed": false` ≤ 9 baseline (criterion 5 pass) |
| `bun run hooks:selftest` | exit 0 |
| `bun run hooks:parity` (AKROGON_BASE set) | exit 0, 35 passed 0 failed |
| `bun run contracts:verify` | exit 0 (pre-existing warnings on test-audit-backlink-portfolio) (criterion 6 pass) |
| `git diff --name-only` vs base | 13 named docs + 2 selftest files; no deletions (criterion 7: see N1) |
| AREA.md files in diff | none — path-existence check moot |

Doc substance spot-checked against D1–D6: `orchestrator.md` Runtime Model/flow/trigger map rewritten to the Skill lane; `skill-shape-contract.md` keeps all citation anchors and headings, route discriminator, `lane` field, Step 0 = `!`-line injection, `Route:` log line stated as contract; `handoff-schema.md` injector bullet, no `subroutines`/`libraries` field rows; `halt.md`/`delegation.md`/`mini-blueprint-plan.md`/`patterns.md`/`batching.md`/`interaction-checkpoints.md`/`compact-boundary-resume.md`/`resume-round-trip-example.md` all reworded to Skill-lane invocation. Residual Agent-lane prose found only in `input-resolution.md` and `craftsmanship.md` — outside the owned surface, recorded as L5.

## Findings

- N1 — Criterion 7 deviation: the diff also edits `.claude/hooks/tests/test-subagentstart-libraries.ts` and `test-agent-lane-scope-tripwires.ts`, outside the 13 named docs. This was forced, not gratuitous: criterion 1 requires removing the `.libraries.md` instruction text that `test-subagentstart-libraries.ts` asserted verbatim inside `invoke-contract.md`/`parallel.md`/`skill-shape-contract.md`, and the tripwire test fails on stale allowlist entries (`missingAllowlistEntries`), so the removed `invoke-contract.md` `Rename history:` entry had to drop. Criteria 1+6 were unsatisfiable without touching tests; the edits are minimal, assert the new Skill-lane contract, and are documented in the leaf log. The defect is in the plan's criteria, not the implementation; reverting would break criterion 6. Nit, not Fix — a repair cannot produce a better state without a brief amendment.
- N2 — `parallel.md` line 290 documents the `Route:`/`Turns:` log lines and `skill-shape-contract.md` states the `Route:` contract while naming run-trace-and-advance as validator owner — consistent with L4 (documented ahead of implementation). Recorded for completeness; no action.

## Verdict

`nits` — all seven acceptance criteria pass on substance; the only deviation (N1) is a documented, forced consequence of contradictory plan criteria.

## Merge rebase conflict (appended by merge slot A)

- Rebase target: `origin/main` = `99d8c405b` (`add issues`); relevant upstream commit `4910a88ad` (`feat(run-trace-and-advance): Route-line log contract, DONE-log phase advance, batch-completion line, analytics successor`).
- Conflicting file: `.claude/workflow/orchestrator/parallel.md` (only conflict; all other files auto-merged).
- Rebase state preserved mid-conflict for B: `git rebase --continue` pending after resolution; second commit `137adcf9d` (record lesson) still to apply.
- Conflict shape: upstream added a `#### Completion Status` subsection to the old "Bounded Parallelization (Batched Execution)" section — one status line per completed batch: `Batch <label> complete — log: <path>`, emitted by the UserPromptSubmit hook from each `<task-notification>`. Our rewrite deleted that whole old section. Resolution: keep our rewritten doc (drop the HEAD block between `<<<<<<< HEAD` and `=======`), and carry the new status-line detail into the rewritten text — the dispatch step at rewritten line ~105 already says "one status line per completed batch"; add the `Batch <label> complete — log: <path>` format and its UserPromptSubmit/`<task-notification>` emission source.
- After resolution: rerun `bun run hooks:selftest`, `bun run hooks:parity` (with refreshed AKROGON_BASE), `bun run contracts:verify`, and `bun run docs:check-merge-recipe-coverage` (≤9), then push `HEAD:main` fast-forward.
- Note: `akrogon phase` requires a clean worktree, so the rebase was aborted after recording the above. B re-runs `git fetch origin && git rebase origin/main`, resolves `parallel.md` per the resolution note, then `git rebase --continue` (applies `137adcf9d` lesson commit), runs checks, and records the repair head.

## Re-check after check.fix (slot A)

- Prior reviewed head: `70b482939`; repair head: `b2633a15a` rebased onto `origin/main` `99d8c405b`; lesson commit `890a8d03e` on top.
- Repair diff (`70b482939..b2633a15a` on owned files): one line — `parallel.md` step 5 now carries `Batch <label> complete — log: <path>` and the UserPromptSubmit/`<task-notification>` emission source, matching the recorded resolution. No defect introduced.
- Auto-merge result verified: upstream's new `### Execution Log Route Line` section in `skill-shape-contract.md` now backs our line-30 `Route:` contract claim; merged file is coherent.
- Checks rerun on rebased head (AKROGON_BASE=99d8c405b): `hooks:selftest` exit 0; `hooks:parity` 35 passed 0 failed; `contracts:verify` exit 0; `docs:check-merge-recipe-coverage` = 9 ≤ 9; C1/C2 greps clean.
- Diff vs new base: 13 docs + 2 selftest files + 2 learnings files; no deletions.
- Earlier findings confirmed: N1 stands unchanged (forced test edits); N2 resolved in substance by the upstream validator section.
- Verdict: `nits`.
