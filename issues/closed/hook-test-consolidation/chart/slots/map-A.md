# Map A: consolidate hook test suite (Tamdoma/tamdoma-framework#3)

## Seed numbers vs live folder (main 64b8d2284)
- 118 .ts files: confirmed.
- Not in any npm script: 11 test files confirmed (plus helper _concurrent-writer-helper.ts and scan-assertion-inventory.ts, which are not tests).
- Hand-rolled test(): 20 by grep (seed says 19). 
- Spawn per case: 25 by grep for spawnSync/Bun.spawn/execFileSync (seed 22).
- validateHandoffSchema importers: 14 confirmed.
- browser files: 11 (seed 9). satellite: 7 confirmed.
- Failing on main, run singly with preload: test-clause-splitting (splitIntentClauses undefined), test-checkpoint-gate 2/17 fail (state leak), test-git-messages 2/22, test-git-signal-queue 1/12. test-checkpoint-gate-integration not run (commits live tree); preload now writes git_automation: enabled: false so the seed's "fixed separately" claim is already on main.
- test-git-* are wired in `hooks:test-git`, not `hooks:selftest`. They are not orphans; they are a separately wired failing script.

## Overlap lock
- handoff-contract-slim worktree has 30 uncommitted test-file edits (13 of the 14 handoff-schema files among them). Hard prerequisite, confirmed.
- test-hooks-selftest-sandbox-wiring.ts asserts the hooks:selftest chain shape. Any script-list change must update it.

## Forks
F1 Module granularity. "One test file per source module" is ambiguous: hooks has ~24 validation/*.ts, ~40 infrastructure/*.ts, 17 enforcement/rules/*.ts. Options: (A) one test file per source file, named after it, e.g. tests/validation/validate-handoff-schema.test.ts; (B) one per area (handoff-schema, browser, satellite) as the seed lists. Recommend A: the seed's stated pain is "change one contract, touch 20 files"; per-file mapping makes the owner file findable by name. Cost: ~80 files, not fewer, but each with one owner.
F2 Runner. (A) Keep harness/test-harness.ts and the `&&` chain; (B) switch to `bun test` with --preload and the bun:test toolkit already named in akrogon config. Recommend A within this issue: the seed rules out behavior change and the chain shape is asserted by test-hooks-selftest-sandbox-wiring and verify-script-graph. B is a separate issue.
F3 Orphan disposition. Coverage pass result: test-lock-ownership and test-parallel-tracker are the only tests importing their modules; deleting them removes live coverage. test-checkpoint-gate is the only file exercising getCheckpointGate null paths. Recommend: delete test-clause-splitting (dead import), test-checkpoint-gate-integration (spawns real hook), test-gates-integration, test-handoff-schema-blueprint-variant (fold into handoff-schema owner file), test-paragraph-rhythm and satellite-token-* fold into owners; wire lock-ownership, parallel-tracker, checkpoint-gate after fixing state leak (reset hook state per case via harness).
F4 State leak fix mechanism. Failures in checkpoint-gate, git-messages, git-signal-queue are shared hook-state leaking between cases. (A) harness gains a beforeEach-style reset of hook state under the sandbox spec root; (B) each file resets manually. Recommend A, it is the harness's job and the seed says "harness fixes do not propagate".
F5 Scope of spawn-per-case. Seed lists 25 spawning files as a finding but not in Scope. Recommend out of scope here; record as observation.
F6 Split. One issue, leaves: (1) prune-and-wire (orphans, failing files, harness reset, script lists); (2) handoff-schema consolidation; (3) browser consolidation; (4) satellite consolidation; (5) docs rule. 2,3,4 independent of each other, all blocked by 1 (file lists) and by handoff-contract-slim. Docs rule folds into 1.

## Practitioner questions
- Does "shared harness only" forbid `bun test` describe/it inside files? (F2)
- Where does the rule doc live: .claude/hooks/AREA.md "Non-obvious patterns" or tests/context-loading-coverage.md? AREA.md is the indexed entry.
- Does hooks:test-git join hooks:selftest, or stay separate and get fixed?

## Pitfalls
- checksums.json pins 126 entries under tests/. Every delete, move or edit of a test file requires regenerating checksums.json, and LESSONS says regenerate after rebase, not before.
- tsconfig.hooks.json excludes .claude/**/tests/**, so test files are never typechecked; a subfolder layout does not change that, but broken imports (like test-clause-splitting) only surface at run time.
- hooks:selftest chain stops at first failure, so a consolidation leaf that reorders files changes which failure surfaces first.
- LESSONS.md on main contains unresolved conflict markers (2 lines), a grounding gap unrelated to this issue.
