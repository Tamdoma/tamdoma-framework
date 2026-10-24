# Fact use: Slot B rebuttal

2026-10-23. Read only the merged notes for this exchange, using previously inspected evidence.

Q1, Q2's binding/review/repair contract, and Q3: no remaining disagreement.

## D1. Omit the optional topic-number guard

I disagree with the statement that both slots leave an excerpt-number guard optional to the plan. My notes did not recommend that additional check. Keep the provider-number path unchanged and use the selected bindings plus semantic review for topic facts.

Evidence inspected 2026-10-23: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, `assertNumberCoverage`, matches printed numeric values against the provider dossier's number set. A number's presence does not identify its meaning or establish support for a sentence. `.claude/skills/write-review-copy/SKILL.md`, Step 4, already requires every claim to have backing and removes or narrows unsupported claims. The merged Q2 contract supplies that reviewer with page-scoped excerpts and bindings, including checks for changed factual passages during repairs.

A topic-number guard would add another acceptance rule without a demonstrated gap in that selected contract. Its matching semantics would also need definition before implementation. It should not be described as an agreed optional addition.

What would change my mind: a concrete failure case showing a useful integrity property that this guard catches beyond the selected binding checks, with a defined matching rule that preserves supported wording and leaves provider behavior unchanged. Otherwise, omit it from the handoff.
