# Seeded Issue

## User Intent Snapshot

An operator reached the built-site client-review phase, whose purpose is to place an annotation widget on the client's real pages so the client can mark them up. The phase generated its review-enabled platform configuration, committed it, pushed it to the production branch, triggered a cloud build, and deployed the result — and only then discovered, from a live probe, that the widget was absent from every page under review. The generated configuration was well-formed and schema-valid, but it did not express the runtime routing behaviour the feature depends on, and nothing in the pipeline had checked that it did.

## Observed Symptom

Every gate up to the last one passed: the injected wrapper matched its canonical source byte-for-byte, the commit scope was exactly the one declared file, remote branch equality was proven before the build was triggered, and the build polled to terminal success and deployed at full rollout. The final gate — a live probe for widget injection — then failed, reporting zero injected scripts.

The wrapper was deployed and working correctly the whole time. A discriminating probe showed it: a request for a path backed by a built asset returned the page with no injected scripts, while a request for a path matching no asset returned the not-found page carrying exactly one runtime script and one widget script.

The cause is that the generated configuration named the worker entrypoint and bound the asset namespace, but omitted the key that places the worker ahead of asset resolution. On this platform, a request matching the asset manifest is served directly and the worker is never invoked. The keys that control this precedence appear nowhere in the skill at all.

The consequence is absolute rather than marginal. Every page a client reviews is an asset-manifest hit, so the widget could only ever appear on asset misses — the not-found page, which is the one page nobody reviews. The feature's rendering and the feature's own success gate were mutually unsatisfiable: review mode could never pass its own acceptance check on any real page, by construction.

## Expected Behavior

A configuration generated for an external runtime should be verified to produce the behaviour it is generated *for*, not merely to be well-shaped. The renderer's intent is "the worker handles requests for these pages"; the platform requires a specific opt-in for that to be true; the pipeline should not be able to emit a configuration that fails to express its own intent.

That verification should happen where the defect is determinable. This one was fully visible in the rendered artifact, statically, before anything was written to disk — let alone committed, pushed, built, or deployed.

Where a phase has a defining success condition, that condition should be reachable by the configuration the phase itself generates. A gate that the generator makes unsatisfiable is a contradiction in the phase, not a runtime failure.

## Violated Intent

Verification exists so that failures surface early and cheaply. Here the ordering inverted it: the only check capable of catching the defect ran after four outward-facing, hard-to-reverse actions. The pipeline spent a commit, a push to the production branch, a cloud build, and a full-rollout deployment to discover something derivable from a local string comparison.

Worse, every one of those steps reported success. Their green results were accurate but irrelevant — they measured shape, provenance and delivery, never fitness for purpose. A long chain of passing gates preceding a failure of the one thing the phase exists to achieve gives false confidence in exactly the interval where the operator is least able to intervene.

The failure also leaves the workspace dirtier than an early refusal would: review-enabled configuration committed, pushed, and live, plus modified local state, all requiring deliberate reversal rather than simply never having happened.

## Why This Is Systemic

The gap is structural, not a forgotten key:

- The renderer produces its output by spreading the static shape and adding entrypoint and binding fields. Nothing in the pipeline compares the rendered result against the platform semantics it is meant to invoke, so any behaviour-bearing key can be omitted silently.
- The artifact's validation is shape-only. A configuration that is schema-valid and behaviourally inert passes every static check the framework applies.
- The only behavioural check is a live probe requiring a deployed site, so behavioural correctness is structurally unobtainable before the side effects that deployment entails.
- The phase's success condition and the phase's generator are authored independently with nothing binding them, so a generator change can render the gate unsatisfiable without any test noticing.
- The same shape recurs wherever the framework generates an artifact for a runtime, service, or tool it does not control: correctness is asserted against the artifact's own schema rather than against the consuming system's semantics.

This install already carries a seeded issue describing an artifact generated for a named external consumer and never validated against that consumer's contract before delivery. This is the same defect class against a different consumer — a configuration generated for a cloud runtime, never validated against that runtime's routing semantics. A third seeded issue against this same skill describes a different fitness-for-purpose failure in artifact generation. Three instances in one skill indicate the pattern, not the instance, is what needs addressing, and the three should share vocabulary.

## Broken Systemic Contract

The contract as relied upon: "a generated artifact that passes validation will do what it was generated to do."

The contract as implemented: "a generated artifact that passes validation is well-formed." Fitness for the consuming system's semantics is asserted by the author and checked by nobody.

A second contract is broken alongside it: "verification runs before irreversible actions." Here the only meaningful verification runs after them, so the framework's own gate ordering guarantees that this class of defect is always discovered at its most expensive point.

## Scope Of The Problem

- Every project on this install using built-site review; the defect is deterministic and universal, not environment-specific.
- Every generated artifact intended to drive an external runtime whose semantics are not encoded anywhere the framework checks.
- The gate-ordering model, which places the only behavioural check after commit, push, build, and deploy.
- Phase success conditions that are authored independently of the generators expected to satisfy them.
- Halt evidence: the failing build's identifier is not recorded, so the run that failed cannot be re-inspected from what the framework itself wrote. The evidence schema admits a build identifier only for a different action's recovery path and forbids extra properties, so recording it is not merely omitted but unrepresentable.

