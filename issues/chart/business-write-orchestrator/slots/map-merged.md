# Merged opening map: business-write-orchestrator (#333)

Sources: slots/map-A.md, map-B.md, map-C.md, read 2026-10-21. Tags name the slots whose map holds the line. Tier better-than-training (inspected repo code) unless marked.

## Shared facts

- M1 (A,B,C) `business-write-gate.ts` `decideBusinessWrite`: a subagent (non-empty `agentId`) writing a path that a live declared-output window lists is allowed in any phase, after from-client, symlink and lookalike refusals. Otherwise only `info-gathering` (any write) and `project-init` (blank Write to a missing path) allow. The main orchestrator session has no route after info-gathering.
- M2 (A,B,C) The window is built from `handoff.outputs.business_paths` (`hook-state-tracking.ts` `buildDeclaredOutputAuthority`), exact paths, 1-hour TTL (`DECLARED_OUTPUT_WINDOW_TTL_MS`). `validate-handoff-schema.ts` `validateBusinessPaths` with `classifyDeclaredBusinessPath` admits a path only when it exactly equals one of the dispatched skill's `produces` patterns.
- M3 (A,C) The late lane already works for exact declared files: `write-research-voc` writes `voc/research.md` and `facts/local.md` after info-gathering.
- M4 (A,B,C) No skill produces `team/overview.md` or `products/sample-products/<slug>.md`, so no dispatch can declare them today. Exact match also cannot cover per-slug product files.
- M5 (A,B,C) The ecommerce blueprint never collects team: Phase 0 business tree has no `team/` (local-business has one), Phase 1 asks only 2-3 sample products per department, exit check needs one sample. `write-content` Step 0.5 makes `team` mandatory for homepage/about and halts all of prep; a missing product record fails only that unit (`extract-unit-specs.md` Step 2.9). So ecommerce runs reach prep short of data by design.
- M6 (A,B,C) `enter-blueprint.ts --at` (`hook-state-checkpoint.ts` `enterBlueprintChecked`) refuses with open records, deletes prior dispatch records and rewrites the tuple with a fresh entry time, so a return to info-gathering re-arms every later checkpoint.
- M7 (A,B,C, operator tier) Prior decisions: #109 `business-write-grant/forks/grant.md` Taken: "no permissions for me to grant", no grant record, every phase but info-gathering denies. `owners.md`: business root holds only operator-owned facts. #179 `analytics-apply-declined`: a late-needed record was moved into info-gathering.
- M8 (B,C) Consumer delivery is `/admin-factory-update` (`bun run framework:update`); a framework merge alone does not unblock korvat.
- M9 (A, checked after the maps) Off-phase dispatch: `handoff-resolver.ts` `resolveDraftIdentity` returns the handoff unchanged when the skill is not the active phase skill, and `checkpoint-gate.ts` only matches phases whose skill equals the spawned skill. No refusal of a non-phase skill was found, but no test proves it either (C Q5).
- M10 (A, checked) The Bash tool path does not call `decideBusinessWrite` (no business check in `pretool/` besides `pretool-read.ts`), so the operator's `!` workaround and agent Bash writes sit outside this gate (C Q6). Out of this chart's scope unless a fork needs it.

## Forks

### F1 Where the fix lives

- Late declared lane (A as secondary, B recommended, C recommended): a dispatch in the current phase declares the exact missing record paths and a subagent writes them. Only option that reaches a run already past info-gathering without re-approval. Cost: reopens the "every other phase denies" line of #109 for one named lane (A,B,C).
- Prevention at info-gathering (A primary, C for statically known records, B optional): ecommerce Phase 0/1 collect team; checkpoint validator like `validate-photo-intake.ts`. Cannot cover products, whose page set is known only after IA (B,C); does not help korvat (A,B,C). Alone it fails the destination (B,C).
- Non-resetting return to info-gathering: rejected (A,B,C), M6.
- Soften consumers: rejected alone (A,B,C); A keeps "team optional for ecommerce" as a sub-question (F3).
- Operator grant or arming record: rejected unless #109 is reopened (A O2b, C O3); B asks for an approval authority the hook can verify.
- Slots differ: A leads with prevention, B and C lead with the late lane. All three accept the combination.

### F2 Shape of the late lane

- Writer (A,C): one named collection skill dispatched by the orchestrator as a subagent with exact `business_paths`. B accepts only if dynamic product paths, dispatch eligibility and approval are proven. Not `write-content` itself (C: halt owner should not be its resolver).
- Admission for per-slug product paths: C recommends exempting only that named skill from the produces-equality check, the handoff's exact list staying the authority. A notes pattern matching in produces would loosen every entry (A,C reject that). 
- Scope: create-only, enforced in the gate by an exists check like project-init (C); B wants addition-only versus correction decided explicitly. `PURCHASE_FACT_MISSING` (record present, fact absent) is outside #333's words (C).
- Approval: procedural. The operator supplies or approves the facts; the handoff carries the facts' source and the operator's approval, copied to the skill log (A per `no_customer_words_approval`, C option 2). B: an open window is not consent, and `validateUserConfirmation` (proceed boolean) does not bind consent to paths. The hook verifies paths, never truth (B,C).
- Window binding: `matchDeclaredBusinessOutput` matches any live window without caller identity, so a concurrent unrelated subagent could write a declared path (B R2). Window TTL 1 hour against 69 records (C R7).

### F3 Team on ecommerce and the product rule

- Add `team/` to the ecommerce template and required information, checked at the info-gathering checkpoint (A,C), or make team non-mandatory for ecommerce types (A sub-option). C Q1: which side is wrong.
- Products: keep the per-unit failure; prep should emit the full missing list in one pass so the operator answers once (C Q2). Writer and checker state one rule (A).

### F4 Reaching korvat

- Ship through release, operator runs `/admin-factory-update`, then uses the lane and reruns prep (B,C). Interim: the operator's manual write stays a named workaround for this one run, not evidence the lane works (B,C).
- Acceptance: a disposable fixture seeded at `content-writing-prep` with team and products missing: lane adds them, prep reruns, tuple, entry time and earlier checkpoints unchanged (B R4, C F4).

## Pitfalls

- P1 (A,B,C) Lane becomes a general bypass: exact paths, one named skill, create-only, negative tests for sibling paths, orchestrator writes, closed windows.
- P2 (B,C) Invented facts: the handoff names the source of each fact; review obligation, not hook-enforced.
- P3 (A,C) Intake and consumer drift again: team added to ecommerce intake, writer and checker share one rule.
- P4 (C) Placeholder record satisfies existence: completion is a prep rerun, not file existence.
- P5 (B,C) Phase detour loses approvals: no progression mutation; done-criterion checks tuple and checkpoints unchanged.
- P6 (B) Concurrent subagent uses another's window: decide whether to bind the window to the dispatch.

## Split proposals

- A: leaf `ecommerce-intake-requirements` + optional leaf `business-record-lane`, parallel.
- B: one late-record recovery leaf; intake parity leaf only if prevention chosen; korvat acceptance as an operator step.
- C: L1 lane mechanism, L2 collection skill and procedure (blocked-by L1), L3 prevention, parallel to both.
