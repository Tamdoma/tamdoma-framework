# Review A: landing-copy-verify

Base `b8d61283a`, reviewed head `b53a9a83b`. `debate: no`, so no positions/rebuttals. Verified: `check criteria-rebased: 0` (35 + 20 pass), `akrogon verify` green on `e0afd09e5` (`check-cheap-1792294844501-731776.log`), all `Test-Change` trailers cited.

## Findings

### F1 (Fix) — landing section order is never checked

`landingSectionIssues`/`sectionForName` in `check-writing-pages.ts` map each census name to a `##` heading independently of position. I ran the checker on a copy of the recorded happy deliverable with the `## Problem Section` and `## Solution Section` blocks swapped: it returned `[]` (exit 0).

- **Realistic source:** a landing writer or `apply-change` session emits sections out of the sequence's declared order (or a repair moves one).
- **Consequence today:** copy-verify passes a deliverable that contradicts `prep/section-sequence.md` — the "single section authority" (`write-draft-landing-copy` producer declaration; `landing-census` `sections` is the *ordered* name list). The manifest sibling `structureIssues` already rejects out-of-order markers, so landing coverage is silently weaker than the shape it replaces, and every consumer that plans pages by sequence order sees a verify-clean page it did not verify.
- **Criterion/gap:** criteria 2-3 — the coverage check must catch what the census declares; an ordered authority's order is part of that contract, not an optional extra.
- **Smallest repair:** positional matching — each census name's matched heading must have a higher index than the previous name's match (mirroring `client-voice-spine.test.ts`'s own order rule, which tolerates extra headings only after the sequence).

### N1 (Nit) — `sequenceWithoutCensus` hand-copies the census's section parser

The fallback duplicates `landing-census`'s bold-run/stop-punctuation rules to keep section checks alive when a page file is missing (correct behavior per plan D3). It produces identical names today, and the census still owns the happy path, but the copy drifts silently if `landing-census` changes its parsing contract. Promotable to a Fix the day a census contract change makes the two disagree; exporting `parseSectionSequence` from the census would remove the duplication.

### N2 (Nit) — recorded verify session skipped `verify/proper-noun-consistency`

`landing/verify/01-copy-verify/return.txt` admits the dispatched subagent ran only `verify/content-writing-coverage` and skipped `verify/proper-noun-consistency`, contrary to SKILL.md's route-list rule ("execute the listed targets in array order with no substitution"). Harmless on this shape because the coverage script's `proper-noun-source` check is the same underlying check and the posttool capture shows the real script run, so criteria 1/5's "both checks run on the deliverables" evidence stands.

## Verdict

**fix** — one Fix (F1), two Nits.
