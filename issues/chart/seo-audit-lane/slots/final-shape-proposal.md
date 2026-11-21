# Proposed final shape, round: map picks (A, full autopilot), 2026-11-21

Corrections drawn from the rebuttals are marked [corr].

## sitemap-child (#784): A picks 1a
- A URL that is the `Source` of `XML Sitemap` rows is a sitemap file and is excluded from members, bad members and orphans in `mapSitemapMembership`. No media-type rule.
- [corr B R1] Done-criterion: an index whose child was not read leaves zero page members and the existing "XML Sitemap rows" coverage gap fires; no missing-page findings are written.
- Cases: index→child→pages, index→index→child, flat g2b keeps 57 members, failed child stays `non_200_member`. Index fixture labelled hand-written. Empty child stated unproven.

## js-error (#785): no fork
- `(num(c["JS Error"]) ?? 0) > 0`. Case with independent expected values: "0" none, "2" fact, "" none, g2b 0 of 57. The mirrored test oracle in `ingest-spider-findings.test.ts` is recorded only (outside the seed), not fixed here.

## pagespeed-doctor (#788): no fork
- Setup S1 runs `bun run integration pagespeed doctor`; S4 waits on both doctors. [corr B R6] Setup owns the list; the blueprint preflight intent and `SKILL.md` point at setup rather than repeating the command list. Proof observed by A 2026-11-21: doctor exits 1 with the credential step failing when the key is absent, exit 0 when set (scratch copy of main 93b2970cbb).

## healthy-inventory (#790): A picks 1a 2a
- One `info` / `external` inventory row per category, counted per category in the plan, never one item per row; ingest unchanged; Runtime Safety Rule unchanged.
- [corr D P1, B R3] Each row names literal values and applies only when no defect row of its category matches: canonical facts only `self` and no directive conflict; pagination all four rel cells empty; internal-link a followed `Hyperlink` row to a 200 target; javascript-rendering no facts; page-title, h1, content-quality, image-asset no facts. Page-title bound 30 and 60 from `libraries/on-page-elements-guide.md` Title Tags "Character Limits", named in the healthy and the length rows.
- [corr B R4] A row whose only fact is `word_count_change` is not healthy by rule.
- [corr D P2] The three existing `review-needed` inventory rows are left alone, recorded only.
- Per-link rows stay findings (reversing merged plan D6 is recorded only).

## csp-report-only (#791): A picks 1a (wording)
- The missing-CSP row says the crawl sees only the enforcing header; a Report-Only stage is not confirmed by re-crawl and does not clear the finding; the plan names a direct header check for it. Header capture recorded Off route (human GUI profile step, new digest). Needs row N9 no longer consumed. Standing dissent B.

## pagespeed-samples (#789): A picks 1a
- 5 samples per slot (Lighthouse variability guide), taken in rounds across slots. [corr B R7] The slot reports the sample with the median LCP, so every metric and the LCP diagnosis come from one run; all samples and per-metric low/high kept. [corr B R8] A sample with the same `fetchTime` as an earlier one in the slot is a duplicate, not counted; a sample without `fetchTime` counts (the current parser accepts it). Resume fills missing samples. [corr B R9] The pagespeed finding's headline fields keep their meaning; the extra samples ride inside the ranked slot.
- Proof of the PSI call itself waits on needs row N4 (one free read call). Run time `unknown` at the review.

## Split
- Leaves: sitemap-child-member (#784), js-error-count (#785), pagespeed-preflight (#788), healthy-inventory-rules (#790), csp-report-only-wording (#791), pagespeed-lab-samples (#789, waits on N4), triage-rerecord (held draft on N1, blocked by the first five and by pagespeed-lab-samples only if its bundle holds pagespeed data).
- [corr D P3] The re-record uses a new small synthetic bundle holding healthy rows of the eight categories and missing-CSP rows; `triage-rule-edges` is not edited.
- [corr B R10] L2 output feeds L4's javascript row; the end-to-end U6 proof is the re-record, which is blocked by both.
