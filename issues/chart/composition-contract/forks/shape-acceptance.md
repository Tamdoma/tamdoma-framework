# Accepted writer shapes

## Question
Q1: Keep strict writer patterns and rework compositions at design time, or accept named prose/list/table/framing/H3-row structures with explicit projections?

### Carries
- forks/authority.md answer.

## Findings
- B R04.
- Round 13 exchange (2026-10-06): A view slots/shape-acceptance-A.md, B blind round slots/shape-acceptance-B.md, merged slots/shape-acceptance-merged.md (B rebuttal F1-F3 applied), rebuttal slots/shape-acceptance-rebuttal-B.md. A and B agree on 1a 2a 3a. Settles fog A D6 if 1a is taken.
- Round 13 operator 2026-10-06 verbatim: "Overall, I want the content to be as dynamic as possible, meaning not everything should be pros. I'm good with having price lists, photo galleries, feature rows, etc. Are you counting that into the plan now How can we make sure that this happens and that the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | My comments: These rules have previously been built for weaker models. Now that Claude Opus 5.5 and Sunet 5.5 understand what needs to be done maybe we can simplify the whole thing and still make it work somehow. I put a lot of deterministic guardrails to make sure that the dumber models would stay on track. But look up anthropic documentation and see if we can actually remove some some deterministic machinery that makes these things stop and not go on."
- Shape slots/shape-acceptance-final-shape.md, B check slots/shape-acceptance-final-check-B.md F1-F10 applied. Open for operator (Round 13b): who fills the blocks, upstream dynamic content, standing function-vs-form rule.

## Taken
Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.
- Who fills blocks (1a): the extraction agent writes each component entry from the normalized authority sources, the component Props, overrides and image bindings, all injected into the worker's allowed reads (dev-extract-batch SKILL.md:21-24,51-57). No per-role regex projector. Every page unit is dispatched (script dependency and review-only rule retired, compute-content-batch-assignments.md:99-107). Authority Taken rules for ordered sources, scalar conflicts, canonical ownership and consumer IDs stay.
- Function checks after extraction: independent source inventory (comments and authoring metadata excluded) bound to consumer and payload fields, keeping relationships (price to service, step order, link targets, caption to image). A missing unit is a finding to repair or an operator disposition, never self-certified. Resolved N:1 unit bindings, missing/overlap/ambiguity fail. Props type fit. No blank shown value. Rendered check extended to typed payloads (render-paragraph-coverage INDEX.md:19-23,45-47). The 50%/90% key census (finalize coverage.md:59-64) is replaced for this purpose.
- Design time (1a from Round 13): the composer supplies a candidate binding per section and the same function check runs on it, across every page in a family, not 2-3 samples (template-composition.md:62-69). Build rechecks real output.
- Removed or turned into agent findings: SECTION_SHAPE_MISMATCH (extract-template-family.ts:438-447, only together with the new checks), writer-pattern selector as a gate. Pending their own forks under this lens: CTA position, background parity, Check 16 background substring, required eyebrow.
- Dynamic content (2a): writer chooses the structure the content needs (tables, feature rows, gallery framing, lists), wireframe role is a hint. write-content/kit/contracts.md:331-342 and kit/templates.md:289-296 change with the consumer contract. Writer guidance uses a few canonical examples, not a mandatory pattern table. Composer picks approved blocks around the written structure. A real library gap routes to the design owner, never flattened into prose.
- Repairs inside the leaf: section H2 kept when H3 follows directly (#165), anchor comments never content, hero found by declared role (finalize coverage.md:76-78), H1 never the subheadline.
- Saved data: downstream consumes the approved saved revision. Re-extraction shows a diff and reruns checks. No promise of identical regeneration. Byte-identical golden fixtures stay only for deterministic checkers (verify-extract-template-family-fixtures.ts:97-115).
- Pending pre-handoff measurement (chosen prototype, scratch code discarded): agent extraction on Stopsol's 21-page SERVICE family, measuring source preservation, rendered structured content, repair rate, tokens and elapsed time against the script.

Foreclosed: strict canonical patterns (2b, Round 13); per-role regex projectors as the extraction method (13b 1b); plan-decided format (13b 2b); self-certified omissions; flattening structured content to prose to fit a block.
