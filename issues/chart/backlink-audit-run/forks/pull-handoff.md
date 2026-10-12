# Pull to analysis handoff

## Question
Q1. Analysis reconstructs the normalized pull from immutable raw CSVs plus manifest, or pull persists a versioned normalized result?
Q2. Normalize, classify and cluster run as scripts with declared disk outputs, or stay inline model procedures?

Q3. Which prior-pack artifacts does the next audit's diff actually read? Prose leaves them unspecified, the fixture requires five (`verify-diff-fixture.py:12-13,161-195`). (B, from promotion-layout notes)

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- [audit-dispatch-contracts](../../audit-dispatch-contracts/CHART.md) must make these phases dispatchable (merged 2026-10-12)
- [promotion-layout](promotion-layout.md) Taken 1a: classification.csv and cluster.csv map from the writer paths this fork settles

## Findings
- Pull returns an in-memory `backlink_pull_result` `whole-skill-pull.md:18-20`, `:47`; separate analysis dispatch requires it `whole-skill-analysis.md:17`, `:42`; normalisation does not persist it `csv-normalise.md:219` (A,B).
- classification.csv and cluster.csv have no writer `anchor-classification.md:13`, `anchor-cluster-keywords.md:120`, `diff-vs-prior-run.md:68` (A,B).
- No csv-normalise, anchor-classification or anchor-cluster-keywords scripts exist; only fixture implementations in smoke-promotion.ts:323 (A,B).
- B prefers reconstruction when raw CSVs carry every field; neither option needs another paid pull (B).
- Fork notes 2026-10-12 at main 1b8d3a437: [A](../slots/pull-handoff-A.md), [B](../slots/pull-handoff-B.md), [merged](../slots/pull-handoff-merged.md), [rebuttal B](../slots/pull-handoff-rebuttal-B.md). Slots differed on Q1 (A rebuild, B persist; B accepts rebuild as viable once pull records its completion time). Counting by referring domains was raised by A after B's rebuttal, from Ahrefs' anchors documentation (https://ahrefs.com/api/documentation/anchors, read 2026-10-12) and an Ahrefs anchor-analysis practitioner skill measuring shares by referring domains (https://sharedcontext.ai/skills/external/YogeshKu7877/seo-ahrefs-anchor-analysis, read 2026-10-12).
- Real API-mode runs exist only in client repos: `/home/ivan/Work/mutual/United Comfort Group/Comfort First Heating & Cooling/seo/yourcomfortfirst.com/backlink-pulls/2026-06-08T12-30-20Z/raw/` (target plus 6 competitors, written by a one-shot `_competitor-pull.ts` that also selected traffic and snippets the current profile omits) and Robert B Payne (folder slug `robertbpayne-com` disagrees with manifest `robertbpayne.com`, refused by the merged resolver) (A,B).

## Taken
Operator 2026-10-12: "1a | 2a | 3a | 4a | 5a" (after a plain restatement).
1. 1a: analysis rebuilds the normalized pull from the run's raw CSVs plus manifest by calling the same normalize function; `backlink_pull_result` stops being a pull output and an analysis input. No persisted normalized copy, no handoff object. The pull step records its completion time and each competitor's identity (host from discovery, never reversed from a folder slug) in the manifest. A missing or invalid raw file refuses with the path and never triggers a pull. Partial competitor folders keep the existing missing-file refusal. B's alternative (persist a versioned result) recorded.
2. 2a: normalize, classify and cluster become shared deterministic functions called by the pull and analysis phase scripts and by their proofs. Target `classification.csv` and `cluster.csv` are declared writer outputs in the run folder, mapped by promotion-layout. Competitor processing never overwrites target files. Open rules are closed as data before coding: the generic phrase list, stripping order, matching boundaries. `cluster_signature` follows `libraries/run-diff-contract.md:75-88`. Proofs call the production functions, never a second implementation.
3. 3a: bucket and cluster shares count referring domains (`refdomains`), not links or distinct anchors. Written once in code and used by reports and the diff.
4. 4a: the API-mode recording is a trimmed slice of the Comfort First run's raw CSVs, with every real domain, brand and URL replaced by consistent fake values and headers, empty cells and number formats kept byte-for-byte. Provenance records the source path, the one-shot writer and its date, and limits: it proves normalize, classify and cluster on real provider shapes, not the current request or response profile. Client folders are never edited. Client analysis outputs are not proof of new writers.
5. 5a: next audit's diff declares exactly four prior-pack reads: findings.json, classification.csv, cluster.csv, competitor-benchmark.csv. The pack stays nine. The diff takes pre-consolidation current values, then findings is written with the run diff. The reader follows the real findings writer's schema. Proof: two real audits in a row on writer-produced output, second consuming the first's promoted pack.

