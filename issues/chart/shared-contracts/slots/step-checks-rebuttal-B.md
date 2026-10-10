# Step checks rebuttal B

Disagreements with `step-checks-merged.md`, read 2026-10-10. Code evidence comes from B's prior inspection on that date. No additional files read for this rebuttal.

## R1. M3 overstates when a missing producer is a static defect

A route input without an earlier producer can be an external prerequisite. It becomes a static defect only when the contract claims it is internally produced or omits a required internal producer. The existing analytics route cannot produce the three named values, but that fact alone does not make external `desired_state` invalid. A plan produced in a previous phase is external to execute. The owning fix must distinguish loading that plan, producing API results, and disabling API requirements on the declined branch.

Evidence: better-than-training, `.claude/skills/arch-create-analytics-config/SKILL.md:175-177` selects execution and declined import. `subroutines/apply/execute-api-sequence.md:9-23,49-71` declares unconditional inputs, disabled-API skip conditions and named sources. Inspected 2026-10-10.

## R2. Matching output keys does not establish intended availability

X1's derivation can silently convert an external input into an internal one when someone adds an earlier output with the same key. Rejecting duplicate producers addresses ambiguity between producers, but not whether the consumer should use a producer at all. It also cannot represent two consumers using different versions of a value after separate steps update it. Require an explicit external or producer-output binding at the consumer. Validate the binding against live route outputs so a drifting marker fails rather than silently changes admission.

Evidence: better-than-training, `.claude/hooks/validation/validate-handoff-schema.ts:408-438` already tries to distinguish externally required inputs from earlier outputs, including checking whether the key is required before the candidate producer. `.claude/hooks/types/contracts.ts:7-23` identifies inputs by local key and type, without an availability guarantee. Inspected 2026-10-10.

## R3. Typed returns and schema loading do not prove boundary enforcement

X2's “nothing crosses a dispatch” does not remove the producer-consumer boundary. Inline steps lack typed returns. Script annotations also cannot validate externally read data or prove that a consumer waits for successful production. File validation at the reader is sufficient for that file only if it happens before the consuming effect. Keep an actual runtime validation boundary for inline values and unvalidated script results. Reuse reader validation where it already enforces that boundary rather than add a redundant hook.

Evidence: better-than-training, `.claude/skills/_shared/common-boilerplate.md:61-92` executes prose subroutines inline. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:143-145,923-926` has a typed reader yet silently accepts the writer's incompatible artifact as an empty list. `.claude/skills/dev-build-emdash/scripts/launch-core.ts:208-223` performs a business write within preflight, showing that validation timing cannot be inferred from a step label. Inspected 2026-10-10.

## R4. X3 combines dispatch validation with an unproved removal of delegated planning

Checking declared additional dispatches can address #183. Scanning prose for literal `route:` tokens cannot establish that every dispatch was found or that a matching token represents a dispatch. Nor does that establish a need to delete delegated planning from all 39 skills. Retain the existing empty-route behavior, but require its concrete chosen plan to pass target, dependency and external-input checks before any real change. Remove a fallback only where the owning chart proves it conflicts with the supported execution contract. Pinning `deploy_action` needs the same local justification rather than becoming a general step-checks rule.

Evidence: better-than-training, `.claude/skills/_shared/common-boilerplate.md:85-92` explicitly supports empty routes selecting a concrete subroutine plan or whole-skill path. `.claude/workflow/scripts/contracts-verify.ts:715-795,1068-1085` already checks structured phase and extension route references. Inspected 2026-10-10. The merged file supplies no independent evidence that removing all delegated plans is necessary.

## R5. The existing verified-input check is affected by the timing change

X4 cannot leave `verified_inputs` wholly out of scope. Admission must not demand verification of a value that does not yet exist. I narrow my earlier wording: keep handoff `verified_inputs` about external admission inputs. Record internal validation at its execution boundary instead of later mutating the original handoff's list. Both checks must use the same availability classification.

Evidence: better-than-training, `.claude/hooks/validation/validate-handoff-schema.ts:1135-1155` requires `verified_inputs` for verifiable manifest entries and enforces required membership. The flattened manifest at `1319-1338` currently includes later-step requirements. Changing value validation without changing this classification can leave dispatch blocked by the second check. Inspected 2026-10-10.