## Recommended Direction

Introduce verification of the rendered artifact against the consuming system's semantics, executed before any side effect. For a configuration whose purpose is to place a handler ahead of asset resolution, that means asserting the rendered object actually expresses that precedence — a check available locally, at zero cost, on the in-memory value.

Bind phase success conditions to the generators meant to satisfy them, so that a rendering which cannot satisfy its own gate fails at authoring time rather than at deployment time. Where a phase declares a behavioural gate, a corresponding static assertion should exist over the artifact that gate depends on.

Reorder the pipeline so behavioural preconditions that are statically determinable run before writing, committing, pushing, or deploying. Reserve live probes for what genuinely requires a deployment, rather than using them as the first line of defence for defects visible in a local value.

Encode the platform's behaviour-bearing keys somewhere the framework can check, so their absence is detectable rather than invisible. Silence about a key that changes runtime routing should not be indistinguishable from a deliberate default.

Extend halt evidence to carry the identifier of the operation that failed, so a failed run remains investigable from the framework's own artifacts.

Coordinate vocabulary with the sibling issues already recorded against artifact generation on this install, so consumer-contract validation, producer-side reconciliation, and runtime-behaviour verification do not land three competing sets of terms for one family.

## Acceptance Criteria

- A rendered configuration that cannot produce its phase's required runtime behaviour is rejected before any file write, commit, push, build, or deployment.
- The behavioural precondition is asserted statically over the rendered value, not only through a live probe of a deployed site.
- Regression coverage locks both directions: the behaviour-bearing key present where required, and absent where it must not appear. The presence test must fail against the unfixed renderer, or it proves nothing.
- A phase's declared success gate is reachable by the artifact that phase generates; a generator change that makes the gate unsatisfiable fails a test.
- Live probes remain in place for what genuinely requires deployment, and are not the sole guard for statically determinable defects.
- Halt evidence records the identifier of the failing operation, so the run can be re-inspected from framework-written artifacts alone.
- A failure of a statically determinable precondition leaves the working tree unmodified.

## Constraints And Exclusions

- Do not remove the live probe. Deployment-time verification remains necessary; the change is to stop relying on it as the first detector of defects visible earlier.
- Do not weaken commit-scope, byte-equality, or remote-equality gates; they were correct and are not implicated.
- Do not apply the behaviour-bearing key outside the mode that requires it; the non-review rendering must remain unchanged, and downstream proofs that depend on the non-review shape must keep working.
- The specific missing key has already been fixed and regression-tested; that fix and this project's unblocking are local remediation and out of scope.
- The evidence-identifier gap is recorded here because it obstructed diagnosis of this same failure; if planned separately it should not be dropped.

## Sanitized Evidence Summary

A workspace ran the first pass of its built-site review phase. Wrapper byte-equality, single-file commit scope, remote branch equality, build success, and full-rollout deployment all passed in sequence. The final gate, a live probe for annotation-widget injection, reported zero injected scripts and halted.

A discriminating probe of the deployed site distinguished the cause: a path backed by a built asset returned the page with no injected scripts, while a path matching no asset returned the not-found page carrying exactly one runtime and one widget script. The injected wrapper was therefore deployed and correct, and was simply never invoked for asset-backed routes.

Reading the renderer showed it emitting the worker entrypoint and the asset binding but no key placing the worker ahead of asset resolution; the keys governing that precedence were absent from the entire skill. Since every page under review is an asset-manifest hit, the widget could only ever appear on the not-found page — so the phase's rendering and its own success gate were mutually unsatisfiable, deterministically, for every project.

The defect was fully determinable from the rendered configuration before any side effect, yet was discovered only after a commit, a push to the production branch, a cloud build, and a full deployment. After the halt, the failing build's identifier could not be recovered from the framework's own evidence.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/dev-cf-workers-deploy/SKILL.md
- .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts
- .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts
- .claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs
- .claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md
- .claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json
- .claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json

## Doc/Code Tensions

- The review-deploy subroutine documents exactly-once runtime and widget probes as blocking acceptance, while the renderer it depends on emits a configuration under which the wrapper is never invoked for asset-backed routes; the documented acceptance condition is unreachable through the skill's own rendering (diverged).
- The skill describes review mode as wrapping the asset response at serve time, but the generated configuration does not request handler precedence over matched assets, so the described serve-time wrapping does not occur on any page that exists (diverged).
- The keys governing handler-versus-asset precedence on the target platform appear nowhere in the skill, so the framework has no surface on which their absence could be detected; behaviour-bearing configuration is unrepresented rather than defaulted (diverged).
- Halt evidence declares a build identifier only within a different action's recovery object and forbids additional properties, so the failing build identifier for this action is unrepresentable rather than merely unrecorded (confirmed).
- The injected wrapper itself matches its documented contract: it fetches through the asset binding, returns non-HTML responses untouched, and removes prior tags before appending, which is what makes exactly-once injection hold once it is actually invoked (confirmed).
