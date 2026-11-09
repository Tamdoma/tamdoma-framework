# Implementation report — photo-relevance-review

Base: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c` · Head: `f18432023` (check.fix head; B's repair head was `1bbc022ccd19b5e8fadc2c89f9f86fe58f22e5c6`).

## Changed files and reasons

- `satellite-review-records.ts` — `PhotoVerdict`, `SiteReview.photos?`, `PHOTO_RELEVANCE_RULE_VERSION`/`TEXT`, `parsePhotoVerdicts` (D1–D3).
- `site-review.schema.json` — optional `photos` verdict array with six required fields (D1).
- `site-dist.ts` — `loadPhotosFile` exported, behavior unchanged (D3).
- `satellite-site-capture.ts` — `SitemapPage.slug?`, `pageDistFile` exported (D3).
- `verify-rendered-review.ts` — `requirePhotoVerdicts` gate + `PHOTO_VERDICTS_INVALID`, wired into the fresh-affected branch; `PHOTO_REPAIR_REQUIRED` re-place route (D4–D5); `mergeReviewFindings` route text.
- `check-photo-relevance-rule.ts` (new) — verbatim rule-copy check, `checkPhotoRuleSubroutines` + `--check-subroutines` CLI (D2).
- `rendered-satellite-review.md`, `photo-gate.md`, `rendered-review-verify.md`, `test-rendered-satellite-batch/SKILL.md` — rule copies, verdict shape, halt list, read restriction narrowing (D2, D6, criterion 2 docs).
- `package.json` — B's F2 repair (`1bbc022`): `framework:verify:cheap` begins with the rule-copy check so configured checks run it.
- Tests (committed at planning `5e80f8e44b`, corrected `2fc7c7ec88`/`2a64b33499`, F1 added `f18432023`): `photo-verdicts.test.ts`, `photo-relevance-rule.test.ts`, `all-kind-review.test.ts`, `run-fixtures.ts` staging + photo cases, `verify-rendered-review.test.ts` expectation.

## Proof per criterion (command → commit → result)

- C1–C3 mechanics: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts` on `0572e79dd7` and re-run by B on `1bbc022` — 13 pass. `check repair-b-c12-mechanics: 0`.
- C1–C3 e2e: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo'` — all 11 photo cases PASS on `1bbc022` (`check repair-b-c123-gate: 0`) and again green on `f18432023` (`check checkfix-f3-green: 0` after the deliberate break below).
- C4 records: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — 26 pass on `f18432023` including the three new writer-refusal cases (`check checkfix-f1-green: 0`); 23 pass on `1bbc022` (`check repair-b-c4-records: 0`).
- C5 rule check: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` — 6 pass (`check repair-b-c5-rule: 0`); CLI `--check-subroutines` OK on both live copies (`check repair-b-c5-cli: 0`).
- Deliberate-break evidence (design: accepting an href from any dist asset must turn the swapped-asset case red): temporarily dropped the per-page refs check in `requirePhotoVerdicts`; `run-fixtures --only photo` went red exactly on "asset absent from the entry built page" (`check checkfix-f3-red-accepts-any-dist: 1`); restored and green (`check checkfix-f3-green: 0`).
- Deliberate-break evidence (F1): temporarily collapsed schema `photos.items` to `{type:"object"}`; the three new writer cases went red (`check checkfix-f1-red-schema-broken: 1`); restored and green (`check checkfix-f1-green: 0`).
- Full suite: `bun run test:audit-satellite-network` — 120 pass on `2ec4716ab7`.
- `akrogon verify` — green on `2ec4716ab7` (`verify leaf 2ec4716ab7e5b0cff8192036733ed1436a8c0f30: green`); rerun on the check.fix head `f18432023` before this move (log below).

## Repair history

- `2fc7c7ec88`, `2a64b33499`, `c34a3f9806` — expectation and message alignment for the `photo-gate` route token (A's own test corrections, `Test-Change:` trailers).
- `1bbc022ccd` — B's F2 repair: rule check wired into `framework:verify:cheap`.
- `f18432023` — check.fix F1: three `writeSiteReview` schema-refusal cases, red under deliberate schema collapse, `Test-Change:` trailer citing criterion 4.
- F3: deliberate-break capture above + this report (A's missing-artifact fix).

## Known limitations

- Model reviewer catch rate is unproven — this leaf ships mechanics only (design limit).
- Href binding is exact attribute/`url()` matching; an asset referenced outside `src`/`srcset`/`href`/`url()` would not be recognized (none exists in the renderer's output).
- All commands run in seconds; no minutes-scale or unknown-time commands ran in this pass.

## Merge repair round (attempt 571eb2f6-a443-4afc-84d2-06f8331376bc)

Rejected run `d5351a90-e4d9-4daf-bd2e-a3c537c18ffa`: configured command `bun run framework:verify`, exit 1 on rebased head `6a2a90ddb7705ff0d2c4e1a6b6a79e75500ac6b6` (rebase target `b3f6026bfe3f1df3eac42aa756045818f19cd359`). Known-red judged `fail`: base `b3f6026` held a whole-green receipt, so a fresh base run was skipped.

B's in-attempt mechanical repair `6a2a90ddb7` (script `test:photo-relevance-rule` joined as a parallel member of `framework:verify:cheap`) fixed the two runner-contract failures. Two units remained suspects:

- M1 `test:remote-image` (`node .../proxy-control.js && node .../run.js`): the `[FAIL] no network attempts during build` lines are the proxy-control child intentionally failing its own run; the unit itself printed `remote-image: all assertions passed` and `Done in 32.25s` in the rejected run, and a local rerun is green (`check checkfix-m1-remote-image: 0`, `check checkfix-m1-remote-image-run: 0`). No leaf cause — misattributed negative-fixture output.
- M2 `chain recorded audit > a missing recording set refuses with the capture command`: `CHAIN_TEST_FAILED ... exit null` after the 8s KILL timeout under parallel load. Narrow repro on the rejected head is green in 1.54s (`check checkfix-m2-recorded-audit: 0` — `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts -t 'a missing recording set refuses with the capture command'`).

The leaf touches neither `dev-build-astro` remote-image code nor the satellite-network chain runner; no product or test repair was made, no expectation changed. Reproducing-command rerun on the rejected head: green for both units.

## Unverified criteria

None.
