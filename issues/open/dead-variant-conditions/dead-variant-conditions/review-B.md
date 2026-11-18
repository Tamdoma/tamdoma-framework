# Review B: dead-variant-conditions

Date: 2026-11-18. Phase: check.review, initial blind review.
Base: `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4`.
Reviewed head: `3f38e5bd8b023d31444c2c0af5bd1d71a9536728`.
Verdict: **ready**. No Fixes, Nits, or operator actions.

## Scope and contracts

Read the brief, design, plan, implementation report, reference index, skills/hooks area entry points, skill-shape contract, and handoff-schema receiving-contract documentation. Inspected the complete base-to-head diff and affected resolver, validator, receiving-manifest, scanner, and test-harness paths. Did not read the peer's review or contact the peer.

- C1: The diff deletes exactly 6 write-content, 7 dev-build-astro, 1 design-create-design-system, and 9 dev-lens-connector dead variants. The blueprint variant is unchanged. Emptied variants keys and the connector's emptied inputs block are removed. No receiver changes or context-loading-map changes occur. Connector Startup step 4 now points at every selected subroutine's own front matter inputs, as D3 requires.
- C2: Receiving contracts remain owned by route subroutines. `resolveReceivingManifest` selects the first route entry's manifest, with the documented skill-manifest behavior when no receiving inputs exist. The validator rejects both handoff.subroutines and inputs.subroutines. The connector's doctor and provision manifests and the design-system apply-change and content service-page manifests corroborate the retained receiver ownership.
- C3: The four manifests remain valid. dev-build-astro loses 39 lines and remains within its 500-line limit. Only the four owned skill documents and the planned test file changed. No AREA.md changed. No documented behavior changed beyond correcting the connector's stale input pointer and deleting unreachable declarations.

## Verification evidence

Read the cited logs through `akrogon log`. Existing evidence is current, so no check was rerun.

| Proof | Kept result under implementation/ |
|---|---|
| C1 when-key listing | `check c1-when-grep: 0`, `check-c1-when-grep-1795009222386-3050655.log`. Only dev-build-astro's blueprint condition remains. |
| C1/C2 focused cases | `check test-dead-variants-green: 0`, `check-test-dead-variants-green-1795009228619-3054579.log`. Both planned cases pass. |
| Manifest validity | `check manifest-validity: 0`, `check-manifest-validity-1795009246373-3081009.log`. Four empty error lists. |
| Skill shape and line limits | `check skills-scan: 0`, `check-skills-scan-1795009246809-3081954.log`. 98 compliant, zero failures or regressions. |
| Complete planned binding test file | `check bindings-test-full: 0`, `check-bindings-test-full-1795009250567-3086608.log`. 26 pass, zero fail, including both new cases. |
| Configured checks | Verify receipt `be0f7dce-1761-4910-8bf8-e9fee53d4b76` in `issues/verify-runs.jsonl` names the exact reviewed SHA and tree `48bc7cc5bf99265fbca1f6791df3a2194fd571ce`. Setup and cheap exit 0. `check cheap: 0`, `check-cheap-1795009283794-3095762.log`. |

The natural-red logs `check-test-manifest-dead-variants-1795008984939-2904633.log` and `check-test-scan-dead-variants-1795008985682-2904870.log` show the forbidden subroutines key and four undetermined design_system_path findings respectively. The earlier missing-js-yaml attempt is not criterion evidence; installation and the completed red/green runs supersede it. Worker greps returning 1 mean no match, not failing configured checks.

The test file was committed at `99071519e5` before implementation, and its committed blob remains the frozen blob `ed0d5cd4d4f8945f8e072357f5e6be03148ff749`. All head proofs ran after the final product commits. No later test, helper, fixture, runner, configuration, or lockfile change invalidates them. No planned test was skipped, disabled, or replaced. The focused run filters to the two cases, while the separate planned full-file run exercises all 26. No proof-command correction was recorded or needed.

## Binding comparison

Independently compared the JSON arrays returned in the saved base and head scans, rather than relying on counts alone:

- Base `check binding-scan-base: 0`, run `96281139-c97c-469d-b060-df8be42de38e`, `check-binding-scan-base-1795008746616-2860068.log`.
- Head `check binding-scan-head: 0`, run `54bb383b-0301-4f60-a37d-11843cd93945`, `check-binding-scan-head-1795009234832-3061078.log`.

| Returned array | Base | Head | Exact difference |
|---|---:|---:|---|
| classes | 185 | 181 | Four design_system_path producer entries removed. |
| walkFindings | 6 | 2 | Four matching PRODUCER_PHASE_AFTER, producer-only-later, undetermined entries removed. |
| violations | 0 | 0 | None. |
| blockedFindings | 0 | 0 | None. |
| operatorFindings | 2 | 2 | None. |
| compositionFailures | 0 | 0 | None. |

For both removed sets, the exact blueprint/phase/route/key/class-or-code/producer prefixes are:

```text
landing-pages/advertising-landing-page|design-system|default|design_system_path|producer / PRODUCER_PHASE_AFTER|design-create-design-system
website/ecommerce-website|design-system|default|design_system_path|producer / PRODUCER_PHASE_AFTER|design-create-design-system
website/local-business-website|design-system|default|design_system_path|producer / PRODUCER_PHASE_AFTER|design-create-design-system
website/national-brand-website|design-system|default|design_system_path|producer / PRODUCER_PHASE_AFTER|design-create-design-system
```

Every head array has zero added entries. Both excluded active content_path operator findings remain unchanged. The selected-phase and producer filtering matches D5 and the live scanner's blueprint-resolution boundary. The eight removals are exactly the dead design-system variant branches named by C2.

## Test-Change trailers

The only trailer in `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4..HEAD`, on `99071519e5d8f63e90e5dfa684871439d3aa95c6`, is:

```text
Test-Change: .claude/hooks/tests/producer-consumer-bindings.test.ts adds two live cases for the dead-variant-conditions done-criteria; no existing expectation changed
```

The path matches `src/test-files.ts` by both its tests directory and .test.ts basename. The cited brief outcomes C1 and C2 justify the two new cases. Existing assertions, fixtures, and expected outputs are unchanged. The import additions expose the existing real registry, front-matter, path, and selectable-phase boundaries. The tests call the real scanner and manifests without mocking the unit under test or judging model-written prose. Startup wording is reviewed by this seat, as planned.

## Grants and lessons

The plan declares no paid or live operations. Leaf check logs and the matching issues/timings.jsonl entries contain only local checks, including worker probes. No covered launch, count line, grant overrun, abandoned capture pair, or unexplained paid activity was found. No lessons were removed, and this review holds no reusable Nit requiring a lesson entry.
