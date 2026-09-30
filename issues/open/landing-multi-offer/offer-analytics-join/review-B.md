# Slot B review

Verdict: fix
Base: `73a9111abcc9bb23309232d33373bb1632b6281f`
Reviewed head: `25bbf0ad0b644a2c28ca6c54d90e4b03a0a8a4ed`
Phase: initial check.review, 2026-09-30

Read plan (including N1–N4), design, brief, implementation report, reference index, skills area, changed behavior docs and the implementation diff. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review was read. No AREA.md changed. Code worktree is clean.

## Fixes

### F1: The landing flow never serializes against the before-export

Location: `.claude/skills/arch-create-analytics-config/subroutines/apply/offer-import-preflight.md:102–119`, plus blueprint Phase 6a.

Realistic source and trace: an ordinary bound landing walk runs Phase 3e in plan mode. Its routed `output/write-deliverables.md:79–100` deletes any previous import and creates one only for `mode=apply`, `decision=declined`, using neither new flag. Phase 6a requires that already-existing import, collects the before-export, then returns without invoking the serializer. Phase 6b requires the same file. No production subroutine invokes `--offer-slug` or `--before-export`.

Consequence today: the documented first walk cannot produce its required import. Even if an operator supplies a legacy import, a subsequent offer never applies ID allocation or shared-resource retention against the actual before-export. The new serializer is implemented but disconnected from its consumer.

Hits: brief What (serialize after exporting), C2/C5, D4 and the import-route integration gap. Run the serializer after collecting the before-export, with the bound slug and both artifact paths, and remove the preflight requirement for an import that this flow has not generated. Add a functional planning-to-preflight test that verifies the resulting file against a nonempty before-export. Current tests exercise explicit serializer flags and route names separately and miss this flow.

### F2: Real offer walks never run the browser tracking check

