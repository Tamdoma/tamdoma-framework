# Slot B disagreement-only rebuttal: progression

Checked 2026-10-27 at HEAD `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. Read the merged notes and repository source only for this exchange.

## F1. Q2: ROUTE_KINDS plus a consistency test is still a second repair authority

**Point:** I still disagree with determining the worker's repair behavior from membership in `ROUTE_KINDS`, then adding `repairs_with` to the template so an agreement test passes.

**Why:** `ROUTE_KINDS` declares which findings an adapter can map. The effective phase's `repairs_with` declares whether progression uses a repair producer. These are different facts. The proposed test enforces agreement in checked-in examples but does not make adapter capability answer the phase's actual progression contract. The template currently specifies no repair producer for development-render-verify. Adding one changes its workflow instead of making its failed non-repair verification block. The runtime phase model permits this configuration.

Keep the minimal result correction, but derive its repair/non-repair distinction from the resolved phase declaration. That does not require a new handoff field or registry: expose/read the existing phase property once. A consistency check may validate that a declared repair gate has adapter support. It should not force every adapter-supported phase name to become a repair gate.

**Evidence:** `better-than-training`, inspected 2026-10-27: `.claude/skills/_shared/scripts/gate-repairs.ts:20` maps phase names to allowed finding kinds; its adapter input carries a phase, not the effective phase declaration. `.claude/hooks/infrastructure/phase-actor.ts:301` normalizes `repairs_with` as optional, and `parseEffectivePhases` at `:559` composes baseline and selected extension phases. `.claude/workflow/scripts/advance-phase.ts:830` determines repair-close requirements from `fromPhase.repairs_with`. `.claude/workspaces/global/blueprints/_template.md`, **Sub-Phase Conventions**, declares development-render-verify without it. `test-verify/SKILL.md`, **Step 4: Write the Verification Log → Repairs epilogue (every route)**, uses table membership instead. These consumers currently answer the same progression question differently.

## F2. Q3: mutable handoff-only identity does not guarantee unrelated work cannot clear a break

**Point:** I still disagree with discarding preserved attempt identity as unnecessary. I do not insist on moving the normalizer if handoff worker comparison is otherwise equivalent. The disagreement is which attempt's facts are authoritative.

**Why:** The repository already records admission-frozen `work_identity`, including worker, blueprint, bindings, phase entry and units, and preserves it before replacing a window. Reading the current handoff alone can redefine an older break when the path is reused or edited. Comparing blueprint name, phase name and unit labels alone also cannot distinguish recorded different walks with the same names. Using existing frozen fields where present does not require a new identity store or lifecycle mechanism.

Use the originating retained attempt's identity/scope where available, compare the relevant work dimensions rather than full handoff-path equality, and keep the existing legacy read only where the required origin identity is actually provable. Ambiguity cannot establish replacement. Apply the identity/scope conditions to same-window candidates too: the current implementation bypasses them there. The merged blanket statement that missing handoff/skill keeps a break live is true only of the cross-window branch today.

**Evidence:** `better-than-training`, inspected 2026-10-27: `.claude/hooks/pretool/declared-output-window.ts:25` captures identity at admission. `.claude/hooks/infrastructure/hook-state-core.ts:376` explicitly defines it to distinguish reused paths across workers, phase entries and walks. `.claude/hooks/infrastructure/hook-state-tracking.ts:401` preserves that existing record and unit scope. `.claude/hooks/infrastructure/residue-triage.ts:640` reparses the fact's current handoff and only checks skill/blueprint/phase/unit coverage inside `key !== fact.dispatch`; a same-window candidate can reach eligibility without those checks.

## F3. Q3: attemptEvidenceClear does not by itself prove a passed-or-accepted candidate

**Point:** The merged candidate rule says blocked attempts cannot replace a break while retaining `attemptEvidenceClear` as the eligibility proof. That helper does not establish the stated rule.

**Why:** `attemptEvidenceClear` immediately returns true when `failure_evidence` is absent. It does not inspect `completion_outcome`. Finalization records a blocked completion without necessarily adding failure evidence. Both the hard-break replacement reader and the proposed record-supersession reader must honor an explicit blocked outcome. Preserve the existing exception for actual current accepted residue. Absence of failure text alone is not that acceptance proof.

This is a condition in the replacement readers already being changed, not a request for a new subsystem or general failure-handling cleanup. Keep legacy behavior for records lacking the newer outcome field only where their existing evidence establishes eligibility.

**Evidence:** `better-than-training`, inspected 2026-10-27: `.claude/hooks/infrastructure/residue-triage.ts:574` (`attemptEvidenceClear`) returns true on absent failure evidence; `hardBreakReplaced` collects candidates without their completion outcome. `.claude/hooks/infrastructure/hook-state-tracking.ts:743` (`finalizeDispatch`) sets `completed_at` and `completion_outcome` independently of failure evidence. `.claude/hooks/posttool/skill-completion.ts:916` passes the final blocked/passed result to that operation. `.claude/workflow/scripts/advance-phase.ts:226` (`recordSuperseded`) likewise treats completion plus absent failure evidence as clean.

**Measured evidence:** `better-than-training`, 2026-10-27, Bun 1.4.4, read-only call to existing `hardBreakReplaced` with in-memory state. A same-window candidate opened/completed after the break, with `completion_outcome: blocked`, an unrelated worker, no failure evidence and a missing handoff returned `true`. No file or hook state was created. This directly disproves the combined missing-evidence/blocked-candidate protection stated in the merged notes. It is a synthetic API probe, not a consumer replay.
