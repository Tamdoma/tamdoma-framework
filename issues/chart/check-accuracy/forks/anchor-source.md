# Anchor source

## Question
Q1: Gate 12 reports correct landing CTAs to mockup form ids as `unresolved-ref` and landing-copy section labels as `unbound-unit` (#278). Which source says an anchor exists, and how are structural labels told apart from copy?
- (a) Section ids the composition declares (A's map).
- (b) Ids in the approved mockup markup (B's map).

## Findings
- `check-candidate-bindings.js:240-252` builds route fragments only from writer heading slugs, and no mockup HTML enters Gate 12 (A,B).
- `candidate-binding.js:187` promotes every Markdown heading to a visible heading, and the landing template mixes structural headings with labelled display copy (`write-draft-landing-copy/kit/landing-page-copy.template.md:3`, `:20`, `:59`) (B).
- A composition projection works before markup exists, but it could certify ids no page emits (B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Anchors: option (b). A fragment resolves when its route's approved mockup markup carries the id, in addition to the writer heading slugs. Gate 12 reads an artifact that is already bound to it. If none is bound, the binding ships with the checker and is never guessed from the filesystem (B, A adopts).
2. Labels: the writer inventory reads the producer's field roles from the landing copy contract. A structural section label is structure, while the bound display heading, bridge and note bodies stay required. Not every H2 is ignored, and no harmless-string list is added (A,B).
3. That role-aware inventory is shared owner D2, which check-extracted-entries (#288) consumes (B).
4. Rejected: option (a) (B: it certifies ids nobody verifies), ignoring all H2s, and a list of label strings (A,B).

Dissent: none open.
