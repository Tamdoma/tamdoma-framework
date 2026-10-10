# Brief 5: select rewrite units by route, not by unit id (check.fix round 1)

## 1. Goal

The live rewrite capture must not depend on which unit ids the prep model picks. This refines plan D10, D11 and D12. It is a driver and replay fix found while recapturing for B F1.

Evidence: capture 3 on lane `4c8b110b3` exited 1 with `batch-lane: unmatched rewrite unit_ids: sports-injury summit`. That run's prep wrote the writer manifest unit ids `homepage`, `services-sports-injury`, `services-pelvic-floor`, `services-post-surgical-rehab`, `locations-summit` and `contact`. The first capture's prep used `sports-injury` and `summit`. Unit ids are the model's choice. Routes are fixed by the FIXTURE IA.

## 2. Acceptance criteria

1. `capture-website.ts`:
   - Replace `REWRITE_UNIT_IDS` (:117) with the fixed routes `['/services/sports-injury/', '/locations/summit/']`.
   - After the create prep, resolve the ids from the writer manifest by `route`, failing loudly when a route has no row or more than one. Use those ids everywhere `REWRITE_UNIT_IDS` was used: the rewrite prep handoff `rewrite_unit_ids` (:397, which takes the ids as a parameter), the extraction row mapping (:765-768), `batch-lane rewrite --units` (:823) and the writer `sync --units` (:827).
2. `website-rewrite.test.ts`:
   - Derive the rewrite ids from the recorded writer manifest by those routes.
   - Key `TOKENS` by route.
   - The c4 sibling check (:260-261) selects sports-injury by route.
   - No expectation is weakened. Every assertion keeps the same meaning.
3. `client-voice-spine.test.ts` rewrite subset:
   - `UNIT` (:482) is resolved from the recorded rewrite writer manifest by route `/services/sports-injury/`.
   - Its deliberate-break sibling, if referenced, is resolved by route too.
   - Do not touch :433. It belongs to the happy case.
4. Against the current committed recording (made with ids `sports-injury` and `summit`), `bun test --isolate ./.claude/hooks/tests/website-rewrite.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts` gives the same result as before your change: 64 pass, with only the 2 c6 assertions failing, which await A's recapture. This proves the route lookup resolves the recorded ids.

## 3. Read first

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (rewrite case, :110-120, :380-410, :755-840).
- `.claude/hooks/tests/website-rewrite.test.ts`.
- `.claude/hooks/tests/client-voice-spine.test.ts:475-570`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list

Owned paths: the three files above. Prerequisites are on your start commit `4c8b110b3`. Shared test resource: none. Do not run the capture.

## 5. Do-not

- Do not run `claude -p` or the capture. A owns the grant.
- Do not change skills or batch-lane code. The ids are a property of the recording, and the lane is correct to refuse unknown ids.
- Do not weaken or delete expectations.
- Return a mismatch with evidence instead of widening scope. The exception is a revised brief from A.

Reasons restated: grant ownership, a correct lane refusal and no weakened proof. The exception is a revised brief.

## 6. Steps

1. Change the driver.
2. Change the two tests.
3. Run section 7.
4. Commit with prefix `test(website):`, no co-author, and three `Test-Change:` trailers, one per file. Each cites the capture 3 manifest ids above as the real source and says no expectation changed.

Advisory size: 3 files, under 14 turns.

## 7. Commands

Install deps first: `bun install --frozen-lockfile`.

`bun test --isolate ./.claude/hooks/tests/website-rewrite.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts && bun run hooks:typecheck`

with `AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1`.

## 8. Done-when and report

Criterion 4 holds, typecheck passes, and there is one commit. Return the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
