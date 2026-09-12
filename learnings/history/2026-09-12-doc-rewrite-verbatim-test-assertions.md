# 2026-09-12 orchestrator-docs-skill-lane: doc-rewrite criteria vs verbatim test assertions

## Case

Plan criteria for a docs-only rewrite required (1) removing Agent-lane wording from `.claude/workflow/` docs, (6) `bun run hooks:selftest` exit 0, and (7) no edits outside the 13 named docs. Two selftest files asserted the removed doc text verbatim: `test-subagentstart-libraries.ts` checked `invoke-contract.md`/`parallel.md` for the `.libraries.md` sidecar instruction and `skill-shape-contract.md` for the sidecar read rule; `test-agent-lane-scope-tripwires.ts` fails on stale allowlist entries (`missingAllowlistEntries`), so the deleted `invoke-contract.md` `Rename history:` line had to leave the allowlist.

## Evidence

Criteria 1+6 were unsatisfiable without editing the tests; criterion 7 was therefore violated by necessity. The worker made minimal edits asserting the new Skill-lane contract and documented the scope note in `implementation/leaf-log.md`. Review A recorded it as N1 (Nit): reverting would break selftest, and the real defect was the plan not naming the test files.

## Learning

When a leaf rewrites or deletes doc text, grep `.claude/hooks/tests/` for verbatim assertions and allowlist entries on that text before fixing the criteria. A "no edits outside N files" criterion plus a blocking selftest is a contradiction whenever a test pins the old wording; the plan must either name the test files in the change list or drop the exclusivity criterion.
