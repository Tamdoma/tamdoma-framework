# check.review — slot A

- Base: `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14` (main at branch point)
- Reviewed head: `c8af7d7d7`
- Verdict: `fix`

## Scope reviewed

Docs (`finished-site-review.md` judgment table + rules, producer dispatch; `product-page-guide.md`; `component-construction.md`; `contracts.md`; `islands-patterns.md`), fixtures (both `drain-jetter` routes, PNG assets, build-id JSONs), `capture.ts` producer tree + `runFile`/`routeOf`, `finished-site-review.test.ts`, both re-recorded sessions, README.

## Evidence

- `check fsr-replay: 0 .claude/hooks/logs/check-fsr-replay-1792173735809-1082583.log` — intended-red replay: 12 failed on the pre-fixture recording, 14 passed on the recorded unacceptable suite (no maskers).
- `check fsr-replay: 0 .claude/hooks/logs/check-fsr-replay-1792176196380-1392923.log` — 26 pass on head.
- `verify: .claude/hooks/logs/check-cheap-1792176196380-1392923.log` — akrogon verify green on `1f2013dfe`; head adds two trailer-only empty commits.
- `site-review.json` (unacceptable recording): verdict fail; `product-first-screen`, `image-delivery`, `card-navigation` each bound to `/products/drain-jetter` and `dev-assemble-batch`; preexisting seeds still bind (colors/shape-fit/missing-action/status-page).
- Recordings provenance: acceptable meta `revision: 763adfa28` captured 18:30:54Z; unacceptable meta `revision: 2f77cb6c4` captured 18:40:48Z; model pins `claude-sonnet-5-5`/`medium` intact on both.

## Judgment on plan decisions

- D1/D2: table row + producer dispatch rows present; `product-first-screen` uses the composition-fallback row pattern for the dead-destination case (`design-compose-batch` when the link was never declared) — matches D1's compose/unit fallback.
- D3/D4/D5: one new route per case; unacceptable seeds one defect per judgment (price/buy below fold, 1600px raw hero, dead card); acceptable seeds sticky bar, oversized `cover` pointer, unobserved lazy image, whole-card anchor, stretched link, sibling control — all variations present in fixture.
- D6: no consent banner seeded; consent listed in `unproven` in report.
- D7: build_id `c53eca0f…` verified = sha256(sorted routes joined `\n`), identical in both build JSONs.
- D8/D9: both recordings re-recorded serially; meta pins retained.
- D10: timing spans recorded in `report.md` (+39s / +7s review spans vs the 2026-10-08 recordings).

## Fix

### F1 — `test-verify/SKILL.md` subroutine description omits the three new blocking judgments

`.claude/skills/test-verify/SKILL.md` line ~316 still reads "delivered colors, section rhythm, missing actions, writer-shape fit, and status-page look." It enumerates the old five judgments and omits `product-first-screen`, `image-delivery` and `card-navigation`, which now block builds.

- Source: a reader (operator or future subroutine author) checking SKILL.md sees five blocking judgments where the subroutine now applies eight; a new judgment's routing and coverage scope is invisible at the index level.
- Consequence today: the skill index under-documents what finished-site-review fails on; anyone routing a review outcome or estimating gate coverage from SKILL.md misses three blocking judgments.
- Criterion hit: the subroutine's own index no longer describes the subroutine.
- Fix: extend the purpose line to name the three judgments (e.g. "…status-page look, first-screen buy-action presence, image delivery sizing, and card navigation").

## Nits

- N1 — `reportSeeded` warns on the unacceptable re-record for `capture.js`, `findings.json`, `repairs.json` under `_variant-review` paths: the paths exist but `routeOf` was fixed after that session ran, so the recorded session's own table shows them unrouted. Cosmetic in a fixture seed table; the recorded `site-review.json` itself carries correct routes/producers. Deferred: fixing the recorded meta would falsify provenance; a future re-record resolves it.

## Notes

- The first acceptable recording run on commit `39aa6a63c` judged FAIL and caught real fixture defects (dead `Buy now` button, undeclared `data-section` entries) — fixed in `2e285b933` before the recorded pass. That is the new judgments working as designed, not a flake.
- The interrupted unacceptable run (`2f77cb6c4` checkpoint) was committed deliberately; the completed run on the same parent superseded it. Both sessions are on the record.

Last operation: check.review slot A, verdict fix, 1 Fix (SKILL.md subroutine description stale)
Next: check-issue storefront-judgments slot=B phase=check.review leaf=/home/ivan/Work/infra/tamdoma/framework/issues/open/storefront-review/storefront-judgments
