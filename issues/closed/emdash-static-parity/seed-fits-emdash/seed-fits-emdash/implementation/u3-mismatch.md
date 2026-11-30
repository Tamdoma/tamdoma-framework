# U3 mismatch report: routed supports, wave 1

Worker U3, worktree `/home/ivan/.akrogon/worktrees/framework/seed-fits-emdash-u3`, commit `0bc1834b2b`.

## Code change landed and committed

`block-mapping.ts` line in `mapSectionsToSchema` now reads exactly:

```ts
const supports = input.urlPattern === null ? [] : ["seo", "revisions", "drafts"];
```

Commit `0bc1834b2b fix(seed-fits-emdash): routed collections carry seo revisions and drafts supports` holds exactly the one owned file (1 insertion, 1 deletion). No test touched.

## Check citation

`check u3-block-mapping: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-static-parity/seed-fits-emdash/seed-fits-emdash/implementation/check-u3-block-mapping-1795893817711-1329480.log`

Result: 14 pass, 2 fail.

## Mismatch 1: criteria 1 and 3 of the brief contradict each other

- Criterion 1 demands `["seo", "revisions", "drafts"]`.
- Criterion 3 demands every pre-existing case passes unchanged.
- The pre-existing unit test `block-mapping.test.ts:56` asserts the old behavior verbatim:
  `expect(plan.collection.supports).toEqual(["seo"]);`
  With the required code change this case fails:
  `expect(received).toEqual(expected) — [ "seo", + "revisions", + "drafts" ]` (see log).
- Evidence this assertion is stale, not deliberate: the plan-time test commit `b7181d6351` (worktree base) touched 9 test files and never touched `block-mapping.test.ts`. The new tests it added in `add-offer.test.ts:209` and `client-acceptance.test.ts:218` assert `["seo", "revisions", "drafts"]` — the same D6 decision. One implementation cannot satisfy both line 56 and those.
- Smallest correction: A corrects the stale expectation on line 56 to `["seo", "revisions", "drafts"]` under A's test-correction exception with a `Test-Change:` trailer citing brief criterion 1 / plan decision D6.

## Mismatch 2: one case is red on the base commit itself, before any worker edit

- `real kit block map row maps without drift` (`block-mapping.test.ts:151-156`) expects a field with slug `blocks` of type `repeater` inside the kit `body-prose` row. The actual kit row `dev-build-astro/kit/emdash/block-map.json` carries a repeater named `items`, no field named `blocks` exists. `repeater?.type` is therefore `undefined`.
- Verified red on untouched base: a fresh worktree at `b7181d6351` with dependencies installed runs the same command to **15 pass, 1 fail** with exactly this case failing. My edit adds the M1 failure on top (14/2); nothing else changed.
- Since criterion 3 requires the whole command green, no in-scope edit can satisfy it: fixing this failure requires a test correction or a kit row change, both outside my one owned file, and the brief forbids me from touching either.
- Smallest correction: A corrects or re-scopes this case (test expectation vs kit row) — the evidence suggests either the test should look up the `items` repeater or the kit row's repeater should be named `blocks`; which one is right is A's call.

## Filled section-8 lines

Changed files and reasons: `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts` — criterion 1 supports expression change, nothing else modified.
Tests run: `akrogon run-check --name u3-block-mapping -- bun test --isolate ./.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` — 14 pass, 2 fail, exit 1 (check citation above). Base-control run at `b7181d6351` in `/tmp/emdash-base-check`: 15 pass, 1 fail (only the pre-existing repeater case).
Known limitations: none in the change itself; the two failures above are test-contract problems, not implementation defects. The remaining 14 cases including `null urlPattern means no seo support` (site collection keeps `[]`) pass.
Unverified criteria: criterion 3 — the targeted command cannot go green for the two mismatch reasons above; criteria 1-2 verified by diff inspection (single-expression change, one line).

## Cleanup note

Control worktree `/tmp/emdash-base-check` left in place for A's inspection; remove with `git worktree remove /tmp/emdash-base-check --force` when done.
