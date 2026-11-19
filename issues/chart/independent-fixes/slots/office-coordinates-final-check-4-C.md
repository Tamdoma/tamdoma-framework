# Final check 4 C: office-coordinates (#716) (2026-11-19)

1. **Concrete conflict between `[c4]` Parse and `[c4]` Fixture placement in `.claude/hooks/tests/ia-spine.test.ts:371-407` (verified 2026-11-19):**
   - `[c4]` Parse makes `check-business-facts.ts --scope local` require `facts/office-coordinates.yaml`, while `[c4]` Fixture placement keeps `.claude/hooks/tests/fixtures/ia-spine/buffalo/business/` byte-identical (no `facts/office-coordinates.yaml` inside it).
   - Two existing trust-record tests in `ia-spine.test.ts` run `check(..., 'local', lists)` against `BUFFALO/business` without staging `facts/office-coordinates.yaml`:
     - `ia-spine.test.ts:374,383` copies `BUFFALO/business` to a temp dir, writes `facts/trust.yaml`, and calls `check(business, 'local', lists)`.
     - `ia-spine.test.ts:400,403` calls `check(path.join(FIXTURES, 'buffalo', 'business'), 'local', lists)` directly on the committed `BUFFALO/business` folder!
   - Both will fail `MISSING_BUSINESS_DATA` under `[c4]` unless those two tests stage `facts/office-coordinates.yaml` alongside `BUFFALO/business` in a temp copy before calling `check(..., 'local', ...)`.
