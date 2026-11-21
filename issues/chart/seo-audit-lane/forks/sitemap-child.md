# Sitemap child file counted as a page (#784)

## Question

This round settles how the sitemap mapper tells a sitemap file from a page, because every audit of a site with a sitemap index gets one false orphan per child sitemap.

### 1 · How should the mapper recognise a child sitemap file so it is never a sitemap member?

The mapper (`map-sitemap-membership.ts`, `mapSitemapMembership`, "Members first" loop) treats every link target of an `XML Sitemap` row as a page. A sitemap index links to `sitemap-0.xml` with that same row type, so the child file becomes a "page", passes every check (real Screaming Frog row in the g2b fixture: `/sitemap.xml`, `application/xml`, 200, `Indexable`, 0 inlinks) and is reported as an orphan.

Research: better-than-training · `map-sitemap-membership.ts` and `kit/fixtures/modernmedicalfl-g2b-full/raw/internal_all.csv`, read 2026-11-21 · the child has a real indexable row, so only its role separates it from a page · made the structural rule the recommendation. better-than-training · sitemaps.org protocol, index entries are sitemap locations (B, 2026-11-21).

- **1a (recommended)** A URL that is itself the `Source` of `XML Sitemap` rows is a sitemap file and is left out of members, bad members and orphans. One right answer from the same export. Cost: an empty child sitemap lists nothing, so it stays a member and is still reported; stated as unproven.
- **1b** 1a plus a media-type rule (`application/xml`, `text/xml` are never members). Also catches an empty child. Cost: needs a type list with a named source, and drops any XML URL a site lists on purpose.

How to choose: 1a is safe and exact; pick 1b only if empty child sitemaps turn up in real audits.

Pitfalls avoided: a failed child sitemap has no outgoing rows, stays a member and lands as `non_200_member`, a true defect (part of 1a). An index whose child was never read leaves no page members, so the existing "XML Sitemap rows" coverage gap fires instead of a site-wide missing-page report (done-criterion, B R1). The index-to-child row shape is hand-written in the fixture because no index crawl exists on this machine (fixture labelled hand-written, D R1).

Reply `1a` or `1b`.

Challenge check: B keeps the media-type extra for the empty child (B R1); D shows the type signal is real but rests on an unsourced type list (D P4). No sourced type list was found.

### Carries

Signposts 4a, 5a, 6a (forks/signposts.md). Map: slots/map-merged.md F1; rebuttals slots/map-rebuttal-B.md R1, slots/map-rebuttal-D.md P4.

## Findings

Merged notes: slots/map-merged.md F1. Rebuttals: B R1, D P4. Final-shape check: slots/final-shape-B.md, slots/final-shape-D.md.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-21, not operator words: 1b, sourced and narrowed after two final-shape checks.

A sitemap member is dropped from members, bad members and orphans when either holds:
1. it is the `Source` of `XML Sitemap` rows (a listing sitemap file, no internal row needed; D E5.2);
2. its Internal:All row has status 200 and a media type, trimmed and lowercased before `;`, of `application/xml` or `text/xml`, the XML media types of RFC 7303 (https://www.rfc-editor.org/rfc/rfc7303, read 2026-11-21) (B F1, D E5.1, E6).

Binding done-criteria (one right answer each): index→child→pages gives the same members as the flat sitemap; index→index→child drops both files; a non-200 child with an XML or HTML error body stays `non_200_member`; flat g2b keeps 57 members; an index whose children list no pages writes no missing-page findings and its coverage gap says only sitemap files were listed, through `appendGap`'s extra field, not that `XML Sitemap` rows are missing (B F1, D E5.3). Stated limits: a child with no Internal:All row that lists nothing stays `member_without_internal_row`; a non-XML-typed child that lists nothing stays a member. The index fixture is hand-written (no index crawl on this machine).

Reason: the source rule alone cannot see an empty or unread child (B F1, D C1); the media type alone misses a gzip or oddly typed child that lists pages (D E5.2); both are one-right-answer signals with a source. Signpost 4a: fix at the producer. Rejected: 1a alone (leaves the empty-child false orphan); routing children to `bad_members` (renames the false finding); `.xml` suffix; `sitemaps_all.csv` (closed #538). Dissent: none standing.

Drawing kept: none (no visual choice).

Correction 2026-11-21, A (leaf review slots/leaf-review-B.md F11, slots/leaf-review-D.md G10, G11): the leaf also owns the member-rule sentences in `spider-findings-ingest.md` "Sitemap membership" and `docs/consumer-design-notes.md`; the gap is written with `missing: ["XML Sitemap page rows"]` and `recovery: "the sitemap lists only sitemap files; check that each child sitemap lists pages"`; criteria speak of mapper output only, since `links-inlinks` keeps raw `XML Sitemap` edges; a file that is the `Source` of `XML Sitemap` rows is excluded whatever its status.
