# Leaf draft review, slot B, 2026-10-10

Disagreements only. Reviewed both ISSUE indexes and all nine leaves' brief/design/readiness/state files. Evidence below is inspected draft/code, approved Taken material or direct schema validation, checked 2026-10-10. Draft paths are relative to `/home/ivan/.claude/jobs/006b0531/tmp/drafts/`. No draft or source was changed.

## F1. leaf-env-file readiness does not parse

**Evidence:** `akrogon/worktree-isolation/leaf-env-file/readiness.yaml:5` has bare `proofs:`. A real `readReadiness` invocation rejected it: expected array, received null. The other eight files parse. Live `akrogon/src/readiness.ts:75-80` requires arrays.

**Fix:** Write `proofs: []` when unused, then rerun the required readiness/preflight validation before handoff.

## F2. Missing env names acquire an unapproved dispatch refusal

**Evidence:** leaf-env-file brief criterion 3 refuses dispatch for any missing declared root key. Outside-inputs Taken 2a specifies filtered copying and generation lifetime, not a new repo-wide required-secret gate. The draft can stop unrelated checks because an optional key is absent.

**Fix:** Remove that criterion and define copying of present declared entries, preserving absence for consumer validation. If all declared entries must instead become mandatory, settle that policy explicitly and reconcile criterion 1 before handoff. Keep the no-secret-output requirement.

## F3. Wrapper order contradicts both the bootstrap criterion and the other design

**Evidence:** worktree-store brief criterion 5 refuses missing own node_modules **before setup**, while its design:45,49 installs before that guard. Its design:48 says guard then env wrapper; check-env design:48 puts run-check outside both guards. These are different executable orders, not merely overlapping files.

**Fix:** State one composition in both designs: run-check performs caller refusals and constructs env, then ancestor guard, lock/setup, own-node_modules guard, command. Rewrite criterion 5 so ancestor refusal precedes setup and own-modules refusal follows it. Name the integration owner. Parallel edits are acceptable only if each leaf's intermediate wrapper is runnable independently and neither requires an unlanded verb.

## F4. Cross-leaf schemas and base-run dependencies are conditional

**Evidence:** leaf-env-file design:16 reads check-env's schema but has no dependency. Base-run design:26 reads its generation “when present” while its brief promises that generation unconditionally; its state omits leaf-env-file. Worktree-reconciler design:58 consumes base-run records but leaves their implementation to whichever lands later. Base-run's owned surfaces do not accept that reconciler work.

**Fix:** Give `env:` one owner and make its actual consumer depend on it. Add leaf-env-file to base-run's prerequisites. Give the base-record schema/reader one producer and make reconciler depend on that output, or assign the complete reconciliation integration to base-run explicitly. Update both indexes, designs and states with the same acyclic ownership graph. Define caller leaf/slot, generation and relative-cwd transfer into the base checkout, rather than permitting an absent generation.

## F5. The base location guard checks the caller rather than the allocated target

**Evidence:** base-run brief criterion 5 says a run “from a location” with a dependency ancestor is refused. Worktree-store's guard resolves cwd's Git toplevel (design:45), while base-run must validate its not-yet-created store path before allocation (Taken 1a).

**Fix:** Expose a location-validation function taking the intended canonical target path, reuse it before worktree creation, and test that target. Keep the post-setup guard scoped to the created base. Do not substitute the caller's checkout for the target-location check.

## F6. Consumer output policy is left for the implementer to decide

**Evidence:** check-scratch design:29 owns allowed prefixes but says consumer-project effects are merely reported. Live `path-security.ts:98-108` permits `.temp` for real skill outputs. Outputs Taken names a guidance change, not a settled replacement for all consumer deliverable paths.

**Fix:** Limit this leaf to scratch-routing guidance and preserve permitted consumer-project paths. If removing those prefixes is intended, settle the replacement policy and enumerate its consumer changes before handoff. A report after implementation cannot resolve this scope choice.

