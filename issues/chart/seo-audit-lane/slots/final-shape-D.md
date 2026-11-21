# Final-shape check D: seo-audit-lane (round: map picks)

Slot D, 2026-11-21, main 93b2970cbb. Disagreements only. `SKILL/` means `.claude/skills/test-audit-technical-seo/`. g2b means `SKILL/kit/fixtures/modernmedicalfl-g2b-full`.

## C1. sitemap-child [corr B R1] does not hold: the gap cannot fire, and the criterion conflicts with the pick

- The criterion says an index whose child was not read "leaves zero page members and the existing XML Sitemap rows coverage gap fires; no missing-page findings are written".
- Evidence: in `mapSitemapMembership` (`SKILL/scripts/map-sitemap-membership.ts`) the gap is `if (memberRows.size === 0) return gap(["XML Sitemap rows"])`. It fires only when no `XML Sitemap` destination exists at all.
- An unread child is the `Destination` of the index row and the `Source` of nothing. The picked rule removes only sources, so the child stays in `memberRows`, the size is 1 and the gap does not fire.
- What main plus the pick then does: the child is the only member. With the row shape g2b shows for a sitemap file (`application/xml`, 200, `Indexable`, Inlinks 0 in `raw/internal_all.csv`) it is reported as `sitemap_only_orphan`. The `missing` loop then writes one "missing from sitemap" finding for every indexable `text/html` page, because none is in `memberRows`.
- Conflict inside the proposal: the next line keeps a failed child as `non_200_member`. That makes it a member, which also keeps the gap from firing.
- Consequence: the criterion cannot pass in the leaf while "No media-type rule" stands. The only signal on main that tells an unread child from a listed page is the internal row's `Content Type`. The door must either drop the criterion and record the unread-child case as a known false wave (one orphan plus every page "missing"), or take a second signal and name its values and source.

## C2. healthy-inventory [corr D P1, B R3]: the `internal-link` condition leaves about 30% of the rows unclassified

- The condition is "a followed `Hyperlink` row to a 200 target".
- Evidence: g2b `raw/all_inlinks.csv` by `Type`, `Follow`, `Status Code` (counted 2026-11-21): `Hyperlink` true 200 is 6,370. Other types to a 200 target are 2,582: `Misc` 970, `Font` 527, `Image` 384, `JavaScript` 349, `CSS` 228, `HTML Canonical` 57, `XML Sitemap` 57, `Iframe` 10. A further 154 are `Hyperlink` 302 (57), `Misc` status 0 (57) and `Iframe` status 0 (40).
- The `links-inlinks` emitter in `SKILL/scripts/ingest-spider-findings.ts` emits every one of these as an `internal-link` finding. The two `internal-link` defect rows in the Rule Table are dead-end and systematic-gap rows, so none of the 2,736 matches any row.
- Consequence: on g2b at least 2,736 `internal-link` findings stay `unclassified-finding`. The seed's largest group (U1) is only partly cleared, and the re-record cannot show zero unclassified rows.
- Needed in the leaf: the condition names every link `type` to a 200 target, and the proposal says what a status 0 row and a 302 row are. The 302 link already has its own `redirected-inlink` finding from another export.

## C3. healthy-inventory [corr B R4] leaves U6 open, so the criterion in Split [corr B R10] cannot pass

- [corr B R4] says a row whose only fact is `word_count_change` is not healthy. The proposal names no row that it does match.
- Evidence: the `javascript` emitter adds `word_count_change` when `Word Count Change` is any non-zero number. On g2b all 57 rows are non-zero. After the #785 fix every g2b row carries exactly `["word_count_change"]`.
- The three `javascript-rendering` rows in the Rule Table cover rendered noindex, canonical conflict, a mismatch "that changes indexation", blocked resources and a rendered status discrepancy. A word-count difference alone matches none.
- Consequence: 57 of 57 g2b rows stay `unclassified-finding`, which is the seed's U6 unchanged. The "end-to-end U6 proof" in the re-record passes only if the synthetic bundle uses `Word Count Change` 0, and that would prove nothing about a real crawl.
- Needed: one named row for "only `word_count_change`" with its severity and fixability, decided by the door, or U6 stated as not delivered by this leaf.

