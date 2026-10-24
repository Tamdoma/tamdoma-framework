# In-phase stop audit B

Read-only audit of current main, `1e3ac76d0790e53279f10e00ac5f8493c8a42bef`, 2026-10-22. No model, deploy or network call was run. Leaf numbers below refer to the one-based order in `briefs-B.txt` beside this report. Paths are relative to `/home/ivan/Work/infra/tamdoma/framework`.

The main gap is recovery ownership, not error detection. Several procedures know the producer and the offending artifact but still end the run. A nonzero helper alone is not a hole when its caller repairs it. The entries below follow the caller as well as the detector. They describe current behavior associated with the assigned leaves, not necessarily behavior introduced by those leaves.

## 1. Holes

### H1. Generated satellite artifacts stop at their loaders

Leaf: `issues/closed/agent-latitude/new-rules-pilot/brief.md`.

Halt: `.claude/skills/_shared/libraries/artifact-contract.ts:35` rejects schema-invalid generated artifacts; missing and unreadable files stop at `:39` and `:45`. `.claude/skills/write-satellite-content/subroutines/phases/prep.md:42` stops the phase on every nonzero script exit. The skill explicitly calls these ordinary failed steps with no operator question (`.claude/skills/write-satellite-content/SKILL.md:113`).

Detected: malformed or omitted writer-owned sitemap, persona, link-plan or dilutors output. This claim is limited to bad generated structure or omitted output for which the upstream facts exist, not absent source facts. The agent can send the named file/field back to its producer. Missing: a bounded producer repair and retry before returning the failed step. Existing chrome repair is not a general recovery route for these four artifact types.

### H2. Analytics rejects its generated desired state without regenerating it

Leaf: `issues/closed/analytics-apply-run/execute-entry/brief.md`.

Halt: `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md:118` and `:125`.

Detected: missing/malformed `gtm-desired-state.json`, or its measurement ID disagreeing with the saved branch. Where the branch contains the confirmed target and the planned inputs remain available, the agent can regenerate the desired state before any API mutation. Missing: return to the desired-state producer, rebuild, then repeat this guard with a bound. An actually missing confirmed target still needs input and is not part of this hole.

### H3. Disavow builder stops on the analysis agent's malformed marks

Leaf: `issues/closed/backlink-audit-run/disavow/disavow-evidence-scope/brief.md`.

Halt: `.claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts:515`; its `fail` exits at `:60`. Caller: `subroutines/analysis/disavow-tail-build.md:95` in the same skill explicitly propagates failure and says not to retry by editing run files.

Detected: malformed agent-written `analysis/disavow-legit-marks.json`. The agent has the host evidence and can correct the JSON/field structure without changing the protected prior list or inventing legitimacy. Missing: repair only its marks, then rerun the builder within a bound. The current blanket no-edit instruction also covers that repairable input.

### H4. Backlink diff stops on malformed current generated analysis

Leaf: `issues/closed/backlink-audit-run/pull-analysis/prior-pack-diff/brief.md`.

Halt: `.claude/skills/test-audit-backlink-portfolio/scripts/lib/run-diff.ts:238` and `:245` reject missing/invalid surge metrics. `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md:65` propagates a diff refusal unchanged.

Detected: invalid current-run surge findings produced earlier in this same analysis. The agent retains raw pull data and owns `analysis/patent-surge-detection`. Missing: rerun that producer and the diff with a bound. Missing historical prior-pack data is a separate, justified stop, not this claim.

### H5. Unsupported report claims halt instead of being removed or sourced

Leaf: `issues/closed/backlink-audit-run/run-unblock/pass-two-review-notes/brief.md`.

Halt: `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md:202`.

Detected: unsupported claims, invented vendor-signal values and citation leakage in the agent's own two reports. The agent has the analysis and citation sources and can remove unsupported language or render it from the supported facts. Missing: rerun `report/render-team-report` / `report/render-client-report`, then this check with a bound. The analysis caller instead propagates every validator HALT at `subroutines/phases/whole-skill-analysis.md:84`.