## F7. A leftover sensor cannot discover the complete writer inventory

**Evidence:** check-scratch design:28 moves writers reported by a sensor run. Its own standing interpretation:23 admits the sensor misses create-then-delete writes. Existing fixed paths can also be rewritten without adding entries. The same leaf omits the selected size-fit closure reduction recorded under outputs Pitfalls, despite owning size-fit-copy.ts.

**Fix:** Supply the source/consumer inventory for blocking-check writers before handoff. Use writer-route tests for that inventory and the sensor as the backstop. Assign the size-fit source closure reduction explicitly, with proof that fixture behavior survives excluding generated installs/outputs. Do not define coverage as only what one sensor run reports.

## F8. Evidence export has no concrete operation owner

**Evidence:** check-env design:16 calls export the seat/writer's job; check-scratch design:16 calls it the seat/akrogon's job. Meanwhile run-check deletes scratch unconditionally. Outputs Taken requires logs and named evidence at the leaf holder before removal.

**Fix:** Assign check-scratch the per-writer kept-artifact inventory and export routes, and check-env the runner log/result destination and cleanup ordering. Specify caller-provided holders for root runs. Add observable evidence-survival criteria in those owners, including failure, rather than relying on unspecified seat actions.

## F9. Recording crash sweep has no caller, and partial construction escapes driver finally

**Evidence:** recording-consumers design:23 adds a sweep function without an invoker. Its interface returns a disposer only after construction. Live context-acceptance-consumer.ts:183-212 creates/extracts/installs before return; a failure there gives the driver no disposer.

**Fix:** Make the builder clean partial construction while holding the lane lock. Name the sweep entry point, its pass-time invoker and owned surface/dependency. Add a criterion that an interrupted driver is retired by that invoker. A callable but uncalled sweep does not implement the approved backstop.

## F10. Recording-stage proof and external operation rows are incomplete

**Evidence:** recording-consumers criterion 3 requires later drivers to run after cleanup, but design:19 offers existing stage-chaining assertions. Live composition capture.ts:153 invokes launchSkillSession. Its readiness has only archive P4, while the new builder also installs and uses flock. The fork proof table contains no flock operation proof. Root-influence's Bun `--no-install` route likewise has no corresponding recorded flag proof.

**Fix:** Define an executable proof of the actual stage-input/cleanup wiring, not an assertion on old recordings. Link P7 for the installer, add the missing actual operation/flag proof rows and record their limits. Where the sufficient proof invokes a live model, name its identity/trust inputs and required real call before handoff. Preserve the no-mock-auth rule. Do not defer an external-operation proof to the implementer.

## F11. Optimizer package containment is missing from the architecture

**Evidence:** root-influence brief criterion 4 refuses an outside package symlink. Design:27 realpaths the package and only tests whether its binary is inside that package. An outside symlink whose exported binary remains inside its external package satisfies that check.

**Fix:** Require the canonical package root to remain within the checkout's canonical node_modules, then enforce binary-within-package containment. Keep legal node_modules/.bun targets. State both checks in the design so criterion 4 is implementable.

## F12. The frozen fixture helper assumes lockfiles that do not exist

**Evidence:** copyfile-install design:28 requires every fixture's bun.lock and frozen installation. Read-only presence checks found no bun.lock in hero-small-h1, action-activation or version-migration. Existing fixture installers use ordinary bun install. P7 also measures 76.13 MiB exclusive, contradicting brief:10's unconditional “no extra disk” claim.

**Fix:** Assign lockfile creation/ownership for each converted installer, or explicitly select the existing installation contract per fixture without silently imposing an unmet frozen requirement. Keep copyfile and fresh-root cleanup. Replace the zero-cost claim with P7's measured limits.

No checks, captures, installs, lifecycle transitions or cleanup ran. Verification was read-only source inspection and readiness-schema parsing.
