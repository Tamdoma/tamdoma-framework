# Leaf review D: seo-audit-lane

Slot D, 2026-11-21, main a1021dd60b. Disagreements only. `SKILL/` means `.claude/skills/test-audit-technical-seo/`. g2b means `SKILL/kit/fixtures/modernmedicalfl-g2b-full`. "Edges bundle" means `SKILL/kit/fixtures/triage-rule-edges`. All counts were taken today by running `SKILL/scripts/ingest-spider-findings.ts` on a scratch copy.

No disagreement: `js-error-count`.

## triage-rule-edges-rerecord

### G1. The unchanged edges bundle holds one of the eight categories and no CSP row

- Evidence: script ingest on the edges bundle writes 39 findings: `internal-link` 15, `meta-description` 10, `sitemap-membership` 5, `data_not_available` 3, `indexability` 2, and one each of `inlinks`, `crawl-depth`, `structured-data-summary`, `site-overview`.
- It writes zero `javascript-rendering`, `security-header`, `canonical`, `h1`, `page-title`, `pagination`, `content-quality` and `image-asset` findings. `raw/javascript_all.csv`, `raw/security_missing_contentsecuritypolicy_header.csv` and `raw/page_titles_all.csv` are header-only (1 line each).
- Consequences:
  1. The blocked-by edge on `js-error-count` is not on consumed output. With no javascript row, `findings.json` is the same before and after that leaf. The brief's "change its triage input (the JS fact)" is false for this bundle.
  2. The brief's Why ("the only proof that the triage model applies the new inventory rows and the CSP wording") holds for one row only: `internal-link` to a 2xx target (14 findings). The other inventory rows and the CSP row match nothing.
  3. Criterion 3 cannot be done as written: there is no missing-CSP wording in the plan to read. Its unproven list (index sitemap, pagespeed data, 3xx targets) omits seven categories and the CSP row.
  4. `healthy-inventory-rules` criterion 3 and `csp-report-only-wording` criterion 3 both name this leaf as their model proof. That proof does not exist for them.
- Needed from the door: either a second recording case on a new small synthetic bundle that holds one healthy row per category and one missing-CSP row (the edges bundle stays unedited), or the seven categories and the CSP wording are stated unproven in all three leaves.

### G2. Criterion 2 fails when the model follows the Rule Table

- Evidence: one of the 15 `internal-link` findings is the `XML Sitemap` row from `/sitemap.xml` to `/out-of-crawl/` with `status_code` 404. The healthy-inventory pick makes 4xx targets "not inventory", and the two `internal-link` defect rows in `SKILL/subroutines/validation/spider-findings-triage.md` are dead-end and linking-gap rows. No row matches, so the Runtime Safety Rule files it under `unclassified-finding`.
- Consequence: criterion 2 ("no finding of the categories ... that the bundle holds is filed under `unclassified-finding`") is red on a correct run. It passes only if the model merges that row into the `sitemap-membership` item, which no rule tells it to do.
- Criterion 2 is also an expected value on a model's choice, checked by plan text. The existing check shows the text read is unreliable: the committed plan has `unclassified_findings: 1` and item `### U1. Unclassified finding: /noindex-nonmember/`, and the assertion "no unclassified-finding plan items" in `SKILL/test/ingest-recording.test.ts` still counts 0, because the hyphenated token sits outside every `###` block.
- The grant allows 2 capture invocations and a recording is never hand-patched. Two runs with the 404 row unclassified leave the leaf with no way to pass.
- Needed: criterion 2 becomes a seat read of the recorded plan (how many of the 14 inventory rows landed in the inventory count, what happened to the 404 row), with no pass value.

### G3. "The existing triage-rule-edges replays pass on it" has no owner when a wording assertion fails

- Evidence: the fact-side assertions hold under script ingest (one `meta-description` finding each for desc161, desc170, desc69, one orphan `sitemap-membership` finding citing `all_inlinks.csv`). The plan-side assertions in the same cases pin model wording: `b.text.includes("unclassified-finding")` equals 0, `too long` / `too short` beside `meta-description`, `review-needed` in the item text.
- The pack changes shape: the committed recording has `page-title` 10, `meta-description` 14 and no `internal-link`. Script ingest on the same bundle gives `meta-description` 10, `internal-link` 15 and no `page-title`. `/noindex-nonmember/` is still emitted, so an unclassified item is likely again.
- Owned surfaces list only "the new replay case". If the new plan writes `unclassified-finding` inside the U1 block, an existing case goes red and the leaf may not edit it.
- Needed: the leaf owns the existing triage-rule-edges cases too, and says each plan-wording assertion is either deleted with its reason or kept as a fact-side check.

