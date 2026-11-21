# Merged map: seo-audit-lane

Sources: slots/map-A.md, slots/map-B.md, slots/map-D.md (2026-11-21, main ea587806d7; D checked 93b2970cbb, no diff on target paths). Tags name the slots whose own file holds the line.

## System view

- Flow: crawl (profile `technical-audit-v1`, tier `full` in `integrations/seo-spider/shared.ts` `EXPORT_TIER_FLAGS`) → C3 `pagespeed collect` (one PSI call per URL and strategy, plus CrUX) → `rank-pagespeed.ts` bands each value → `ingest-spider-findings.ts` (literal facts only) with `map-sitemap-membership.ts` → triage model reads the Rule Table in `spider-findings-triage.md` → `remediation-plan.md` → manual review (A,B,D).
- No phase, script or subroutine compares two runs; the #789 comparison was made outside the pipeline (A,B,D).
- No proof on main runs the triage rules over script-produced findings: the triage recordings predate `ingest-spider-findings.ts`; the script emits 21,888 findings on g2b against 508 in the recorded model-era ingest (D). `ingest-spider-findings.test.ts` builds its expected output by mirroring the emitters, so it cannot fail on #785 (B,D).

## F1 #784 child sitemap counted as a member

- Pick: drop from `members` any URL that is itself the `Source` of an `XML Sitemap` row; a sitemap file is not a page (A,B,D).
- Extra: also use the Internal:All media type to keep an empty XML child out (B). Against: PDFs and other non-HTML URLs are valid members, a member with no internal row has no content type, a 404 child would change class (A,D).
- Rejected: route to `bad_members` (renames the false finding; the triage row says `error`, "remove from sitemap") (A,B,D); `.xml` suffix match (B,D); read `sitemaps_all.csv` (mapper and ingest doc forbid it, closed #538) (D).
- Pitfalls: an empty child sitemap is never a `Source`, so the structural rule cannot see it (B,D); a failed child stays a member and lands as `non_200_member`, a true defect (A). No fixture or local crawl holds the index shape; a hand-written fixture encodes the assumed row `Type` (D R1, need N11 from the origin repo; A found no audit artifacts in the origin repo folder on this machine).
- Proof: red-first cases in `test/sitemap-membership.test.ts`: index→child→pages, index→index→child, flat g2b keeps its 57 members (D); plus genuine orphan and unjoined page kept (B).

## F2 #785 `js_error_present` on a `0` cell

- Pick: one cell, `(num(c["JS Error"]) ?? 0) > 0` (A,B,D). No second instance: every other count column already tests a number; remaining non-empty tests are text or URL cells (B,D).
- The test mirror repeats the bug, so the leaf's case needs independent expected values: `"0"` no fact, `"2"` fact, empty cell no fact, g2b 0 of 57 (B,D).
- Rejected: a fix class across handlers (B,D); a triage exception (signpost 4a) (B,D); folding in `Word Count Change` non-numeric edge (unobserved) (B,D).
- Note: with `mStoreChromeConsoleLog = False` in the profile, `JS Error` may always be 0 (D Q4, model-knowledge).

## F3 #790 healthy inventory has no Rule Table row

- Pick: Rule Table rows for the eight categories' healthy states in the table's existing `info` / `external` context style; plan reports them as counts, not one item per row; Runtime Safety Rule unchanged (A,B,D).
- Each row names the fact condition it matches (`facts` empty; `facts` only `self`; no `facts` key for `pagination` and `internal-link`), never "anything else", so a new fact still reaches the safety rule (D; B: "after evaluating applicable defect patterns"). Fact shapes on g2b: `page-title`, `h1`, `content-quality`, `meta-description` all `[]`; `canonical` `["self"]`; `image-asset` 88 `[]`, 28 `dimensions_not_reported` (D).
- The `javascript-rendering` row must cover a row whose only fact is `word_count_change`, else U6 stays (D R5).
- Who decides: canonical self, pagination with nothing declared, a single link row need no judgment; page-title, h1, content-quality, image-asset stay triage's reading of literal values (B,D). `page-title` length bound: name `libraries/on-page-elements-guide.md` "Character Limits" (30, 60) in both the healthy and the defect row, as `meta-description` names 70 and 160 (D R6). No sourced bound for image bytes or word count: stays the model's call (B,D).
- Rejected: ingest drops or tags healthy rows (second classifier, breaks "literal facts only", loses text the model judges) (A,B,D); a generic "no defect fact means info" line (the silent downgrade the safety rule forbids) (A,B,D).
- Cost: the Rule Table is a model-facing input of the triage recording family; one paid re-record batched behind the producer leaves (A,B,D). The `triage-rule-edges` bundle needs synthetic healthy rows per category, or the re-record will not exercise them (D).
- Open (D Q3): per-link rows are 95.6% of the pack and no rule can act on one link row; reversing per-row emission reverses merged plan D6 (`issues/closed/ingest-runner/ingest-runner/plan.md`).

## F4 #791 Report-Only CSP

- Facts: the missing-CSP export checks only the enforcing header (Screaming Frog tabs guide, "only checks for existence of the header") (A,B,D); the approved profile has `mExtractHttpHeader = False` and no header export is requested (A,B,D); no framework text recommends Report-Only, the triage model wrote that step (D); a Report-Only policy enforces nothing, so "enforcing header missing" is still true after that deploy (D; B via W3C CSP2).
- Option capture (B, A conditional): turn on SF HTTP header extraction in the profile, read the per-URL header columns, emit a literal Report-Only fact, triage credits the monitoring step and keeps enforcement open. Costs: new profile bytes, digest and `approved_profiles` entry made in the SF GUI on the VPS (`integrations/seo-spider/docs/spider-config.md`); header columns also land in `internal_all.csv` for every reader; the export's CLI name is unconfirmed between two SF pages; needs a real export (N9) (B,D); no Set-Cookie values in findings or fixtures (B).
- Option wording (D, A fallback): the missing-CSP row says the crawl sees only the enforcing header, a Report-Only stage cannot be confirmed by re-crawl and does not clear the finding; the plan names the check outside the crawl (D; B: "enforcing header missing, rollout unobserved" today at almost zero cost, but does not credit rollout).
- Rejected: custom extraction (HTML only) (B,D); suppress CSP rows (no signal) (D).
- Both options change the Rule Table and ride F3's re-record (A,D).

## F5 #788 preflight skips the PageSpeed key

- Pick: run `bun run integration pagespeed doctor` in setup S1 with S4 waiting on both doctors, and the blueprint preflight Phase Intent and the `SKILL.md` command block name it (A,B,D). The doctor is a local presence check with no network call; the runner tolerates a missing key only for doctor (B,D).
- Rejected: a per-skill integration list and runner (one skill, two doctors) (A,B,D); collect tolerating a missing key (fallback) (D); C3 before the crawl (`listEligibleUrls` reads the crawl) (D).
- Pitfall: presence is not validity; a wrong key still stops C3; the seed reports absence only (B,D).
- Proof: extend the `integrations/tests/seo-spider-subroutines.test.ts` setup-scope test; existing doctor cases in `integrations/tests/pagespeed.test.ts`; no recording covers setup, no re-record (D).

## F6 #789 one lab sample per slot

- Facts: `labPass` serial, one `runPsiSlot` per slot; `LabSlotMeasured` has no count or spread; a page at 3.4 s or 6.4 s is `needs_improvement` or `poor` by chance, so the swing flips severity inside one run, not only across runs (D F27); Lighthouse docs: the median of 5 runs is about twice as stable as one, use aggregates (A,B,D); PSI v5 has no multi-run parameter; Google caches results "for a short period", LHCI waits 60 s between runs (D); quota per Screaming Frog 25,000/day and 60 per 100 s, project Quotas tab is the number of record (B,D).
- Option samples (A,D): N = 5 per slot from the Lighthouse doc, median is the slot value, each sample keeps metrics and `fetch_time`, distinct `fetch_time` per sample, resume fills only missing samples, `lcp_diagnosis` from the median sample, interleave sample rounds across slots to space repeats (D). Cost: five times the PSI calls (570 on g2b, 660 on the seed site) and C3 time; quota bounds throughput (B,D).
- Option count (B): record the sample count on measured lab evidence and tell the reader a single sample cannot support a direction; zero extra calls. Leaves F27's in-run severity flip (D).
- Rejected: a stability Boolean on one sample (B,D); a comparison rule alone, no home and no sourced threshold (D); field data only, small sites return `no_data` (D).
- Pitfalls: run time and quota unmeasured (N4 free call: call time, cache window, quota tab) (D); a changed pagespeed finding shape would change triage input; keep the finding fields and expose the median as the value (D R17); quota retries and timestamps are not samples (B).

## Split and dependencies

- One leaf per outcome: L1 #784, L2 #785, L3 #788, L4 #790, L5 #791, L6 #789 (A,B,D). No consumed output between them (A,B,D).
- L7 re-record of the triage recording family, blocked by the leaves whose output it records (L1, L2, L4, L5) and a paid grant (A,D). Other charts wait on the same family: parked #682 and reserved #679 in `site-output-signal`, and `seo-audit-pipeline`'s recorded-only re-record (D F29 to F31). No drafted re-record leaf exists elsewhere (A).
- No overlap with open leaves (A,B,D); merged `pagespeed-lcp-diagnosis` edited `collect.ts`, L6 builds on it (D).

## Where slots differ

1. F4: capture (B) against wording (D); A picks capture only if the export is observable, else wording.
2. F6: five samples (A,D) against a sample-count field (B).
3. F1: structural rule alone (A,D) against structural plus media type (B).
4. F3: whether per-link rows stay findings (D raises, no slot picks a change).
