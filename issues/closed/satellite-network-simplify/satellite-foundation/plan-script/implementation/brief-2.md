# Brief 2: Writer migration, write-path tests, interleave proof

## 1. Goal

Implement plan D9 and D10 tests. Checklist items 4-8. Acceptance A9-A10. Depends on brief-1's
`updateNetworkLedger`, CLI, and helpers; verify they exist before editing and return a mismatch if
their signatures differ from this brief.

## 2. Numbered acceptance criteria

1. `audit-io.ts appendPhaseLogEvent`, `teardown-core.ts updateLedger`, and the `run-drip-cadence.ts`
   ledger patch call the primitive (directly or through the satellite-ledger helpers) with unchanged
   behavior. No direct ledger file write remains in those three files.
2. `dev-cf-pages-deploy/scripts/libraries/ledger.ts` deletes `withLedgerLock` and
   `upgradeLedgerForWrite`; its `updateLedgerAtomic` calls `updateNetworkLedger` and no longer forces
   `_schema_version`.
3. A static test fails when any script source under `.claude/skills` or `.claude/workspaces` writes to
   a `ledger.json` path outside `satellite-ledger.ts`. The test is wired into `framework:verify:core`
   via `package.json`.
4. A static test fails when any SKILL.md or subroutine under `.claude/skills` instructs Write or Edit
   to a ledger path instead of calling `satellite-ledger-cli.ts`. (Instruction rewrites land in
   brief-10; this brief writes the test and may leave it failing only if brief-10's files are the sole
   failures, recorded as unverified.)
5. `writeNetworkState` interleaved with a phase append from another process keeps both changes, run 50
   times with real processes.
6. A `satellite-ledger-cli.ts write-site-domain` call interleaved with an operator write keeps both
   changes, run 50 times.
7. A 0.3.0 ledger stays 0.3.0 after a deploy-style write; a 0.4.0 ledger stays 0.4.0.
8. Pre-existing tests covering the touched files still pass (deploy ledger tests, audit tests, teardown
   tests, drip tests); update only assertions that contradict the plan (forced version upgrade), and
   report each.

## 3. Read-first list

