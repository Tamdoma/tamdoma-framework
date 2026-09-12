# Review B: orchestrator-docs-skill-lane

Base: `5627bf042482a42b976dfb16f2b64bd348b8754f` (skill-dispatch-rule merge)
Reviewed head: `70b482939` — `docs(orchestrator): rewrite workflow docs for the Skill lane`

## Verification evidence

- `grep -rn 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/` → no output (criterion 1 pass)
- `invoke-contract.md` Step 6: Skill tool + handoff-path argument; `lane: script` = two Bash calls (criterion 2 pass)
- `parallel.md`: prep/execution/finalize triple, `units_per_agent_per_round` batch size, `parallel_max` concurrency-only, one dispatch message per round, one status line per completed batch, re-dispatch pending units only, repair lane (criterion 3 pass)
- `implementation/leaf-log.md`: sweep result "none" verbatim, baseline 9 / post-change 9, L1–L6 verbatim, test-repair scope note (criterion 4 pass)
- `bun run docs:check-merge-recipe-coverage` → 9 `"passed": false` = baseline (criterion 5 pass)
- `bun run hooks:selftest` → exit 0; `hooks:parity` → 35/35; `contracts:verify` → ok (criterion 6 pass)
- Live-contract spot checks: `validate-parallel-execution.ts` requires `active: true` + `group_id: pg-YYYY-MM-DD-NNN` + skill match (doc accurate); `validate-handoff-schema.ts` requires `deliverable_dir` unless `output-type: log` and for `work.items` (doc accurate); `dev-build-astro` declares `routes.targeted` and `test-content-quality` declares `routes.writing` (delegation.md/patterns.md claims accurate); all 17 frozen anchors intact in `skill-shape-contract.md`.

## Findings

### N1 (Nit): Two test files edited outside the named doc surface

Criterion 7 says "no edits outside the 13 named docs plus `implementation/leaf-log.md`"; the diff also touches `.claude/hooks/tests/test-subagentstart-libraries.ts` and `.claude/hooks/tests/test-agent-lane-scope-tripwires.ts`. The edits are the minimal correct resolution of a criteria conflict: criterion 1 deletes doc text those tests asserted verbatim, so criterion 6 (`hooks:selftest` exit 0) is unreachable without them. The leaf log records the repair explicitly. No defect; noting for the record.

### N2 (Nit): `test-content-quality/SKILL.md` still carries `handoff.subroutines` prose

Line 63 reads "Non-empty `handoff.subroutines` arrays execute exact targets in order". Expected under plan L1 — SKILL.md files keep the old sentence until the scanner-owning leaf updates `scan-skill-shape.ts` and the skills together. Recorded in the leaf log; no action here.

## Verdict

ready
