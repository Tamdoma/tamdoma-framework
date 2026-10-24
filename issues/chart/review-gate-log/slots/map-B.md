# Independent map B: review-gate-log

Date: 2026-10-21. Blind review: no other slot files read. Only this return file changed. This is a code-backed territory map, not an implementation or runtime acceptance claim.

## Findings and destination

- **F1:** The reported mechanism is present. The verifier writes only a JSON status object after `runPerNetwork`, with no skill identity. JSON conversion deliberately returns `skill: ''`, and contextual parsing rejects it. The completion hook supplies handoff context and turns that exception into `LOG_FACTS_UNRESOLVED`. Evidence: E1–E3.
- **F2:** Repair dispatch and phase closure apply different checks. Repair reads facts with null context, so the JSON stamp becomes DONE. Closure requires a completed admitted record, failure clearance, a receipt bound to the selected handoff, and no remaining repairs. Evidence: E4–E5.
- **F3:** Tighten the destination wording: exit 0 means verification execution completed, including runs that discover repairable findings. Only a clean completion with an accepting envelope can close the phase. The intake itself reports both nonempty and empty repair runs reaching exit 0. Evidence: E1, E5, E7–E8.

Recommended destination: the verifier owns a context-valid completion log on successful execution. Nonempty repairs remain dispatchable but prevent phase closure. A subsequent clean, accepting run clears earlier closed failures through existing supersession, without editing hook state.

## Material forks

### D1: Which component owns the contract correction?

**Pick:** Write canonical facts frontmatter in `verify-rendered-review.ts`, preserving the existing JSON stamp as body data. Required facts are `skill: test-audit-satellite-network`, `result: DONE`, and `coverage: complete`. No invented unit ids. Keep writing after STATUS succeeds. Update the route's input description and success step to describe the completion contract rather than an unspecified stamp.

Reason: the script already owns this exact output, and the worker is instructed to run it. A sibling gate already writes facts frontmatter. This removes the producer/consumer mismatch without changing the parser. Cost: one producer change, a narrow instruction correction, and regression proof. Evidence: E1, E3, E6, E9.

Rejected options:

- **O1:** Require the worker to rewrite the log after the script. Small code cost, but adds a second writer and a model-dependent step to deterministic completion. Later reruns can overwrite the correction. The reported workaround establishes feasibility, not a durable ownership rule. E8.
- **O2:** Infer the missing skill from dispatch context or bypass contextual validation for JSON. Broadens acceptance for every script log and lets a wrong or unrelated log acquire the expected identity. Existing tests explicitly require contextual rejection. E2, E10.
- **O3:** Add `skill` to the JSON object only. The current converter discards that field and still returns an empty skill, so this does not fix the actual consumer. Supporting a new JSON contract adds parser scope unnecessarily. E2.

### D2: What does DONE mean when reviews require repairs?

**Pick:** DONE records a completed verification run, regardless of repair count. Preserve repairs in the bound envelope and let acceptance reject nonempty repairs.

Reason: otherwise the repair lane refuses the very run that supplies its repair work. The sibling content verifier also distinguishes completed checks with findings from operational halts. Cost: explicit positive and negative acceptance criteria, with no acceptance-rule change. E4–E6.

Rejected options:

- **O4:** Mark a completed run FAILED or PARTIAL whenever repairs exist. Repair consumes only nonfailed, nonresidue facts, so this blocks normal repair dispatch. E4.
- **O5:** Make every exit-0 run advance. This bypasses the gate's central obligation to resolve findings before moving to the human gate. E5.

Lifetime pitfall: the gate log and the repairs receipt answer different questions. Preserve separate execution and acceptance meanings instead of collapsing them into one status.

### D3: Repair historical records or rerun through the lane?

**Pick:** Use a new admitted run after the earlier failed record closes. Leave `recordSuperseded`, completion validation, and acceptance unchanged.

Reason: supersession already accepts a later clean completed run of the same skill, blueprint, and phase, opened after the failed record completed. Fixing the producer enables that path. Cost: one real rerun on an affected consumer, plus bounded state-transition proof. E5.

Rejected options:

- **O6:** Clear old `failure_evidence` or relax supersession. Hides actual failures and weakens unrelated phases. No evidence that the existing rule is wrong.
- **O7:** Treat an edited historical log as automatic completion recovery. Existing records may retain transcript or failure evidence, as reported. A log edit alone does not prove a fresh successful handback. E8.

Lifetime pitfall: an overlapping retry opened before the earlier attempt closed will not supersede it through this rule. The recovery procedure must use the existing ordering requirement, not promise every retry clears history.

### D4: Fix this writer or migrate all JSON audit logs?

**Pick:** Limit this work to the rendered-review completion log and its route instructions. Keep internal comparison and STATUS log paths distinct.

Reason: audit-core has other JSON writers, and this verifier calls comparison with its own nested log path. Changing all those formats would affect independent callers and expand the consumer audit. Cost: this defect closes without solving every script-log contract mismatch. E7.

