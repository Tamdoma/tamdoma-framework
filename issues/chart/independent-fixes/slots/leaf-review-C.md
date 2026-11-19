# Leaf review C: independent-fixes (2026-11-19)

Disagreements only (`timed-out-case-keeps-its-root` and `mockup-content-closes`: no defects found).

1. **`mockup-content-syncs-every-string` — `readiness.yaml` (`targets`/`operations`/`bounds`) & `brief.md` (`Done-criteria` 2) miss `client-voice-spine` `website/repair`:**
   - Evidence (2026-11-19): `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (`restoreWorkspace`, lines 20-21, 291-293) seeds `repair` from `refine` (copying `_applied-annotations.json`); `.claude/hooks/tests/client-voice-spine.test.ts` (lines 2032-2040) asserts `website/repair` `recorded_at` is newer than `website/refine`.
   - Consequence: re-recording `refine` without re-recording `repair` fails `client-voice-spine.test.ts` on timestamp order and leaves `repair` on the old manifest shape; `readiness.yaml` does not grant `capture-website.ts --case repair`.

2. **`mockup-content-syncs-every-string` — `brief.md` (`Done-criteria` 1) cannot be proven by script tests as written:**
   - Evidence (2026-11-19): criterion 1 requires *"`apply-change` applies all 11 replacements to the writer page ... Proof: the leaf's own cases in the manifest, apply-change and closure-proof suites, red first."* `.claude/skills/write-content/subroutines/targeted/apply-change.md` (`## Refine sync`) is pure model prose with no script.
   - Consequence: no deterministic test can run `apply-change` over an 11-string hand fixture without an ungranted paid model run. Scope criterion 1's script tests to manifest parse + `closure-proof.ts` on 11 replacements, check `apply-change.md` by reviewing seat, and prove real writer sync via `02-refine-sync` inside `capture-website.ts --case refine` (criterion 2).

3. **`mockup-content-syncs-every-string` — `design.md` (`Owned surfaces`, `Interfaces`) misses two consumers of `applied_text`/`replaced_text`:**
   - Evidence (2026-11-19): (a) there is no separate "refine manifest parser" — `integrations/lens/closure-proof.ts` (`parseAppliedAnnotationsManifest`, lines 28, 231-236) is shared with built-site `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` (`Step 5`, scalar `applied_text`); (b) `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md` (`## Refine sync`) also consumes `replaced_text`/`applied_text` for `advertising-landing-page.md`.
   - Consequence: refusing single-pair `applied_text` globally in `closure-proof.ts` breaks every built-site `applied_content` closure unless `apply-site-annotations.md` migrates too or the refusal scopes to the mockup shape; omitting `write-draft-landing-copy/subroutines/targeted/apply-change.md` breaks landing-page writer sync.

4. **`mockup-content-syncs-every-string` & `office-coordinates-reach-schema` — `design.md` (`Interpretation for this leaf`) contradicts `readiness.yaml` (`grants[0].approved`):**
   - Evidence (2026-11-19): both `design.md` files tell the implementer *"the leaf waits for the operator's grant approval"*, while both `readiness.yaml` files mark the grant already `approved: by: operator (Ivan Juras)` via N1 and both leaves hand off now.
   - Consequence: an implementing seat reading `design.md` may stop waiting for a grant that is already approved.

5. **`office-coordinates-reach-schema` — `brief.md` (`Done-criteria` 3) cannot pass *"on the re-recorded plan"* in `schema-spine`:**
   - Evidence (2026-11-19): `.claude/hooks/tests/fixtures/schema-spine/family/plan/local/page-plan.yaml` has only one office (`harrison`, `office_type: sab`) and zero storefront (`plb`) offices or `LOCATION` routes.
   - Consequence: re-recording `schema-spine/recordings/producer-local` produces zero storefront `geo` injections and zero null-coordinate storefront routes. Split criterion 3's proof: `ia-spine/seo-planning/buffalo` re-record proves multi-office PLB `geo` + SAB omission; `schema-spine/producer-local` proves all-SAB omission; a hand plan fixture fed to `inject-schema-facts.ts` + `verify-schema-conformance.js` proves a null-coordinate storefront binding a no-geo variant.

6. **`office-coordinates-reach-schema` — `readiness.yaml` (`operations`/`bounds`) names a nonexistent stage-9 recording, and `design.md` (`Owned surfaces`) omits `kit/schema-recommendations-template.md`:**
   - Evidence (2026-11-19): `.claude/hooks/tests/fixtures/ia-spine/stages.json` (`stage 9: joined run`) explicitly states *"no model stage reruns"* (deterministic replay only; no capture script exists). `.claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md` hardcodes `geo: [LAT]/[LONG]` across all 8 templates and is a listed trigger in `.claude/hooks/tests/fixtures/schema-spine/recordings/README.md` (`Re-record trigger`).
   - Consequence: `readiness.yaml` grants a phantom stage-9 capture operation; leaving `kit/schema-recommendations-template.md` unchanged injects conflicting SAB `geo` templates alongside `schema-recommendation.md`.

7. **`homepage-photo-subjects-vary` — `design.md` (`Owned surfaces`, `State changes`) misses 8 test/fixture files broken by schema `1.1.0`, and `brief.md` (`Why`) misstates the intake scene:**
   - Evidence (2026-11-19): bumping `VARIETY_FINDINGS_SCHEMA_VERSION` to `1.1.0` (`parseVarietyFindings`, `satellite-review-records.ts:1154`) breaks `1.0.0` fixtures in `.claude/hooks/tests/{unit-outcomes.test.ts,satellite-review-spine.test.ts}`, `.claude/skills/test-audit-satellite-network/test/{run-fixtures.ts,verify-rendered-review.test.ts,all-kind-review.test.ts,second-design-verdict.test.ts}`, and `.claude/workspaces/seo/satellite-network/test/{run-fixture-network.ts,fixture-network/phases/rendered-pairs-test.ts}` (plus `rendered-satellite-variety.md` example `_schema_version`), not only `homepage-chain` tests. Also `brief.md` (`Why`) says `(woman, towel, treatment bed)` vs `INTAKE.md` #715 (`empty treatment room with a reclining treatment chair`).
   - Consequence: tests outside `homepage-chain` fail loud on `1.0.0` unless included in `Owned surfaces`.

8. **`attested-dilutor-sources` — `brief.md` (`Done-criteria` 1) & `design.md` (`Owned surfaces`) miss `dilutor-liveness-prepass.test.ts` and `AuditConfig` TTL typing:**
   - Evidence (2026-11-19): `dilutor-liveness.test.ts` tests `audit-core.ts` only, while the render pre-pass suite lives at `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`; `AuditConfig` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:105`) does not currently declare `strategy.audit_evidence_ttl_days`.
   - Consequence: criterion 1's render pre-pass proof names the wrong suite, and `checkDilutorLiveness` needs `strategy.audit_evidence_ttl_days` added to `AuditConfig` (with fixture configs updated where absent).