### H6. Mechanical report defects still halt after pass 2 was made advisory

Leaf: `issues/closed/backlink-audit-run/run-unblock/pass-two-review-notes/brief.md`.

Halt: `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md:165`.

Detected: blocking pass-1 defects in the reports the agent just wrote. The agent can edit the located passages without outside input. Missing: bounded report repair, rerun pass 1 and regenerate the report-bound validation records. Removing the blocking pass-2 judgment did not add that recovery for pass 1.

### H7. Coverage marks written between the two passes have no repair path

Leaf: `issues/closed/backlink-audit-run/service-coverage/coverage-page-inventory/brief.md`.

Halt: `.claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts:270` and `:278`.

Detected: malformed agent-written `analysis/coverage-unclear-marks.json`. `subroutines/phases/whole-skill-analysis.md:62` tells the agent to write this file between coverage passes. It has the emitted pages and clusters, so it can fix shape/keys while preserving its judgments. Missing: validate and repair that file, then rerun coverage with a bound. The intended two-pass analysis is not an error-repair loop.

### H8. Missing landing deliverables stop even when their producer has all inputs

Leaves:

- `issues/closed/blueprint-walk/landing-copy-sequence/landing-copy-sequence/brief.md`
- `issues/closed/blueprint-walk/landing-verify/landing-census/brief.md`

Halt: `.claude/skills/_shared/libraries/landing-census.ts:51` and `:82`; execution also halts on a missing sequence at `.claude/skills/write-draft-landing-copy/SKILL.md:181`.

Detected: omitted base/legal deliverable or empty/missing generated section sequence. For a producer omission with the approved campaign and research still present, the agent can rerun copy prep or the missing copy producer. Missing: bounded recovery to that named producer. Actual missing legal facts must still be requested, not invented.

### H9. Landing copy verification deliberately has no repair dispatch

Leaf: `issues/closed/blueprint-walk/landing-verify/landing-copy-verify/brief.md`.

Stop: `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md:64` and `:65` defines FAIL on missing/placeholder sections; `:81` excludes landing findings from unit resolution and emits no repairs file.

Detected: missing sections, placeholders and other located defects in landing copy. The writer and its inputs are named, and `write-draft-landing-copy` advertises `targeted/apply-change`. Missing: a direct repair handoff to that producer, then rerun copy verification with a bound. The website batch repair lane does not cover `copy-verify`.

### H10. Composition family errors HALT despite having a composition repair owner

Leaves:

- `issues/closed/blueprint-walk/landing-composition/landing-composition/brief.md`
- `issues/closed/composition-contract/family-membership-resolver/brief.md`

Halt: `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:108`.

Detected: omitted/doubly assigned pages or invalid generated family membership. The composer has the writer census and its own membership declarations. Missing: use `design-compose-batch` to fix the assignments, rerun the resolver, and escalate only at a bound. Naming a producer in the error is not dispatching it. The validator produces a notes report, not the repair envelope the advertised repair lane needs.

### H11. Candidate-binding findings HALT on the first bad generated binding

Leaves:

- `issues/closed/check-accuracy/component-loader/component-loader/brief.md`
- `issues/closed/check-accuracy/gate-anchors-labels/gate-anchors-labels/brief.md`
- `issues/closed/composition-contract/candidate-binding-check/brief.md`
- `issues/closed/forms-wiring/deferred-form-action/deferred-form-action/brief.md`
- `issues/closed/forms-wiring/shown-prop-coverage/shown-prop-coverage/brief.md`

Halt: `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:359`.

Detected: invalid refs, blank shown props, wrong component binding or broken source relationships. For bad bindings against available writer sources, Props and approved mockup IDs, the composer has the repair inputs. Missing: bounded `design-compose-batch` repair (or `targeted/apply-change` for direct work), followed by Gate 12. Missing original component bytes themselves are not automatically repairable and are excluded from this claim.

### H12. Action-function errors have the same first-finding HALT

Leaf: `issues/closed/composition-contract/action-function-checks/brief.md`.

Halt: `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:383`.

