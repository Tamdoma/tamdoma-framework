# Worker U4 report — verify-network sidecar and caller handoff ids

Commit: `7b2587ef97715d75b6277abf18613677a0cbac05` — `feat(script-outcome): verify-network writes the outcome sidecar; every writer stamps its handoff id` (single commit on top of the creation commit, in worktree /home/ivan/.akrogon/worktrees/framework/script-outcome-sidecar-u4).

## Changed files and reasons

Scripts (all caller-side writeLogFacts call sites, plan.md D10/D11):

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — D10: the hand-written frontmatter assembly at the end of `main` is replaced by `writeLogFacts(logPath, facts, body, handoff.id)` with `outcome` from the verdict, complete coverage, empty units/inventory/local_plans, and on a halt verdict `facts.halt` set to the leading `VERIFY_<CODE>` parsed from `haltDetail` via `/^(VERIFY_[A-Z][A-Z0-9_]*)/`. The `# content-verify` markdown body is passed through verbatim as the free body.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — D13: one sentence in §4 Rerun: the script owns the run's outcome (result, coverage and halt) recorded beside the log; the agent's notes go in the log body.
- `.claude/skills/dev-cf-domain-purchase/scripts/check-domains.ts` — `CheckHandoff` gains `id?`; `parseHandoff` halts `INVALID_HANDOFF` on a missing/empty id (plan line 120) and returns it; both writeLogFacts calls stamp it.
- `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` and `domain-ready.ts` — handoff types gain required `id: string`; parseHandoff threads it to both writeLogFacts calls each.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts` — `BaseHandoff` gains `id: string` (plan line 137).
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — all 5 writeLogFacts sites pass `run.handoff.id`.
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — the synthesized per-site handoff gains `id: handoff.id + ":site:" + siteId` (plan line 143); both parent writeLogFacts calls pass `handoff.id`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `BaseHandoff` gains `id: string`; typecheck proved clean and test fixtures already carry ids, so this replaces the cast-accessor fallback.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `writeDone`/`writeFailure` gain the handoff id parameter; all 13 call sites pass `handoff.id`.
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts` — `SetupHandoff` gains `id: string`.
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — `writeSetupLog` threads the id to writeLogFacts at all call sites; `writePrepHandoff` stamps generated smoke/provision prep handoffs with `<parent id>:prep` following the run-network derivation pattern — without it a generated handoff later consumed by the deploy runner would stamp nothing.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `initializePrepLog` halts `INVALID_PREP_HANDOFF` naming `missing id` when the handoff has a log path but no id (plan line 148); both writeLogFacts calls pass it.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — both writeLogFacts calls pass `gateHandoff.id` (the type already carried it).

Tests (D15 migrations plus the plan line 152 fixture ids):

- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — import switched to `readLogFacts`; the two fact reads at the old :5731/:8311 now read the path; the halt case at the old :6474 reads `<log>.facts.yaml` asserting `result: FAILED` + `halt: VERIFY_DILUTOR_SITE_OVERLAP` and asserts the log body no longer starts with `---`, keeping every existing body assertion. One fixture addition inside the chain test: the batch-lane worker pin (SKILL.md + batch-slot-pool.json) is seeded exactly as the other repair runs in this file do, because the real lane resolves pool groups from those two files and the red test omitted them.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — 12 `parseLogFacts(content, context)` reads migrated to `readLogFacts(path, context)` using the path variable already in scope at each site.
- `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`, `domain-ready.test.ts` — fact reads migrated to `readLogFacts(outputPath, ...)`; fixture handoffs gain ids (`purchase-1`, `domain-ready-1`).
- `.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` — the shared fixture handoff gains `id: 'check-domains-fixture'`.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (8 handoffs), `test/_helpers/site-fixture.ts` (2), `test/_helpers/network-fixture.ts` (1) — fixture handoffs gain unique ids.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 9 fixture handoffs gain ids; the `logBody` helper drops the legacy frontmatter strip (the log is the free body verbatim; with the strip the body assertions read empty bytes).
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — 16 fixture handoffs gain ids; the same `setupLogBody` helper migration.
- `.claude/hooks/tests/csp-spine.test.ts` — the workers prep fixture handoff gains `id: 'csp-spine-prep'`.

## Tests run

