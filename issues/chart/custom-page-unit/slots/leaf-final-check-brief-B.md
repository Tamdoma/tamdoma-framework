# Final-shape check brief, slot B, chart custom-page-unit

You are slot B. One focused check of a late contract change before A records it. Return disagreements only, with evidence.

Change: the grant-2 charting proof of `capture-website.ts --case refine+repair` failed its refine coverage gate at base (`COVERAGE fail matched=12 missing=19 invented=19`). A traced it to `website/inputs/refine/` being rebuilt from the happy homepage in d88c2786c and then left stale by the bfd7edb53 happy re-record. A added to the leaf: rebuild `website/inputs/refine/` from the recaptured happy homepage, the way d88c2786c did, before recapturing refine+repair. Also, only 1 run of each downstream capture remains for the leaf.

Read:

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/custom-page-unit/forks/hub-unit.md, section `## Findings`, paragraph starting `Charting proofs for grant 2`
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/custom-page-unit/slots/leaf-drafts/brief.md criterion 5
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/custom-page-unit/slots/leaf-drafts/design.md, `### Grant` and the bullet starting `(A) Fixture inputs`
- evidence: /home/ivan/Work/infra/tamdoma/framework/issues/chart/custom-page-unit/slots/proof-refine-failure/

Check: is the cause right, is the repair inside the leaf's ownership and the standing design (hand-built test input, not machinery), and is one remaining run per command workable.

Reading rule: read process text by named section for the step you are answering; locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Return file (write exactly this path): /home/ivan/Work/infra/tamdoma/framework/issues/chart/custom-page-unit/slots/leaf-final-check-B.md

Format: `F1`, `F2`, ... disagreements with file, problem, evidence, fix; or `No disagreements.` with one line on what you checked.
