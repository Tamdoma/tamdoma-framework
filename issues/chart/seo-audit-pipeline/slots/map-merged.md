# Merged map: seo-audit-pipeline

Sources: map-A.md, map-B.md, map-C.md, map-D.md, map-E.md, all read at HEAD e2592cf56 on 2026-11-18. The tags show which slots agree.

## Reproduction

- #687 reproduces at head (A,B,C,D,E). `map-sitemap-membership.ts:255-258` counts any non-self internal `Hyperlink` row. It reads neither `Follow` nor source robots. B, C, D and E each saw `orphans: []` on scratch bundles where `Follow=false`, a source meta `noindex, nofollow` or a source X-Robots-Tag `nofollow` was the only link.
- #693 is fixed at head by 25ea36ea5 (#661, leaf main-session-writes), and the reporting release 04fea969 already held that commit (A,B,C,D,E). The run followed the consumer's stale `.spec/schema.md` copy (A,C,D,E). Two things remain. `consumers: []` is still written at `shared-promotion.ts:343` and has no reader (A,B,C,D,E). The `.spec/schema.md` copy is never refreshed (A,C,D,E).
- #700 reproduces at head (A,B,C,D,E). `verify-redirect-continuity.ts:218` throws on TOML and no report is written. D also found that valid JSONC with trailing commas crashes the same way (D).
- #701 reproduces at head (A,B,C,D,E). The registry parses to 30 rows (B,D,E). All recorded `01-ingest` sessions write throwaway ingest scripts (B,C,E), and their envelopes and ids differ from each other (C,E).

## Evidence

- better-than-training · Screaming Frog docs "Internal Nofollow Inlinks Only" (read 2026-11-18): the link-level `Follow` comes from rel attributes (A). In the G2b fixture every `Follow=false` row is `Rel=nofollow`, and no fixture has a page-level nofollow source (A,D,E). Whether SF sets `Follow=false` on links from a meta-nofollow page is unobserved. A rule that reads both `Follow` and the source robots columns is correct under either behavior (A,B,C,D,E).
- better-than-training · SF orphan-pages docs via search, 2026-11-18 (A): SF's own orphan list is "URLs only in an XML Sitemap, but were not discovered during the crawl", meaning a blank `Crawl Depth` after crawl analysis. That is reachability from the start URL. Its nofollow handling depends on profile settings (`mFollowInternalNoFollow` in `profiles/technical-audit-v1.seospiderconfig`, a Java-serialized file not decoded). No committed real crawl has a blank-depth HTML page.
- The #687 report itself says the 9 posts are linked "only from those archives, or from other posts in the same orphaned set" (INTAKE). A one-hop rule misses those islands (C,D,E). B warns that reachability "answers another question" and could flag false orphans on partial crawls.
- better-than-training · Wrangler docs (read 2026-11-18): Wrangler 3.91.0 and later accept `wrangler.json`, `wrangler.jsonc` and `wrangler.toml`. The page states no precedence order (A). `main` is optional for assets-only Workers.
- better-than-training · Bun: `Bun.TOML.parse` parses a `[assets] directory` table on 1.4.4 (A,B,C,D,E). `Bun.JSONC.parse` first shipped in Bun 1.3.6 per its release notes (A, search 2026-11-18). The framework's `package.json:251` engine floor is `>=1.3.4`, so `Bun.JSONC` may be missing on supported runtimes. Whether `Bun.TOML` exists at 1.3.4 is unobserved. A's probe with bunx bun@1.3.4 was refused by the harness. CI and release run 1.4.4.
- The extension input hard-codes `wrangler_config_path: website/wrangler.jsonc` (`.claude/extensions/redirect-continuity/extension.yaml:66`) (C,D). A TOML-only site on the default path gets "Declared Wrangler config is missing" instead of a crash.
- Recordings: all six `kit/fixtures/recordings/*` analysis cases are `01-ingest` sessions. They are real `claude -p` seo-analysis runs that produce `findings.json`, and some also produce `remediation-plan.md` (A). `ingest-recording.test.ts:5-10` says a leaf that changes the ingest instructions re-records (A,C,D). The `triage-rule-edges` recording predates the current orphan rule (D).
- Stale copies of the orphan rule ("`Internal:All` `Inlinks` is 0") sit in `spider-findings-ingest.md` (`sitemaps` row and Sitemap membership section) and in `spider-findings-triage.md` (the two orphan rows). `integrations/tests/seo-spider-subroutines.test.ts:421` pins one of them (A,B,C,D,E).
- Consumers of `findings.json`: `select-technical-pack.ts` hashes the file and reads `provenance.target_host`, `service-page-coverage.ts` reads `page_inventory`, and triage reads the evidence (B,C,D,E). No schema exists for the pack (D,E).

## Forks

### orphan-rule (#687)