- `check u4-sidecar-tests2: 0` — `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "script-outcome-sidecar"` — 3 pass, 0 fail. Log: implementation/check-u4-sidecar-tests2-1795652950118-893761.log.
- `check u4-verify-network-full: 0` — `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — 204 pass, 0 fail. Log: implementation/check-u4-verify-network-full-1795653946757-1662452.log.
- `check u4-typecheck: 0` — `bun run hooks:typecheck` — zero errors (baseline before edits had exactly the 6 expected TS2554 caller errors). Log: implementation/check-u4-typecheck-1795653936305-1661749.log. Re-verified after the contracts type additions: still 0.
- `check u4-setup-core3: 0` — `bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — 30 pass, 0 fail. Log: implementation/check-u4-setup-core3-1795654160899-1977386.log.
- `check u4-workers-affected-rerun: 0` — setup-core + csp-spine (50 pass) and workers deploy-core (467 pass, 0 fail) after the contracts type additions. Log: implementation/check-u4-workers-affected-rerun-1795654258202-2016556.log.
- `check u4-domain-purchase2: 0` — `bun run test:cf-domain-purchase` — 92 pass, 0 fail. Log: implementation/check-u4-domain-purchase2-1795653289939-939546.log.
- `check u4-pages-deploy: 0` — `bun run test:cf-pages-deploy` — 237 pass, 0 fail. Log: implementation/check-u4-pages-deploy-1795653353099-949726.log (re-run inside u4-final-caller-suites after the type additions: 237 pass, 0 fail).
- `check u4-run-fixtures: 0` — `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — 288 PASS, 0 FAIL. Log: implementation/check-u4-run-fixtures-1795653425455-957554.log.
- `check u4-audit-network-unit: 0` — `bun run test:audit-satellite-network:unit` — 341 pass, 0 fail. Log: implementation/check-u4-audit-network-unit-1795653546154-990305.log.
- `check u4-satellite-content: 0` — `bun run test:satellite-content` — 949 pass, 0 fail. Log: implementation/check-u4-satellite-content-1795653602347-1184790.log (re-run inside u4-final-caller-suites: 949 pass, 0 fail).
- `check u4-hooks-selftest3: 0` — `bun run hooks:selftest` (the brief's `hooks:tests` script does not exist; hooks:selftest is the hooks test suite) — 6165 pass, 8 skip, 0 fail. Log: implementation/check-u4-hooks-selftest3-1795654353625-2047124.log. The first run failed 3 tests: two csp-spine fixture handoffs lacking ids (fixed by the csp-spine id) and one root-state-guard SIGINT flake that passes in isolation and in both later full runs.
- `check u4-final-caller-suites` — combined final rerun of test:cf-pages-deploy + test:cf-domain-purchase + test:satellite-content, all 0 fail. Log: implementation/check-u4-final-caller-suites-1795654416606-2171612.log.
- Baseline red evidence: the three script-outcome-sidecar tests failed before edits (`check-u4-baseline-sidecar-1795651960493-789900.log`); baseline caller suites failed on `handoff_id is missing` exactly as predicted.

## Known limitations

- The brief names `run-network.test.ts`; no such file exists — run-network coverage is inside `network-deploy.test.ts` within `test:cf-pages-deploy` (237 pass, 0 fail).
- The brief names `bun run hooks:tests`; no such script exists — ran `bun run hooks:selftest` (6165 pass) which is the hooks test suite.
- Test files touched beyond the four criterion-4 names: fixture id additions in check-domains.test.ts, pages-deploy tests/helpers, workers deploy/setup tests, csp-spine.test.ts, plus the two logBody helper strips. Plan.md line 152 states fixtures gain ids across caller test suites, and the red-committed helpers assert raw bodies, so these migrations are what the green state requires; no expectation semantics changed anywhere.
- `test:audit-satellite-network:unit` and `run-fixtures.ts` were verified before the final contracts type additions; those additions touch only workers files outside those suites' import graph, and the typecheck plus the affected workers/hooks suites were re-verified after.

## Unverified criteria

- None. Criterion 1 (the chain test with sidecar rewrite tolerance) passes including its negative variant; criterion 5's test migrations pass; criterion 6 is the verify.md sentence; every caller suite named in the brief is green.
