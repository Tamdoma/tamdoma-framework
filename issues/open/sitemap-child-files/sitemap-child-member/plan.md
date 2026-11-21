# Plan: sitemap-child-member

Slot A plan.synthesis, 2026-11-21. Sources: brief.md, design.md (locked; brief-vs-design conflicts resolved in the design's favor, none found), live checkout at base 3c82a850ed.

## Decisions

- **D1** — Filter where members are collected. After `memberRows` is built (all distinct `XML Sitemap` Destinations) and `internalByAddress` exists, delete each member `address` from `memberRows` when either holds: (a) `address` is the `Source` of any `XML Sitemap` row — a set `sitemapSources` is collected in the same pass that builds `memberRows`; or (b) its `internalByAddress` row has `Status Code` exactly 200 and a `Content Type` that, taken before the first `;`, trimmed and lowercased, is `application/xml` or `text/xml` (RFC 7303 XML media types, per design). Every deleted address is also added to a `sitemapFiles` set. Filtered `memberRows` then feeds `members`, the bad-member loop and the orphan walk inputs unchanged.
- **D1b** — `sitemapFiles` also guards the missing loop: `if (address === "" || memberRows.has(address) || sitemapFiles.has(address)) continue`. Without it a dropped `text/html` sitemap file (e.g. a mid index serving HTML) resurfaces as `missing_from_sitemap`, violating criterion 1's "neither sitemap file appears in any sitemap-membership finding". Found by red run E3a.
- **D2** — The source rule ignores status and media type. A `Source` member is dropped whatever its Internal:All row says (design correction: "a file that is the `Source` of `XML Sitemap` rows is excluded whatever its status"). A source with no Internal:All row is also dropped — it was read, so it never reaches `member_without_internal_row`. (Clarifies the design's stated limit: that limit's "no Internal:All row" child means a child never listed as a Source, which stays a member.)
- **D3** — Empty-member-set gap. When `memberRows` was non-empty before the filter and is empty after it, return `gap(["XML Sitemap page rows"], { recovery: "the sitemap lists only sitemap files; check that each child sitemap lists pages" })` — i.e. `appendGap` with `missing: ["XML Sitemap page rows"]` plus `recovery` through the existing `extra` parameter, the same mechanism the `Follow` gap uses. The pre-filter empty check keeps `gap(["XML Sitemap rows"])` for zero XML Sitemap rows. The gap path writes no `sitemap_membership` section, matching the other `data_not_available` outcomes.
- **D4** — `gap` helper signature gains an optional `extra` parameter forwarded to `appendGap`, so the new gap and the existing zero-rows gap share one path.
- **D5** — Doc updates restate the member rule in the two owned sentences (design correction D G10): `spider-findings-ingest.md` "Sitemap membership" gets one sentence — a member is dropped when it is the `Source` of `XML Sitemap` rows, or when its Internal:All row is 200 with media type (before `;`, trimmed, lowercased) `application/xml` or `text/xml`; dropped files are never missing or orphan candidates; an index whose listings are all sitemap files writes the `XML Sitemap page rows` gap. `consumer-design-notes.md` `members` line gets the parallel sentence. No other doc touched.
- **D6** — Nested chains need no recursion. The source/media-type predicate applied to each member independently drops every level (index and child are each Sources and/or XML-typed 200s); criterion 2 falls out of D1, no traversal is added.
- **D7** — Open-for-the-plan answer: the triage-rule-edges sitemap-only-orphan case does not change. Its bundle is flat: `sitemap.xml` appears only as `Source` of `XML Sitemap` rows, never as a `Destination`, so it is not a member today and the filter changes nothing. Verified on the live fixture (`all_inlinks.csv` rows 2-14 are flat `sitemap.xml`→page rows; `internal_all.csv` has no sitemap row). The existing test's `not.toContain("sitemap.xml")` assertions keep passing.

## Read-first

- `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` — member collection ~line 220, `appendGap` ~line 95, `gap` closure ~line 190, bad-member/missing loops ~lines 305-390.
- `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` — leaf's new cases are the `sitemap membership child sitemap files` describe; builders mirror the existing `linkRow`/`internalRow`/`bundle` helpers.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` § Sitemap membership (lines ~159-177).
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` line ~110 (`sitemap_membership` section).
- `.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/raw/{all_inlinks,internal_all}.csv` — flat ground truth (57 XML Sitemap destinations, `sitemap.xml` only as Source).

## Needed interfaces

- `appendGap(findings, sourceFile, missing, extra?)` — existing `extra` key already supports `recovery`; D4 forwards it.
- CSV cell values: `Content Type` may carry `Application/XML; charset=utf-8` — normalize `split(";")[0].trim().toLowerCase()` (the missing loop already splits on `;` for `text/html`, without lowercase; the member filter must lowercase).
- No new interfaces, files, flags or config.

## Checklist / waves

Every owned path is in one unit; the run is serial-solo (A implements with no workers).

- **U1** — Mapper + docs.
  - `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts`: `sitemapSources` set, post-collection filter, `sitemapFiles` exclusion in the missing loop, empty-after-filter gap (D1-D4).
  - `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`: member-rule sentence + gap sentence (D5).
  - `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md`: `members` line (D5).
  - `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`: committed test cases (already committed on this branch before product code).
  - Docs affected: the two files above, one line each as stated. `SKILL.md`, `kit/` docs and every other doc: not affected (design names exactly these two files' member-rule sentences).

## Done-criterion proofs

| # | Criterion | Observation | Proof command | Size / rerun |
|---|-----------|-------------|---------------|--------------|
| 1 | index→child→pages ≡ flat members/bad_members/orphans; neither file in findings or section | `sitemap_membership` on a hand-written index bundle vs the same pages listed flat; product failure caught: child sitemap reported as member/orphan/missing | `bun run test:technical-page-inventory` (new tests `criterion 1 …` and `criterion 1 orphan parity …` in `sitemap-membership.test.ts`) | seconds; rerun on any change to member collection or the filter |
| 2 | index→index→child drops both files | same bundle with a mid index; asserts `members === [PAGE]` and no `.xml` string in section/findings | same runner, test `criterion 2 …` | seconds |
| 3 | non-200 empty child stays `non_200_member` for XML or HTML type; listing source excluded whatever its status | bundle with a 404 `application/xml` child, a 404 `text/html` child and a 404 source; asserts `bad_members` facts and total absence of the dead source | same runner, test `criterion 3 …` | seconds |
| 4 | charset-variant XML child is no member; index listing only such files writes no missing finding and exactly one gap `missing: ["XML Sitemap page rows"]` + `recovery` string | bundle with `Application/XML; charset=utf-8` child; asserts undefined section, one `data_not_available`, exact `missing`/`recovery` | same runner, test `criterion 4 …` + `empty listing children …` | seconds |
| 5 | flat g2b keeps 57 members and identical findings | existing committed-bundle test (unchanged) | same runner, test `sitemap membership on the committed g2b bundle` | seconds |

The runner `bun run test:technical-page-inventory` = `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/` exists at base (package.json:46). All proofs are one file inside it; the criterion names the whole script so the green proof runs the whole script. No merge_checks or suite additions.

## Condition checks (each done-criterion condition vs each decision)

- **C1 condition: drop rule covers source and media-type.** Decision D1. Violation shown red: with the filter absent (the code as it exists today, run `child-member-tests-red-unfixed`), `members` carries `sitemap-index.xml`/`sitemap-child.xml` instead of `[PAGE]` — test fails on the members assertion. Recorded below.
- **C1/C2 condition: every nesting level drops, including a non-XML-typed level.** Decision D6 + D2. Violation: a media-type-only filter (source rule absent) keeps a `text/html` 200 mid index a member and reports it `missing_from_sitemap`. Red edit E2: `sitemapSources.clear()` before the filter. The c2 test gives the mid index `text/html` 200 precisely so only the source rule can drop it. Run recorded below.
- **C3 condition (a): the media drop is status-gated.** Decision D1(b). Violation: dropping on XML media type regardless of status drops `sitemap-xml404.xml`, losing the `non_200_member` finding. Red edit E3a: remove `statusCode === 200` from the media predicate. Run recorded below.
- **C3 condition (b): the source drop ignores status.** Decision D2. Violation: gating the source drop on status 200 keeps `sitemap-dead.xml` (404) as a bad member; the test fails on the `not.toContain("sitemap-dead.xml")` assertion. Red edit E3b. Run recorded below.
- **C4 condition (a): media type normalizes before `;`, trimmed, lowercased.** Decision D1(b). Violation: comparing raw `Content Type` leaves `Application/XML; charset=utf-8` a member; the test fails on `toBeUndefined`/gap assertions. Red edit E4a. Run recorded below.
- **C4 condition (b): the only-sitemap-files outcome writes the new gap label and recovery, not `XML Sitemap rows` and no missing finding.** Decision D3. Violation: `gap(["XML Sitemap rows"])` writes the wrong `missing` label; the test fails on `evidence.missing`/`evidence.recovery`. Red edit E4b. Run recorded below.
- **C5 condition: flat bundles are unchanged.** The filter only deletes members that are sitemap files; g2b's `sitemap.xml` is never a `Destination` (verified in the fixture). No test edit needed beyond the existing green test; no reachable violation that leaves c1-c4 green.
- **Dropped-member must not resurface as missing.** Decision D1b. Violation: a dropped member still passes the missing loop's `memberRows.has` check; a `text/html` dropped file becomes `missing_from_sitemap`. Shown red inside E3a's run (c2 failed on `missing` carrying `sitemap-mid.xml` before D1b was added); after D1b the same violation shape is covered by the c2 `.xml` absence assertion on `missing`.

## Red runs

All runs `akrogon run-check --name <label> -- bun test --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`.

- `child-member-tests-red-unfixed` (unfixed mapper at base) → exit 1, log `implementation/check-child-member-tests-red-unfixed-1795274164962-3014895.log`. 5 of 6 new tests fail (c1, c2, c3, c4; c1 on members carrying `sitemap-index.xml`/`sitemap-child.xml`). Orphan-parity passes unfixed: it asserts nested≡flat orphans and PAGE is the orphan under both shapes — the equality is the proof. All 19 pre-existing tests pass.
- `child-member-red-E2` (media-type rule only, `sitemapSources.clear()`) → exit 1, log `implementation/check-child-member-red-E2-1795274220872-3075573.log`. c2 fails (text/html mid index survives) and c3 fails (404 source `sitemap-dead.xml` survives).
- `child-member-red-E3a` (media drop without the status gate) → exit 1, log `implementation/check-child-member-red-E3a-1795274245023-3096102.log`. c3 fails: `sitemap-xml404.xml` is dropped instead of staying `non_200_member`. (An earlier E3a form before D1b also failed c2 on `missing` — the finding that produced D1b.)
- `child-member-red-E3b` (source drop gated on status 200) → exit 1, log `implementation/check-child-member-red-E3b-1795274248747-3103038.log`. c3 fails: `sitemap-dead.xml` (404) stays a member instead of being excluded by the source rule.
- `child-member-red-E4a` (raw `Content Type` compare, no `;`/trim/lowercase) → exit 1, log `implementation/check-child-member-red-E4a-1795274254945-3106164.log`. c4 fails: `Application/XML; charset=utf-8` child stays a member, no gap written.
- `child-member-red-E4b` (empty-after-filter gap uses `XML Sitemap rows` label) → exit 1, log `implementation/check-child-member-red-E4b-1795274259249-3112833.log`. c4 fails on `evidence.missing`/`evidence.recovery`.
- `child-member-tests-green-reference` (reference implementation, incl. D1b) → exit 0, log `implementation/check-child-member-tests-green-reference-1795274239302-3090815.log`. 24 pass. Reference was reverted before the test commit; it exists only to validate the test expectations.

## Environment / grants

- `env_names: []`, `produces: []`, `grants: []` — `akrogon status` reports no `Missing:` lines; no credential or paid operation is required.
- No model stage, no recording, no live or paid call in this leaf. All inputs are hand-written fixtures inside the test (design: index-shaped inputs are hand-written; labeled so in the test header comment).

## Stated limits preserved

- A child never listed as a Source with no Internal:All row stays `member_without_internal_row`; a non-XML-typed non-source member stays a member. `sitemaps_all.csv` stays unread. `links-inlinks` `internal-link` findings for `XML Sitemap` rows are unchanged (not mapper output). `data_not_available` triage handling unchanged.

## Serial-solo note

One unit owns all paths → serial-solo: implement-issue has A implement this plan directly, no workers.

## Implementation notes

- 2026-11-21 — Brief criterion 1 requires both sitemap files out of the section and findings. Exclude every `XML Sitemap` listing source from the missing scan, including a top-level index that never appears as a destination, and verify the case with an indexable `text/html` root in the existing CLI suite.
