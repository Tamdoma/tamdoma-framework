# Final-shape check and leaf review, seat C (sitemap-membership-mapper)

## Part 1: Taken against the code

- D1 Missing branch: a member with no `Internal:All` row (sitemap URL outside crawl scope or blocked). The bad, missing and orphan rules all key on `Internal:All`, so such a URL silently vanishes. The link row carries its own `Status Code` and `Crawlability` (g2b: all `200`,`Crawlable`; header in `triage-rule-edges/raw/all_inlinks.csv`). Add to 2a: "a member with no `Internal:All` row is a bad member carrying the link row's `Status Code` and `Crawlability` verbatim; it is never a missing or orphan candidate."
- D2 The capture cannot run on an uncommitted leaf tree: `createReplayConsumer` in `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` throws `DirtyWorktreeError` on any `git status --porcelain` output and archives `HEAD`. Replace the Proof clause "one fresh capture of `triage-rule-edges` through `capture-page-inventory-ingest.ts` under the grant" with "one fresh capture of `triage-rule-edges` through `capture-page-inventory-ingest.ts`, run after the mapper, instruction, fixture and test changes are committed in the leaf worktree, with the recording committed separately afterwards, under the grant".
- D3 Missing decision on the other recordings: `modernmedicalfl-g2b-full` and `technical-pack-selection` were recorded under the old `sitemaps` row and feed `ingest-recording.test.ts`, `seo-findings-ingest.test.ts` and `stop-recordings.test.ts`; the grant covers only `triage-rule-edges`. Add: "The g2b and pack-selection recordings are reused: the old handler emitted zero membership facts on both (g2b findings hold none; pack-selection `handlers` entry `sitemaps` findings 0) and the mapper emits none on g2b (57 members, all indexable 200 with inlinks), so the model stage's output is unchanged, not unknown."

## Part 2: leaf drafts

- Criterion 3, "without a full-tier preflight stop" cannot hold for the missing-export case: `check-ingest-input-completeness.ts` promises `Links:All Inlinks`@`extended` through `selectorsAtOrBelow`, so a full-tier bundle without `all_inlinks.csv` stops before the mapper. Replace with: "A bundle with no link export (run directly through the mapper, or at core tier where the export is not promised), one whose link export lacks `Type`, and one with zero XML Sitemap rows each yield one `data_not_available` gap naming the mapper and no per-URL membership finding; the mapper itself never invokes the preflight."
- Criterion 1, "does not count `sitemap.xml` as a member" is vacuous (it is never a `Destination`). Replace with: "does not report `sitemap.xml` (`application/xml`) as missing".
- Owned surfaces omit `kit/fixtures/triage-rule-edges/manifest.json`, whose `all_inlinks.csv` entry says `rows: 0` (the pull writes `countCsvRows` there), and INDEX.md's "the other 28 exports carry ... zero data rows" count. Add both to the fixtures line of design.md Leaf architecture.
- Criterion 5 and grant `principal`: add D2's wording, "after the leaf's changes are committed in the worktree", since the driver archives `HEAD`.
- Add D1's branch to brief What and criterion 2 ("a member with no `Internal:All` row is reported as a bad member from the link row").

## Grant draft against the driver

Targets match `LAUNCH` (claude-sonnet-5-5, medium) and `SKILL.md` frontmatter `model: claude-opus-5-5`; effects match the driver (`rmSync` of the case dir and `.temp/<case>`, `~/.claude.json` projects entry removal, trust and install inside `createReplayConsumer`). One addition under effects: "builds the consumer by `git archive` of the leaf worktree's `HEAD`, so the run refuses an uncommitted tree (`DirtyWorktreeError`)". Otherwise none.
