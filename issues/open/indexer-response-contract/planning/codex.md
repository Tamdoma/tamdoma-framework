# Position

Codex recommends approving the planning brief with three locked planning decisions: make `RunnerContract.rejected` a numeric count, retire body-parsed `partialSubmit` from the REST client, and keep the API `errors` array library-only until a non-empty live sample gives it a real element contract.

The root defect is not that the Monkey Indexer runner is too strict; it is strict against the wrong submit schema. `parseSubmit` currently requires `data.submitted` and `data.rejected` to be string arrays, while the operator-captured paid success body says both fields are integer counts. The safe fix is to preserve the boundary parser and change the boundary schema, not to loosen parsing or add fallback behavior. `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`

The runner's public result should continue to enumerate accepted URLs, but that list must be runner-derived from confirmed successful request batches rather than copied from `data.submitted`. The current runner already owns batching and cross-batch accumulation, so the smallest coherent change is to derive accepted URLs from `batch - invalid_urls`, pair them with `tracking_ids` by request order, and fail as `SERVER_ERROR` when the all-accepted path returns a tracking count that does not match the submitted count and batch length. `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

`RunnerContract.rejected` should change from `string[]` to `number`. The live `/submit` response exposes rejected items only as a count, and preserving a string-array contract would either invent URL identity the API did not provide or force an empty list that hides rejected counts. This is a public one-line stdout contract change, so the implementation plan must update the local skill contract, tests, and docs in the same patch. `.claude/skills/dev-index-urls/SKILL.md`

`partialSubmitFrom` should be removed rather than adapted. It currently tries to infer partial accepted URLs from an error body's `submitted` string array, but the only grounded live schema gives `submitted` as a count on success and there is no non-empty partial/error sample. Keeping that helper would preserve an ungrounded second response model beside the corrected submit model. The runner can compute the resume-safe remainder deterministically from its own batch index: accepted-so-far remains top-level, while `halt.remaining_urls` contains the current unconfirmed batch plus later batches. `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`; `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

The `errors` field should be modeled on `MonkeyIndexerSubmit` as an array of `JsonValue` and parsed with a narrow array-only helper, but it should not be surfaced on `RunnerContract` yet. Empty `errors: []` is grounded; element shape, semantics, and cross-batch aggregation behavior are not. Exposing it publicly now would create a second contract decision without evidence that the runner or downstream subroutines can use it. `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`

# Recommended Direction

Implement the plan as a schema correction plus a runner aggregation correction:

1. In `monkey-indexer-rest.ts`, retype `MonkeyIndexerSubmit.submitted` and `rejected` to `number`, add `errors: JsonValue[]`, add a specific `requireArray` helper, and update `parseSubmit` to match the captured live body exactly. Keep the strict envelope and field parsers.
2. Remove `PartialSubmit`, `partialSubmitFrom`, and `MonkeyIndexerHalt.partialSubmit`. Replace runner-facing partial context with a deterministic `RunnerHalt.remaining_urls` field computed by the runner at the halt point.
3. In `run-index-urls.ts`, change `RunnerContract.rejected` to `number`, derive accepted URLs from the request batch minus `invalid_urls`, pair `tracking_ids` by accepted URL order, accumulate across every batch, and set `credits_remaining` from the most recent successful submit.
4. Treat mismatched all-accepted counts as `SERVER_ERROR`: `submitted === batch.length`, `rejected === 0`, `invalid_urls.length === 0`, and `tracking_ids.length === batch.length` must agree before the batch is accepted into the contract.
5. On a mid-run halt, return accepted-so-far in top-level `submitted` and `tracking_ids`, and return the current unconfirmed batch plus all later batches as `halt.remaining_urls`.
6. Update `mi-rest-mock.ts`, `index-urls-runner.test.ts`, `docs/monkey-indexer-api-v1.md`, `SKILL.md`, and the reference-index entry so the repository has one submit contract instead of stale test/doc copies. `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`; `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`; `.claude/skills/dev-index-urls/docs/monkey-indexer-api-v1.md`; `.claude/docs/reference-index.md`

# Risks

