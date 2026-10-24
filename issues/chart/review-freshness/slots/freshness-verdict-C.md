# Blind notes: freshness-verdict (slot C)

## Q1. Freshness vs verdict

### Pick

O1a: freshness becomes hash-only (`fresh | missing | stale`). `failed` leaves `ReviewFreshness`. Every caller reads the verdict from `result.result`, which every caller already holds because `result: ReviewResult | null` is the input to both freshness functions.

Reason: one value carrying two facts (current? passed?) is what caused #349. Ordering the checks differently (O1b) fixes this case but keeps the trap for the next caller. Hash-only removes the trap. Both `reviewFreshness` and `reviewFreshnessSync` drop the early `fail` return and always run `freshnessFromHashes` plus the compared-peer manifest check.

Cost: touch the two library functions, the `ReviewFreshness` type, `verify-rendered-review.ts` (peer branch, see Q2), the status-report copies of the union (`state-types.ts` `SiteReviewBlock.freshness`, `network-state.schema.json` freshness enum), the one library test expecting `"failed"`, and the phase doc Process step 3 wording "fresh-or-failed". No caller loses information.

### Caller audit (dependency on `failed` meaning current)

- `verify-rendered-review.ts` `verifyRenderedReview`: affected branch depends on it today (`failed` skips the stale halt, then menu-open evidence, then merge). Under O1a a failed-current affected review reads `fresh`, still gets the menu-open check, and `mergeReviewFindings` already keys on `review.result !== "fail"`, so merge behaviour is unchanged. A failed-stale affected review now halts `SITE_REVIEW_STALE`, which is the destination. Peer branch: see Q2.
- `admin-satellite-approve/scripts/resolve-gate.ts` `assertReviewedBuilds`: no dependency. It throws `SATELLITE_APPROVAL_REVIEW_FAILING` on `result.result !== 'pass'` before calling `reviewFreshness`, so `failed` is unreachable there today and a failed review stays unapprovable under O1a with no edit.
- `cast-satellite-status-report/scripts/gather-network-state.ts`: stores `{ result, freshness }` as separate fields and `render-per-site-card.ts` prints Result and Freshness on separate rows. Under O1a a failed-stale site shows Result `fail`, Freshness `stale` instead of Freshness `failed`. Strictly more information, nothing lost. Its test `REVIEW_BLOCK_FAIL_EVIDENCE` checks `fail` plus the failure text, never `<dd>failed</dd>`.
- `.claude/workflow/scripts/check-satellite-live-replay.ts` `checkReview`: the one real dependency. It has no separate verdict check. Today `reviewFreshnessSync(...) !== 'fresh'` also rejects a failed-current review (labelled `review-hash-mismatch`). Under O1a a failed-current review would pass this check. If the replay invariant means hash currency only, that is correct. If it means the run reached the human gate on passing reviews, the implementer must add an explicit `result.result !== 'pass'` check. See unasked question below.
- Tests and fixtures: only `satellite-review-records.test.ts` ("reviewFreshness is failed on a fail result") asserts the `failed` member. No fixture, snapshot, or golden file in the audited skills contains freshness value `failed`. The duplicated unions in `state-types.ts` and `network-state.schema.json` are the only other declarations of the member.

### Rejected

- O1b (keep four members, compare hashes before the `fail` return): smallest diff and preserves every caller exactly, including live-replay. Rejected because `ReviewFreshness` still encodes a verdict, `fresh` still secretly means "passed and current", and the status card still prints Freshness `failed`, which is not a freshness. The next caller who only wants currency still cannot get it.
- O1c (return `{ freshness, verdict }`): rejected because the verdict half echoes the input. Both functions receive `result` carrying `result.result`, so the record returns data the caller already has and adds a new type, new destructuring at every call site, and a second place for the two facts to drift apart. It pays O1a's migration cost without removing anything.

### Evidence

- Operator tier: destination lock in `issues/chart/review-freshness/INTAKE.md` Scope (2026-10-21): halt `SITE_REVIEW_STALE` or `PEER_REVIEW_STALE` whenever recorded hashes no longer match, passed or failed, and a failed review never becomes approvable. O1a meets both clauses (verify gate halts on `stale` regardless of verdict; `resolve-gate.ts` already blocks `fail` before freshness).
- Practitioner tier: `.claude/skills/_shared/libraries/satellite-review-records.ts` (`ReviewFreshness`, `reviewFreshness`, `reviewFreshnessSync`, `freshnessFromHashes`), inspected 2026-10-21 at main ff9c9a8ea per brief. The `fail` return sits before own-hash and compared-peer hash checks in both functions.
- Practitioner tier: caller files above, same date and revision. `mergeReviewFindings` and `assertReviewedBuilds` already read `result` directly, which shows the codebase does not need the verdict smuggled through freshness.
- Model-knowledge tier: a function that receives a value and returns it unchanged inside a record adds no information (basic API design, no external source needed).
- No live or outside call needed to prove any of this. Local unit tests and the existing fixture harnesses cover it: failed-plus-dist-drift and failed-plus-capture-drift cases in the library test and the verify fixtures.

### Pitfalls

