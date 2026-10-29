# Design: reader-focused-copy

## Binding decisions, verbatim

### sameness-rules (issues/chart/satellite-sameness/forks/sameness-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. Not operator words.

3. #464: One rule in kit/quickref.md "Writing brief": body copy talks to the reader about the topic; it never narrates the writer's inputs, missing sources or drafting constraints, and an unbacked point is left out rather than explained. Source attribution and a ranking or review method the reader needs stay allowed (B). The gap sentence ("Write it as what the author did ... or as something the reader should check or ask") is replaced. write-review-copy's satellite lane already applies that section to every passage, so it reaches whole bodies with no new reviewer. cross-site-copy-rule.md and verify.md name repeated heading and framing shapes (including self-describing headings) as judge findings; the floor's heading exemption is unchanged (C). page-kind-thank_you.md drops the mandate to state that nothing was sent or stored and keeps its Validation ban on delivery claims (B). Proof is deterministic: the rule text in quickref, the repair brief and the judge agree. The leaf's outcome is stated as instruction-level; model compliance stays unproven and is observed at the next network's content-review (C). Reason: removes the instruction that causes the pattern, reuses the existing whole-body editor, needs no paid model launch. Rejected: phrase denylist (form, not function); widening judge evidence to whole bodies (B withdrew once the editor route was verified). Dissent: (B) wants a recorded fresh-model case pair through the editor; (C) wanted the thank-you fact kept.

Split: six parallel leaves under one issue `satellite-sameness`, no blocked-by.

Ownership here: item 3. Excluded: items 1 (qa-disjoint-draws), 2 (anchor-visible-target), 4 (copy-repair-limit, which owns verify-network.ts copy limit code), 5 (content-prune-replan), 6 (contact-form-profiles).

#### Corrections after leaf review (A, 2026-10-28; slots/leaf-review-B.md, leaf-review-C.md, final-check-B.md, final-check-C.md, final-check-2-B.md, final-check-2-C.md; record slots/final-shape.md)

- Item 3 (B,C): the prohibition covers drafting inputs, missing sources and drafting constraints; source attribution, reader-facing ranking or review method and the about page's research coverage stay allowed; a unique reader-useful heading about method or sources is not a finding; `research_method` stays in every brief.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Writer and checker share one rule definition: the "Writing brief" section is the single source; a kept second copy says why and has an agreement test.
- (B) Proof form, not criteria: where a consumer carries the rule verbatim instead of reading "Writing brief" by reference, an agreement test reads both files and fails on drift; the existing writer and verify instruction agreement tests keep passing.
- No model run: model-facing instruction text changes, but no done-criterion has a model stage, so the recorded-output rule does not apply. What stays unproven is stated in the brief's What: whether writers and the editor obey the rule. No grant, no paid launch.
- Tests read the instruction files they compare; no hand-copied list of entries.

## Leaf architecture

Owned surfaces, all under `.claude/skills/`: `write-satellite-content/kit/quickref.md` (Writing brief), `write-satellite-content/subroutines/shared/cross-site-copy-rule.md`, `write-satellite-content/subroutines/phases/verify.md` (step 2 Judge), `write-satellite-content/subroutines/targeted/page-kind-thank_you.md`, `write-satellite-content/subroutines/targeted/repair-paragraphs.md` if it restates the rule, `write-satellite-content/subroutines/targeted/page-kind-about.md` only for consistency wording, `write-review-copy/subroutines/lanes/satellite.md` only if it does not already read "Writing brief" by reference, and their existing agreement tests.

State relied on: write-review-copy's satellite lane takes `writer_brief_path` and `writer_brief_section` from the satellite-network-v2 blueprint content-review inputs and reviews every passage against that section (C verified 2026-10-28); content-review runs before content-verify. The judge's evidence file (verify-network.ts collectCopyEvidence) carries headings, heading sequence, openings and client mentions; heading-shape findings use that existing evidence.

`editorial_identity.research_method` stays in every brief (B,C): it is a voice input on most kinds and mandated copy on about; the rule governs how writers use it. Open for the plan: which existing agreement test covers quickref.md and verify.md rule text.

Exclusions: no phrase denylist or regex detector; no change to collectCopyEvidence or the verbatim floor's heading exemption; no change to the copy repair limit (copy-repair-limit); about-page method content keeps its page-kind rule.