## C4. healthy-inventory: `canonical` "facts only `self`" misses paginated pages

- Evidence: the `canonicals` emitter adds `pagination_member` beside `self` when a rel next or prev cell is set. `["self", "pagination_member"]` matches neither the healthy row nor a defect row.
- Consequence: each paginated page with a correct self canonical becomes `unclassified-finding`. g2b has none, so no proof on main would show it. State it in the row or record it as unproven.

## C5. pagespeed-samples [corr B R9] does not hold: the samples reach `findings.json` and the triage model

- The line says the finding's headline fields keep their meaning and "the extra samples ride inside the ranked slot".
- Evidence: `rankPagespeed` (`SKILL/scripts/rank-pagespeed.ts`) bands the parsed `pagespeed.json` in place and writes each slot whole. The `pagespeed` emitter in `ingest-spider-findings.ts` copies the whole ranked slot into each finding: `{ slot: group, strategy_or_form: name, result: slot }`.
- Consequence: every lab finding gains five samples in `evidence.result`. That is a model-facing input change on every real run. A re-record on a bundle without pagespeed data leaves it unread, which the Split line allows ("only if its bundle holds pagespeed data"). The Rule Table has no text for sample arrays, so the model may band single samples.
- Needed: either the samples stay in `pagespeed.json` and are left out of the ranked slot (no model-facing change), or the re-record bundle must hold pagespeed data and is blocked by this leaf without the "only if".

## C6. pagespeed-samples: three states are undefined, so "resume fills missing samples" and "median LCP sample" cannot be proven

- Evidence: `SlotStatus` and `RETRIED_STATUSES` in `integrations/pagespeed/shared.ts` give a slot one status. `collect.ts` sets `file.processed = !retried` and `file.full_lab_coverage = !labUnmeasured` from it.
- Undefined by the proposal:
  1. A slot holding 1 to 4 samples after a quota stop. It is neither `measured` nor a retried status today.
  2. How many extra calls a duplicate `fetchTime` may cost. With "not counted" and no bound, a cached response keeps the slot open and `processed` false on every resume. The standing design requires process bounds to hold.
  3. A slot where one of the five calls ends `page_error`, and which sample is "the median LCP" when an even number is held.
- Consequence: the leaf cannot write one right answer for resume or for the reported sample until these are picked.

## C7. pagespeed-samples "waits on N4" conflicts with signpost 5a

- Evidence: the leaf's criteria are provable on replay. `integrations/tests/pagespeed.test.ts` stubs fetch through `setPagespeedRuntimeForTests` over `recorded-psi-200.json`, and its `lcp_diagnosis` cases already derive altered copies in the test. The request does not change, because PSI v5 has no multi-run parameter.
- One free call cannot show the cache window (that needs two calls inside a minute) or the run time of five rounds.
- Consequence: a deterministic leaf is held on an operator need that proves none of its criteria. N4 should inform the run-time note only, and the duplicate rule's live behaviour should be stated as unproven.

## C8. Split: two blocked-by edges are not on consumed output

- Evidence: `pagespeed-preflight` edits setup text. No recording covers the setup route (`SKILL/kit/fixtures/recordings` holds ingest and triage stages), so the triage re-record consumes nothing from it. Signpost 5a says "blocked-by only on consumed output".
- `sitemap-child-member` changes mapper output only for an index sitemap (its own case "flat g2b keeps 57 members"). The new synthetic bundle is specified with healthy rows and missing-CSP rows, not an index.
- Consequence: "blocked by the first five" holds the re-record behind two leaves it does not read. Block on `sitemap-child-member` only if the bundle holds an index sitemap, and drop `pagespeed-preflight`.

## C9. pagespeed-doctor [corr B R6] needs one existing test changed

- Evidence: `integrations/tests/seo-spider-subroutines.test.ts`, test "technical SEO skill defines the setup and crawl scopes used by the seo blueprint", asserts that `SKILL.md` contains `bun run integration seo-spider doctor` and the `pull --url <target>` line.
- Consequence: pointing `SKILL.md` at setup removes text this test requires. The correction holds only if the leaf owns that test change and gives the reason for the deleted expectation.
