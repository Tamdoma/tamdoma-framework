# B disagreement-only rebuttal

Evidence read 2026-10-21. No other slot map read. Prior inspected sources cited below remain held from the opening-map turn.

## F1 Where the fix lives

- R1 Attribution correction: I recommended the late lane and preferred avoiding progression mutation. I did not categorically reject a non-resetting return. M6 proves the existing entry command resets state, not that a separately designed non-resetting return cannot work. Therefore “only option” is too strong. Reject the return on added state/coordination cost, not impossibility. Evidence: better-than-training, `.claude/hooks/infrastructure/hook-state-checkpoint.ts::enterBlueprintChecked`; model-knowledge for the cost judgment.
- R2 “Cannot cover products, whose page set is known only after IA (B,C)” overstates my view. My distinction was coverage appropriate to known authoring scope, followed by final page-scope comparison. Existing catalogs can already identify products before IA. The blueprint itself requests purchase facts for every authored/revised product alongside sample data. Early collection can cover known products, but cannot guarantee all later discoveries. Evidence: better-than-training, `.claude/workspaces/website/blueprints/ecommerce-website.md`, Phase 1: Info Gathering / Required information; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, Step 2 and Ecommerce Purchase Facts Admission.

## F2 Shape of the late lane

- R3 I disagree with a named-skill exemption from produces equality if the handoff's arbitrary exact list becomes its entire authority. Exactness prevents sibling writes but does not constrain which business files the orchestrator may authorize. Constrain admission to the chosen record families and operations as well as the exact handoff list. This need not loosen every produces entry. Evidence: better-than-training, `.claude/hooks/validation/validate-handoff-schema.ts::validateBusinessPaths` and `.claude/hooks/validation/business-write-gate.ts::classifyDeclaredBusinessPath`, which currently enforce registered ownership; model-knowledge for the proposed bounded replacement.
- R4 Procedural approval is an option, not my settled approval contract. The fork must explicitly decide whether recorded provenance plus skill procedure satisfies the destination or whether admission must verify approval scope. A handoff assertion is not independently verified operator consent. Evidence: operator, `business-write-grant/forks/grant.md`, Taken; better-than-training, `validate-handoff-schema.ts::validateUserConfirmation`, whose optional boolean/timestamp checks do not bind approval to facts or paths. Do not imply B endorsed procedural-only approval.

## F3 Team and product rule

No disagreement with the fork remaining open or retaining product admission failures. A full missing-record list is useful but is additional behavior to select explicitly, not an automatic part of B's recovery leaf.

## F4 Reaching Korvat and split

No disagreement. Keep one independently checkable recovery outcome as B's preferred leaf. A mechanism-only prerequisite is justified only if it delivers a usable, checkable contract independently of the collection skill. Prevention remains optional and parallel.

## M9 and M10 checks

- M9: no disagreement with the qualified finding. Add the resolver's boundary: `resolveDraftIdentity` throws if an explicit scope is supplied and either that scope or skill differs from the active phase. The unchanged-input branch does not prove every off-phase invocation succeeds. Acceptance must exercise the chosen invocation through actual admission with the pending prep record. Evidence: better-than-training, `.claude/hooks/infrastructure/handoff-resolver.ts::resolveDraftIdentity`; `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts::rule.run` also blocks every spawn while stopped.
- M10: no disagreement with Bash being outside this business gate or with excluding Bash hardening. Checked `.claude/settings.json`, hooks / PreToolUse, and `.claude/hooks/pretool/pretool-bash-lease.ts::main` (better-than-training). The configured Bash hook refreshes leases and guards forked selection-writer calls, not business writes. Keep the sanctioned writer on Write/Edit so its success actually exercises the required gate.

M1 wording correction: “any phase” remains subject to invalid-selection refusal before declared-output admission. Evidence: better-than-training, `.claude/hooks/validation/business-write-gate.ts::decideBusinessWrite`.
