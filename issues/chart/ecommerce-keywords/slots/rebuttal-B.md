# Rebuttal B: ecommerce-keywords

Evidence tiers below: T1 = source code, process contract or recorded consumer artifact; T2 = first-party practitioner. All evidence read 2026-11-12, framework HEAD `970a4c8d42`.

## Verified

- R1 Attribution: remove B from “one-location PLB homepage vs location page”, “NAT-B2C-4 resource can equal a solution name”, and the quantified “0 whole-cell / 3 segment / other 6” result. I reported per-scope assignment gaps and concrete bilingual overlaps, not those specific claims or counts. Evidence T1: my submitted opening map F4/F8. These may remain supported by the slots that actually established them.

## Mechanism

- R2 “Every producer generates ... keyword alone” overstates the evidence. The consumer meta and localization copied existing assignments, and writer prep reads meta rather than deriving its own primary. Change to: IA assigns without cross-page reconciliation, while downstream contracts fail to preserve an unambiguous ownership assignment. Evidence T1: `write-content/subroutines/prep/extract-unit-specs.md`, Step 2.5; consumer HR handoff objective; my map F5/F7/F10.

## Options per fork

- R3 Q3 incorrectly tags B as rejecting noindex entirely. My position permits an explicitly noindex page with a real navigation purpose, while preferring merge/drop when that browse layer adds no value. Do not turn an SEO ownership rule into deletion of useful navigation. Evidence T1: my map Q2; T2: [Ahrefs cannibalization](https://ahrefs.com/blog/keyword-cannibalization/) explains why noindex is a poor default repair, not why navigation-only pages must never exist.
- R4 Q5 incorrectly attributes “multi-language as new intake” to B. The reported consumer is bilingual, so the fix must name its locale path or explicitly record that coverage remains unresolved. One phrase per route/locale is my pick. Splitting on ` / ` cannot reliably distinguish translation from alternative queries and keeps ownership implicit. Evidence T1: consumer IA Page Hierarchy/Bilingual URL Map, HR handoff objective, and existing parser result EN=43/HR=0; my map Q5/Q6/A3.
- R5 Q5 “TYPE carries intent” is insufficient as the chosen rule. Two BUYING-GUIDE pages can answer the same question, and a category/product can have overlapping tasks despite different TYPE values. Preserve a short page-specific reader task in existing IA page definitions. Evidence T1: consumer IA's two gym guides and category/product assignments; T2: [Ahrefs mapping](https://ahrefs.com/blog/keyword-mapping/) groups topics before assigning pages.
- R6 Q7 my normalization was lowercase, not full Unicode casefold. Pick NFC + lowercase + whitespace normalization, preserving diacritics and word forms. Casefold can merge distinct spellings such as `ß`/`ss`; accent stripping likewise adds language equivalence beyond exact identity. Either broader choice must be stated in N4, not attributed to me. Evidence T1: my map Q4; this is a proposed framework contract, not a search-engine rule.
- R7 Q7 an agent-invoked full/targeted check alone does not satisfy the signpost's “every route that changes that artifact”, which includes operator patches. The leaf must name the actual artifact-mutation attachment and its bypass limits, not promise universal enforcement from an instruction. Evidence T1: signposts Taken 4a and my map Q3.
- R8 Q8 incorrectly collapses my proposed proof to one full run. I proposed at most two model invocations covering full bilingual output and a targeted catalog change, with meta/spec inheritance included. A full-run recording alone leaves targeted ownership and locale preservation unproven. Evidence T1: my map L1/L3/A1. N1 remains pending and no new model call is approved.

## Removal candidates

- R9 Remove B from deletion of the whole quickref Keyword Format Cheat Sheet. I proposed reconciling examples and replacing duplicated ownership advice, while keeping useful scope examples. Evidence T1: my map X1 and Q1. Remove only formulas that conflict with ownership, not every example.

## Differences: current positions

- D1 IA artifact, one implementation on full/targeted/locale mutation paths, with operator-patch coverage named; meta inherits rather than independently assigning owners. N4 gates any block.
- D2 One primary phrase per route/locale. Reject implicit slash splitting. Locale ownership is part of the observed defect, not automatically new intake.
- D3 Keep diacritics. Use NFC, lowercase, trim/collapse whitespace. No stems, suffix lists or plural folding.
- D4 Replace fixed category/guide counts with distinct present reader tasks. Keep broader categories only when supported, merge/drop redundant ones, permit explicit navigation-only noindex where justified.
- D5 Three outcomes: IA producer, exact invariant, downstream inheritance. The last two depend on the IA contract, not inherently on each other. Three leaves are my pick, not a requirement to split tightly coupled implementation across unsafe intermediate states.
