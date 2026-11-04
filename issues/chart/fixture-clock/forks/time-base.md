# Fixture time base

## Question

Q1: How does the admin-satellite-discard fixture stop expiring against the approval TTL?

### Carries

- Split: forks/split.md (A's pick 1a).

## Findings

- better-than-training · `.claude/skills/admin-satellite-discard/test/fixture.ts` `createFixture` writes `09-network/network-deploy-readiness.json` once with `network_audit_completed_at: FIXTURE_NOW` ('2026-10-01T12:00:00.000Z'); `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate` defaults `nowIso` to the real clock and throws SATELLITE_APPROVAL_STALE_AUDIT past `audit_evidence_ttl_days` (30) (read 2026-11-02). Reproduced on main 0d93e31059: `bun test --isolate ./.claude/skills/admin-satellite-discard/test/discard-update.test.ts ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts` 12 pass / 4 fail. (A,B,C,D)
- `.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts` `refreshReadiness` already rewrites the readiness stamp to real now in its own tests (D; A confirmed).
- `discard-update.test.ts` asserts new stamps `.not.toBe(FIXTURE_NOW)`, so FIXTURE_NOW must stay as the historical base (B,D).
- Other `network_audit_completed_at` literals (`.claude/hooks/tests/resolve-gate.test.ts`, `manual-gate-entry.test.ts`) pass their own clock or test staleness on purpose (A grep 2026-11-02).

## Taken

A's pick (autopilot) 2026-11-02: 1a. `createFixture` stamps the audit readiness at fixture creation; historical timestamps keep FIXTURE_NOW; `refreshReadiness` and its calls are deleted. Reason: the one write is the whole cause; production code stays unchanged. Rejected: 1b bump the date (expires again in 30 days); 1c clock override on resolve-gate (bypass surface on an approval gate). Standing dissent: none; C's wider sweep is bounded to fixtures whose seeded time meets a real-clock check, which is only this one on main.
