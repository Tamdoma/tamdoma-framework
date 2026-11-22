# Review A: sitemap-child-member

check.review, slot A, 2026-11-21. Base `3c82a850ed`, reviewed head `925ec9ba0e` (commits f1106f25e tests + 925ec9ba0e fix/docs). Diff: 4 files, +198/−7.

## Verification evidence

- `akrogon verify` receipt on reviewed head: `verify leaf 925ec9ba0e…: green` (implement end; diff unchanged since — no rerun needed).
- `implementation/check-technical-page-inventory-1795274329951-3196365.log`: 114 pass, 0 fail — all five done-criteria proven by named tests in `sitemap-membership.test.ts`.
- Code trace: `memberRows` collects all `XML Sitemap` Destinations and `sitemapSources` in one pass; filter drops a member that is a Source or whose Internal:All row is 200 with media type `application/xml`/`text/xml` after `split(";")[0].trim().toLowerCase()`; dropped addresses land in `sitemapFiles`, which additionally guards the missing loop; empty-after-filter returns `gap(["XML Sitemap page rows"], { recovery: … })` through the `gap` helper's new `extra` parameter.
- Criteria trace: c1 nested≡flat members/bad_members/orphans + findings, no `.xml` strings anywhere — tested, green (also shown red on unfixed base per plan). c2 nested chain with `text/html` mid index — only the source rule can drop it, tested. c3 XML 404 + HTML 404 children stay `non_200_member`; 404 listing source fully excluded — tested. c4 `Application/XML; charset=utf-8` child, single gap with exact `missing`/`recovery` — tested. c5 g2b flat bundle untouched (its `sitemap.xml` is never a Destination), existing test green.
- Design exclusions held: `sitemaps_all.csv` unread; `links-inlinks` emitters untouched; triage text untouched; stated limits asserted by the `stated limits` test.
- `Test-Change:` trailer on f1106f25e correct: new describe added, no existing expectation changed.
- Docs: both member-rule sentences restated per design correction D G10; claims trace to code. No AREA.md in diff.
- Grants/env: `grants: []`, `env_names: []`; no covered operations, no count issues, no paid activity.

## Findings

**N1 (Nit)** — `spider-findings-ingest.md` line ~177 paragraph enumerating gap outcomes ("A missing link export, a missing `internal_all.csv`, a missing required column, or zero `XML Sitemap` rows …") does not name the new all-sitemap-files outcome. Deferred: the same file's updated member bullet already states that outcome with its exact `missing`/`recovery`, so no reader today can conclude the list is exhaustive; the paragraph's purpose is enumerating section-suppressing outcomes and the new one is documented one screen above. Promotes to a Fix if the paragraph is later cited as the exhaustive gap list by a consumer.

**N2 (Nit)** — Source→member match is a verbatim string compare: a `Source` value that is a non-canonical form of the Destination (trailing-slash or case difference) would not drop the child sitemap. Deferred: both values come from the same Screaming Frog export which writes canonical URLs consistently (verified in g2b and triage-rule-edges fixtures, where Source and Destination strings agree byte-for-byte); no realistic source of a mismatched export exists today. A real crawl exhibiting divergent forms would promote it.

## Verdict

`nits` — no Fix; every done-criterion proven green on the reviewed head.
