# Map rebuttal D: seo-audit-lane

Slot D, 2026-11-21, main 93b2970cbb. Disagreements only. `SKILL/` means `.claude/skills/test-audit-technical-seo/`. Points P1, P3 and P5 correct lines that came from my own map.

## P1. F3 line "Each row names the fact condition": "no `facts` key" is not a healthy condition

- Wrong: "no `facts` key for `pagination` and `internal-link`" as the row condition, and "a single link row need no judgment".
- Evidence: the `pagination` and `links-inlinks` emitters in `SKILL/scripts/ingest-spider-findings.ts` never write a `facts` key. `pagination` writes only `rel_next_1`, `http_rel_next_1`, `rel_prev_1`, `http_rel_prev_1`, `canonical_link_element_1`, `indexability`. `links-inlinks` writes `pick(c, ["Anchor", "Type", "Status Code", "Status", "Follow", ...])`. So every row of both categories has no `facts` key, healthy or not.
- Evidence: g2b `all_inlinks.csv` holds rows that are not plainly healthy: 57 `Hyperlink` rows with status 302, 57 `Misc` and 40 `Iframe` rows with status 0 (counted 2026-11-21).
- Consequence: a row keyed on "no `facts` key" matches the whole category. That is the catch-all the F3 "Rejected" line forbids, and it would file every broken-pagination row and every link to a non-200 target as inventory.
- Correction: for these two categories the condition must name evidence values. `pagination`: all four rel cells empty. `internal-link`: the row's `status_code`, `follow` and `crawlability` values the leaf names as inventory. This is my map's F11 and D3 example, and I withdraw it for these two categories.

## P2. F3 line "Pick": the table's existing inventory rows are not all `info` / `external`

- Missing fact: only `meta-description` in range, `site-overview`, `data_not_available` and `unrecognized-export` are `info` / `external`. The three other inventory rows are `info` / `review-needed`: `h2 | inventory-only`, `hreflang | inventory-only`, `external-link | high outlink count or inventory-only note` (Rule Table in `SKILL/subroutines/validation/spider-findings-triage.md`).
- `external` is defined as "not a site defect or requires rerunning the crawl or extending the pipeline" (`SKILL/docs/consumer-design-notes.md`). So `external` is the right value for the new rows.
- Consequence: after L4 the table holds two styles for the same state. On g2b the 11,683 `external-link` rows stay in the `review-needed` group that the `technical-seo-fix` `review-and-plan` phase reads. The door should say whether L4 leaves those three rows alone (outside the seed) or the mismatch gets its own note.

## P3. F3 line "Cost": do not add rows to the `triage-rule-edges` bundle

- Wrong: "The `triage-rule-edges` bundle needs synthetic healthy rows per category". This came from my map.
- Evidence: the bundle is the input of existing deterministic tests and recordings. `SKILL/test/sitemap-membership.test.ts` ("sitemap membership on the triage-rule-edges bundle (criterion 2)"), `SKILL/test/ingest-spider-findings.test.ts` (bundle list entry `triage-rule-edges`) and `SKILL/test/ingest-recording.test.ts` all read it.
- Consequence: editing the bundle changes the expected values of those tests and breaks the tie between the existing recordings and the inputs they captured (signpost 5a).
- Correction: L7 records on a bundle that already holds healthy rows (g2b, at 21,888 findings and the session cost that brings) or on a new synthetic bundle made for it. The door picks which and the grant bound follows from it.

## P4. F1 lines "Extra" and "Pitfalls": a real sitemap-file row exists in g2b

- Missing fact: g2b `raw/internal_all.csv` has the row `https://modernmedicalfl.com/sitemap.xml`, Content Type `application/xml`, status 200, `Indexable`, Inlinks 0 (read 2026-11-21, real Screaming Frog 24.3 bundle).
- What it changes: it confirms the seed's mechanism from real data. A sitemap file that becomes a member has an indexable 200 row with zero inlinks, so it passes every check before the orphan branch in `mapSitemapMembership`. It also shows that the "against" reason "a member with no internal row has no content type" does not apply to sitemap files: they do have a row and a type.
- What it does not change: an empty child would carry the same row and still be reported as an orphan under the structural rule alone. The row shape of the index-to-child link is still unproven (N11).
- Consequence for difference 3: B's media-type extra has real evidence that the signal exists. It still rests on a type list (`application/xml` here, other servers send `text/xml`) and would drop a listed XML page. If the door takes it, the done-criterion must name the exact type values and their source. My pick stays the structural rule alone with the empty child stated as unproven.

## P5. F4 "Option capture": it does not remove the seed's symptom, and its condition cannot be met in this session

- Missing fact: under capture as written ("triage credits the monitoring step and keeps enforcement open") the missing-CSP export still lists every URL, because the filter checks only the enforcing header. The seed's stated harm is "keeps one warning on every URL and looks unfixed, both in the plan and in before/after comparisons" (INTAKE #791, Urgency). Capture leaves that warning count unchanged. It adds one sentence to the plan.
- To change the count, the Rule Table would have to lower severity when Report-Only is present. No source supports that: a Report-Only policy enforces nothing (the merged Facts line).
- Missing fact: A's condition "only if the export is observable" cannot be settled at charting. It needs either N9 (pending, and A found no audit artifacts on this machine) or `--help bulk-export` and a crawl on the installed Screaming Frog, which is a remote call the brief forbids.
- Missing fact: the profile change is made by a person in the GUI on the VPS over RDP (`integrations/seo-spider/docs/spider-config.md`). Under the standing design that is a human-only prerequisite completed before the leaf opens. g2b and every recording were captured under the current profile digest, so they stop matching the approved profile.
- Consequence: picking capture opens a leaf that cannot start, for a result that leaves the finding count where it is. Under signpost 4a the false thing is the plan step the crawl cannot confirm, and wording removes it.

## P6. F6 "Option count": a field that is always 1, at the price of a re-record

- Missing fact: with one `runPsiSlot` call per slot in `labPass` (`integrations/pagespeed/commands/collect.ts`), a sample count is the constant 1 on every measured slot. It tells the reader nothing the code does not already fix.
- Missing fact: "recorded on measured lab evidence" changes the pagespeed finding that triage reads. That is a model-facing input change, so option count joins L7 and L7 gains a blocked-by on L6. The split section's "L7 blocked by L1, L2, L4, L5" holds only under option samples with the finding fields kept (merged Pitfalls line, D R17).
- Missing fact: "tell the reader" has no home. No component on main compares runs (System view), and the in-run severity flip stays: row `pagespeed | band poor` makes a lab-only poor value an `error`.
- Consequence: option count costs a paid re-record and leaves both the false regression and the coin-flip severity in place.

## P7. Split and dependencies: nothing owns the mirrored test oracle

- Missing: the System view records that `SKILL/test/ingest-spider-findings.test.ts` mirrors the emitters, but no leaf, seed or note in the split owns it. L2 adds one independent case for one cell.
- Evidence: the standing design says "tests keep independent expected results".
- Consequence: the next wrong fact in any other emitter passes the suite the same way #785 did. The door should record it as a seed or as a stated out-of-scope line, so it is a decision and not an omission.
