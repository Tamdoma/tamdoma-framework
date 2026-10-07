# log-facts merged (Round 22)

HEAD 09f8b8047, 2026-10-06. Sources: slots/log-facts-A.md, slots/log-facts-B.md.

## Agreed facts (A,B)
- Scripts read Route, Coverage and deliverable bullets from log prose. Form rules: ## Summary heading, Coverage last, Route before Summary, exact heading "## Deliverables Created" (validate-log-route.ts:81-129,158-168, deliverable-verification.ts:36-89). Function rules: route resolves, outcome valid, residue names obligations, required outputs exist (A,B).
- Templates drift: design-shape-extraction-batch SKILL.md:67-84 has no Coverage, composition-slot-audit.md:126-134 has no Summary/Coverage (route already fixed). The shared template says "## Deliverables" while the reader wants "## Deliverables Created" (skill-log-template.md:23 vs deliverable-verification.ts:66) (B).
- Logs already carry machine frontmatter (status, result, written, failed, warnings, skill-log-template.md:1-11). validate-phase-sequence.ts:321,372 reads status success or partial (A,B).
- context-build.ts:203-238,278-281 does not inject the shared log doc. Positional skills and script writers do not go through the renderer (invoke-contract.md:129,133) (B).
- Handoffs carry declared outputs (outputs_written, work.items[].output_path, outputs.deliverable_dir), but nothing verifies them after execution. The directory scan sees only 20 direct files (deliverable-verification.ts:25,107-109) (B).
- A blocked verification emits only a WARN. Typing A gets no reply, and the notice queue drains before A is processed (userprompt-controls.ts:288-292) (A,B).

## Q1 · Where log facts live
- 1a (recommended, B; A moved from body facts on B's quoted-example and two-reader evidence): machine facts go in the existing log frontmatter (coverage with obligations, per-unit results where phase-outcomes requires them, actual local-plan references). One shared reader feeds both completion (skill-completion.ts:152) and phase-sequence. Requested route comes from the handoff. The body is free prose. One facts contract is injected through buildContext (slot rendering included) and delivered to positional skills and script writers through their own paths. Templates stop restating it. Missing or contradictory facts are unresolved, with a visible repair request. Old in-flight logs get an explicit conversion boundary.
- 1b (A's first view): Route/Coverage stay as body lines, the hook checks one valid value anywhere, and one shared reader replaces both heading-bound parsers. Smaller change. Text extraction must still separate facts from quoted examples, and new prose habits can make it ambiguous again.
- 1c: fix each template, keep the hook. The next template drifts again.

## Q2 · Deliverable list and blocked verification
- 2a (recommended, A,B): verify the resolved output obligations of the dispatched route and units plus handoff output paths, not log bullets. A directory is a directory obligation, not proof of its contents. Dynamic outputs come from the producer's structured inventory or unit outcomes. Log-only skills owe their log. The narrative deliverables section is for people.
- 2b: keep bullets as extra discovery with tolerant parsing. Faster for #130 but still trusts prose.
- Either way (A,B): a failed or unknown check is saved with origin, phase and evidence revision in the phase-outcomes triage mechanism. The background notice says it failed, which phase/skill, which paths, where the evidence is. Typing A gets a plain answer ("Approval cannot advance mockups-refine. Verification failed for final.html."). The notice drain must not swallow A (userprompt-controls.ts:288-292). The singleton pending gate (hook-state-tracking.ts:900-911) is not reused. Direct mode gets the same notice.

## Pitfalls (A,B)
- Composes with phase-outcomes close-rule, review-outcome and accepted-residue (per-unit results, accepted residue is not complete). No parallel acceptance store.
- Placeholder scanning stays with placeholder-scope.
- Tests: the exact #130 log, a missing declared output, a log-only run, nested/batch outputs, two failed attempts, A with no armed checkpoint, a scoped repair clearing only its own failure.

## Rebuttal applied
- F1: handoff.outputs paths are already checked after execution (deliverable-verification.ts:195-214 via posttool-core.ts:201) and stay. The missing check is resolved route outputs_written and unit obligations, including required directory contents (parity at validate-handoff-schema.ts:319-330 is containment only).
- F2: log-only skills owe their log and every declared route/unit/handoff obligation, whatever their output-type label (design-shape-extraction-batch SKILL.md:12 output-type log, :63 unit output_path).
- F3: 1c dropped as an option. Keeping the heading and last-line HALTs contradicts the carried standing lens.
