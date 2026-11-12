# Typed-entry rebuttal B

## Pick and N4

None. Keep a and the unchanged worker/refusal. Adding the short positional entry does not consume the N4 proposal to relax that refusal. Hiding existing entries remains a separate Needs decision with an explicit inventory.

## Log destination

- F1: accept no hard dependency on log-path-rule **if** this entry delegates to the same current orchestrator drafting procedure. Withdraw a required dependency under that scope. But the merge must not count the caller-chosen-path defect as removed already: at HEAD the resolver copies supplied outputs and marks an absent log destination MISSING; invoke-contract Step 5 tells the orchestrator to supply it. Referencing that one procedure avoids a second rule, but does not yet make the resolver generate the path. Prove a usable planner handoff under the current procedure and leave canonical generation owned by log-path-rule. Evidence: better-than-training, `handoff-resolver.ts:createDraftHandoff/applyPassThroughFields/draft`, `invoke-contract.md` Step 5, read 2026-11-12, HEAD `aeb0b7f825`.

## Other disagreements

- F2: remove “No active workspace: the entry stops with the resolver's own message.” The direct resolver does not require one. In a disposable root with the real planner skill and framework schemas, no `.spec` state/workspace, and literal operator_prompt plus a root-scoped log overlay, real `draft` returned `status:RESOLVED`, `missing:[]`. `resolveDraftBlueprintContext` exits for direct mode and `applyOperatorInvariantRefs` simply skips absent workspace. `mini-blueprint-plan.md` Plan Walking also names the root handoff location. Keep that supported root route; adding a workspace-required stop would be new behavior, not reuse of an existing resolver error. Evidence: better-than-training, named functions/runbook and local disposable probe, read/run 2026-11-12; temporary files removed, no repo writes or model calls.
- F3: the cited host list supports “aliases are not advertised there,” not the stronger claim that the host resolves typed names only from folders. An absent list entry does not prove manual `/alias` lookup fails. The framework hook would still reject an alias resolving to the handoff worker, so alias-only remains rejected regardless. Keep the alias-support limit explicit and use the real short entry; no alias probe is necessary for a. Evidence: better-than-training, D's host-list observation as quoted in merged notes; `skill-registry.ts:resolveSkillAlias`, `typed-entry.ts:main`; local compiled-host inspection/help from the blind notes, read 2026-11-12.

## Remaining evidence and pitfalls

None. Preserve literal request handling, explicit plan approval, the unchanged agent/worker contract, the no-pin/no-output inline entry, and the distinction between deterministic admission checks and an unapproved model-backed typed-run proof.
