# Plan: discard-audit-stamp

Bug fix in test input. `createFixture` stamps `network_audit_completed_at` at fixture creation; `refreshReadiness` and its call sites are deleted. No production code changes.

## Read-first

- `.claude/skills/admin-satellite-discard/test/fixture.ts` — single write of `09-network/network-deploy-readiness.json` (~line 419); every other timestamp uses `FIXTURE_NOW`.
- `.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts` — `refreshReadiness` helper and call sites.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `approveSatelliteGate` TTL check (lines 178–184), real-clock `nowIso` default at CLI entry.
- `.claude/skills/admin-satellite-discard/test/discard-update.test.ts` — asserts script-written stamps `.not.toBe(FIXTURE_NOW)`; unaffected.

## Decisions

- D1: `createFixture` writes `network_audit_completed_at: new Date().toISOString()` in the readiness JSON. Chosen over a clock seam: the production check (`approveSatelliteGate`, resolve-gate.ts:179–184) is `now - completedAt > ttlMs`; a creation-time stamp is fresh on every run on every calendar date. Every other `FIXTURE_NOW` use in `fixture.ts` (build record `built_at`, snapshot `deployed_at`, ledger `created_at`/`updated_at`/`last_updated_at`, phase-log `started_at`/`completed_at`, cycle `opened_at`) is untouched.
- D2: delete `refreshReadiness` and its two call sites in `body-binding-gate.test.ts`. Grep over the discard test tree shows `createFixture`'s `writeJson` is then the only writer of `network-deploy-readiness.json`.
- D3: no new tests. Design locks this: existing red tests turning green is the proof; no future-clock subprocess fake, no production clock seam.
- D4: serial-solo implementation. One unit owns both files; every wave holds one unit, so A implements directly.

Design vs brief conflicts: none. No `Open for the plan:` questions in the design.

## Credentials

`readiness.yaml` `inputs`/`produces`/`grants` all empty; `akrogon status` shows no `Missing:` env names. No credential blockers.

## Conditions checked against decisions

- C1 condition "no unrelated `SATELLITE_APPROVAL_STALE_AUDIT` refusal" against D1: the violation is the unfixed state — base run (log `implementation/check-discard-suite-red-1793646267614-3272205.log`) shows the 4 flows dying on `SATELLITE_APPROVAL_STALE_AUDIT` before their asserted branches: discard envelope invalidation, intent approval success, failing re-review, purchase-caps refusal. Case: those 4 tests; no temporary edit needed because base already violates.
- C1 against D2: temporary edit `refreshReadiness` deleted with the stale `FIXTURE_NOW` stamp kept (this pass, recorded as check `refresh-readiness-removed-red`, log `implementation/check-refresh-readiness-removed-red-1793646371066-3275169.log`): 3 of 4 body-binding tests red on `SATELLITE_APPROVAL_STALE_AUDIT` (plain approve expected `SATELLITE_BODY_BINDING_STALE`, intent approve same, unedited leg expected exit 0); the reject-only leg stayed green (reject runs no staleness check). This proves the body-binding suite really exercises the freshness boundary and its green is not produced by a surviving caller rewrite.
- C2 "freshness from the shared fixture alone / no caller rewrites" against D2: the post-edit writer grep is the case — `grep -rn 'network-deploy-readiness\|refreshReadiness' .claude/skills/admin-satellite-discard/test/` returns only `fixture.ts:419`. Every test's gate path spawns a subprocess that runs `approveSatelliteGate` against the file; any surviving rewrite would appear as a second writer in that grep, and a freshness loss appears as red gate tests (proven above).
- C2 "historical fixture records keep `FIXTURE_NOW`" against D1: traced, cannot break — D1 edits only the `network_audit_completed_at` literal inside the readiness `writeJson`; all `FIXTURE_NOW` literals feeding historical fields are on separate call sites D1 does not touch. Verified behaviorally by the `fixture-stamp-probe` check (log `implementation/check-fixture-stamp-probe-1793646400982-3276976.log`): audit stamp `2026-11-02T19:06:40.972Z`, snapshot `deployed_at` and ledger `created_at`/`last_updated_at` still `2026-10-01T12:00:00.000Z`.
- Ordering against intent `recorded_at` (`INTENT_RECORDED_AT` = 2026-09-20): traced per design — the freshness comparison uses `nowIso` (real clock) only, never `intent.recorded_at`; a creation-time stamp is always later than the recorded intent anyway. No ordering break.

## Waves

### Wave 1

- U1: `fixture.ts` + `body-binding-gate.test.ts` edits. Owned paths: `.claude/skills/admin-satellite-discard/test/fixture.ts`, `.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts`. No shared test resource beyond the suite itself. Serial-solo: this is the only unit, A implements it.

### Docs checklist

- `.claude/skills/admin-satellite-discard/SKILL.md` — not affected (fixture internals, no surface wording change).
- `.claude/skills/admin-satellite-approve/SKILL.md` — not affected (production gate unchanged).
- No doc in the index describes `refreshReadiness` or the fixture stamp; one-line state: no doc affected.

## Criterion proofs

- C1 (flows reach approval/refusal without unrelated stale refusal): `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` exits 0. Before: 46 pass / 4 fail on `SATELLITE_APPROVAL_STALE_AUDIT` at base 0d93e31059 (check `discard-suite-red`). After: 50 pass / 0 fail (check `discard-suite`, log `implementation/check-discard-suite-1793646393887-3275572.log`). Boundary: real `approveSatelliteGate`/`approveSatelliteGateFromIntent` subprocess against fixture files. Failure it catches: stale fixture stamp blocking asserted branches. Size: seconds. Rerun trigger: any change to `fixture.ts` stamping or the approve TTL check.
- C2 (creation stamp, `FIXTURE_NOW` kept, no caller rewrite): same suite green plus `fixture-stamp-probe` (`bun -e` fixture probe asserting `network_audit_completed_at !== FIXTURE_NOW` and `deployed_at`/`created_at`/`last_updated_at === FIXTURE_NOW`) plus writer grep returning `fixture.ts:419` only. Size: seconds. Rerun trigger: edits to `fixture.ts` or any test file touching `network-deploy-readiness.json`.

## Commit

One commit on the leaf branch with `Test-Change:` trailer lines, one per touched path:

```text
Test-Change: .claude/skills/admin-satellite-discard/test/fixture.ts
Test-Change: .claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts
```

## Recorded output

Check logs cited above live under `implementation/check-*.log` in the leaf folder; captured output under `implementation/capture-fixture-stamp-probe-*.log`.

No model or outside stage, no recordings, no restart boundaries needed.
