# Live run transcript header: criterion 14 (2026-09-27)

Network `live-review-2026-09`, 4 sites, one subscription worker session per round (`claude -p --model claude-opus-5-5` with the injected `test-rendered-satellite-batch` prompt). Real headless-Chrome captures at 360 and 1440 over `serveStatic` null transform.

## Outcome: #63 PROVEN

- Duplicated pair (site-5, site-6; same skeleton A, different prose, one extra `<li>` on site-6): P2 FAIL on home and article, chrome and main, with named capture evidence. Every P1 check passes.
- Differentiated pair (site-7 skeleton B, site-8 skeleton C): full PASS.
- Exact check on the dup pair: `dom_structural_similarity 0` (one extra tag defeats it — the #63 phenomenon), content 0.5, slugs 0.5 — comparison overall pass.
- Advisory metric on the dup pair: chrome jaccard 1 / containment 1, main jaccard 0.909 / containment 1. On 7v8: chrome 0/0, main 0.19/0.44. The metric separates the pairs where the exact check does not.

Per the runbook resolution rule, #63 resolves on this evidence: the session fails the duplicated pair and passes the differentiated pair.

## Rounds

- Round 1 (`transcript-round1.md`): all 4 sites failed P1 on root-absolute nav hrefs (a variant-review field that does not apply to domain-root satellites), site-7 overflowed at 360 (fixture CSS bug). P2 verdicts already correct (5/6 fail, 7/8 pass). Exposed two real bugs, fixed before round 2.
- Round 2 (`transcript-round2.md`): clean P2 split (5/6 fail, 7/8 pass), P1 all pass. Worker HALTed on the batch-log hook (skill log format lacked the required `## Summary` + `Coverage:` line); reviews complete, log transcribed by B. Skill format fixed before round 3.
- Round 3 (`transcript-round3.md`): final clean run. Same verdicts, worker wrote its own log, no HALT.

## Fixture realism fixes applied during the run (all in the synthetic live network, not product code)

- Per-site article slugs (guide/manual/weekly/dawn) so URL-slug Jaccard is realistic.
- Unique `tokens.yaml` per site so design-system uniqueness is realistic.
- Longer differentiating prose per page so content overlap is realistic.
- One extra `<li>` on site-6 so the exact check passes while the pages stay visibly duplicated.
- Responsive fix for site-7 grid overflow at 360px.
- Calibrated `cross_site_content_overlap_threshold: 0.8` in the live config.

## Product fixes from live findings (in the diff)

- `rendered-satellite-review.md`: `root_absolute_refs` ignored for domain-root satellites.
- `test-rendered-satellite-batch/SKILL.md`: log format gains `## Summary` + `Coverage:` line for the log-route hook.

## Artifacts

- `transcript-round{1,2,3}.md`: worker session outputs.
- `worker-prompt-round1.md`: injected prompt (rounds 2-3 identical modulo fixed subroutine).
- `site-reviews/`: the four final `site-review.json` files.
- `captures/<site>/`: PNG plus measured JSON per page per width plus `manifest.json`.
- `repairs.json`: gate envelope (2 repairs, 4 review_results, 24 p2_coverage entries).
- `review-manifest.yaml`, `network-comparison.json`, `STATUS.html`: manifest, exact plus advisory values, pre-gate report.

Comparison env seam: `AUDIT_SATELLITE_LIGHTHOUSE_VERSION=12.0.0 AUDIT_SATELLITE_EXIFTOOL_VERSION=12.70` (no lighthouse/exiftool CLIs on this machine; versions only gate preflight, not the deterministic comparison math).
