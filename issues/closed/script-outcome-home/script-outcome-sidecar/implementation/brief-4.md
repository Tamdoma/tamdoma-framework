# Brief 4 — U4: script writers, caller handoff ids, verify.md

## 1. Goal

Implement plan decisions D10, D11, D13 and the D15 test migrations: verify-network moves onto `writeLogFacts` with `facts.halt`; every other `writeLogFacts` caller passes its handoff id; verify.md gains the ownership sentence. Make the red sidecar tests in `verify-network.test.ts` pass and keep every caller suite green.

## 2. Numbered acceptance criteria

1. `verify-network.ts` (~2920-2955): the hand-written frontmatter writeFileSync block is deleted; the write goes through `writeLogFacts(logPath, facts, body, handoff.id)` with `result: verdict === 'halt' ? 'FAILED' : 'DONE'`, `coverage: complete`, empty units/inventory/local_plans, and on a halt verdict `facts.halt` set to the leading `VERIFY_<CODE>` parsed from `haltDetail` via `/^(VERIFY_[A-Z][A-Z0-9_]*)/`. The body keeps the existing `# content-verify` markdown verbatim.
2. `verify-network.test.ts` sidecar tests pass: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "script-outcome-sidecar"` — chain test, halt-sidecar test, static no-hand-written-frontmatter test (3 tests, all red at base).
3. Every other writeLogFacts caller passes its handoff id as the 4th argument: `check-domains.ts`, `purchase-domains.ts`, `domain-ready.ts`, `deploy-core.ts` (pages), `run-network.ts` (parent + synthesized per-site handoffs gain `id: <parent id>:site:<siteId>`), `dev-cf-workers-deploy/deploy-core.ts`, `setup-core.ts`, `prepare-rendered-review.ts`, `verify-rendered-review.ts`. Type additions per plan D11: `BaseHandoff` in `dev-cf-pages-deploy/scripts/libraries/contracts.ts` gains `id: string`; `check-domains.ts` `CheckHandoff` gains `id` with `parseHandoff` requiring it non-empty (INVALID_HANDOFF halt otherwise); `prepare-rendered-review.ts` `initializePrepLog` validates the handoff `id` non-empty.
4. Test migrations (planned in plan.md D15, the only test edits allowed): `verify-network.test.ts` at ~5731, ~8311 migrate fact reads to `readLogFacts`; the halt case at ~6474 migrates to assert the sidecar shape (`result: FAILED` + `halt: VERIFY_DILUTOR_SITE_OVERLAP` in `<log>.facts.yaml`, no frontmatter in the log); `purchase-domains.test.ts:1026`, `domain-ready.test.ts:466,667`, and the 12 `run-fixtures.ts` call sites migrate `parseLogFacts` reads of script-written logs to `readLogFacts`. No expectation semantics change beyond reading through the sidecar-aware path. Fixture handoffs in these suites gain `id` fields where the new validation requires them.
5. `verify.md` (`.claude/skills/write-satellite-content/subroutines/phases/verify.md`) gains ONE sentence in the collect/rerun narrative: the script owns the run's outcome (result, coverage, halt) recorded beside the log; the agent's notes go in the log body. It must NOT name the sidecar file.
6. Caller suites green: `bun run test:cf-domain-purchase`, `bun run test:cf-pages-deploy`, `bun run test:cf-workers-deploy`, `bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`, `bun run test:audit-satellite-network:unit`, `bun run test:audit-satellite-network:fixtures`, and the full `verify-network.test.ts` file.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — log write (~2920-2955), halt capture (~2860-2866), `haltErr` (~270), `readHandoff` (~297-321)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the established halt-fact/writeLogFacts caller shape (~819-870) to copy
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `initializePrepLog` (~868+), caller (~450-470)
- Each caller file at the lines plan.md names: check-domains.ts, purchase-domains.ts (~630-660), domain-ready.ts (~285-315), dev-cf-pages-deploy deploy-core.ts (~400-420, 520-560, 610-620, 800-810), run-network.ts (~24-80, 270-290), libraries/contracts.ts (~85-95), dev-cf-workers-deploy/deploy-core.ts (~240-290), dev-cf-workers-setup setup-core.ts (~95-110)
- The sidecar tests at the END of `verify-network.test.ts` (`describe('script-outcome-sidecar'`) — they define the exact expected behavior including the batch-lane chain
- `.claude/hooks/infrastructure/log-facts.ts` — the U1 `writeLogFacts`/`readLogFacts` surface
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — sentence target
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Owned paths (exactly these, nothing more):
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (migrations only)
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (migrations only)
- `.claude/skills/dev-cf-domain-purchase/scripts/check-domains.ts`, `purchase-domains.ts`, `domain-ready.ts`
- `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`, `test/domain-ready.test.ts` (migrations only)
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, `run-network.ts`, `libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`

Chunks that must land first: U1 (log-facts core) and U3 (batch-lane repair lane) — both already on the lane at your creation commit. The chain test exercises U3's lane end-to-end, which is why U3 lands first.

Interfaces you consume: `writeLogFacts(logPath, facts, body, handoffId)` (4-arg, required), `readLogFacts`, `sidecarPathFor` if needed.

Note on test migrations: `readLogFacts` resolves paths through the repo-path machinery — look at how the migrated call sites use `parseLogFacts` today (content reads vs path reads) and migrate to `readLogFacts(<path>, null)` with null context, or a handoff-derived context only where the test already has the handoff. Where a fixture handoff needs an `id` field added, add it. Keep diffs minimal: migrate exactly the listed call sites, nothing else.

Worker worktree creation commit: c71d188407ba99a3fe963db1b25113f6349498c9
Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do NOT write new tests or change test expectations beyond the exact migrations listed in criterion 4 — everything else is a mismatch return. Exception: a revised brief from A.
- Do NOT touch log-facts.ts, batch-lane.ts, or the hook files — earlier units own them. Missing/wrong interfaces are a mismatch.
- Do NOT change the `# content-verify` body markdown sections verify-network writes — they move verbatim into the free body.
- Do NOT name the sidecar file in verify.md or any agent-facing doc — the contract never names it (locked).
- Do NOT run `git stash` — worktrees share one stash. To set work aside: commit as WIP and before returning `git reset --soft <creation commit>` and make the unit's single returned commit.
- No new behavior for callers beyond passing the id they already hold (or the deterministic synthesized id for run-network per-site handoffs).

Restated: only the owned paths; only the listed migrations in tests; verbatim body move; interface problems are mismatches.

## 6. Ordered steps

1. verify-network.ts: replace the hand-written block with the writeLogFacts call incl. halt parsing. Run the 3 sidecar tests red-to-green. (criteria 1, 2)
2. verify.md: add the ownership sentence. (criterion 5)
3. Caller migrations: contracts.ts `BaseHandoff.id`, check-domains `CheckHandoff`/parseHandoff, run-network synthesized ids, then every writeLogFacts call site gains its 4th argument. Typecheck as you go. (criterion 3)
4. Test migrations per criterion 4, then run each caller suite. (criteria 4, 6)
5. Full verify-network.test.ts file green. (criterion 6)

Advisory size: 16 files (most are one-line call-site changes), under 60 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line:

- `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "script-outcome-sidecar"` — red-to-green target
- `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — full file (minutes)
- `bun run test:cf-domain-purchase`
- `bun run test:cf-pages-deploy`
- `bun run test:cf-workers-deploy`
- `bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`
- `bun run test:audit-satellite-network:unit`
- `bun run test:audit-satellite-network:fixtures`
- `bun run hooks:typecheck` — no new errors in owned files

## 8. Done-when, evidence and report

Done when: the sidecar tests pass, all caller suites pass, work committed as ONE commit on the worker worktree branch. The commit message final trailer block carries one `Test-Change: <path> migration — fact reads of script-written logs move to readLogFacts and halt assertions to the sidecar shape per plan.md D15; no expectation semantics changed` line per changed test file (`verify-network.test.ts`, `run-fixtures.ts`, `purchase-domains.test.ts`, `domain-ready.test.ts` — only those actually touched). Valid trailer keys only: alphanumeric plus hyphen, no underscores.

Report with these four lines filled:

Changed files and reasons: verify-network.ts writes its outcome through writeLogFacts stamping handoff.id (D10); verify.md gains the ownership sentence (D13); every writeLogFacts caller across domain-purchase (3 scripts), pages-deploy (deploy-core, run-network, contracts), workers-deploy (deploy-core, contracts), workers-setup (setup-core, setup-contracts) and the rendered-review scripts (prepare, verify) passes its handoff id, with synthesized child handoffs deriving ids per plan.md; test migrations per D15 plus fixture handoff ids per plan line 152. Full detail in worker-u4-report.md.
Tests run: all green — sidecar selection 3/3, verify-network.test.ts 204/204, hooks:typecheck 0 errors, hooks:selftest 6165 pass 0 fail, setup-core 30/30, workers deploy-core 467/467, test:cf-domain-purchase 92/92, test:cf-pages-deploy 237/237, run-fixtures 288 PASS 0 FAIL, audit-satellite-network:unit 341/341, test:satellite-content 949/949. Check logs in this directory.
Known limitations: the brief's run-network.test.ts and hooks:tests names do not exist; run-network coverage sits inside test:cf-pages-deploy and hooks:selftest is the hooks test suite. Fixture id additions touch more test files than the four criterion-4 names, per plan line 152.
Unverified criteria: none
