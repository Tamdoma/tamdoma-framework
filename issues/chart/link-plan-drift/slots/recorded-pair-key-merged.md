# recorded-pair-key: merged notes (A, B) 2026-11-08

Sources: slots/recorded-pair-key-A.md, slots/recorded-pair-key-B.md.

## Options

- Re-derive and compare (A,B). On a cycle-free recorded rerun, derive the pair through the ordinary fresh allocation path (config order, same peer anchor totals, same evolving cap tally, never seeded from the recorded pair), mask `generated_at` and every `verified_at`, compare canonical documents with array order kept. Match: keep recorded bytes. Mismatch: replace both files together inside the existing all-sites stage/check boundary. Reason: the derivation is the key, so no hand-kept input list. Cost: a release that changes allocation rules rewrites pairs on a rerun (A); one extra local allocation per site (B).
- Slug equality, reporter's patch (rejected A,B): misses changed client target URL, placement, rank/home slug, anchor type, eligible citations, page kind.
- Stored input hash (rejected A,B): schema bump, second dependency list that drifts, cannot prove the recorded files equal the allocation (B).
- Raw equality or always overwrite (rejected B): timestamps defeat reuse or restamp identical content.
- Always reuse, or warn and continue (rejected B): ships a sitemap and pair that disagree.
- Halt and ask for a manual rebuild (rejected A): signpost 4a.

## Evidence

- network-plan.ts planSites recorded branch loads both files with no comparison (A,B).
- link-allocator.ts: only `generated_at`/`verified_at` come from `now`; counts digestMod, ordering hashOrder with lexical tie-break (A,B). Same-input determinism tests in network-plan.test.ts and link-allocator.test.ts (A,B).
- Fit gate on a recorded network binds recordedFitSites, not this run's draw; recorded-fit-pages brief explains why (A,B).
- `updateRun` means any cycle history exists, not only an open cycle (B).
- checkDrift protects snapshot sites only, not unsnapshotted written drafts (B).
- #574: reporter's patch rebuilt sites 5-7, others byte-identical; recovery then ran dilutor-fit, network-plan, content-prep and the writing lane (A,B).

## Pitfalls and removers

- Fit bootstrap deadlock (A,B): a redraw finds no eligibility for new slugs, halts INSUFFICIENT_AUTHORITIES before the new sitemap is renamed, and dilutor-fit rebinds the same old sitemap. Removed by a new fork: dilutor-fit must be able to bind the pages a replan will draw, while swaps and topic-facts keep the recorded-page selection (B R1).
- Self-confirming or tally-skewed re-derive (B): derive independently, admit only the final pair once.
- Update runs, appended pages, recorded fits for appends, swaps, checkDrift unchanged (A,B).
- Partial writes (B): existing phase A/B boundary; failure records no completed entry.
- Restamp churn (A,B): masked comparison; done-criterion that an unchanged rerun with a different `--now` leaves both files byte-identical.

## Where slots differ

- Written content against a mismatching pair. A: replace the pair and let the existing content lane (content-prep, writing, content-verify) reconcile, which is exactly the recovery the #574 reporter ran. B: halt before replacing when saved content artifacts depend on the pair, naming site and changed pages, and reconcile through a checked repair; asks which artifact proves a site is written.

## Open questions

- Which existing check flags a written body whose planned links changed while its slug stayed (A,B)?
- How dilutor-fit selects prospective replan pages without breaking the recorded-page contract (A,B), new fork.