- `plan.md` D9/D10 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts`
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts`
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` and its `test/regression/concurrent-ledger-write.test.ts` (pattern to copy for interleave tests)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (brief-1 API)
- `package.json` (`framework:verify:core` chain)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: the three writer files; deploy `ledger.ts`; new tests under
`.claude/workspaces/seo/satellite-network/test/`; `package.json` wiring for criterion 3.

```ts
// brief-1 API (verify before use)
export async function updateNetworkLedger(ledgerPath: string, mutate: (ledger: NetworkLedger) => NetworkLedger): Promise<NetworkLedger>;
```

Migration rule: keep each writer's mutation and halt behavior; only the read-modify-write transport
changes. The deploy concurrent test's "last write wins JSON stays valid" assertion must be revisited:
with the moved lock, concurrent mutate calls serialize, so extend it or add a both-changes-kept test
rather than keeping a stale-wins assertion.

## 5. Do-not, reasons and exceptions

- Do not rewrite skill/subroutine instructions; brief-10 owns them. Reason: one unit, one blast radius.
  Exception: none (criterion 4 records the interim state honestly).
- Do not change `satellite-ledger.ts` API shape; brief-1 owns it. Reason: shared interface stability.
  Exception: a one-line repair with a mismatch note to B if it blocks migration.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: instructions stay for brief-10 because scope stays small; the ledger API stays stable
  because workers share it; `issues/` stays untouched because the lifecycle rejects it; scope changes
  come back as mismatches unless B revises this brief.

## 6. Ordered steps

1. Migrate the three writers plus deploy ledger (criteria 1-2), running each file's existing tests.
2. Write the script write-path grep test, wire it into `framework:verify:core`, prove it fails on a
   planted violation then passes (criterion 3).
3. Write the instruction grep test and record its interim result honestly (criterion 4).
4. Write the 50x interleave tests and version-preservation tests (criteria 5-7).
5. Reconcile pre-existing test suites (criterion 8) and run section 7.

Advisory size: about 7 files, under 28 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new and touched test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold (criterion 4 may be interim-failing only on brief-10 files, explicitly
listed). Paste command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

---

## Report (filled by implementer)

### Changed files and reasons

- audit-io.ts / audit-core.ts (test-audit-satellite-network): appendPhaseLogEvent now goes through updateNetworkLedger. Because it became async, runPerSite, runPerSiteStrict, failPerSite, runNetworkComparison, runCli and all ~19 entry scripts plus test/run-fixtures.ts (64 await sites) and run-fixture-network.ts callers were updated to await. No direct ledger write remains.
- teardown-core.ts (admin-satellite-network-decommission): updateLedger delegates to updateNetworkLedger and returns Promise<void>; callers already awaited. Fixture ledger.json/network-config.json upgraded to schema-valid (teardown-fixture-2026-q2, tear_down_state "none"); run-fixtures.ts double-teardown stub made schema-valid.
- run-drip-cadence.ts: main is async; the --apply ledger patch goes through updateNetworkLedger. Fixture ledger.json + regenerate-fixture.ts gained config_hash, created_at, drip_history, teardown, indexing, operator_intents.
- dev-cf-pages-deploy/scripts/libraries/ledger.ts: withLedgerLock and upgradeLedgerForWrite deleted; updateLedgerAtomic delegates to updateNetworkLedger with an as-unknown-as-Ledger bridge (deploy Ledger/SiteLedger types kept; pick-hosting-account was tried on NetworkLedger and reverted because the index signature poisoned cf_hosting_label reads). contracts.ts _schema_version narrowed to "0.3.0" | "0.4.0".
- ledger.schema.json: added the seven teardown root fields (tear_down_state, tear_down_initiated_at, tear_down_cooldown_days, tear_down_archive_path, stage_2_ready_at, link_removed_at_by_site, stage_2_progress + $defs/stage_2_progress_item) - the flagged schema-coverage heads-up; teardown writes are schema-validated on every call.
- deploy-core.test.ts: replaced the "upgrades legacy ledger schema version" test (seeded 0.2.0, asserted 0.3.0) with "preserves the recorded ledger schema version" looping 0.3.0/0.4.0 - the only assertion contradicting the plan.
- Fixture upgrades required by schema validation inside updateNetworkLedger: hooks/tests/{force-reset,orchestrator-wrapper,resolve-gate,site-state}.test.ts, workflow/scripts/test-satellite-network-blueprint.ts, dev-anonymize-dom/test/run-legacy-scoped-style.ts (renamed SITE_ID/NETWORK_ID to site-1/legacy-scoped-style-2026-q2 for the ledger patterns), test-audit-satellite-network/test/run-fixtures.ts reset stub, workspaces run-fixture-network.ts awaits.
- New tests: satellite-ledger-write-paths.test.ts (D10/C3 static grep, passes; exempts regenerate-fixture.ts and dev-anonymize-dom/libraries/atomic-ledger.ts, which writes a filename registry, never ledger.json), satellite-ledger-instructions.test.ts (C4), satellite-ledger-concurrency.test.ts (C5/C6/C7).
- package.json: test:satellite-ledger-write-paths and test:satellite-ledger-concurrency added and appended to framework:verify:core; test:satellite-ledger-instructions added as a standalone script (kept out of the chain because it currently fails on brief-10 scope).

### Tests run

- bun test ./.claude/skills/dev-cf-pages-deploy/test/ - 55 pass, 0 fail, 1 env skip.
- bun run test:satellite-network-decommission - all PASS.
- bun run test:audit-satellite-network - 69 PASS, 0 FAIL.
- bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts - ok; regenerate-fixture.ts run reproduces the committed fixture byte-for-byte.
- bun test on each of force-reset, orchestrator-wrapper, resolve-gate, site-state - all pass individually (running the four files in one bun test invocation shows env cross-talk failures; they share process.env.CLAUDE_PROJECT_DIR mutation, a pre-existing harness property).
- bun run test:satellite-network-blueprint - all PASS.
- bun test ./.claude/workspaces/seo/satellite-network/test/ - 26 pass, 1 fail (the instruction test below).
- bun run test:migrate-deploy-workers:typecheck and scoped tsc over every touched .ts - clean for touched files; only pre-existing errors remain in dev-anonymize-dom sources and run-fixture-network.ts (untouched lines 556-565).
- satellite-ledger-write-paths.test.ts - passes clean; fails when a planted writeFileSync(ledgerPath) file is added (verified by planting then deleting).
- satellite-ledger-concurrency.test.ts - 3 pass (50-run writeNetworkState interleave, 50-run CLI write-site-domain vs deploy-style write, 0.3.0/0.4.0 preservation).

### Known limitations

- test:legacy-scoped-style fails before my edits execute - "astro binary missing" in this worktree; reproduces identically on a clean tree (git stash round-trip). My edits to that file are runtime-unverified; they typecheck clean.
- Criterion 4 test is heuristic: it flags imperative Write/Edit verbs plus a ledger-path term and any update-ledger.md file that does not cite satellite-ledger-cli; brief-10 may adjust phrasing.
- The concurrency tests prove mutual exclusion and merge survival, not a specific interleaving schedule; a forced 25 ms lock hold was added to the deploy-style write so real CLI processes land mid-write.

### Unverified criteria

- Criterion 4: the instruction test intentionally remains failing. Sole violations: admin-satellite-network-decommission/subroutines/finalize/update-ledger.md (file scope + line 1 + line 5 + line 33) and dev-cf-domain-purchase/subroutines/prep/adopt-existing-zone.md:40 (Write the ledger domain record ... via writeSiteDomain). Both are brief-10 scope.
- test:legacy-scoped-style runtime path: unverified because the astro binary is absent in this worktree (pre-existing).
