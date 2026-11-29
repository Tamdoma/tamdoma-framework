# Brief: pagespeed-cause

## What

Carry two facts the PageSpeed path already sees but drops, and teach triage to use them:

- `integrations/pagespeed/commands/collect.ts` keeps up to 3 item URLs (origin plus path, no query) on each kept opportunity, as an optional field typed on `LabOpportunity` in `integrations/pagespeed/shared.ts` (B,C).
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` adds each lab slot's LCP low and high across samples from `pagespeed-samples.json`, each with its band, and, when low and high fall in different bands, the opportunities with URLs of the highest-LCP sample, as optional fields (B,C: the kept slot is the median sample and triage cannot read the samples file); `ingest-spider-findings.ts` already copies the slot whole.
- `subroutines/validation/spider-findings-triage.md` pagespeed rows: name a source file only when the LCP element's snippet is found in a component the failing route renders, otherwise name the element; a slot whose LCP low and high fall in different bands is unstable, and the finding names the opportunities and URLs seen on its slow samples; an opportunity with LCP savings on a poor slot is a candidate cause, named with its URLs; a lab value from another run is never called a regression or improvement or tied to a change, both runs are stated with their collection times, and confirming a suspected lab regression needs both builds tested side by side at the same time. The three existing rows keep banding on the metric's own `band`; the low and high bands feed only the unstable rule (B).

## Why

An audit blamed a hero component the failing page does not render and missed a head-loaded GTM script; the spread between fast and slow samples was in the samples file but no step read it (#929). A follow-up audit compared lab values from two runs and called a PSI environment shift a regression caused by the fixes (#931).

## Done-criteria

1. `collect` keeps at most 3 item URLs per kept opportunity, stripped of query and fragment, and an opportunity without items keeps no URL field. Proof: a case in `integrations/tests/pagespeed.test.ts` over the recorded PSI fixture holding `unused-javascript` items with gtm.js.
2. `rank-pagespeed` writes each lab slot's LCP low, high and their bands from the samples file, and a run folder without the samples file or without the new collect field still ranks as today. Proof: cases in `test-audit-technical-seo/test/rank-pagespeed.test.ts` (a two-band spread whose slowest sample holds an opportunity URL the median sample lacks, a one-band spread with no opportunities carried, the old fixture unchanged) (B,C).
3. Ingest carries the new slot fields into the pagespeed finding. Proof: a case in `test/ingest-spider-findings.test.ts`, a guard green before and after because ingest copies the slot whole; no red-first is claimed (B).
4. The triage pagespeed rows carry the four rules in What and the existing rows still band on the metric's own `band` (B). Proof: the reviewing seat reads `spider-findings-triage.md`. Unproven and stated: whether a model following the rules names the right component or cause (a model choice, never bought with a paid call).
