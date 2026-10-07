# shape-acceptance: final shape after operator answer (Round 13)

## Operator 2026-10-06 verbatim
"Overall, I want the content to be as dynamic as possible, meaning not everything should be pros. I'm good with having price lists, photo galleries, feature rows, etc. Are you counting that into the plan now How can we make sure that this happens and that the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | My comments: These rules have previously been built for weaker models. Now that Claude Opus 5.5 and Sunet 5.5 understand what needs to be done maybe we can simplify the whole thing and still make it work somehow. I put a lot of deterministic guardrails to make sure that the dumber models would stay on track. But look up anthropic documentation and see if we can actually remove some some deterministic machinery that makes these things stop and not go on."

## Research (read 2026-10-06)
- Anthropic, Effective context engineering for AI agents: "engineers hardcoding complex, brittle logic in their prompts to elicit exact agentic behavior. This approach creates fragility and increases maintenance complexity over time"; "smarter models require less prescriptive engineering, allowing agents to operate with more autonomy"; prefer canonical examples over listing every edge case.
- Anthropic, Building effective agents: "consider adding complexity only when it demonstrably improves outcomes"; agents need "ground truth from the environment at each step (such as tool call results or code execution)"; evaluator-optimizer works "when we have clear evaluation criteria".
- platform.claude.com Prompting best practices: "Prefer general instructions over prescriptive steps"; dial back aggressive MUST/CRITICAL language. Prompting Claude Opus 5: remove explicit verification steps and legacy harness scaffolding that cause over-verification.
- Operator global rule (CLAUDE.md "Function over form"): mechanical checks validate function only (content exists, states valid, nothing blank). Quality judgment belongs to a thinking agent. Strict format only where text runs literally.
- None of these sources say to drop checks that read real outputs. They say drop rigid rules that encode form.

## Proposed shape
1. Boundary for this chart (and offered as a standing rule for all remaining forks):
   - Scripts keep function checks: inputs exist and parse, every written unit reaches an output (nothing dropped), data fits the component's Props types, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules (consent, unsafe paths), key collisions.
   - Agent judges form: which structure suits the content, which block shows it, how the text maps into props, CTA position, section surfaces, whether an eyebrow is needed. A form problem is a finding the owning agent fixes or asks about, never a HALT.
   - In this territory, form HALTs to remove or turn into agent findings: SECTION_SHAPE_MISMATCH (extract-template-family.ts:438-447), writer-pattern selection as a gate (write-content/kit/contracts.md:331-342), N1 H3 text matching as the only slice method (content-extraction.md:198,217), CTA_TERMINAL_MISSING (composition-validator.md:241), BACKGROUND_PARITY (Gate 6), Check 16 substring (composition-checks.js:221-233), required eyebrow (section-shape-contract.ts:126). Function HALTs kept: ORPHAN_SECTION, missing inputs, CANONICAL_*_EMPTY, IMAGE_PROP_*, Props incompatibility, collisions.
2. Projection by agent, verified by script (replaces Round 13 2a/3a code projections):
   - The extraction agent reads the writer sections named by the normalized authority and the component's Props, and writes the entry. No per-role regex projector.
   - Script checks after: coverage (every heading, paragraph, list item and table row of each listed source appears in the entry, or is listed as intentionally omitted with a reason, e.g. anchor comments), Props type fit, no blank shown value, unknown/duplicate sources. Rendered page check stays.
   - Same at design time (1a): the composer agent checks that the chosen block can show the written structure, using the same Props and coverage function check. One shared function check, not a shared style detector.
3. Dynamic content upstream:
   - The writer chooses the structure the content needs (table for prices, rows for features, gallery framing, lists), with the wireframe role as a hint, not a selector.
   - The composer picks blocks around the written structure from the approved library. A poor fit is a finding for the composer, not a writer rewrite.
   - Writer guidance uses a few canonical examples, not a mandatory pattern table.
4. What stays deterministic on purpose: data is written to files and committed, so reruns do not silently change content. Re-extraction diffs are shown.

## Ask B
Check this shape once. Report disagreements with evidence: (a) any listed "form" HALT that actually protects function, (b) any function check missing that agent projection now needs, (c) cost and risk of agent extraction on a 21-page template family versus the script, (d) whether the upstream writer/composer change belongs in this chart or a separate one, (e) whether the cited Anthropic guidance is represented fairly.

## B check applied (slots/shape-acceptance-final-check-B.md F1-F10)
- F1: removing a form gate keeps its function. N:1 keeps resolved unit bindings and fails missing, overlapping or ambiguous consumption. SECTION_SHAPE_MISMATCH goes only together with the new payload and coverage checks. An eyebrow the approved component shows stays required (role-fields decides the rest). Check 16 loses only the background substring subcheck (composition-checks.js:221-233), count/order/route checks stay.
- F2: no self-certified omission. Comments and authoring metadata are excluded by an independent inventory. Any other missing unit is a finding to repair or an operator disposition (accepted-residue Taken).
- F3: coverage binds source units to consumer and payload fields, keeping relationships (price to service, step order, link targets, caption to image). Agent judges meaning. Authority Taken rules for overrides and scalar conflicts stay. The 50%/90% key census (finalize coverage.md:59-64) is replaced for this purpose.
- F4: rendered check is extended to typed payloads (headings, items, prices, stats), not only blocks[].content (render-paragraph-coverage INDEX.md:19-23,45-47).
- F5: design time checks a candidate binding the composer supplies. Extraction handoff injects component Props, normalized sources/slices, overrides and image bindings into the worker's allowed reads (dev-extract-batch SKILL.md:21-24,51-57).
- F6: composer checks every family page's writer units, not 2-3 samples (template-composition.md:62-69). A real library gap routes to the design owner, never flattened into prose.
- F7: agent route dispatches every page unit (21 pages = 3 batches at 8 per batch), retires the script dependency and review-only rule. Net cost and accuracy unmeasured. Measure on a representative family before claiming gains.
- F8: downstream consumes the approved saved revision. Re-extraction shows a diff and reruns checks. No promise of identical regeneration. Golden byte-identical fixtures stay only for the deterministic checker.
- F9: writer/composer change belongs in this chart. The standing rule is a lens, each remaining fork is still asked.
- F10: research line corrected. Anthropic supports simpler prompts and fewer redundant verification steps as a direction. The function/form boundary is the operator's policy. Sonnet 5.5 guide adds an explicit real-check instruction when low effort skips verification, so real checks stay.
