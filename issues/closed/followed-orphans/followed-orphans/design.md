# Design: followed-orphans

## Binding decisions, verbatim

From issues/chart/seo-audit-pipeline/forks/orphan-rule.md, Taken (A's picks under full autopilot, 2026-11-18, not operator words), with the final-shape corrections:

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

From forks/signposts.md, Taken (A's picks under full autopilot, not operator words), carried to every leaf: 2a delete a check that cannot prove its claim and name what still catches the failure; 3a add a check only with an owner, the evidence it reads, a failure that matters and a recovery, reading the one source; 4a a self-test is one passing case and one failing case on the property; 5a a check runs only on evidence the site can have, and a missing artifact gets a named recovery or a recorded skip; 7a one leaf per root mechanism. Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Excluded binding decisions: forks/ingest-runner.md belongs to leaf ingest-runner, forks/wrangler-config.md belongs to leaf wrangler-config; forks/promotion-consumers.md closed #693 with no leaf.

Leaf review, 2026-11-18 (issues/chart/seo-audit-pipeline/slots/leaf-review-{B,C,D,E}.md): corrections adopted as binding and tagged by slot in the brief and the architecture below (peer findings, no new mechanism).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: a pure mapper change proven by the mapper's own tests at its real boundary (`mapSitemapMembership(manifestPath, findingsPath)` writing `findings.json`), on synthetic `*.test` bundles built inside the test. Criterion 1 is a bug fix shown failing before and passing after. Criteria 2 to 5 are consequential edge cases with one right answer written here. Criterion 6 runs the mapper on the committed bundles and compares the address sets, which catches a regression on real exports. No model choice, no outside call, no recording changes. The two existing self-link and short-export cases stay.

## Leaf architecture

Owned surfaces: `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts`, `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` and new synthetic fixture rows under that test's own setup, and the `sitemap_membership` sentence in `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md`.

Literal interface: each `orphans[]` item gains `cause: "no_inlinks" | "nofollow_only" | "unreachable"`. The section gains optional `source_robots: "not_captured"`, present only when no robots column exists. The partial outcome writes the section with `orphans: []` and appends one finding through the existing `appendGap` shape (handler `sitemap-membership`, category `data_not_available`) whose evidence names the missing column or the unmatched start and the recovery.

Changed state and its consumers:
- `sitemap_membership.orphans` gains a field. Readers: triage reads the evidence (`subroutines/validation/spider-findings-triage.md`, prose owned by leaf ingest-runner), and `test/sitemap-membership.test.ts`. No TypeScript reader outside the mapper reads `orphans`. Adding a field breaks no reader.
- Which members become orphans changes on bundles with nofollow-only or unreachable members. Criterion 6 shows the committed bundles are unchanged. The recordings under `kit/fixtures/recordings/` replay triage output, not the mapper, and stay untouched.
- `gap()` (which calls `resetMembership`) keeps its meaning for the existing required-column gaps. The partial outcome is a separate path. Open for the plan: whether the partial path reuses `appendGap` directly or a small sibling helper.

Edge cases bound here (leaf review, 2026-11-18): a `Hyperlink` source with no `internal_all.csv` row is followable on `Follow` alone (D,E). Only valid http and https endpoints are normalized; an unparseable `Source`, `Destination` or `Address` forms no edge and keeps its original string, as the guarded path in `isInternalSource` does today (B,E). In `triage-rule-edges` 14 of 15 pages are short-export walk starts, so that bundle does not exercise the walk itself; criteria 1 to 3 do (D).

Exclusions: all prose in `spider-findings-ingest.md` and `spider-findings-triage.md`, and the pins in `integrations/tests/seo-spider-subroutines.test.ts`, belong to leaf ingest-runner. The registry `Optional Columns` for `links-inlinks` already lists `Follow` and stays unchanged. `LINK_REQUIRED_COLUMNS` and its `Crawlability` entry stay (recorded only in the chart).

Dependencies: none. Leaf ingest-runner runs this mapper through its existing export and excludes `sitemap_membership` from its own bundle expected values, so either order lands.