- Q1 · Which links make a sitemap member "linked"?
  - one-hop followed: a row counts only with `Follow` true and no `nofollow`/`none` in any `Meta Robots *`/`X-Robots-Tag *` column of the source's `internal_all.csv` row (A,B,E). It misses islands of orphan posts that link to each other. Small change.
  - followed reachability from the crawl start (`manifest.site`, following `HTTP Redirect` rows), using the same edge test (C,D). It catches the islands in the report. Risks are the root choice and partial exports. C seeds from incomplete-export nodes. D holds those nodes back through `link_export_incomplete`.
  - Read SF's blank `Crawl Depth` (A, evidence only). This is the one source if the profile is known. Nothing observed proves its nofollow behavior.
- Q2 · Missing evidence. Absent `Follow` column → named data gap (A,B,C,D,E). Absent robots columns: optional, treated as followable (C), or the section states that source robots were not captured (E), or a per-candidate gap (B). Raw row counts for `link_export_incomplete` are taken before filtering (B).
- Output: keep `sitemap_only_orphan` and add an evidence field naming the cause, such as `no_inlinks`, `nofollow_only` or `unreachable` (A,D,E).

### ingest-runner (#701)

- Q1 · Shape. One script runs the registry. It reads patterns and columns through `lib/ingest-registry.ts` so the markdown table stays the one source, Process steps 3-8 shrink to one command, and the mappers run after it unchanged (A,B,C,D,E). D adds delivery in slices.
- Q2 · Vague extraction notes ("placeholder text", "thin-content", "dead-end candidates", "obvious AMP patterns"). Either the script emits only literal facts (values, lengths, exact duplicates) and leaves judgment to triage (A,B,D), or the recorded outputs become the spec for those notes, pinned by golden tests on evidence keys (E).
- Q3 · Envelope and ids. Write the envelope in the ingest Output section as the one definition (A,E, X5). E keeps the de-facto `SF-####` ids in registry order. C and E note the recorded packs disagree with each other, so no byte golden (E P8).
- Q4 · Recordings and proof without paid runs. Options: retire the ingest-stage recordings and their replay tests, because their instructions change, and replace them with script tests on the committed bundles and the existing mechanical consumers (D C4, E C3). Or keep the recordings as comparison evidence (B,C). Or re-record under a new operator grant (C O2, a late need). With no fresh run, two things stay unproven: that the agent calls the script, and that triage reads the script's output.

### wrangler-config (#700)

- Q1 · Parse. Parse by extension, `.toml` with `Bun.TOML.parse`, and turn every parse failure into a report error so the report is still written (A,B,C,D,E). For `.json`/`.jsonc`, use `Bun.JSONC.parse` (B,C,D) or keep the current strip-and-parse (engine floor 1.3.4 vs JSONC 1.3.6, evidence above). Keep `validateWrangler`, because it is the only pre-deploy owner of the static-assets property (A,B,C,D,E). Delete is rejected.
- Q2 · Config location. Leave `extension.yaml:66` and pass the path explicitly (C). Or the verifier finds `wrangler.json`/`.jsonc`/`.toml` in the site folder, records a skip when none exists and fails when more than one exists (D). Or remove the hard-coded default (C O2).

### promotion-consumers (#693)

- Q1 · Close #693 as delivered by 25ea36ea5 (A,B,C,D,E). Then either do nothing more and record the dead field (A,B,C), or add a small leaf that stops writing `consumers: []` in new records, with existing bytes preserved (D,E). Building a writer is rejected by all slots.

### split

- Independent leaves with no `blocked-by`: orphan rule, ingest runner, wrangler config, and possibly the consumers cut (A,B,C,D,E). Prose ownership: the ingest leaf owns `spider-findings-ingest.md` (A,D,E). Stale orphan prose in ingest and triage: owned by the orphan leaf (D,E) or kept out of it to avoid touching recorded model inputs (C).

## Pitfalls and what removes each

- Mapper change flips recorded outputs. A free before/after mapper run on every committed bundle removes it (A).
- Fixtures carrying real client hosts. Synthetic `*.test` hosts remove it (A,B,C,D,E).
- Bun API absent at the engine floor. Using only APIs proven present removes it, or the floor is stated as a limit (E P3, A).
- Ingest script renames evidence keys that triage reads (E P5). Removed by Q3's single envelope definition and by the leaf naming every consumer it keeps.
- Golden tests that freeze agent mistakes (E P8). Removed by judging properties computed from the raw CSVs (B,E).
- Prose pin tests on stale text (`seo-spider-subroutines.test.ts:421`). Rewrite or delete them under 4a (C).
- Reachability false orphans on partial exports. Removed by the `link_export_incomplete` hold (C,D).

## Recorded only

- `.spec/schema.md` is a selection-time copy that is never refreshed (A,C,D,E).
- Manual phases close on approval with no evidence check (D,E).
- `validateWrangler` fails any config with `main` (D F2). Trailing-comma JSONC crash (D).
- `admin-client-handover` `archive.ts:30` drops a root `wrangler.toml` (C).
- `LINK_REQUIRED_COLUMNS` requires `Crawlability`, which a 2026-06 Essex crawl lacks (D F1).
- `verify-redirect-continuity.ts` has no importing test (E X1).
- #684 is closed (B,D,E).