Detected: placeholder link targets, wrong phone/email bindings or broken anchors in the produced composition. Existing business values and approved action evidence allow repair without a new decision. Missing: composer repair and rerun Gate 13 within a bound. New business contact facts, absent receipts or a new action decision remain outside this hole.

### H13. Bad composition authority declarations halt instead of being rewritten

Leaf: `issues/closed/composition-contract/section-content-authority/brief.md`.

Halt: `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:170`.

Detected: both authority branches, empty source lists or duplicate source IDs in agent-written composition JSON. These are mechanical declaration errors, and the approved sources are available. Missing: correct the declaration through the composer and repeat validation with a bound.

### H14. Extraction mistakes with available source values HALT in the extractor

Leaves:

- `issues/closed/composition-contract/agent-content-extraction/brief.md`
- `issues/closed/composition-contract/hero-role-fields/brief.md`
- `issues/closed/check-accuracy/extracted-entries/extracted-entries/brief.md`

Halt: `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:214`, `:219` and `:221`.

Detected: missing required extracted fields, zero structured entries or failed N:1 matching. Limit this claim to source values that exist but were not carried into the extracted entry. The agent has the source, candidate binding and Props. Missing: retry the extraction or dispatch the existing `dev-build-astro/targeted/missing-fields` / `dev-extract-batch` repair owner and rerun the function check within a bound. A later verification phase does not recover a HALTed extraction automatically.

### H15. Font-note drift and unresolved CSS variables are treated like missing licensed fonts

Leaf: `issues/closed/check-accuracy/font-variables/font-variables/brief.md`.

Halt: `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md:195`. Detectors: `.claude/skills/_shared/scripts/check-font-delivery.ts:274` and `:278`.

Detected: an agent's CSS disagrees with its font note, or its variable has no usable family. When the intended available font is already declared, the agent can fix its CSS/note. Missing: send the finding to the variant worker and recheck with a bound. Do not apply that recovery to an unavailable font/license or silently substitute a new design choice.

### H16. Missing local build output stops deploy rather than requesting a rebuild

Leaf: `issues/closed/check-accuracy/noindex-dist-root/noindex-dist-root/brief.md`.