- P1: the compared-peer manifest check is part of freshness today for passing reviews. If the `fail` short-circuit is only moved below `freshnessFromHashes` but left above the peer check (the O1b-shaped edit), a failed review whose compared peer recaptured still reads current. Removing the short-circuit entirely (O1a) removes this.
- P2: TypeScript will not find every use. `resolve-gate.ts` stores freshness in a `Map<string, string>`, `state-types.ts` and `network-state.schema.json` redeclare the literal union instead of importing `ReviewFreshness`, and live-replay compares `!== 'fresh'`. Removing `failed` from the type compiles clean at those sites while silently changing live-replay. A grep for the literal `'failed'`/`"failed"` across the four caller skills, plus the explicit live-replay decision, removes this.
- P3: `missing` outranks verdict today (null result or absent review file returns `missing` before the `fail` return). O1a keeps that order naturally. A failed envelope entry whose review file was deleted still reports `missing` in the status report, with Result `fail` beside it. No change needed, but a test should pin it.
- P4: cost. Failed reviews now pay full dist tree hashing on every freshness call (async and sync), where today they return early. Acceptable for a gate, but the sync twin runs inside the status gather for every site. Removing it: nothing cheap that stays correct; tree hashing is the check. Note it, do not guard it.

### Unasked question

Does `check-satellite-live-replay.ts` `checkReview` intend "hashes current" or "review passed and current"? Its failure name (`review-hash-mismatch`) says hashes; its header invariant ("exactly one fresh review_results entry" in a run that reached the pending human gate) implies passed. O1a forces this choice. My lean: add the explicit pass check, because a completed replay reaching the human gate on a failed review should fail the replay check, and give it a name that is not `review-hash-mismatch`.

## Q2. Current-but-failed peer in verifyRenderedReview

### Pick

O2b: keep halting `PEER_REVIEW_STALE`, with the detail naming the failed verdict (`site=<id>: peer review failed`, the exact detail produced today).

Reason: the locked phase behaviour is that a peer the loop does not review must already be usable as-is, and anything else halts at the freshness step under `PEER_REVIEW_STALE`. That code already covers a missing peer review today, so it already means "peer review not usable", not literally "hashes drifted". One halt code, one operator remedy (re-enter at review-prep and re-review, or open the site in the cycle), detail carries the sub-cause. Under O1a the peer branch becomes: freshness not `fresh` halts with the freshness word in the detail; freshness `fresh` but `result.result === "fail"` halts with detail `peer review failed`.

Cost: the code name is imprecise for this sub-case. The detail string carries the true cause, same as it already does for missing peers.

### Rejected

- O2a (new code `PEER_REVIEW_FAILED`): more precise name, rejected on consistency and lock cost. By the same logic a missing peer deserves `PEER_REVIEW_MISSING`, and the lock (phase doc Process step 3 and Halts list) names only `PEER_REVIEW_STALE`. A new code means editing the phase doc lock, the Halts list, and any halt-code matching in tests, to split one operator remedy into two codes.
- O2c (let it reach `mergeReviewFindings`): rejected on scope. `mergeReviewFindings` iterates every site in config order with no affected/peer distinction. A peer is by definition not open in the last update cycle (`affectedSites` in `update-cycle.ts`), so its findings would create repair entries, or halt `RENDERED_MODULE_DEFECT` / `PAGE_CONTENT_REPAIR_REQUIRED` / `PHOTO_REPAIR_REQUIRED` / `REVIEW_FINDINGS_MISSING`, for a site outside the cycle. That widens the repair scope past the cycle boundary and contradicts the locked step 3 behaviour that only failed-but-current affected reviews continue to the merge.

### Evidence

- Operator tier: `issues/chart/review-freshness/INTAKE.md` Expected behavior and Scope (2026-10-21): hash mismatch halts `PEER_REVIEW_STALE` for a peer whether the review passed or failed. Silent on a current-but-failed peer, so the phase doc lock governs it.
- Practitioner tier: `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` Process step 3 and Halts, inspected 2026-10-21 at main ff9c9a8ea per brief: out-of-cycle sites halt `PEER_REVIEW_STALE`; only failed-but-current affected reviews continue to the merge.
- Practitioner tier: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` `verifyRenderedReview` and `mergeReviewFindings`, same date and revision: peer missing and peer non-fresh both already halt `PEER_REVIEW_STALE`; the merge loop has no peer carve-out because peers never reach it today.
- Practitioner tier: `issues/closed/satellite-network-simplify/satellite-render/satellite-review/design.md` D12 (closed design record, read 2026-10-21): "A peer whose own review is not `fresh` halts `PEER_REVIEW_STALE` naming it, because the loop does not review peers." This is the origin of the umbrella meaning.
- No live or outside call needed. A three-site fixture with an open cycle on one site and a current-but-failed peer proves it in the existing verify harness.

### Pitfalls

- P1: order inside the peer branch. Check freshness before the verdict, so a failed-and-stale peer reports `peer review stale`, matching the destination lock. If the verdict check runs first, the halt code is still right under O2b but the detail says `failed` and hides the drift, sending the operator to repair findings from an old build. Freshness-first ordering removes this.
- P2: under O1a, forgetting the explicit peer verdict check silently converts O2b into O2c (a failed-current peer reads `fresh` and flows into coverage and merge). A fixture case for current-but-failed peer halting `PEER_REVIEW_STALE` removes this.
- P3: P2 coverage treats a failed review as able to cover (`captureCurrent` comment in `verify-rendered-review.ts`). That applies to affected reviews reaching coverage. A halted peer never reaches coverage, so pairs needing that peer as covering site rely on the affected side's review, which is the existing design. No change, but do not "fix" coverage by letting the peer through (that is O2c through the back door).

### Unasked question

How can a peer be current-but-failed in practice, and what should the operator do about it? Its hashes still match, so nothing drifted: the review failed in an earlier full run and the site was never repaired or reopened. Re-running review-prep alone will reproduce the same fail. Should the halt detail say so (for example name the finding kinds or point at opening an update cycle for that site), instead of the bare `peer review failed`? I would keep the code and detail for now, but the remedy text is where the next confusion will come from.
