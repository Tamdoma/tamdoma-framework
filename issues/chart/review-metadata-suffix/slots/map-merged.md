# Merged map: review-metadata-suffix

2026-11-11. Sources: slots/map-A.md, slots/map-B.md. Tags name the slots that wrote the point. Checkout moved from `46f03ccc3a` to `c4c0a819c9` during the map with no change under `write-review-copy`, `write-content/kit/contracts.md` or `_shared/constants` (A, `git diff --stat`).

## Facts

- M1. Report #597 holds: a changed suffix value gives no finding (A,B). Also unchecked: a deleted suffix, a moved delimiter, notes moved above the delimiter, heading lines, text between markers (A,B). Approved-span order is compared (B).
- M2. The suffix is the writer's `## Handoff Notes` (Completed, Decisions, Open). No title, description or meta mapping sits there. The meta mapping is a separate planning file (A,B). `write-content/kit/contracts.md` Required Sections: everything after the delimiter is writer-internal and must not render (A,B).
- M3. No step reads suffix values. Every reader cuts the page at the delimiter: `check-extracted-entries.js`, `extract-template-family.ts`, `check-candidate-bindings.js` (A,B), `candidate-binding.js`, `writer-extractor.ts`, `markdown-body.ts` `extractMarkdownBody` (B). Raw-file hashes exist (`unit-outcomes.ts`, `verification-gates.ts`, `residue-triage.ts`) and bind a result to bytes. None forbids a suffix edit (B). A's "no hash found" was too broad, B's statement stands.
- M4. `test-verify/scripts/check-writing-pages.ts` `structureIssues`, in the verify phase right after the review, refuses a missing delimiter and a delimiter before the last section marker (B, lines checked by A). So the damaging case in A's map, a delimiter moved above copy, is refused one phase later. A's "nothing catches it" is withdrawn.
- M5. 6 recorded reviews, 28 pages, 26 bodies edited, 0 suffixes changed (A,B). The model obeys the freeze.
- M6. The freeze keeps false notes. Three recorded cases: `ecommerce/contradict-fact` pantry-pack body says a case of 24, the untouched note says 12 (B, line checked by A). `local/recording` contact H1 changed, the note still describes the old one (B). `review/website` log says the writer note about the H1 is wrong and "protected, so it was not changed" (A).
- M7. The freeze was never decided. The leaf that built the review (`issues/closed/client-voice-writing/copy-review/copy-review-step/design.md` and `brief.md`) says edits keep frontmatter, section markers and the METADATA delimiter. "Everything the brief places after it" appears only in `lanes/website.md` Process step 3 (B, lines checked by A).
- M8. `kit/quickref.md` Edit rules says `check-review-edit.ts check` proves the lane's kept structure. For the suffix that is false today (B).
- M9. Ten stored `before.json` files hold `metadata_delimiters` and no suffix (B). A new required record field fails them and any review cut in half by an update (A,B).
- M10. The client-voice recordings pin model and effort, not prompt bytes. A changed lane line turns no test red (B). Session precedent for a text-only change with no acceptance change: free proof, no paid run (A, writer-checker-rule-source forks/paid-proof.md C4).

## Options

- O1 compare suffix bytes. A new refusal that protects text nothing reads, refuses a true correction (M6), and needs an old-record policy (M9). Rejected (A,B).
- O2 compare parts of the suffix. No field schema exists to compare (B). Rejected (B), not raised by A.
- O3 narrow the lane line to the single delimiter, and narrow the quickref claim (M8). No code, no record change, nothing that blocks changes (A,B). B's pick, A's pick.
- O4 tell the reviewer to correct notes its edit made false. A new model-behavior claim that needs a paid capture to prove (B). Not needed to close the gap (A,B).
- O5 delete the promise and the delimiter count together. Removes a refusal, the operator's decision (A,B). B keeps the count. A notes M4 makes the count a duplicate of the verify step. Not needed for #597.
- O6 no change, close #597 (A). The lane keeps a promise nobody decided (M7) that keeps false notes (M6).
- O7 move notes out of the page file. Far wider than the defect (B).

## Where slots differ

- D1. The delimiter count. B: keep, it refuses a second delimiter in body copy. A: M4 refuses the same case one phase later, so the count is a candidate to retire. Both: not part of this chart's change. Goes to framework-check-review.
- D2. B asks the operator whether notes are history or current guidance (its Q1). A: the lane does not need to say. Dropping the freeze leaves the notes to the reviewer's existing rule (a concrete defect is fixed, a claim no record supports is removed) without promising a behavior.

## Siblings, recorded only (B, F8)

- G5 the review promises meta-mapping titles stay, and the check never reads that file. It sits outside the review's target.
- G7, G9 landing and pitch: approved exact-wording lines are promised and not compared.
- G10 satellite: the target comparison covers every body link, wider than the dilutor targets the lane names.
- G12 satellite title: the checklist says byte-identical, the check compares the parsed value.
- The delimiter count against `check-writing-pages.ts` (D1).

## Split

One destination, one leaf, no prerequisite, no input, no grant, free proof (A,B).