Halt: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:3282`.

Detected: the required local build directory is absent. If the bound project and dependencies remain available, the agent can run the existing build owner and retry this local scan without making a deployment mutation. Missing: bounded return to build and retry; current code reports `BUILD_OUTPUT_MISSING` and ends the run. Confidence: medium, because an unavailable project or a genuinely wrong operator-supplied root would instead justify stopping.

### H17. Generated status-page defects are sent to the operator despite a named producer

Leaves:

- `issues/closed/composition-contract/finished-site-review/brief.md`
- `issues/closed/forms-wiring/project-status-pages/project-status-pages/brief.md`
- `issues/closed/check-accuracy/coverage-roles/coverage-roles/brief.md`
- `issues/closed/composition-contract/declared-surfaces-contrast/brief.md`

Operator handoff: `.claude/skills/test-verify/subroutines/verify/finished-site-review.md:150` sends generated 404/thank-you/form-error page findings to the operator because they have no batch unit. The shared lane also refuses to dispatch non-batch producers at `.claude/workflow/orchestrator/parallel.md:197` (Repair Lane paragraph on per-producer dispatch). Related hard stops: `verify/render-coverage.md:65` and `verify/text-contrast-measurement.md:65` in test-verify write no repairs for unmappable pages.

Detected: fixable rendering, copy or contrast defects on generated status pages. The text names `dev-build-astro/finalize/page-assembly-finalize` as their owner, and its generation inputs are available. Missing: a direct repair to that owner followed by rebuilt-site verification. Inventing assembly manifest rows is unnecessary. This is an operator handoff even where the rendered-review verdict itself passes.

### H18. Agent-generated Formspark key mistakes are assigned to the operator

Leaves:

- `issues/closed/formspark-api/formspark-build-wiring/brief.md`
- `issues/closed/formspark-api/formspark-integration/brief.md`

Halt: `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md:126`; `:131` explicitly says the operator fixes the briefs. The integration names mechanical invalid-key/duplicate-key/invalid-owner problems in `integrations/formspark/input.ts:116`, `:122` and `:129`.

Detected: malformed keys or owner strings that prep derives itself from known purpose/scope. The agent can normalize its own generated key and owner without asking for new recipients or conversion intent. Missing: fix the generated provision input and rerun validation/provision within a bound. Genuine absent recipients, unclear business intent, dashboard pastes, quotas and credentials are not holes.

### H19. Missing form-entries log block is acknowledged as an upstream defect but still HALTs

Leaf: `issues/closed/forms-wiring/forms-declaration-scope/forms-declaration-scope/brief.md`.

Halt: `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md:54`.

Detected: the collector omitted `form_entries`. That line explicitly calls it an upstream defect; `finalize/page-assembly-finalize.md:188` requires even an empty block. The agent has page batch results and the collector. Missing: rerun/fix that collector and retry forms declaration with a bound, rather than asking for another operator input.

### H20. Composition image-slot audit emits repairs and then makes them undispatchable

Leaf: `issues/closed/media-delivery/image-slot-assignment/brief.md`.

Halt: `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:142` requires `HALT: VALIDATION_FAIL` on any finding, after `:134` emitted repairs. `.claude/skills/_shared/scripts/batch-lane.ts:444`–`:445` rejects a gate log containing `HALT:`.

Detected: repairable composition slot findings. The assignment handoff and existing `design-create-compositions/targeted/missing-slots` already supply a repair owner. Missing: report an ordinary repairable FAIL, dispatch that owner, then rerun within a bound. The current terminal instruction can prevent the existing loop from starting.

### H21. Script-extracted template members cannot enter the extraction repair lane

Leaf: `issues/closed/check-accuracy/extracted-entries/extracted-entries/brief.md`.

Stop: `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md:61` states that non-representative `script_families` pages have no manifest repair unit; `:63` rejects such a finding without writing repairs.

Detected: bad generated data for a real family member outside the representative extraction units. The family composition, writer source and existing `extract-template-family.ts` producer remain available. Missing: route those findings to a direct family-extraction rerun, then recheck, with a bound. A lack of batch membership does not make the data an operator task.

## 2. UNCLEAR

These are not additional confirmed holes. Several already provide repair, but fail the brief's strict AUTO definition because no bound/escalation rule was found.

- **U1 — Existing batch repair paths, bound absent.** Leaves `issues/closed/check-accuracy/body-links/body-links/brief.md`, `issues/closed/check-accuracy/coverage-roles/coverage-roles/brief.md`, `issues/closed/check-accuracy/motion-probe-scroll/motion-probe-scroll/brief.md`, `issues/closed/client-voice-writing/copy-review/copy-gates-cleanup/brief.md`, `issues/closed/client-voice-writing/writing-briefs/satellite-writing-brief/brief.md`, `issues/closed/composition-contract/declared-surfaces-contrast/brief.md`, `issues/closed/composition-contract/finished-site-review/brief.md`, `issues/closed/csp-authority/csp-effective-policy-check/brief.md`, and `issues/closed/formspark-source-url/source-fields/brief.md`. Current function findings can reach paragraph/link, writing, composition or assembly repair workers through `.claude/workflow/orchestrator/parallel.md`, Repair Lane, and the test-verify findings mappings (`verify/render-coverage.md:60`, `verify/text-contrast-measurement.md:65`). Repairable output has an owner, so a helper's nonzero exit is insufficient evidence of operator handoff. Missing: an explicit repair-round bound and proof that every relevant caller follows this lane. New-rules-pilot explicitly chose no new cap. Do not label this first-detection STOP-FIXABLE merely because it lacks a cap.

- **U2 — Citation replacement is autonomous but unbounded.** Leaf `issues/closed/citation-bot-check/citation-bot-check/brief.md`. `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md:33` tells the agent to drop/replace each rejected citation and rebuild. Source URLs remain available for replacement. Missing: a bound and its exhausted outcome. This is repair instruction, not a first-failure operator handoff.

- **U3 — Extraction drift recovery exists, its stopping rule does not.** Leaves `issues/closed/composition-contract/agent-content-extraction/brief.md` and `issues/closed/check-accuracy/extracted-entries/extracted-entries/brief.md`. `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md:63` tells the agent to resolve drift and rerun the check. The working and approved data are present. Missing: a bounded loop and distinction between correctable extraction drift and a change to approved meaning. H14/H21 cover narrower explicit terminal paths.

- **U4 — Missing media bytes can mean missing input or a bad generated identity.** Leaves `issues/closed/check-accuracy/media-identity/media-identity/brief.md`, `issues/closed/check-accuracy/mockup-dependency-kinds/mockup-dependency-kinds/brief.md`, and `issues/closed/media-delivery/site-media-publisher/brief.md`. `.claude/skills/_shared/scripts/image-slot-assignment.ts:334` throws on a reviewed fill with no readable bytes. `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts:201` propagates a missing derivative; `:666` rejects a stale map. A wrong generated path could be recomputed from the bundle, but actually absent approved bytes cannot be invented. Missing: classification of those cases and a producer retry for the former. `subroutines/phases/site-media-publish.md:89` does name rerunning `phases/site-media-map`, but gives no bound. Confidence: medium.

- **U5 — Malformed CSP contribution ownership is not resolved by the throw.** Leaf `issues/closed/csp-authority/csp-contribution-compiler/brief.md`. `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:82` throws with the contribution path/detail. Agent-generated analytics/forms/font declarations can be corrected by their producers, while an unavailable external integration fact cannot. Missing: a caller rule sending structural contribution errors to their producer and rerunning the compiler before ending the phase. Confidence: medium.

- **U6 — An unmapped IA row may be a producer error or a scope decision.** Leaf `issues/closed/custom-page-unit/custom-page-unit/brief.md`. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:710` HALTs on `UNMAPPED_IA_PAGE`; `.claude/skills/write-content/scripts/map-unit-types.ts:194` exits 1. If IA used the wrong supported TYPE, its producer can repair it; if the row requires unsupported scope, the operator must decide. Missing: an explicit split and named recovery for a mechanical IA error. Confidence: low for a hole, hence UNCLEAR.

