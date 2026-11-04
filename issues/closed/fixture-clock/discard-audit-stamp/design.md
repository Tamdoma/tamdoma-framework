# Design: discard-audit-stamp

## Binding decisions, verbatim

From issues/chart/fixture-clock/forks/time-base.md, Taken:

A's pick (autopilot) 2026-11-02: 1a. `createFixture` stamps the audit readiness at fixture creation; historical timestamps keep FIXTURE_NOW; `refreshReadiness` and its calls are deleted. Reason: the one write is the whole cause; production code stays unchanged. Rejected: 1b bump the date (expires again in 30 days); 1c clock override on resolve-gate (bypass surface on an approval gate). Standing dissent: none; C's wider sweep is bounded to fixtures whose seeded time meets a real-clock check, which is only this one on main.

From issues/chart/fixture-clock/forks/split.md, Taken: this chart (#521) runs first because the red merge gate blocks every other leaf; no code dependency on other charts.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation for this leaf: this is a bug fix in test input, so the proof is the existing red tests turning green ("a bug fix shows its test failing before and passing after"); no new test is added for criterion 1. Proof command: `bun test --isolate ./.claude/skills/admin-satellite-discard/test/`. Red on the base (2026-11-02, main 0d93e31059, 12 pass / 4 fail across discard-update.test.ts and intent-approve.test.ts): the discard envelope invalidation case, the intent approval success case, the failing re-review case (SATELLITE_APPROVAL_REVIEW_FAILING) and the missing purchase-caps case (PURCHASE_CAPS_MISSING); the body-binding gate tests must stay green after `refreshReadiness` is deleted. (A,B,D) Criterion 2 is proven by the same suite plus the removal itself; add no test that fakes a future clock in a subprocess, because the stamp is relative by construction and no production clock seam is added. No machinery, no model or outside call, no recordings.

## Leaf architecture

Owned surfaces:
- `.claude/skills/admin-satellite-discard/test/fixture.ts` `createFixture`: the single write of `09-network/network-deploy-readiness.json` uses the creation-time ISO stamp for `network_audit_completed_at`. `FIXTURE_NOW` stays exported and keeps feeding every historical field (`built_at`, `deployed_at`, ledger `last_updated_at`, phase log `started_at`/`completed_at`, cycle `opened_at`, `created_at`).
- `.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts`: delete `refreshReadiness` and its call sites (in `readyGate` and the second fixture of the reject case).

Consumers that rely on the changed state:
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate` and the intent approval path read `network_audit_completed_at` against the real clock; unchanged.
- `discard-update.test.ts` asserts newly written stamps `.not.toBe(FIXTURE_NOW)`; unaffected because `FIXTURE_NOW` stays the historical base.
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` delegates review checks to `assertReviewedBuilds`; the approval paths compare `network_audit_completed_at` only with the clock (`nowIso`), never with the intent `recorded_at` (`INTENT_RECORDED_AT`), so a creation-time stamp changes no ordering. (D, verified 2026-11-02)

Exclusions:
- Production scripts (`admin-satellite-approve`, `admin-satellite-reject`, `admin-satellite-discard` scripts) do not change.
- Fixtures under `.claude/hooks/tests/` (`resolve-gate.test.ts`, `manual-gate-entry.test.ts`) pass their own clock or test staleness on purpose and are not touched.
- No clock override flag or env var is added anywhere.

Commit note: cite each touched test path on its own `Test-Change:` trailer line (learnings 2026-10-24 trailer rule).
