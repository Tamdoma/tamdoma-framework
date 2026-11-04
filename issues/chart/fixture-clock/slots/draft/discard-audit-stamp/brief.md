# Brief: discard-audit-stamp

## What

The admin-satellite-discard test fixture stamps its network audit readiness (`network_audit_completed_at` in `09-network/network-deploy-readiness.json`) at the moment the fixture is created, instead of at the fixed historical date `FIXTURE_NOW`. Historical fixture timestamps keep `FIXTURE_NOW`. The per-test readiness refresh workaround in the body-binding gate tests is removed, because the fixture already supplies fresh audit evidence.

## Why

`approveSatelliteGate` compares the readiness stamp with the real clock under a 30-day TTL. The fixture's stamp is fixed at 2026-10-01, so since 2026-10-31 four discard and intent-approval tests die on `SATELLITE_APPROVAL_STALE_AUDIT` before reaching the branch they assert. That makes the required merge gate red for every leaf in this repository (Tamdoma/tamdoma-framework#521).

## Done-criteria

1. A discard fixture created on any calendar date reaches the approval and refusal paths its flows exercise (discard envelope invalidation, approval from a recorded intent, a failing re-review refusal, a missing purchase-caps refusal, and the body-binding gate) without an unrelated `SATELLITE_APPROVAL_STALE_AUDIT` refusal. (A,B,D)
2. Audit freshness comes from the shared fixture alone: `createFixture` stamps `network_audit_completed_at` at fixture creation, historical fixture records keep `FIXTURE_NOW`, and no caller rewrites `network-deploy-readiness.json` to refresh freshness. (A,B,D)
