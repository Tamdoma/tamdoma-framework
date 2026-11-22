# Design: sitemap-child-member

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.
7. New capability seeds (#782 live-site DataForSEO audit, #745 ecommerce dataLayer events). 7a the smallest useful outcome inside existing machinery, no paid DataForSEO call at charting. 7b a full new blueprint. Steers live-site-audit and analytics-tags.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### sitemap-child (forks/sitemap-child.md `## Taken`; A's pick under full autopilot, not operator words)

A's pick under full autopilot (signposts: A), 2026-11-21, not operator words: 1b, sourced and narrowed after two final-shape checks.

A sitemap member is dropped from members, bad members and orphans when either holds:
1. it is the `Source` of `XML Sitemap` rows (a listing sitemap file, no internal row needed; D E5.2);
2. its Internal:All row has status 200 and a media type, trimmed and lowercased before `;`, of `application/xml` or `text/xml`, the XML media types of RFC 7303 (https://www.rfc-editor.org/rfc/rfc7303, read 2026-11-21) (B F1, D E5.1, E6).

Binding done-criteria (one right answer each): index→child→pages gives the same members as the flat sitemap; index→index→child drops both files; a non-200 child with an XML or HTML error body stays `non_200_member`; flat g2b keeps 57 members; an index whose children list no pages writes no missing-page findings and its coverage gap says only sitemap files were listed, through `appendGap`'s extra field, not that `XML Sitemap` rows are missing (B F1, D E5.3). Stated limits: a child with no Internal:All row that lists nothing stays `member_without_internal_row`; a non-XML-typed child that lists nothing stays a member. The index fixture is hand-written (no index crawl on this machine).

Reason: the source rule alone cannot see an empty or unread child (B F1, D C1); the media type alone misses a gzip or oddly typed child that lists pages (D E5.2); both are one-right-answer signals with a source. Signpost 4a: fix at the producer. Rejected: 1a alone (leaves the empty-child false orphan); routing children to `bad_members` (renames the false finding); `.xml` suffix; `sitemaps_all.csv` (closed #538). Dissent: none standing.

Drawing kept: none (no visual choice).

Correction 2026-11-21, A (leaf review slots/leaf-review-B.md F11, slots/leaf-review-D.md G10, G11): the leaf also owns the member-rule sentences in `spider-findings-ingest.md` "Sitemap membership" and `docs/consumer-design-notes.md`; the gap is written with `missing: ["XML Sitemap page rows"]` and `recovery: "the sitemap lists only sitemap files; check that each child sitemap lists pages"`; criteria speak of mapper output only, since `links-inlinks` keeps raw `XML Sitemap` edges; a file that is the `Source` of `XML Sitemap` rows is excluded whatever its status.

/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation: a bug fix, so criterion 1 is shown failing before and passing after; every case is a mechanical one-right-answer check on mapper output with hand-written index inputs (allowed edge inputs); no model stage, no recording.

## Leaf architecture

- Owned: `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` (`mapSitemapMembership`, its member collection before the gap, bad-member and missing loops), the leaf's cases in `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`, and the member-rule sentences in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` section "Sitemap membership" and `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` (`members`), which state the old rule (D G10).
- `spider-findings-ingest.md` is a model-facing input of the triage-rule-edges recording, so `triage-rule-edges-rerecord` is blocked by this leaf (D G10).
- Index-shaped inputs are hand-written fixtures built inside the test (no index crawl exists on this machine); label them hand-written. The `XML Sitemap` row shape for index→child is the same `Type` the flat rows use (assumed, stated in the test).
- The gap uses `appendGap`'s existing `recovery` extra key, as the `Follow` gap does; `data_not_available` triage handling is unchanged.
- The `links-inlinks` emitter keeps writing one `internal-link` finding per `XML Sitemap` row; those are not mapper output (B F11, D G11).
- Stated limits: a child with no Internal:All row that lists nothing stays `member_without_internal_row`; a non-XML-typed child that lists nothing stays a member. `sitemaps_all.csv` stays unread (closed #538).
- Excluded: triage text (owned by `healthy-inventory-rules`), every other emitter.
- Open for the plan: whether the existing triage-rule-edges sitemap-only-orphan case changes (it must not; its bundle is flat).
