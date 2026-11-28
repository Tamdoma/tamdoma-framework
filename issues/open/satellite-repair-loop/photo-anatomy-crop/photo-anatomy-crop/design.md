# Design: photo-anatomy-crop

## Binding decisions, verbatim

### Photo anatomy view (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/anatomy-view.md, `## Taken` and chosen options)

- 1a (recommended) Rule text, version 1.2.0: the shared rule gains one view-neutral sentence: before a pass, view each visible hand, foot and face in a crop of the image at its own pixels or larger. The version bump expires every carried 1.1.0 verdict with no key code. Both lanes (placement and rendered review) read the same text.
- 2a (recommended) Deterministic: the three rule homes agree (check-photo-relevance-rule.ts) and a 1.1.0 verdict does not carry under 1.2.0 (photo-carry tests). The 4 committed rendered-review recordings re-record under the standing 3b answer because the rubric changes; the reviewing seat reads their verdicts' `shows`. The catch rate on real malformed photos stays unproven and stated.

A's picks under full autopilot, not operator words: 1a, 2a. Reason: signposts 6a and the operator's words. Fixes the missing view at the rule both lanes share, and the version bump re-judges every pass made without it. Rejected 1b: prep code and schema for a view that is barely closer. Rejected 1c: same judge, same view. Rejected 2b: forbidden expected-value case. Standing dissent: B (tiles plus a paid catch-rate probe, map-rebuttal-B.md R3-R4); C (a malformed-hand recorded case, map-rebuttal-C.md F4). Binding: every placed photo on every network is re-judged once at its next review round (signposts 4a); the 4 recordings re-record one after another under the standing grant.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/signposts.md, `## Taken`, items that apply)

- 6a: #917 recurs after #869; #869's proof checked clause text only. 7a: re-record recorded model-facing text under the standing 3b answer, never cut the fix for cost. 8a: no client files.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: the rule agreement and the carry expiry have one right answer and are tested. Whether a photo is malformed, and whether the reviewer took the crop, are model choices: no case holds an expected verdict, and the reviewing seat reads the re-recorded verdicts. The re-recordings are needed because the rubric pin binds each recording to the rubric bytes (fresh-call trigger: the rubric is a model-facing input and the change reaches the photo verdicts). No new machinery: the existing recorder and replay suite.

## Leaf architecture

- Owned: `.claude/skills/_shared/libraries/satellite-review-records.ts` (`PHOTO_RELEVANCE_RULE_TEXT`, `PHOTO_RELEVANCE_RULE_VERSION`), the rule copy in `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` and `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (edited by hand and confirmed by `check-photo-relevance-rule.ts --check-subroutines`, which has no write mode) (B,C), the rule version in `rendered-satellite-review.md`'s example JSON, and its frontmatter sentence on variety `carry_path`, rewritten to hold before and after variety-pair-carry (for example "names the unit's carry file, or null when it has none") (B), `photo-relevance-rule.test.ts` (C), `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` (its `verdict()` helper's rule_version) (C), the photo-carry case's `case/sites/site-1/08-review/prior-review.json` rule_version, as #869's 8d71bdbe06 did (C), the four recordings under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/*/recording/`.
- Consumers: `photoInputKey` and `requirementsFingerprint` already hash rule text and version, so carry expiry and a new request need no code.
- Crops: a forked worker can write and read a crop: the Bash pretool guard refuses only selection writers (`pretool-bash-lease.ts`), the Read guard admits repo paths (`pretool-read.ts` `scopeAllows`), and a sharp crop into `.temp/` and its removal ran at charting (B D9). Open for the plan: the crop path under `.temp/` and its removal after the verdict, and whether the Photos paragraph in `rendered-satellite-review.md` and the placement instructions need a pointer to the crop step beyond the rule sentence. Both lanes have Bash (`test-rendered-satellite-batch` and `dev-render-satellite` allowed-tools) and sharp (package.json).
- Overlap: photo-gate-scoped-run rewrites the rest of `## Placement agent instructions` in photo-gate.md; file overlap only, no dependency (B).
- No blocked-by: the recordings replay independent of prep bytes and peer-capture-freshness leaves them untouched (observed 2026-11-28), so the re-records do not wait on the prep leaves (B,C).
- Exclusions: prep tiles (rejected 1b); a malformed-hand case (rejected 2b, standing design's model-choice line); carried verdicts on consumer networks (signposts 4a).
