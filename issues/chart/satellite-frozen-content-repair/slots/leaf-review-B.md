# Leaf review B

Draft root: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a04b70cd-1859-40e2-9e07-fb87c957637b/scratchpad/leaves/`. File references below are relative to it.

## satellite-predeploy-dilutor-swap

**F1. Repair-loop wiring needs explicit ownership.**

File: `satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/design.md`, Owned surfaces.

Line text: “`.claude/skills/write-satellite-content/scripts/finalize-network.ts` `resolveCycleSite` and `scripts/update-units.ts` `isValidChoiceFile` only if criterion 4 shows the transition blocked.”

Failure: criterion 4 requires the actual content-review re-entry path to finalize, but the listed ownership covers only the finalizer's outcome function and choice validator. `verify-network.ts::main` emits repairs without invoking finalize. Its `repairBrief` copies pending outcomes, while `assemble-page.ts::swapContexts` requires applied outcomes to enter swap mode. The missing bridge may require verifier/assembly or worker-instruction changes, not just those two functions. The design's open question is legitimate, but must grant ownership to deliver its answer.

Replacement: “Own the existing content-verify repair/finalize integration needed for criterion 4, including `verify-network.ts::main`/`repairBrief`, `finalize-network.ts`, `update-units.ts`, and, only where required by the chosen transition, `assemble-page.ts` and the existing satellite batch/repair instructions. Open for the plan: choose the smallest integration that performs finalization on the actual re-entry path and preserves source binding across the intended body rewrite. No new lane or phase.”

**F2. Criterion 4 drops the binding requirement for valid evidence.**

File: `satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/brief.md`, Done-criteria 4.

Line text: “content-verify reporting no `dilutor_swap_pending` or `dilutor_choice_stale` item.”

Failure: those two findings can disappear while verification still reports stale evidence or manifest hashes. `verify-network.ts::checkPage` emits `body_hash_mismatch`, `anchor_judgment_body_mismatch` and `generation_missing` independently of `updateFindings`. The fork's Taken criterion explicitly requires valid evidence.

Replacement for that final clause: “and content-verify passes with no repair items, with the assembled evidence and weave manifest bound to the rewritten body.”

**F3. The known reject consumer failure needs an owned fix and observable criterion.**

File: `satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/design.md`, State and preconditions.

Line text: “Open for the plan: check each consumer's preconditions against an open entry on a never-deployed site with empty or dilutor-only ideas, and fix only consumers that misbehave”.

Failure: after the opener adds entries for every never-deployed site, rejecting any such site at the human gate changes behavior. `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts::rejectSatelliteGate` puts named open entries into `discard_sites`, persists that intent, then calls `discardUpdate`. `.claude/skills/admin-satellite-discard/scripts/discard-update.ts::discardUpdate` halts `UPDATE_BASELINE_MISSING` without a deployed snapshot. Rejection therefore leaves a recorded intent requiring an impossible discard. This is already a concrete consequence, not an unresolved reuse question. The fork requires pre-deploy discard to remain refused.

Replacement/addition: “Own `admin-satellite-reject/scripts/resolve-gate.ts::rejectSatelliteGate`. No-baseline entries use the pre-deploy halt/reject behavior and never enter snapshot discard or a recorded discard intent. Deployed-baseline entries retain existing discard behavior.” Add done-criterion: “Rejecting a never-deployed site with an open no-baseline entry records its halt reason and resolves the gate using the existing pre-deploy rejection behavior, without attempting snapshot restoration or recording that site for discard.”

## satellite-verify-body-h1

No disagreement.

## satellite-photo-keep-guard

No disagreement.
