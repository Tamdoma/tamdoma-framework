# Merged: bot-check-rule

Sources: A (door notes), [B](bot-check-rule-B.md).

## Q1 tokens

- Add only `checking your browser` to `BOT_CHECK_TOKENS`, case-insensitive substring, existing precedence (A,B). Reason: the one observed 2xx interstitial; a wider list has no incident evidence and raises false positives (A,B). Cost: other unseen 2xx interstitial titles still pass (A,B).
- Rejected: wider vendor list (A,B); exact-title match, loses the ` - reCAPTCHA` suffix (B); body/URL or bare `browser`/`recaptcha` tokens (B).
- Evidence: inspected `build-pools.ts` `citationRejection` lowercases and uses `includes` (A,B); INTAKE #310, four 2xx candidates titled "Checking your browser - reCAPTCHA" (A,B); web search 2026-10-20 for a published interstitial title list found none, only Fastly and vendor pages describing challenge mechanics (A). Many challenge pages already fail on non-2xx status, so title tokens only need 2xx cases (A).
- Pitfalls: prove through the real build CLI with existing fixtures: mixed-case suffixed title fails before the fix, then exit 1 `POOLS_SOURCE_REJECTED` naming URL and `bot-check:checking your browser`, nothing written (A,B); boundary case `Browser compatibility guide | reCAPTCHA` builds and keeps the citation (B). Accepted limit: an article containing the exact phrase is rejected (A,B).

## Q2 rule home

- Keep the token lists and predicate only in `build-pools.ts`; discovery step 7 drops its copied token list and stops classifying titles itself; it copies probe facts, runs the build and drops or replaces citations named by `POOLS_SOURCE_REJECTED`, then rebuilds; transport-failure handling stays (A,B). Reason: removes the second copy instead of guarding it; finalize step 4 already documents the recovery (A,B). Cost: a rejected candidate costs one extra build cycle, never a frozen citation (A,B).
- Rejected: two copies plus agreement test, keeps duplication and upkeep (A,B); probe prints a shared verdict, needs extraction and a new output contract (A,B).
- Evidence: step 7 duplicates the tokens; probe returns facts only; `assertCitationsAccepted` halts before any write (A,B); standing design one-rule line (A,B).
- Pitfalls: step 7 must name the halt and recovery explicitly, not just delete the list (B); deterministic proof covers the gate, not model obedience, so no criterion claims model behavior and no recorded run is needed (A,B).

## Open questions

None.

## Differences

None.