- **U7 — Launch receipt errors lack a prescribed export recovery.** Leaf `issues/closed/emdash-launch/launch-inputs/launch-inputs/brief.md`. `.claude/skills/dev-build-emdash/scripts/launch-core.ts:565`–`:581` rejects malformed/missing receipt fields before opening Access. A truncated generated receipt can be regenerated by export; a mismatched project/package identity must not be guessed. Missing: classification plus a bounded export retry for the former. Confidence: medium.

- **U8 — Image compare does not identify who repairs the mismatch.** Leaf `issues/closed/emdash-speed/image-delivery/image-delivery/brief.md`. `.claude/skills/dev-build-emdash/scripts/lib/compare.ts:339` emits `COMPARE_MISMATCH` for wrong digest or fetch failure. A failed remote fetch may be an outage; wrong generated image identity or delivery wiring may be repairable. Missing: the consumer's repair policy separating those cases and naming a bounded re-import/build retry. Confidence: medium.

- **U9 — Upload-kit drift is repairable in prep but terminal later.** Leaf `issues/closed/form-uploads/drawing-uploads/upload-deploy-record/brief.md`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:603` raises `UPLOAD_KIT_MISMATCH`; `:608` checks working bytes and `:623` checks HEAD. `installUploadKit` at `:636` already copies the owned kit during prep. Agent-caused copy/commit omissions could use that owner, but deliberate source edits must not be silently overwritten. Missing: a rule distinguishing the cases and returning the accidental one to prep/exact-file commit. Confidence: medium.

- **U10 — Email readiness has one stop for outages and fixable generated sender/config defects.** Leaf `issues/closed/emdash-admin-login/go-live-email-gate/brief.md`. `.claude/skills/dev-build-emdash/scripts/launch-core.ts:1196` and `:1201` throw `EMAIL_READY_FAILED`; `subroutines/launch/go-live-ready.md:44` tells the agent to halt. A confirmed transport outage is justified. A generated sender/config error could have a converter/launch owner, but this code does not establish the cause or authorize safe repair. Missing: cause-specific routing before escalation. Confidence: medium, not a claim that the agent should modify a live site's identity on a generic send failure.

- **U11 — Status-reader invalid input has no provenance-based recovery.** Leaf `issues/closed/frozen-status-read/frozen-status-read/brief.md`. `.claude/skills/cast-satellite-status-report/scripts/preflight.ts:64` validates the narrowed `status-read.schema.json`; `admin-satellite-status/SKILL.md` delegates stale output regeneration rather than writing the ledger. The reader alone cannot distinguish an agent's malformed generated config from missing operator-owned configuration. Missing: the input producer/provenance and an allowed rerun for the former. Confidence: low for a hole.

## 3. Counts

Counts use detection/recovery families, not every individual error string, filesystem exception or referring leaf. Shared detectors are counted once. A leaf can touch more than one family.

- Leaves read: **152 of 152**.
- Leaves with no in-scope in-phase detection in the changed behavior: **79**. This includes lifecycle/dispatch/completion-only changes, test-runner/merge-only changes, pure output/parser fixes and guidance changes. It does not mean their whole enclosing skills contain no checks.
- Confirmed STOP-FIXABLE families: **21** (H1–H21).
- UNCLEAR families: **11** (U1–U11), including repair paths whose bounds are unstated.
- AUTO families meeting the requested bound-before-escalation definition: **1**. Several other repair paths exist but are counted under UNCLEAR rather than being called first-failure stops.
- STOP-JUSTIFIED families: **14**, grouped by unavailable source/fact, unavailable runtime/transport, external state/proof failure and unsupported operation. Credential, payment, approval and real business-decision stops were excluded rather than counted as holes.

For reproducibility, the 79 no-detection leaf positions in `briefs-B.txt` are:

`1, 2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 21, 23, 25, 27, 32, 33, 34, 35, 37, 42, 46, 50, 51, 53, 58, 63, 64, 65, 77, 78, 79, 81, 82, 83, 84, 85, 86, 87, 91, 92, 95, 96, 100, 102, 103, 106, 107, 110, 114, 116, 117, 121, 123, 124, 126, 127, 129, 130, 131, 132, 133, 134, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152`.

## 4. Leaves skipped

No assigned brief was skipped. Out-of-scope admission, phase-close, host completion, permission, credential, payment and merge/test-runner checks were not audited as in-phase repair holes. Test fixtures and archived live-proof runners were not executed. Current production callers and repair procedures, rather than archived leaf assertions, determined the findings.

## 5. Surprises and contradictions

- **S1:** H20 has an existing repair artifact and owner, but the required HALT text makes the repair dispatcher refuse it. More repair infrastructure would not fix that contradiction.
- **S2:** H17 assigns generated status pages to the operator solely because they are not batch units. The producer is already known. Ordinary direct repair is the missing route.
- **S3:** Composition finalize advertises `repairs_with: design-compose-batch`, but its validator repeatedly HALTs and writes notes instead of the repair envelope. A declared owner alone does not create recovery.
- **S4:** New-rules-pilot removes the operator question from loader failures, but still terminates the failed step. “No operator question” does not mean “agent repaired it.”
- **S5:** The shared missing-input runbook checks existing resources before asking the operator (`.claude/workflow/orchestrator/halt.md:37` onward). That avoids asking for already-present facts. It does not say to regenerate missing producer output, nor cover all ordinary FAILED paths. It therefore does not close the holes above.
- **S6:** The common boilerplate still says `HALT: INCOMPLETE` if any criterion fails (`.claude/skills/_shared/common-boilerplate.md:273`). Local repair instructions must overcome that default. Several current procedures instead repeat it.

Limits: this is a static caller-and-instructions audit, not a replay of 152 leaves. UNCLEAR is retained where source ownership, permissions, runtime cause or loop bounds cannot be established from the current code. Counts describe the grouped paths inspected, not a census of every possible exception in every enclosing skill.
