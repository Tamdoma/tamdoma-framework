# Design: hash-only-freshness

## Binding decisions, verbatim

### freshness-verdict (issues/chart/review-freshness/forks/freshness-verdict.md)

A's pick under autopilot, 2026-10-21, not operator words: "1a 2b 3a".

- Q1a: `ReviewFreshness` becomes `"fresh" | "missing" | "stale"`. `reviewFreshness` and `reviewFreshnessSync` drop the early `fail` return and always compare own build-record, dist and capture hashes, then every compared-peer capture manifest. Callers read the verdict from `result.result`. Reason: one value carried two facts, which caused #349; every caller already holds the verdict, and `assertReviewedBuilds` already rejects non-pass before freshness. Rejected 1b (keeps `fresh` meaning passed-and-current, and a partial reorder hides peer drift) and 1c (echoes the input). The status-report union in `state-types.ts` and the freshness enum in `data/network-state.schema.json` lose `failed` too.
- Q2b: in `verifyRenderedReview`, a peer checks freshness first (non-`fresh` halts `PEER_REVIEW_STALE` with the freshness word), then a current `fail` peer halts `PEER_REVIEW_STALE` with detail `peer review failed`, never reaching menu-open checks, pair coverage or `mergeReviewFindings`. Reason: the phase doc step 3 lock and closed design D12 make `PEER_REVIEW_STALE` mean "peer review not usable". Rejected 2a (changes the locked halt list) and 2c (repairs for a site outside the open cycle).
- Q3a: `checkReview` rejects a non-`pass` `review_results` entry under the new failure name `review-failed`, checked after the hash checks, with one fixture. Reason: the report's harm was a diagnosis naming the wrong cause; a hash-mismatch name for matching hashes repeats it, and the fixture pins the check. Rejected 3b. Standing dissent B: keep `review-hash-mismatch` to leave replay's output contract unchanged.

### Carried locks

- Destination (chart INTAKE.md Scope): rendered-review-verify halts `SITE_REVIEW_STALE` or `PEER_REVIEW_STALE` whenever a review's recorded hashes no longer match the files on disk, whether the review passed or failed, and a failed review never becomes approvable.
- rendered-review-verify phase doc step 3: affected sites halt `SITE_REVIEW_MISSING`/`SITE_REVIEW_STALE`, out-of-cycle peers halt `PEER_REVIEW_STALE`, failed-but-current affected reviews continue to the merge, peers are exempt from menu-open evidence.
- Closed design D12 (`issues/closed/satellite-network-simplify/satellite-render/satellite-review/design.md`): a peer whose own review is not usable halts `PEER_REVIEW_STALE`, because the loop does not review peers.

Off route: remedy text for a current failed peer (the lock defines no recovery; detail stays `peer review failed`).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a bug fix, so criteria 1 and 2 show red before and green after. Every proof is a local test at the real function or script boundary using the existing harnesses (`satellite-review-records.test.ts`, `test-audit-satellite-network/test/run-fixtures.ts` `expectVerifyHalt`, the per-name fixtures of `check-satellite-live-replay.test.ts`, `cast-satellite-status-report/test/run-fixtures.ts`). No live run, no outside call, no new machinery. The test "reviewFreshness is failed on a fail result" encodes the behaviour this leaf removes: rewrite it to expect `fresh` for a current failed review, with that reason. Its review currently stores placeholder own hashes; failed-review cases bind the review's recorded hashes to the real files so they test drift, not a mismatched fixture.

## Leaf architecture

- Owned: `ReviewFreshness`, `reviewFreshness`, `reviewFreshnessSync` and their tests; the freshness and peer branches of `verifyRenderedReview` and their fixture cases; `checkReview`, the new `review-failed` fixture and its `applyFixture` mutate kind in `.claude/hooks/tests/check-satellite-live-replay.test.ts` (B,C); the status-report freshness union and schema enum and one fixture case; phase doc Process step 3 wording.
- Consumers of the changed state:
  - `verifyRenderedReview` affected branch: a current failed review now reads `fresh`; it keeps `requireMenuOpenEvidence`, and `mergeReviewFindings` already keys on `review.result`. No other change.
  - `verifyRenderedReview` peer branch: needs the explicit verdict check, freshness first, so a stale failed peer reports `stale`. Without it a current failed peer flows into pair coverage and the merge.
  - `assertReviewedBuilds` (`admin-satellite-approve/scripts/resolve-gate.ts`): throws `SATELLITE_APPROVAL_REVIEW_FAILING` on `result !== 'pass'` before calling `reviewFreshness`; reusable unchanged, so a failed review stays unapprovable. Its `freshnessBySite` is a `Map<string, string>` and needs no edit.
  - `gatherSiteReview` (`cast-satellite-status-report/scripts/gather-network-state.ts`) and `render-per-site-card.ts`: carry and print Result and Freshness separately; unchanged beyond the union and enum.
  - `checkReview`: today `!== 'fresh'` rejects a current failed entry under `review-hash-mismatch`; after the change only the new verdict check rejects it.
- TypeScript does not reach the redeclared union in `state-types.ts`, the JSON enum or string compares; grep the literal `failed` across these four skills and the replay script.
- Cost: failed reviews now hash the dist tree on every freshness call, including the status gather. Accepted; the hash is the check.
