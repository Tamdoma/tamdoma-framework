# Photo anatomy view (#917)

## Question

1. How does a malformed hand stop passing rule 1.1.0?
   - 1a (recommended) Rule text, version 1.2.0: the shared rule gains one view-neutral sentence: before a pass, view each visible hand, foot and face in a crop of the image at its own pixels or larger. The version bump expires every carried 1.1.0 verdict with no key code. Both lanes (placement and rendered review) read the same text.
   - 1b Prep writes enlarged tiles of each judged photo and lists them in the carry file; the rule bump stays.
   - 1c Version bump only.
2. What proves it?
   - 2a (recommended) Deterministic: the three rule homes agree (check-photo-relevance-rule.ts) and a 1.1.0 verdict does not carry under 1.2.0 (photo-carry tests). The 4 committed rendered-review recordings re-record under the standing 3b answer because the rubric changes; the reviewing seat reads their verdicts' `shows`. The catch rate on real malformed photos stays unproven and stated.
   - 2b Add a malformed-hand recorded case asserting a fail verdict.

### Carries

Signposts 6a (#917 recurs after #869), 7a (re-record recorded model-facing text under the standing 3b answer, never cut the fix for cost), 8a (no client files). Standing design: a model choice takes no case holding an expected value.

## Findings

Research: better-than-training · satellite-review-records.ts:33-40 (rule constant and version), rendered-satellite-review.md:58,97, photo-gate.md:55, check-photo-relevance-rule.ts:14-23, satellite-review-records.ts:501-518,586-593 (carry key holds rule text and version), issues/closed/photo-rule-judges-anatomy brief.md:16 (#869 left the catch rate unproven), check-unit-outcome-proof.test.ts:383 (rubric pin), fixtures rendered-review/{distinct-15,nav-wrap,photo-carry,stub}, read 2026-11-28; recorder dry-run `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .../photo-carry/case --dry-run` printed the paid argv `claude -p ... --model claude-sonnet-5-5 --effort low` without launching, exit 0 · model-knowledge: vision input is downscaled near 1.15 MP, so a 1600x1067 photo loses about 18% linear size, and a small hand stays small without a crop (searches: none stronger found in repo docs) · decided the fix is a closer view of each anatomy region, not a whole-image tile.

- Why #869 missed it (A,B,C): its proof checked the clause text exists; it gave the judge no view where digits can be counted, and the carry kept one miss for four rounds.
- 1a (A's map, C): zero prep code, the method that found #917 items 3-4, same text in both lanes. 1b (B): B's own arithmetic shows a native-pixel tile is only ~1.22x closer (B R3), so tiles must be enlarged or fine-grained, raising image reads per photo; tiles never reach the placement lane (C).
- B's cost for 1a: no deterministic proof the reviewer took the closer view. Accepted: the view is the model's step; the leaf states it unproven.
- 2b (C) and B's paid probe: a case asserting `fail` on a model judgment is an expected-value case for a model choice, which standing design forbids; a malformed-hand fixture also needs an image provider call outside the standing 3b answer (paid model launches only) or a client photo (8a).
- Baseline: photo-carry.test.ts 30 pass, check-unit-outcome-proof.test.ts 41 pass, `bun run test:photo-relevance-rule` OK, at a1eaa34974, 2026-11-28.

## Taken

A's picks under full autopilot, not operator words: 1a, 2a.

- Reason: signposts 6a and the operator's words. Fixes the missing view at the rule both lanes share, and the version bump re-judges every pass made without it.
- Rejected 1b: prep code and schema for a view that is barely closer. Rejected 1c: same judge, same view. Rejected 2b: forbidden expected-value case.
- Standing dissent: B (tiles plus a paid catch-rate probe, map-rebuttal-B.md R3-R4); C (a malformed-hand recorded case, map-rebuttal-C.md F4).
- Binding: cost stated in the leaf: every placed photo on every network is re-judged once at its next review round (signposts 4a); the 4 recordings re-record one after another under the standing grant.

## Charting proofs

- 2026-11-28, door A (t1xr), free. Recorder dry-run: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case --dry-run`, exit 0, printed the seeded handoff and paid argv, no launch. Limits: no paid launch observed.
- 2026-11-28, door A (t1xr), free. Crop: `bun -e` with sharp extracted 200x200 from the photo-carry case's `beach-runner.webp` (1200x800), resized to 400 wide, wrote `.temp/crop-probe/crop.png` (3397 bytes); `rm -rf .temp/crop-probe`, absence confirmed. Fork guard admission read from code: `pretool-bash-lease.ts` refuses only selection writers, `pretool-read.ts` `scopeAllows` admits repo paths. Limits: no forked worker run.
- Re-recording budget for the leaf: the seat sizes it from issues/timings.jsonl; a measured rendered-review re-review ran 136 s (check rereview-b-rendered-review, 2026-11-26).
