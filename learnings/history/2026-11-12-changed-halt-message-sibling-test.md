# Changed halt message, sibling test left unrun

## Case

photo-verdict-carry changed the `PHOTO_REPAIR_REQUIRED` message built by `mergeReviewFindings` (`verify-rendered-review.ts`) to list every failing photo. The plan's proofs ran only the new `photo-carry.test.ts`, `photo-verdicts.test.ts` and `run-fixtures.ts`. The existing `verify-rendered-review.test.ts` in the same test directory asserts the old message with `toBe`, and nobody ran it.

## Evidence

- `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` on head `2e0c3e97a4`: 26 pass, 1 fail ("mergeReviewFindings halts PHOTO_REPAIR_REQUIRED naming site, photos path and entry on a photo finding"). Log `issues/open/photo-verdict/photo-verdict-carry/implementation/check-b-verify-rendered-review-test-1794523751585-2487929.log`.
- `framework:verify:cheap` does not run that directory, so `akrogon verify` stayed green. `bun run test:audit-satellite-network` (run-fixtures plus `bun test --isolate` over the directory) does run it.

## Learning

When a change alters a function's output, grep every test that calls the function (`grep -rn <function> --include=*.test.ts`) and run each of those files, or the skill's package test script, as proof. A green configured check does not cover test files it never runs.
