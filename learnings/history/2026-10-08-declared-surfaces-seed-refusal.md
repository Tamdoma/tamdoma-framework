# declared-surfaces-seed-refusal

Date: 2026-10-08
Case: declared-surfaces-contrast check.repair, A N3.

A provenance seed copies authoritative recording outputs, but its missing-output refusal is not exercised by the fixture E2E suite.

Evidence: seed.ts checks each required output and raises SEED_MISSING_OUTPUT. The E2E suite seeds the complete committed recording set, so no run traverses that refusal.

Disposition: Deferred because no missing recording produces a wrong result today. Promote if a real missing output yields a silent or misleading seed result. A negative proof should isolate its inputs rather than modify the authoritative recordings.

Learning: Complete recording fixtures cannot prove a missing-output refusal; isolate seed inputs for any future refusal proof.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/plan-issue/SKILL.md § plan.synthesis "Before writing the criterion tests" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras
