# Implementation report: discard-audit-stamp

Serial-solo run (plan D4: one unit, one wave). Base `0d93e31059` (= origin/main, rebase no-op). Committed head `a151e5e00`.

## Changed files

- `.claude/skills/admin-satellite-discard/test/fixture.ts` — `createFixture` writes `network_audit_completed_at: new Date().toISOString()` in `09-network/network-deploy-readiness.json` (D1). All other `FIXTURE_NOW` uses untouched.
- `.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts` — deleted `refreshReadiness`, its two call sites, and the now-unused `writeJson` import (D2). `join` stays: `editBody` uses it.

Commit `a151e5e00` carries both `Test-Change:` citations (amended once to add the import removal; pre-amend head `56abe57b56` also verified green).

## Commands run

- `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` on base 0d93e31059 (pre-edit): exit 1, 46 pass / 4 fail on `SATELLITE_APPROVAL_STALE_AUDIT` — discard envelope invalidation, intent approval, failing re-review, purchase-caps refusal. Log: `implementation/check-discard-suite-red-1793646267614-3272205.log`. (First attempt `check-discard-suite-red-1793646254422-3271824.log` red on missing `node_modules`; resolved by `bun install`, per lesson 2026-10-05.)
- Same suite with `refreshReadiness` deleted and stamp still `FIXTURE_NOW` (condition proof): exit 1, 3 of 4 body-binding tests red on `SATELLITE_APPROVAL_STALE_AUDIT`, reject-only leg green. Log: `implementation/check-refresh-readiness-removed-red-1793646371066-3275169.log`.
- Same suite on committed head a151e5e00: exit 0, 50 pass / 0 fail. Log: `implementation/check-discard-suite-1793646524760-3290837.log` (identical tree earlier on 56abe57b56: `check-discard-suite-1793646467520-3279023.log`). Wall time: seconds.
- `bun -e` fixture-stamp probe: exit 0 — `audit: 2026-11-02T19:07:52.545Z | deployed_at: 2026-10-01T12:00:00.000Z | ledger.created_at: 2026-10-01T12:00:00.000Z`. Log: `implementation/check-fixture-stamp-probe-1793646472556-3280436.log`; capture pair `capture-fixture-stamp-probe-78bf099e-*.log`. (Run pre-amend on tree-identical content; the amended commit only dropped an import.)
- Writer grep `grep -rn 'network-deploy-readiness\|refreshReadiness' .claude/skills/admin-satellite-discard/test/`: only `fixture.ts:419`.
- `akrogon verify` on head a151e5e00: `verify leaf a151e5e005bb731ae7f14b6076ff0f65aa5c606e: green` (runs `cheap` = install + `akrogon guard own-modules` + `framework:verify:cheap`).

## Done-criteria

1. Discard fixture reaches approval/refusal paths without unrelated `SATELLITE_APPROVAL_STALE_AUDIT`: proven by the suite exit 0 on head — the four previously-red flows now reach their asserted branches (envelope invalidation, intent approval, re-review refusal, purchase-caps refusal) and the body-binding gate stays green after `refreshReadiness` removal.
2. Freshness from the shared fixture alone: proven by `fixture.ts:419` being the only writer in the discard test tree, `network_audit_completed_at` stamped at creation, and the probe confirming snapshot `deployed_at` and ledger `created_at`/`last_updated_at` still `FIXTURE_NOW`.

## Refresh

`git fetch origin`: already current; merge-base `0d93e31059` = `origin/main`, rebase no-op. `AKROGON_BASE: 0d93e31059`.

## check.fix pass (2026-11-02, merge-rejection repair)

B's merge attempt `758d8db3-c9c7-442b-888a-7c41f9ee94f1` ended red: `bun run framework:verify` exit 1 on head `a151e5e00` (base `0d93e31059`), retry run `5f80e02d-997b-4cea-9f68-69b890681e12` failing `capture waits for the current document load after a previous document loads during goto` in `deploy-core.test.ts` with `Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53" Received: undefined`. Recorded failing output: `implementation/check-verify-1793647212009-3498078.log` (B's retry run), detail logs `check-merge-b-failure-details-*` and `check-merge-b-retry-cause-*`. The `--known-red` comparison judged `fail`: that test passes on base (`check-verify-1793647489569-3682776.log`), so it cannot be accepted as base red.

Reproducing command (narrowest on the recorded runner, B's stated command): `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture waits for the current document load after a previous document loads during goto'`.

Rerun on the rejected head `a151e5e00` (branch unchanged, base `0d93e31059`, `git fetch` confirmed `origin/main` still `0d93e31059`, no rebase needed):

- Run 1: exit 0, `(pass)` 871ms — `check capture-load-repro: 0 implementation/check-capture-load-repro-1793647571296-3881978.log`
- Run 2: exit 0, `(pass)` — `check capture-load-repro-2: 0 implementation/check-capture-load-repro-2-1793647579068-3882448.log`
- Run 3: exit 0, `(pass)` — `check capture-load-repro-3: 0 implementation/check-capture-load-repro-3-1793647580298-3882619.log`

Green reproducing command on the rejected head: no repair needed. The failure matches an existing `akrogon flaky` entry dated 2026-10-29 (listed eight times before B's pass); B's `check-merge-b-retry-cause` log shows the missing `/loaded.txt` capture depends on an iframe delaying document load, a timing race unrelated to this leaf's two-file discard-fixture diff. No code changes, no proof-command correction, no commits in this pass.

Done-criterion proof unchanged (no touched inputs since the green suite run above). `akrogon verify` receipt for `a151e5e00` remains green from the implement pass; merge reruns `merge_checks` on the rebased top itself.

## Limitations

The capture-load failure is flaky (intermittent in the full `framework:verify` run); three green isolated reproduces support the flake judgment but a later merge attempt could still hit it again, at which point it would be a pre-existing suite flake to route through the same known-red path, not a leaf defect.

No model or outside stages, no recordings, no credentials, no operator blockers.
