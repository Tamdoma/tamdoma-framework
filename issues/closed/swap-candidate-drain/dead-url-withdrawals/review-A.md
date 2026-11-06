---
slot: A
phase: check.review
base: 5f400c0e5fd073fc3c6d6df19f184eb585939779
reviewed_head: ab78be53ad70004dbb9661ed01df378f51965191
verdict: ready
---

# Review A — dead-url-withdrawals

## Verification evidence

- `akrogon verify` green on `ab78be53ad` (fresh checkout, runs `checks.cheap`: install + `guard own-modules` + `framework:verify:cheap`).
- `check final-targeted: 0` — 54/54 planned tests on the reviewed head (`implementation/check-final-targeted-1793870783045-2122646.log`).
- `check final-satellite: 0` — 675/675 (`implementation/check-final-satellite-1793870806331-2123700.log`).
- `Test-Change:` trailers present and accurate on `09e0c91898` (one per changed old test file); product/docs commits touch no test files.
- Diff `5f400c0e5f..ab78be53ad`: 12 files, +651/−59 — matches plan.md owned-path sets exactly (U1 code+schema, U2 tests, U3 docs). No `AREA.md` in the diff.

## Judged against plan D1–D10 and design corrections 1a–3a

- D1/D2: `withdrawn_dilutors` optional root field (schema + `NetworkLedger`), appended by `appendWithdrawal` before `loadSwapContext`; dedupe by url, `cycle_id` = open cycle or null. Confirmed in `update-cycle.ts` and `predeploy-dilutor-swap.ts`.
- D3: `PREDEPLOY_URL_NOT_BOUND` halts on `!ctx.boundUrls.has(url) && citingBySite.size === 0`; withdrawn URLs stay in `boundUrls` (raw eligibility union), so reruns are never refused. Verified by the dedupe/rerun test.
- D4: single subtraction point in `loadSwapContext`; `boundUrls`, `withdrawn`, `withdrawnByKey` derived once; all downstream readers (`groupCitingPages` via `eligible`, `pendingIdeas`, `coveredCitingSlugs`) see the subtracted sets.
- D5–D7: `pendingIdeas`/`coveredCitingSlugs` take the `withdrawn` set; `drainPendingIdeaUrls` rewrites pending `dilutor_refresh` candidates in place inside `recordSwapIdeas`'s locked mutate across every open last-cycle entry; receipt carries `drained`/`unreplanned`; old choice files invalidated via exact-list mismatch (update-units assertion green).
- D8: early return gated on partial taint; `admitDilutorUrls` loops deleted; `unreplanned` halts after the write with the caller's code naming `lost=` URLs; `withdrawn=` detail in exhaustion output.
- D9: replan only on same `site_id`+`replace_url` `dilutor_refresh` appended in the same write; non-replanning ideas withheld on drained-empty sites (test-pinned).
- D10: runbook, check-dilutor-liveness, README updated accurately; verified each claim against the code (dedupe, halts, drain semantics, legacy rerun route).

## Worker interpretations checked against committed tests

All four report interpretations (partial-only taint gate, citing-page bound fallback, raw `eligible_on_citing_pages`, withheld non-replanning ideas) trace to committed test assertions and are consistent with the design's invariants.

## Nits

- N1 — A full drain (tainted idea losing all candidates) is deferred to the next ledger write rather than persisting on a run that would only halt: an operator observes one extra run boundary before the drain lands. Deferred because the design's post-write halt outcome is unchanged and the committed test pins exit 0 there. Promotion evidence: a real network where the deferral hides a drained-empty idea from an inspection pass.
- N2 — A URL neither eligible nor cited anywhere halts `PREDEPLOY_URL_NOT_BOUND` and is never recorded, so such a URL cannot be withdrawn by design; only URLs in the dilutor space are recordable. Consistent with brief 3's deduction scope; promotion evidence: an operator report asking to withdraw a URL that was never bound.

## Findings

None — no Fix. Verdict: ready.