Rejected option **O8:** Migrate all audit-core writers or introduce a generalized logging layer here. That requires its own route/caller evidence and broader compatibility proof. The existence of similar JSON output does not establish every invocation is a contextual skill completion.

Lifetime pitfall: other dispatched audit routes may have the same incompatibility. Record that as a separate question, not as permission to change them in this leaf.

## Questions for the door

- **Q1:** Does the supported rendered-review handoff ever carry `work.items`? Context requires exact unit coverage. An empty/default units list is valid only for a dispatch with no units. Verify the real gate handoff before locking that assumption. E2–E3.
- **Q2:** Are any consumers outside the inspected surfaces parsing the entire gate log as JSON? Preserving the JSON object in the body retains its data, but changes the whole-file format. The known repair reader already handles facts frontmatter. This compatibility question is not answered by the successful workaround alone.
- **Q3:** Does recovery need to cover an unfinished historical failed record? Current supersession requires `completed_at`. The observed closed-record case is supported, but automatic healing of an unfinished record is a separate requirement. E5.
- **Q4:** Which audit-core routes are dispatched directly with their JSON output as the completion log? This is useful follow-up evidence for D4, not a blocker for the narrow producer fix. E7.

## Proof to lock before implementation

- **A1:** Show the actual producer's emitted log parses with the real dispatched skill context, preserving the stamp's gate identity and repair count. Reproduce failure before the change. A hand-authored valid string proves only parser behavior, not this writer's wiring.
- **A2:** Prove a completed run with repairs remains usable by the existing repair consumer and cannot close the phase. Prove an empty bound receipt and clean record do close it. Include a prior closed failed record to exercise supersession.
- **A3:** Prove an operational halt does not produce a fresh DONE completion. Keep existing stale-review/coverage/merge halts intact. Use existing fixtures and invocation helpers where available, with no browser or live model call needed for this log contract.

The inspected verifier test currently exercises merge and menu-evidence functions, not completion-log output. Extend proof at the real output boundary rather than adding another parser-only assertion. E11. Do not broaden this leaf into transactional output cleanup: the envelope currently lands before STATUS, so the route's blanket statement that no file is written on any HALT is stronger than the observed write order. E1, E9.

## Evidence ledger

All inspections dated 2026-10-21. “Better-than-training” means directly inspected local source or instructions. No external practitioner source was consulted. Recommendations and lifecycle costs are consultant judgment based on these inspections.

| ID | Tier | Evidence |
| --- | --- | --- |
| E1 | better-than-training | `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:442` merges findings, `:471` writes the envelope, `:493` renders STATUS, `:501` writes the JSON-only completion stamp, `:523` prints successful execution counts. |
| E2 | better-than-training | `.claude/hooks/infrastructure/log-facts.ts:178` checks skill and unit context, `:331` converts JSON and `:363` returns empty skill, `:366` parses canonical facts and applies context. |
| E3 | better-than-training | `.claude/hooks/posttool/skill-completion.ts:303` reads with dispatch context, `:319` records unresolved facts, `:330` skips verification when vetoed. `.claude/hooks/infrastructure/log-facts.ts:458` defines required facts and exact unit semantics. |
| E4 | better-than-training | `.claude/skills/_shared/scripts/batch-lane.ts:429` binds receipt identity, `:433` binds directory, `:443` reads the gate log, `:447` parses without context, `:448` rejects FAILED/residue. |
| E5 | better-than-training | `.claude/workflow/scripts/advance-phase.ts:226` defines chronological same-skill/blueprint/phase supersession. `:495` selects the latest record, `:509` requires completion, `:512` checks failures, `:531` binds the envelope, `:566` rejects repairs. |
| E6 | better-than-training | `.claude/skills/write-satellite-content/scripts/verify-network.ts:1262` explains execution completion versus operational halt and `:1265` writes canonical facts. |
| E7 | better-than-training | `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:479`, `:521`, `:836`, `:857`, `:1580` write JSON logs for other outcomes/routes. `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:143` constructs the nested comparison handoff with a distinct log at `:155`. |
| E8 | operator/reporter evidence, not independently replayed | `issues/chart/review-gate-log/INTAKE.md:34` reports the exact hook error, `:65` reports three runs, `:73` reports the successful frontmatter workaround and transition. The intake's embedded report is unverified runtime evidence. |
| E9 | better-than-training | `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md:18` describes the stamp destination, and `:46` (Process step 6) assigns the success outputs to the script. |
| E10 | better-than-training | `.claude/hooks/tests/log-facts.test.ts:409` tests context-free JSON conversion and `:420` explicitly expects contextual JSON rejection. |
| E11 | better-than-training | `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts:7` imports only merge/menu helpers. Existing tests start at `:30`, `:51`, `:66`, `:81`, `:97`. |
