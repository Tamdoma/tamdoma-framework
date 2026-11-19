# Orphan rule (#687)

## Question

Q1. Does a sitemap member count as linked when one followed link points at it (one-hop), or only when a crawler can reach it from the crawl start through followed links (reachability)?

Q2. What does the mapper do when the export lacks the `Follow` column or the source robots columns?

### Carries

- Signposts 2a to 7a (forks/signposts.md). Hard limit: committed fixtures use scrubbed synthetic domains.
- Closed leaf issues/closed/built-link-orphans/ (#683): self-links never count, and a member whose `Hyperlink` rows fall short of its `Inlinks` is `link_export_incomplete`, never an orphan.

## Findings

Merged notes: slots/map-merged.md. Rebuttals: slots/rebuttal-{B,C,D,E}.md.

- Reproduced at HEAD e2592cf56 by B, C, D and E on scratch bundles. `map-sitemap-membership.ts:255-258` counts any non-self internal `Hyperlink` row. C also saw the crawl root `/` flagged as an orphan because it had `Inlinks=0` (rebuttal-C).
- better-than-training · Screaming Frog docs "Internal Nofollow Inlinks Only" (https://www.screamingfrog.co.uk/seo-spider/issues/links/internal-nofollow-inlinks-only/, read 2026-11-18): link-level nofollow comes from rel attributes. Whether `Follow=false` is set for links on a meta-nofollow page is unobserved. In the G2b fixture all 6 `Follow=false` rows are `Rel=nofollow` external links (A, measured), and no fixture has a page-level nofollow source. Reading both signals is correct under either behavior.
- better-than-training · Screaming Frog orphan docs via search (https://www.screamingfrog.co.uk/find-orphan-pages, 2026-11-18): SF's orphans are "URLs only in an XML Sitemap, but were not discovered during the crawl" (blank `Crawl Depth`), which is reachability from the start URL. This was not used as the source, because the profile's nofollow setting is in a Java-serialized file that was not decoded.
- The #687 report: the posts were linked "only from those archives, or from other posts in the same orphaned set". One-hop misses the second group (C,D,E).
- Partial exports: holding back only the member does not protect pages behind a hub whose rows are short (C, B). Treating every internal node with fewer `Hyperlink` rows than its `Inlinks` as reached removes it (C seeding, E all-node completeness, D revised).

## Taken

A's pick under full autopilot, not operator words: `1a 2a`.

- 1a reachability. A member is linked only when a walk reaches it from the crawl start. The walk starts at `manifest.site` without a fragment, follows `HTTP Redirect` rows, and follows a `Hyperlink` row only when the row's `Follow` is true (case-insensitive) and the source page's `internal_all.csv` row has no `nofollow` or `none` token in any `Meta Robots *` or `X-Robots-Tag *` column. Every internal page whose `Hyperlink` row count is below its `internal_all.csv` `Inlinks` is also a walk start (reached, unknown inbound), and a member in that state stays `link_export_incomplete` as today. Self-links never count. The crawl start is never an orphan. An unreached indexable 200 member is `sitemap_only_orphan`, with one evidence field naming the cause: `no_inlinks` (no non-self internal hyperlink row), `nofollow_only` (rows exist, none followable) or `unreachable` (followable rows exist, but from pages the walk does not reach). Decided by the report's own case and by matching what crawlers do. Rejected 1b (one-hop): it misses the report's posts that link only to each other. Rejected reading SF `Crawl Depth`: its nofollow behavior depends on an undecoded profile.
- 2a. `Follow` becomes a required link-export column. When it is absent, the orphan assessment is a named data gap through the existing `data_not_available` path, naming the column and the recovery (re-export `Links:All Inlinks`), and membership, bad-member and missing facts stay. Robots columns stay optional. When none is present in `internal_all.csv`, the section records `source_robots: not_captured` once and source pages count as followable. Raw row counts for `link_export_incomplete` are taken before the follow filter (B). Rejected 2b: it would block core-tier bundles. Decided by signpost 5a.
- Binding: the leaf owns `map-sitemap-membership.ts` and its tests only. It edits no prose in `spider-findings-ingest.md` or `spider-findings-triage.md`, because those are recorded model inputs and the ingest-runner leaf owns them.
- Pitfalls removed: false orphans behind short exports (the all-node start rule, a done-criterion); a real client host in fixtures (synthetic `*.test` hosts); the home page called orphan (start never orphan, a done-criterion).
- Standing dissent: B keeps one-hop. B says reachability answers a wider question and can over-report on partial crawls. A holds that the all-node start rule covers partial exports, because a missing edge always shows as a short row count on its destination.

Drawing kept with the pick:

```text
1a  home -> hub -> post
    archive(nofollow) -/-> X
    X, postA, postB: orphan
```

Correction 2026-11-18, A's, adopted from the final-shape check (slots/final-check-{B,C,D,E}.md), binding over 2a's wording where they differ:

- A missing `Follow` column is its own partial outcome, not the existing `gap()` (which resets membership, `map-sitemap-membership.ts:165-170`). `Follow` stays out of `LINK_REQUIRED_COLUMNS`. When it is absent, the section is written with `members`, `bad_members`, `missing` and `link_export_incomplete`, `orphans` is empty, and one `data_not_available` finding (handler `sitemap-membership`) names the missing column `Follow` and the recovery "re-export `Links:All Inlinks`". `Follow` stays an optional column in the registry, so the completeness preflight does not stop full-tier runs (C,D,E).
- Graph identity: the crawl start and every `Source`, `Destination` and `Address` are compared after fragment removal and WHATWG URL serialization (`new URL(...).href`). Output keeps the original address strings. When the start matches no `internal_all.csv` `Address` and no `HTTP Redirect` source, the same partial outcome applies, with a finding naming the unmatched start, and no orphan verdicts (B,C,D,E).
- Each `orphans[]` item carries `cause` with one of `no_inlinks`, `nofollow_only` or `unreachable`. The section carries `source_robots: "not_captured"` only when no robots column is present (C).

### Proof K1

- operation: read the committed bundles' export headers and manifest `site` values the reachability rule relies on
- command: `head -1 kit/fixtures/*/raw/all_inlinks.csv`, `head -1 kit/fixtures/*/raw/internal_all.csv`, `grep '"site"' kit/fixtures/*/manifest.json` from `.claude/skills/test-audit-technical-seo`, then `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/` from the framework root
- inputs: `internal-all-robert`, `modernmedicalfl-g2b-full`, `triage-rule-edges`
- identity: local user, no credentials
- version: framework HEAD e2592cf56, Bun 1.4.4
- date: 2026-11-18
- result: `all_inlinks.csv` in G2b and `triage-rule-edges` has `Follow`, `Rel` and `Crawlability` (`internal-all-robert` has no link export). Every `internal_all.csv` has `Address`, `Meta Robots 1`, `X-Robots-Tag 1` and `Inlinks`. All three `site` values end in `/`. G2b's header starts with a BOM. Existing suite: 91 pass, 0 fail.
- cleanup: read-only, `git status` clean for `.claude`
- limits: no committed bundle has a page-level nofollow source or a slashless `site`, so those cases need new synthetic `*.test` fixtures. G2b carries a real client host already committed, so new cases do not copy it.