- The stdout contract change from `rejected: string[]` to `rejected: number` is a real breaking change for any local parser that assumed rejected URL enumeration. The repo-local skill contract is the known consumer surface, and it should be updated in the same implementation patch. `.claude/skills/dev-index-urls/SKILL.md`
- `invalid_urls` gives enumerated bad URLs, but numeric `rejected` does not identify which requested URLs were rejected. The runner must not guess rejected URL identity from request order unless the API later supplies a grounded mapping. `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`
- A halt after a submit attempt cannot prove that the current batch was accepted unless the submit call parsed successfully. Putting the current batch in `halt.remaining_urls` is conservative and resume-safe; accepted-so-far should include only previously confirmed batches. `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`
- Adding public `errors` aggregation now would overfit an empty sample. Keep `errors` in the REST model and docs, but defer runner exposure until a non-empty sample exists. `.claude/skills/dev-index-urls/docs/monkey-indexer-api-v1.md`
- The tests currently encode the stale string-array success shape, including the default mock. Updating only parser code without rebinding tests would leave the suite proving the old bug. `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`; `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`

# Simpler Alternative

The only acceptable simplification is to reduce public surface area, not validation strength: retype `submitted` and `rejected`, derive accepted URLs, make `rejected` numeric, and omit runner-level `errors` aggregation. Do not keep `partialSubmitFrom`, do not infer rejected URL identity, and do not add permissive parsing for both old and new shapes. `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`; `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

# Checklist

- [ ] Update `MonkeyIndexerSubmit` to the captured live schema: numeric `submitted`, numeric `rejected`, string-array `invalid_urls`, string-array `tracking_ids`, array `errors`, numeric `credits_remaining`.
- [ ] Add a narrow array parser for `errors` without asserting element shape.
- [ ] Remove `PartialSubmit` and `partialSubmitFrom`; remove `partial_submit` from `RunnerHalt`.
- [ ] Add `remaining_urls: string[]` to `RunnerHalt` for submit-loop halts where a resume set is meaningful.
- [ ] Convert `RunnerContract.rejected` to a number and adjust the all-accepted gate to use `rejected === 0`.
- [ ] Derive accepted URLs from each request batch and the returned `invalid_urls`; pair `tracking_ids` to accepted URLs by order.
- [ ] Throw or return a real `SERVER_ERROR` when count/tracking invariants disagree on an all-accepted batch.
- [ ] Preserve the one-line stdout JSON contract and keep warnings on stderr only.
- [ ] Update the mock's default submit body to integer counts plus `errors: []`.
- [ ] Add or update tests for successful real-shape submit, >50 URL multi-batch success, rejected/invalid handling with numeric rejected count, count/tracking mismatch, and mid-run halt with top-level accepted-so-far plus `halt.remaining_urls`.
- [ ] Update `docs/monkey-indexer-api-v1.md`, the `SKILL.md` Runner Contract, and `.claude/docs/reference-index.md`.
- [ ] Verify with `bun run hooks:typecheck` and `bun test ./.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`.

## Rebuttal Addendum

Codex agrees with Claude's main planning direction: the fix should be a strict schema correction plus deterministic runner aggregation, not a permissive parser redesign. Claude's position correctly treats the live `submitted` and `rejected` fields as numeric counts, keeps `errors` array-only until a non-empty sample exists, and retires `PartialSubmit` rather than carrying an ungrounded error-body model forward. `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`; `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

The one material correction is Claude's suggested "Workstream A alone" fast path. Retyping only the REST model and parser is not landable against the current runner: `run-index-urls.ts` currently spreads `submitted.data.submitted` and `submitted.data.rejected` into arrays, so a parser that returns numbers would either fail typecheck or throw at runtime when the runner tries to spread a number. The first shippable slice must therefore include both the parser retype and the runner contract/aggregation changes that derive accepted URLs from the request batch and make `rejected` numeric. `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

The second correction is contract naming. Claude uses `halt.remaining` in several places, but the phase brief already locked resume placement as exact unsubmitted URLs inside the halt object and Codex recommends naming that field `remaining_urls` for the one-line stdout contract. That name is more explicit, matches the existing URL-list field style (`invalid_urls`), and avoids introducing a generic `remaining` field whose contents could be mistaken for credits, batches, or retry count. `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

With those two adjustments, Claude's position reinforces the original Codex recommendation rather than changing it: implement Workstream A and the required runner subset of Workstream B together, keep `errors` library-only, remove body-parsed partial-submit handling, and update the stale mock/tests/docs in the same implementation plan. `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`; `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`; `.claude/skills/dev-index-urls/docs/monkey-indexer-api-v1.md`; `.claude/docs/reference-index.md`

## Addendum Log

- 2026-06-29: Placeholder scaffold created during issue import.
- 2026-06-29: Codex wrote the initial independent planning position from the phase brief and grounded live code/docs, without reading the peer consultant file.
- 2026-06-29: Codex wrote the planning rebuttal addendum against Claude's independent position, without reading or answering Claude's rebuttal section.