### G4. "Merge commits" do not exist on this repo's main

- Evidence: `git log --merges` on main shows only old `Merge remote-tracking branch` commits. a1021dd60b has one parent. Leaves land rebased.
- The committed recording's `source_revision` 161c60f36f exists as an object and is not an ancestor of HEAD, so a capture taken in a leaf worktree names a commit that never reaches main.
- Consequence: `git merge-base --is-ancestor <merge commit> <source_revision>` has no first argument to use, and the check holds only while the pre-rebase object exists. Needed: the criterion names each blocker's landed head commit on main and says the check runs at capture time in the worktree.

## healthy-inventory-rules

### G5. Criterion 1 is green on main and stays green when a new row is deleted

- Evidence: every one of the eight categories already has Rule Table rows on main: `page-title` 3, `h1` 2, `canonical` 4, `image-asset` 1, `content-quality` 4, `pagination` 4, `javascript-rendering` 3, `internal-link` 2. Deleting a new inventory row leaves those, so "deleting one of the new rows turns the check red" is false.
- The same check already exists and passes: `integrations/tests/seo-spider-subroutines.test.ts`, case "every documented ingest category is classified in the merged rule table without runtime gaps". It is not in `bun run test:technical-page-inventory`, which runs `SKILL/test/` only.
- "Reading the emitter categories ... from their files" means matching category strings in a `.ts` source. `learnings/LESSONS.md` (2026-10-21, source-regex pins) records that such checks go red on any restructure.
- Consequence: the criterion proves nothing about the leaf and adds a duplicate test. A row's condition is prose, so no script can tell that a healthy row has a matching rule. Needed: drop criterion 1. The rows are proven by criterion 2 (seat read) and by the re-record (see G1).

### G6. Three plan rules are outside the owned surface

- The brief requires: each row applies only when no defect row of its category matches, inventory is counted per category and never one plan item per row, and a 3xx `internal-link` finding is collapsed with the `redirected-inlink` finding for the same pair.
- Evidence: collapse rules live in `## Process` steps 4 and 5 of `spider-findings-triage.md`, and the case "triage has one rule table where every row carries exactly one valid severity and fixability" asserts the sitemap collapse text appears in Process and Validation. Owned is "the Rule Table and its guidance text".
- Consequence: the implementer must either edit Process and Validation outside the owned list or repeat plan-shape rules in about ten guidance cells. Needed: add the Process and Validation sections to owned, or name the cells.

## csp-report-only-wording

### G7. Criterion 2's grep fails on main and cannot be made to pass

- Evidence: `grep -rnil "report-only" .claude/skills/test-audit-technical-seo` lists three files today, all recordings: `kit/fixtures/recordings/modernmedicalfl-g2b-full/01-ingest/output/remediation-plan.md`, the same case's `transcript-child.jsonl`, and `kit/fixtures/recordings/modernmedicalfl-core-partial/01-ingest/transcript-child.jsonl`. No other file matches.
- Recordings are never hand-patched, so "lists only that row" cannot be reached. A later re-record whose plan quotes the new row adds more matches.
- Needed: the proof command excludes `kit/fixtures/recordings`, or the criterion names the folders it covers (`subroutines/`, `libraries/`, `docs/`, `SKILL.md`).

## pagespeed-doctor-setup

### G8. Criterion 3's named proof does not exist, and criterion 1 names a case that reads another file

