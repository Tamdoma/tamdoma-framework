# Review B: provider-dossier (check.review)

- Base: `e75bc9a61`
- Reviewed head: `921e2dc3c` (tree clean)
- Scope: full initial diff (debate: no, so no positions/rebuttals expected).

## Verification evidence

- Read: plan.md + implementation notes, design.md, implementation/report.md, all new skill files, full diff of the 11 tracked files.
- `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`: 18 pass, 0 fail.
- `bun run test:satellite-network-blueprint`: no FAIL; `nineteen-phase-walk: walked=19 site-1=domain_ready`.
- AREA.md path check (one command, all named paths from repo root): every path exists, including `.claude/skills/arch-discover-providers/`.
- `git diff base..head --name-only | grep ^issues/`: zero matches; no issue artifacts on the branch.
- Concrete CLI probe for F3 below (malformed operator_ranking file).
- Did not rerun the full suite: report evidence is complete and the tree is unchanged since it.

## Findings

### F1 (Fix): stale phase number in runbook Partial Deploy Recovery

- `runbook.md:107` says "When phase 17 (`per-site-deploy`)..." but the renumbered Phase Reference table lists `per-site-deploy` as phase 18. Wrong claim in the operator doc, made stale by this leaf's insert.
- Repro: read the Phase Reference table (#18 `per-site-deploy`), then §Partial Deploy Recovery ("phase 17").
- Repair: change 17 to 18. Sweep found no other stale numeric references (blueprint "Phase 1" still correct, no other `phase N` prose).

### F2 (Fix): C3 real-invocation evidence missing

- Brief done-criterion 3 requires the report to record one real `arch-discover-providers` invocation on a fixture config with the harness search tool, keeping the observations file as evidence. The report honestly records this as not done: this seat has no WebSearch tool and every reachable engine was bot-walled (attempt log in report.md). No `test/evidence/` file exists.
- The deterministic C3 half is fully green; what was never executed anywhere is the skill's agent search procedure (query template, pool gathering, citation discipline). Material to verification, so it blocks.
- Repair: a WebSearch-capable seat invokes the skill once on `test/fixtures/config-two-review-cities.json`, keeps the observations file under `.claude/skills/arch-discover-providers/test/evidence/`, confirms each record cites its result URL, and appends the record to `implementation/report.md`. If the repair seat also lacks WebSearch, it must say so and leave the waiver to the operator rather than fabricating URLs.

### F3 (Fix): malformed operator_ranking file crashes with TypeError instead of a halt

- `build-providers.ts rankWithOverride` calls `operatorRanking.evidence.filter` with no shape check. An operator-authored file missing the `evidence` array (the designed post-halt recovery flow) crashes:
- Repro: `--operator-ranking` pointing at `{"criterion":"x"}` → `TypeError: undefined is not an object (evaluating 'operatorRanking.evidence.filter')` with stack trace, exit 1, no `HALT:` line.
- Repair: validate that `operatorRanking.evidence` is an array of objects (and `direction` is `desc`/`asc`) before ranking; raise `PROVIDERS_SCHEMA_INVALID` otherwise. Add one test case with a malformed ranking fixture asserting the `HALT: PROVIDERS_SCHEMA_INVALID:` line.

## Nits

None.

## Non-findings (checked, clean)

- Ranking, tiebreak, null-handling, strict-first, and all three halts trace correctly against D3/D5; all seven C2 violations are covered by schema plus `validateProviders` plus tests.
- Tests import the real unit with plan-mandated injected writers; no mocks of the unit under test; assertions target codes, counts, and literal values, not prose.
- SKILL.md frontmatter, routes, `!` line, catalog, and dispatch match D1/D2; `skills:scan` compliant.
- Blueprint phase entry, `PCC-SAT-028` row, map entry, handoff fixture, enumeration updates match D6/D7; wrapper helper and test match D8.
- Design exclusions hold: no planner/writer change, no Places client, no approval phase, no new dependency.

## Verdict

`fix` (F1, F2, F3).