Location: `.claude/skills/arch-create-analytics-config/subroutines/apply/offer-import-verify.md:45–62`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:938–955`, `verification-gates.json`.

Realistic source and trace: after a real operator import/publish, Phase 6c routes exclusively to `apply/offer-import-verify`. It runs only `verify-offer-import.js`, which compares JSON resources and screenshot presence. Neither that route, its blueprint actions/inputs/outputs, nor its gates invokes `verify-offer-tracking.ts` or requires `offer-tracking.json`. Searching the skill and landing blueprint Markdown/JSON for `verify-offer-tracking|offer-tracking` returns no matches.

Consequence today: correct container exports let the walk advance to go-live even if page dispatch, consent, offer parameters, or an existing offer's live tracking is broken. The browser checker exists only as an independently runnable script and self-test.

Hits: binding landing-multi-offer 2a browser check, C8/C11 and design user-visible flow. C11 defers the real run during this leaf, but explicitly places it in the real offer walk's analytics-apply-verify phase. Wire the checker into that phase with live URL, offers.yaml, all offer desired states, consent config and trace destination, and block on a failed result. Verify the integration independently of the JSON diff. Current route tests do not assert that this check runs.

### F3: The diff rejects a valid tag referencing a retained shared trigger

Location: `.claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js:190–192,247–250`.

Realistic source and trace: C2 explicitly supports a new offer tag using `Pageview - All Pages` already present in the before-export. The serializer's existing `serialize-shared-ref-reuse` fixture emits `GA4 - page_view - offer-b` with `firingTriggerId: ["1"]` and no triggers. The diff builds `importTriggers` from the partial import alone, so it compares unresolved `"1"` in the planned tag with resolved `"Pageview - All Pages"` in the after-export.

Verification: read the unmodified fixture's before-export and expected import, construct the exact additive after-state by concatenating their tag/trigger/variable/builtInVariable arrays, then call `verifyOfferImport(before, after, importFile, "offer-b")`. Result: `ok: false`, `OFFER_IMPORT_PLANNED_MISMATCH: tag "GA4 - page_view - offer-b" differs from its planned import-file definition`. No imported definition was changed. This is the named C2 scenario crossing into the C4 consumer, rather than an arbitrary unsupported input.

Consequence today: a correct second-offer import that reuses the shared trigger is blocked at Phase 6c.

Hits: C2 retained shared references, C4 name-based comparison, D5. Resolve planned trigger references using retained before-export triggers plus emitted import triggers, with emitted references taking precedence, and add this additive shared-reference case to the diff tests. The existing shared-reference fixture tests only serialization, while the diff pass fixture has its own emitted trigger.

## Nit

### N1: Guide assertions depend on exact prose

Location: `.claude/hooks/tests/analytics-config-contracts.test.ts`, `assertImplementationGuideOfferGate`.

Concern: the test locates lines by `exports the container first` and `no Deleted rows`, so equivalent operator instructions can fail a mechanical check. It also renders by replacing placeholders inside the assertion rather than exercising the deliverable writer. This conflicts with the function-over-form review rule. Deferred because current wording passes and no broken generated guide was established. Evidence promoting this to a Fix would be a valid current guide rejected by a required check, or an actual generated guide missing its bound slug/evidence instructions. Prefer checking artifact references, bound values and behavior without requiring exact prose.

## Verification

- Report supplies the full C12 passing run at this reviewed head: hooks:verify, contracts:verify, hooks:selftest (1974 tests), consent self-test and analytics contracts. No code changed during review, so these were not rerun without a concern.
- Reran `bun run test:gtm-import-gate` and `bun run test:analytics-apply-gate`: pass.
- Reran `node .claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js --self-test`: pass, including missing-evidence cases.
- Reran `bun .claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts --self-test`: exit 0, all 11 cases pass. This exercises the local browser surface, collect abortion, batching, consent marker and first-offer case. It does not prove the missing real-walk wiring.
- Shared-reference additive comparison above reproduces F3 despite the passing suites.
- Reviewed unchanged `output/write-deliverables.md` because it describes the producer consumed by the changed import routes. Its plan-mode behavior establishes F1. Changed landing phase and route docs establish F2. No additional dead document pointers established.
- No real GTM import/publish or production tracking run performed, as C11 requires for this leaf.

Requested destination: check.fix. F1–F3 must be repaired before merge.


## Repair re-check 1 — 2026-09-30

Verdict: fix
Repair base (prior reviewed head): `25bbf0ad0b644a2c28ca6c54d90e4b03a0a8a4ed`
Reviewed repair head: `f0ea0f01e17d193c37b8c133163b73db3541f449`

Reviewed only the repair diff and the existing findings' producer/consumer contracts. Worktree clean. No AREA.md changed. No new blocking finding added.

### F1 remains unresolved: plan output cannot feed the new serializer invocation

The repair adds the serializer invocation after the before-export and removes the preflight import-file precondition. However, the real landing Phase 3e is still plan mode, and `planning/generate-desired-state.md:114–153` explicitly omits `_metadata.import_requirements` unless `mode == "apply" AND decision == "declined" AND container.type == "gtm"`. The repaired preflight passes that unchanged plan artifact directly to the serializer. `requiredImportValues` requires this object before any offer serialization.

Realistic source: the existing documented Phase 3e producer and Phase 6a consumer in every bound landing walk. Consequence today: Step 4 exits 1 with `MISSING_IMPORT_INPUT`, deletes any stale import, and cannot produce `gtm-container-import.json`. This is the remaining producer/consumer failure in F1, not an additional review criterion.

Verification: took the existing `serialize-shared-ref-reuse/gtm-desired-state.json`, set `mode: "plan"` and omitted `_metadata.import_requirements` exactly as its production generator specifies. Ran the repaired preflight's serializer command with both offer flags, the unchanged before-export and a temporary output path. Result: exit 1, `MISSING_IMPORT_INPUT: .../gtm-desired-state.json: _metadata.import_requirements must be an object`, output absent. Temporary directory removed. The reproduction retains valid public values elsewhere in the fixture, isolating the guaranteed missing carrier.

Hits: F1's original C2/C5 and import-route integration gap. Complete the preparation of required import inputs for a bound offer at the real producer or preflight boundary, including the public IDs and Clarity values the serializer requires. Add the requested functional plan-output-to-preflight proof. The new test checks command tokens in prose but never sends the real plan output through the serializer, so it passes while this workflow remains broken.

### F2 resolved

The verify subroutine now invokes `verify-offer-tracking.ts` with live URL, offers list, desired-state directory, consent config and output directory, halts on failure, and returns tracking evidence. The blueprint lists the corresponding inputs, outputs and action. This resolves the absent live-walk invocation. No production run performed, as C11 defers it.

### F3 resolved

The planned trigger map now combines before-export and import mappings, with import entries taking precedence. Reran the original additive shared-reference reproduction: `ok: true`, empty findings. The new `diff-shared-ref-reuse-pass` fixture passes, and the existing wrong-trigger negative fixture still fails within the passing self-test.

### Verification and remaining nit

- `node .claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js --self-test`: pass.
- `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`: 1 pass, 0 fail, 177 assertions.
- Repair report records GTM import gate, analytics apply gate, consent self-test, parity 17/17 and contracts passing. Unchanged tracking implementation was already verified in the initial review, so its browser fixtures were not rerun.
- Reviewed the repaired branch-artifact contract, skill catalog and affected phase docs. No dead pointer established. Original N1 remains deferred.

Requested destination: check.fix. Only F1 remains blocking.
