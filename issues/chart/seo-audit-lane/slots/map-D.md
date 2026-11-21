# Map D: seo-audit-lane

Slot D, 2026-11-21. Inspected on framework main at 93b2970cbb. `git diff --stat ea587806d7 HEAD` over the target paths is empty, so the brief's HEAD and this one agree on every file named here.

Evidence tiers: operator, practitioner, better-than-training (inspected or fetched today), model-knowledge (not verified today). Every file path is under `/home/ivan/Work/infra/tamdoma/framework/`. `SKILL/` means `.claude/skills/test-audit-technical-seo/`.

## 0. System view

Phases of blueprint `seo/technical-seo-audit` (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`):

1. `seo-spider-preflight`: setup S1 runs `seo-spider doctor` only.
2. `seo-spider-crawl`: C1 pull with profile `technical-audit-v1`, C3 `pagespeed collect`, one PSI sample per URL and strategy.
3. `seo-analysis`: `ingest-spider-findings.ts` writes `findings.json` (script, literal facts). The triage model reads it and writes `remediation-plan.md` from the Rule Table.
4. `seo-review`: manual.

No phase, script or subroutine compares two runs. The blueprint only says a verification re-crawl is "a later SEO run".

Where the six failures come from:

| Code | Source of the false finding or stuck phase | Seed |
|---|---|---|
| S1 | A script computes a wrong literal fact | #784, #785 |
| S2 | The script emits rows the model's Rule Table has no row for | #790 |
| S3 | The export cannot observe the state the plan tells the operator to verify | #791 |
| S4 | One sample is reported as the page's value | #789 |
| S5 | A credential is checked at use, after the costly step | #788 |

One shared reason S1 and S2 reached consumers: no proof on main runs the triage rules over script-produced findings. The recordings were taken before `ingest-spider-findings.ts` existed (`SKILL/test/ingest-recording.test.ts`, `stop-recordings.test.ts`). The script emits 21,888 findings on the g2b fixture. The recorded model-era ingest of the same bundle holds 508 (better-than-training, ran the script on a scratch copy of `SKILL/kit/fixtures/modernmedicalfl-g2b-full`, 2026-11-21).

## 1. #784 child sitemap counted as a member

### Findings

- F1. `mapSitemapMembership` in `SKILL/scripts/map-sitemap-membership.ts` builds `members` from every distinct `Destination` of link rows whose `Type` is exactly `XML Sitemap` (the "Members first" loop). Nothing removes a destination that is itself a sitemap file.
- F2. The orphan branch needs an `internal_all` row that is `Indexable`, status 200 and passes the `link_export_incomplete` check. So in the seed's crawl Screaming Frog listed `/sitemap-0.xml` as an indexable internal URL. This rests on the seed alone.
- F3. No fixture or local crawl holds the index shape. g2b has a flat `sitemap.xml` (57 `XML Sitemap` rows, one source). Six consumer crawls under `/home/ivan/Work` have zero `XML Sitemap` rows. `SKILL/test/sitemap-membership.test.ts` has no index case. (better-than-training, 2026-11-21)
- F4. The mapper never reads which URL the crawl started from. Profile `technical-audit-v1` has `mAutoDiscoverSitemaps = True`, `mCrawlSitemaps = True`, `mCrawlSpecifiedSitemaps = False` (parsed from `integrations/seo-spider/profiles/technical-audit-v1.seospiderconfig`, 2026-11-21).

### Options

- O1. Remove from `members` any URL that is the `Source` of an `XML Sitemap` row. A URL that lists sitemap entries is a sitemap file. Same export, no new column, one right answer.
- O2. Keep only `text/html` members. Rejected: PDFs and other non-HTML URLs are valid sitemap members, a member without an internal row has no content type, and the filter would hide `non_indexable_member` rows.
- O3. Route the child to `bad_members`. Rejected: triage row `sitemap-membership | non-indexable, redirected, or broken URL is in sitemap` is `error` with "remove from sitemap". An index that lists its child is correct. This trades a false warning for a false error.
- O4. Read `sitemaps_all.csv`. Rejected: the mapper header and `spider-findings-ingest.md` both say membership is "never from `sitemaps_all.csv`" (closed #538).
- O5. Match `.xml` in the path. Rejected: a guess, and feeds can be listed pages.

### Pick

D1. O1, and the child is dropped, not reported. Cost: a few lines in the member loop and one fail-first case in `sitemap-membership.test.ts` built with the file's own `withTemp` helper.

Done-criteria with one right answer:

- E1. Index lists child, child lists pages: the child is absent from members, orphans and bad members. Page counts match the flat case.
- E2. Index lists index lists child: both sitemap files are absent.
- E3. A flat sitemap (g2b) gives the same 57 members as today.

### Pitfalls

- R1. The row shape is unproven. If Screaming Frog writes the index-to-child row with another `Type`, a hand-written fixture encodes a guess. Removed by need N11 below. Without N11 the fixture is labelled hand-written, as `integrations/tests/fixtures/pagespeed/handwritten-*.json` already are.
- R2. An empty child sitemap is never a `Source`, so O1 cannot see it and it stays a member. It then lands as `member_without_internal_row` or an orphan. Not removed by O1. The chart should state it as unproven, not add a second rule on a guess.

## 2. #785 `js_error_present` on every row

### Findings

- F5. One cell. In the `javascript` emitter of `SKILL/scripts/ingest-spider-findings.ts`: `if ((c["JS Error"] ?? "") !== "") facts.push("js_error_present");`. A cell of `"0"` is non-empty.
- F6. Every other count column is tested as `(num(c[...]) ?? 0) > 0` (structured-data errors and warnings, near duplicates, `Occurrences`). The other non-empty tests are on text or URL cells (`Redirect URL`, `rel="next" 1`, hreflang, `Dimensions`), where non-empty is the right test. This answers the seed's "Not inspected".
- F7. On g2b all 57 `javascript-rendering` findings carry `js_error_present`, and the CSV cell is `"0"` on all 57 rows.
- F8. `SKILL/test/ingest-spider-findings.test.ts` keeps a mirrored copy of every emitter as its expected result, including the same `JS Error` non-empty test. The test cannot fail on this bug.
- F9. The neighbouring line `(c["Word Count Change"] ?? "") !== "" && num(c["Word Count Change"]) !== 0` gives the fact for a non-numeric cell. No evidence this happens in a real export.

### Pick

D2. Change the one cell to `(num(c["JS Error"]) ?? 0) > 0`. Cost: one line in the script, the same line in the mirror, and one case with an independent expected value: `"0"` gives no fact, `"2"` gives the fact, g2b gives 0 of 57.

Rejected:

- O6. A fix class across handlers. Rejected: F6 shows no second instance.
- O7. A triage rule that ignores the fact at count 0. Rejected: a rule patch for a producer bug (signpost 4a).
- O8. Fold F9 into the leaf. Rejected: outside the seed and unobserved.

### Pitfalls

- R3. Changing both copies in lockstep proves nothing. Removed by the independent case in D2.
- R4. The profile has `mStoreChromeConsoleLog = False`. `JS Error` may always be 0 under this profile, so the fact may never fire after the fix (model-knowledge on what fills that column). See Q4.
- R5. The fix does not clear #790's U6. All 57 g2b rows still carry `word_count_change`, and no Rule Table row matches a row with only that fact.

## 3. #790 healthy inventory becomes `unclassified-finding`

### Findings

- F10. Script output on g2b (152 URLs): `external-link` 11,683, `internal-link` 9,138, `security-header` 152, `image-asset` 116, and 57 each for `canonical`, `h1`, `h2`, `hreflang`, `javascript-rendering`, `meta-description`, `page-title`, `pagination`, `content-quality`, `structured-data-summary`. Link rows are 95.6% of the file's bytes (15.6 MB total).
- F11. Healthy rows are already distinct in the facts. `page-title`, `h1`, `content-quality`, `meta-description`: `facts: []` on all 57. `canonical`: `["self"]` on all 57. `pagination` and `internal-link`: no `facts` key. `image-asset`: 88 with `[]`, 28 with `dimensions_not_reported`.
- F12. The Rule Table in `SKILL/subroutines/validation/spider-findings-triage.md` has inventory rows for `meta-description` in range, `h2`, `hreflang`, `external-link`, `redirect`, `structured-data-summary` and `pagespeed` good. It has none for the eight seed categories. The seed's own numbers confirm the mechanism: `external-link` has a row and is absent from the unclassified list, `internal-link` has none and is 9,108 of the 9,558.
- F13. Per-row emission is a merged decision. `issues/closed/ingest-runner/ingest-runner/plan.md` D6 and rows `page-titles`, `images-all`, `links-inlinks`, `links-outlinks` say "per row". The design line is "Handlers emit literal facts only". Triage's Governing Rules say length verdicts, placeholder text and thin content "are this subroutine's own reading of those facts".
- F14. No script reads the rows of `findings[]`. `build-page-inventory.ts` and `map-sitemap-membership.ts` read the CSVs and only append sections to `findings.json`. `rank-pagespeed.ts` reads `pagespeed.json`. The `technical-seo-fix` blueprint (`.claude/workspaces/website/blueprints/technical-seo-fix.md`, `review-and-plan`) reads `findings.json` and the plan in a manual phase with a category-keyed mapping from `SKILL/docs/consumer-design-notes.md`. `SKILL/subroutines/finalize/audit-merge.md` exists and was not read.
- F15. The check that passed while 9,558 rows failed is the triage Validation line "Every ingest category has a Rule Table row" and its test in `integrations/tests/seo-spider-subroutines.test.ts` ("every documented ingest category is classified in the merged rule table without runtime gaps"). Both work per category, not per condition.

### Who decides "healthy"

- `canonical` self, `pagination` with nothing declared, a single link row: nothing to judge. The row is inventory by its facts.
- `page-title`, `h1`, `content-quality`, `image-asset`: the model's call. Ingest gives lengths, word counts and bytes and makes no verdict (F13). A script may not decide these without a bound whose source is named (standing design, "A script decides only what has one right answer").

### Options

- O9. Rule fix: one inventory row per missing category, in the form the table already uses, each naming the fact condition it matches.
- O10. Producer drops healthy rows. Rejected: for four of the eight categories "healthy" is triage's reading, so the script would need its own copy of length and size bounds (two rule definitions). It also removes the title and H1 text the model needs to judge placeholder copy, and it reverses "exhaustive over the delivered exports" in `spider-findings-ingest.md`.
- O11. Producer tags rows `inventory: true`. Rejected: the same decision moved into the script, plus a new field in the pack contract.
- O12. A general "no defect fact means info" line in the Runtime Safety Rule. Rejected: that is the silent downgrade the rule's step 3 forbids. A new ingest fact with no row would disappear.
- O13. Ingest stops emitting per-link rows and writes one summary. Not picked: it reverses merged plan D6 and changes the pack contract. Raised as Q3.

### Pick

D3. O9. Cost: about eight rows in the Rule Table, the matching text-contract test, and one paid re-record because the triage text is a model-facing input (see section 7, leaf L7).

Conditions for the rows:

- Each row states facts, for example "`facts` is empty" or "`facts` is only `self`", never "anything else". A new fact then matches no row and the Runtime Safety Rule still fires.
- Each row says "inventory only, count it, no plan item", as the `external-link` row does.
- The `javascript-rendering` row must cover a row whose only fact is `word_count_change` (R5), or U6 stays.

### Pitfalls

- R6. `page-title | too short or too long` names no bound, so the healthy row and the defect row have no shared line and the count moves run to run. `SKILL/libraries/on-page-elements-guide.md` "Character Limits" names 30 and 60 characters. Removed by naming that source in both rows, as `meta-description` names 70 and 160.
- R7. `image-asset | oversized image` and `content-quality | low word count` name no bound, and none was found in the skill. These stay the model's call. A number added without a source decides nothing.
- R8. Volume. The model must still group 9,138 `internal-link` rows, and no `internal-link` defect row (dead end, only blocked inlinks, systematic gap) can be decided from one link row. O9 classifies them. It does not make them useful. See Q3.
- R9. Proof gap. The text test can show the rows exist. Only a recorded triage run over script findings shows the model applies them. The recording assertion "no unclassified-finding plan items" on `triage-rule-edges` currently runs on model-era findings.

## 4. #791 Report-Only CSP still "missing"

### Findings

- F16. A CSP finding is a row of `security_missing_contentsecuritypolicy_header.csv`. The `security-missing-header` emitter turns each row into `missing_header: Content-Security-Policy`. The `security` emitter reads `security_all.csv` only for five `Missing * Header` columns and writes `data_not_available` when they are absent.
- F17. Screaming Frog defines the filter as "Any URLs that are missing the Content-Security-Policy response header" and says it "only checks for existence of the header". "Report-Only" appears nowhere on the page. (better-than-training, screamingfrog.co.uk/seo-spider/user-guide/tabs/#security, fetched 2026-11-21, docs are not versioned)
- F18. Nothing on main can see a header value. `EXPORT_TIER_FLAGS` in `integrations/seo-spider/shared.ts` lists no header export. The approved profile has `SpiderCrawlConfig.mExtractHttpHeader = False`. `security_all.csv` in g2b and in six consumer crawls has no header-value column.
- F19. No framework text recommends Report-Only. The triage model wrote that step. Row `security-header | explicit missing CSP` says only "Site-specific scripts and origins make CSP non-mechanical".
- F20. A Report-Only policy enforces nothing, so "the enforcing header is missing" is still true after that deploy (model-knowledge, CSP Level 3, not fetched today).

The 247 rows after the deploy are a true finding. The defect is the plan giving a step the crawl cannot confirm.

### Options

- O14. Wording on the missing-CSP row: the crawl reports only the enforcing header, a Report-Only policy does not clear the finding and cannot be seen in the crawl, and the plan names the check for a Report-Only rollout as outside the re-crawl.
- O15. Turn on HTTP header extraction in the profile, add the response-header bulk export, a handler and registry rows. Rejected for this seed. New profile bytes mean a new digest and a new `approved_profiles` entry, made in the GUI on the VPS over RDP (`integrations/seo-spider/docs/spider-config.md`). Extracted headers are also appended as columns in the Internal tab (same docs page), which changes `internal_all.csv` for every reader. The export's CLI name is unconfirmed: the user guide says "Web > All HTTP Headers" and the exporting tutorial says "Web > All HTTP Response Headers". This is a new capability.
- O16. Custom extraction. Rejected: "Custom extraction allows you to collect any data from the HTML of a URL" (screamingfrog.co.uk/seo-spider/user-guide/configuration/, fetched 2026-11-21). It cannot read response headers.
- O17. Ingest suppresses CSP rows on some signal. Rejected: no signal exists (F18).

### Pick

D4. O14. Cost: one row's text and the text-contract test. It rides the same re-record as D3.

### Pitfalls

- R10. The model may still invent a staged rollout with a crawl-based check. Removed only by reading the re-recorded plan. The choice is the model's and takes no test.
- R11. If the operator wants the audit to follow a Report-Only rollout, O15 is the only way. It needs an operator-physical profile step first. See Q8.

## 5. #788 preflight does not check the PageSpeed key

### Findings

- F21. `SKILL/subroutines/phases/whole-skill-setup.md` S1 runs only `bun run integration seo-spider doctor`. S4 waits for "doctor passes all required checks". The blueprint's preflight Phase Intent and the command block in `SKILL/SKILL.md` list the same single doctor.
- F22. `whole-skill-crawl.md` C3 runs `bun run integration pagespeed collect`. The runner throws `Missing required credential env var` in `integrations/_internal/profiles.ts` before `collect` starts. Only `doctor` tolerates a missing key (`integrations/_runner.ts`, `isCredentialTolerant`).
- F23. `integrations/pagespeed/commands/doctor.ts` has one step, `credential`, with `ok: ctx.apiKey !== null`. It makes no network call. The key name is `PAGESPEED_API_KEY` (`integrations/pagespeed/config.yaml`, `api_key_env`).
- F24. No shared mechanism exists. `integrations/verify.ts` checks docs, registry and import boundaries. `.claude/workflow/skill-dependencies.yaml` has no integration list. Every doctor call in skills and blueprints is a literal line (seo-spider, lens, dataforseo).

### Options

- O18. Add `bun run integration pagespeed doctor` to S1, the blueprint Phase Intent and the SKILL.md block, and extend the test "technical SEO skill defines the setup and crawl scopes used by the seo blueprint".
- O19. A declared integration list per skill and a script that runs each doctor. Rejected: one skill, two integrations. It adds a list to keep in step and a runner nobody else uses.
- O20. Make `collect` tolerate a missing key and record a data gap. Rejected: a fallback that hides missing data (4a).
- O21. Run C3 before the crawl. Rejected: `listEligibleUrls(runDir)` reads the crawl's `internal_all.csv`.
- O22. Give the doctor a live step. Not picked. See R12.

### Pick

D5. O18. Cost: three text edits and one test assertion. No recording covers the setup route, so no re-record.

### Pitfalls

- R12. Presence is not validity. A wrong key or a disabled API passes the doctor and still stops C3 through `HoldError`. The seed reports absence only. A live doctor step is provable on existing recordings (`recorded-invalid-key-psi.json`, `recorded-invalid-key-crux.json`), but it puts an outside call in preflight. See Q7.
- R13. A third integration added to this audit repeats the miss. That is the point to build O19, not before.

## 6. #789 one lab sample per slot

### Findings

- F25. `labPass` in `integrations/pagespeed/commands/collect.ts` loops URLs by `STRATEGIES` serially and calls `runPsiSlot` once per slot. `LabSlotMeasured` in `integrations/pagespeed/shared.ts` has no sample count or spread. g2b has 57 eligible URLs, so 114 PSI calls per run today.
- F26. `rankPagespeed` in `SKILL/scripts/rank-pagespeed.ts` bands that single value with `data/cwv-thresholds.yaml`. Triage row `pagespeed | band poor` is `error` and says "A lab-only poor result stays `error`".
- F27. So the swing is inside one run too. A page at 3.4 s or 6.4 s is `needs_improvement` or `poor` (LCP bounds 2500 and 4000 ms) by chance, which is a warning or an error.
- F28. Nothing on main compares before and after. The seed's comparison was made by a reader of two packs.

### Outside evidence (better-than-training, fetched 2026-11-21 unless marked)

- "The median Lighthouse score of 5 runs is twice as stable as 1 run." and "use aggregate values like the median". PageSpeed Insights is listed with browser nondeterminism certain and page and server variability likely. (github.com/GoogleChrome/lighthouse/blob/main/docs/variability.md)
- PSI v5 `runPagespeed` has no multi-run parameter. (developers.google.com/speed/docs/insights/rest/v5/pagespeedapi/runpagespeed)
- Quota: Google's public pages state no number. Screaming Frog's guide says "25,000 queries a day at 60 queries per 100 seconds per user". Other third-party pages give a different short window. The number of record is the project's own Quotas tab. (secondary)
- Cache: Google says results are cached "for a short period of time". A Lighthouse CI source comment says "PSI caches results for a minute" and waits 60 s between runs. No Google number.
- Field: "field data is what you should use to prioritize your efforts" (web.dev lab-and-field-data-differences). CrUX is 150 queries per minute and free.
- PSI call time is not measured here (model-knowledge: roughly 10 to 30 s).

### Options

- O23. N samples per slot in `collect`, the slot value becomes the median, each sample keeps its metrics and `fetch_time`.
- O24. A stability field alone. Rejected: nothing to compute it from with one sample.
- O25. A comparison rule alone. Rejected: no component on main compares, so the rule has no home. A spread threshold has no source either: Lighthouse's doc gives no number and the seed's 3 s is one observation.
- O26. Compare on field data only. Rejected as the whole answer: small sites return `no_data` from CrUX (`recorded-crux-404.json`, the `no_data` counts in `PagespeedFile`).
- O27. A plan line that lab values are single samples. Rejected as the whole answer: it leaves F27, the coin-flip severity inside one run.

### Pick

D6. O23, fixed at the producer of the number. N = 5, source the Lighthouse variability doc. Cost: `collect.ts`, the slot types and `parsePagespeedFile` in `shared.ts`, the median in `rank-pagespeed.ts`, tests replaying `recorded-psi-200.json` through `setPagespeedRuntimeForTests`. Run cost is 5 times the calls: 570 on g2b.

Done-criteria with one right answer:

- E4. A slot holds 5 samples with 5 distinct `fetch_time` values. Equal `fetch_time` means a cached copy and is not a second sample.
- E5. The ranked value is the median of the stored samples.
- E6. A resumed run fills only missing samples.
- E7. `lcp_diagnosis` comes from the median sample (the field was added by the merged `pagespeed-lcp-diagnosis` leaf).

### Pitfalls

- R14. Run time. With 60 s between repeats of one URL and serial calls, a large site takes hours. Removed by interleaving (sample 1 of every slot, then sample 2), which spaces repeats without waiting. The operator must accept the run time. See Q6.
- R15. Quota is unsourced. 5 samples by 2 strategies by 300 pages is 3,000 calls. Removed by reading the Quotas tab once (N4).
- R16. A median still moves. Stored samples let a later comparer use the range, but that comparer does not exist. See Q1.
- R17. If the pagespeed finding in `findings.json` gains fields, triage's input changes and the leaf joins the re-record. Removed by keeping the finding's fields as they are and exposing the median as the value.

## 7. Dependencies, leaf split and overlap

### Shared outputs versus shared files

- The triage recording consumes the outputs of #784 (`sitemap_membership`), #785 (facts), #790 and #791 (Rule Table). That is the only real dependency, and it sits on the re-record leaf.
- #790 and #791 share a file (the Rule Table, different rows) and one test file. No consumed output.
- #785 and #790 share nothing once #790 is a rule fix.
- #788 and #789 are independent of everything else.

### Leaves

| Code | Outcome | Seed | Edits | Blocked by |
|---|---|---|---|---|
| L1 | A sitemap file listed by an index is never a member | #784 | mapper, its test | none |
| L2 | `js_error_present` only when the count is above 0 | #785 | ingest script, its test | none |
| L3 | Preflight fails when the PageSpeed key is absent | #788 | setup text, blueprint, SKILL.md, contract test | none |
| L4 | Every healthy fact shape has a Rule Table row | #790 | triage text, contract test | none |
| L5 | The CSP row says what the crawl can and cannot confirm | #791 | triage text, contract test | none |
| L6 | A lab slot is the median of 5 distinct samples | #789 | pagespeed integration, rank, tests | none |
| L7 | Triage over script findings is re-recorded | #790, #791 | recordings only | L1, L2, L4, L5, and a paid grant |

L4 and L5 may merge into one leaf if the door prefers one edit of the table. They are two checkable outcomes, so two leaves is the default.

### Overlap with open and handed work

- No leaf under `issues/open/` names any target file (Explore search of every open leaf's brief, design, plan and state, 2026-11-21). Hits are suite logs only.
- F29. Parked `schema-host-placeholder` (#682): `issues/chart/site-output-signal/CHART.md` says "New schema flags need a matching triage row, and that row needs a paid recorded triage run". Same recording family as L7.
- F30. Reserved LCP leaf (#679): the same chart says it "edits `spider-findings-ingest.md`/triage, which needs a paid `claude -p` capture". Same family.
- F31. `issues/chart/seo-audit-pipeline/CHART.md`: "Re-recording the seo-analysis sessions under the new ingest instructions: needs an operator paid-recording grant". This is the standing wait L7 would end.
- F32. Merged `pagespeed-lcp-diagnosis` (2026-11-18) edited `collect.ts`. L6 builds on it (E7).

One grant can cover L7, #682 and #679 as one re-record of the family, per signpost 5a.

## 8. Proof

| Leaf | Proof without a paid or outside call | Unproven until |
|---|---|---|
| L1 | New case in `SKILL/test/sitemap-membership.test.ts`, red before, green after. g2b case keeps 57 members | N11 confirms the real row shape |
| L2 | Independent-value case in `SKILL/test/ingest-spider-findings.test.ts`. g2b gives 0 of 57 | nothing |
| L3 | Text assertions in `integrations/tests/seo-spider-subroutines.test.ts`. Existing doctor test in `integrations/tests/pagespeed.test.ts` | nothing |
| L4 | Text-contract test | L7 shows the model applies the rows |
| L5 | Text-contract test | L7, read by the reviewing seat |
| L6 | `integrations/tests/pagespeed.test.ts` with stubbed fetch over `recorded-psi-200.json`. `SKILL/test/rank-pagespeed.test.ts` | N4 for call time, cache window, quota |
| L7 | Replay tests in `SKILL/test/stop-recordings.test.ts` | the grant |

All leaves run `bun run hooks:verify` and `bun run test:integrations`. The script name that runs `SKILL/test/` was not inspected.

Re-record target for L7: `SKILL/kit/fixtures/triage-rule-edges` gives 39 script findings (32 KB). g2b gives 21,888 (15.6 MB). The edges fixture is the cheap target, but it holds few healthy rows, so it must gain synthetic healthy rows for each category or it will not exercise L4.

### Needs

- N4. The key name is already known from main: `PAGESPEED_API_KEY`. L3 needs no real call. L6 uses the one free read call for three facts: call time, whether a repeat inside 60 s returns the same `fetchTime`, and the project's quota from the Quotas tab.
- N9. Not needed under D4. The vendor doc settles the filter. It is needed only if the door picks O15.
- N11 (new). From the #784 origin repo, read-only: the `XML Sitemap` link rows for the index and child, and the `internal_all` row for `/sitemap-0.xml`. Consumer: L1's fixture.
- N12 (new). Operator answer on acceptable `collect` run time, which settles N in L6.
- N13 (new). One paid grant for the seo-analysis recording family (L7, and #682 and #679 if joined).

## 9. Questions the brief's list misses

- Q1. Does the operator want a before and after comparison as a product? None exists on main, and #789's false regression was produced outside the pipeline.
- Q2. `ingest-spider-findings.test.ts` mirrors every emitter as its expected result. Should that be its own seed? It breaks the standing line "tests keep independent expected results" and is why #785 shipped.
- Q3. Should per-link rows stay findings? They are 95.6% of the pack and no rule can act on one link row. This reverses merged plan D6, so it is an operator-level question, not a leaf.
- Q4. Is `JS Error` ever above 0 with `mStoreChromeConsoleLog = False`? If not, the fact and its triage use are unreachable under the approved profile.
- Q5. Should Rule Table conditions name ingest fact names so coverage can be checked by a script, as the ingest registry tables already are? D3 does not need it. It is the only way to close F15 without a recording.
- Q6. N for L6: 5 (Lighthouse doc) at 5 times the run time, or fewer? No source was found today for 3.
- Q7. Doctor: key presence only, or one live call per API?
- Q8. Should the audit be able to follow a Report-Only CSP rollout at all? If yes, O15 becomes its own chart item with an operator profile step.
- Q9. Should the lab-only `poor` row stay `error` once L6 lands, or only when the whole sample range is poor? That is a model-facing rule change and belongs with the re-record family.

## Summary of picks

| Seed | Pick | Fix sits at | Paid call |
|---|---|---|---|
| #784 | D1: drop a member that is the `Source` of an `XML Sitemap` row | producer (mapper) | none |
| #785 | D2: one cell to `num(...) > 0`, independent test value | producer (ingest) | none |
| #790 | D3: positive inventory rows naming facts | the rule (triage table) | re-record L7 |
| #791 | D4: CSP row wording | the rule (triage table) | re-record L7 |
| #788 | D5: pagespeed doctor in S1, blueprint, SKILL.md | preflight text | none |
| #789 | D6: median of 5 distinct samples per slot | producer (collect) | none for proof |