- Criterion 3. Evidence: `integrations/tests/pagespeed.test.ts` has one doctor case, "reports the credential check without printing the key". It runs with a key set (`makeContext` default `apiKey: SENTINEL_KEY`) and asserts only that the result names `PAGESPEED_API_KEY` and omits the key. No case covers an unset key, and the exit code is set in `integrations/_runner.ts` (`if (result.ok === false) process.exitCode = 1`), which that case does not run.
- Consequence: "the existing doctor cases" prove neither half of criterion 3, and `pagespeed.test.ts` is not owned. Needed: the leaf owns one new doctor case (`apiKey: null` gives `ok: false` with step `credential`), or criterion 3 is dropped because the leaf changes no doctor behaviour and the readiness observation already records it.
- Criterion 1. Evidence: the owned case "technical SEO skill defines the setup and crawl scopes used by the seo blueprint" reads `SKILL.md` only. No test on main reads `whole-skill-setup.md`. The blueprint is read by a different case, "seo workspace blueprint wires the new analysis subroutines".
- Consequence: brief and design disagree on which case holds the S1 and blueprint checks. Needed: one line saying the owned case gains two file reads, and that S4's "both doctors" wording is read by the reviewing seat, since only the command string has a literal to assert.

## pagespeed-lab-samples

### G9. Criterion 4 has two right answers, and the sidecar does have a reader

- The design says "the sidecar has no reader in this leaf". Criterion 4 ("the rerun adds attempts only up to the bound and repeats no completed attempt") requires `collect` to read the sidecar on rerun. External data read back needs a parser, like `parsePagespeedFile` for `pagespeed.json`. None is in the owned list beyond "types for the sidecar".
- Evidence for the open state: `labPass` reruns only slots whose status is in `RETRIED_STATUSES`, and `refreshSummary` sets `processed` and `full_lab_coverage` from slot statuses. Samples are taken in rounds, so after a quota stop in round 2 every slot holds 1 or 2 samples. The design leaves the slot's `pagespeed.json` status "open for the plan".
  1. If such a slot is `quota_exhausted`, a stopped run has zero measured lab slots, where main keeps every slot measured before the stop. `rankPagespeed` and the `pagespeed` emitter read `pagespeed.json` only, so the audit loses all lab bands until a rerun.
  2. If it is `measured`, `labPass` never reruns it and criterion 4 fails.
- Also undefined: which file wins when they disagree. `persist` writes `pagespeed.json` by temp file and rename, and the sidecar is a second write. A stop between the two leaves an attempt in one file only.
- Also undefined: a sample with no `fetchTime`. `runPsiSlot` adds `fetch_time` only when `root.fetchTime` is a string, and criterion 2 counts by `fetchTime`.
- Needed: one line each for the partly sampled slot's status in `pagespeed.json`, the file that is the source of truth on rerun, and the no-`fetchTime` sample. Criterion 2's "records its count" should say the count goes in the sidecar, since `pagespeed.json` keeps today's shape.

## sitemap-child-member

### G10. The member rule is stated in two files the leaf does not own

- Evidence: `SKILL/subroutines/validation/spider-findings-ingest.md`, section "Sitemap membership": "members are the distinct `Destination` values of rows whose `Type` is exactly `XML Sitemap`" and "zero `XML Sitemap` rows writes no `sitemap_membership` and appends exactly one `data_not_available` finding ... naming the missing file or columns". `SKILL/docs/consumer-design-notes.md`: "`members` (distinct `XML Sitemap` destinations)". No test pins either sentence.
- Consequence: after the leaf both files state the old rule, and the new gap names no missing file or column. If the leaf edits `spider-findings-ingest.md`, it changes a model-facing input of the triage-rule-edges recording (its `transcript-child.jsonl` references that file), and the re-record's "not blocked by `sitemap-child-member`" line no longer holds. Needed: add both files to owned and add the blocked-by edge, or state the two sentences as known stale.

### G11. Two criteria lack the literal the test needs

- Criterion 1, "neither sitemap file appears in any finding": true only for mapper output. In the full pack the `links-inlinks` emitter writes one `internal-link` finding per `XML Sitemap` row with the sitemap file as `source_address` (13 on the edges bundle, 57 on g2b). Needed: "in any `sitemap-membership` finding or in the `sitemap_membership` section".
- Criterion 4, "evidence says only sitemap files were listed": `appendGap(findings, sourceFile, missing, extra)` always writes `evidence.missing`. The brief names neither the `missing` value nor the extra key and value. Triage reads that evidence, so the field is consumer-facing and needs one named value.

## Summary for the door

- Blocks handoff: G1, G2 (re-record cannot prove what three leaves defer to it, and its criterion 2 fails on a correct run), G5 (criterion cannot fail), G7 (proof fails on main).
- One-line fixes: G3, G4, G6, G8, G9, G10, G11.
