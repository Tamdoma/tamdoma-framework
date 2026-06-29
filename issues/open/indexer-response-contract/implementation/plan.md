# Implementation Brief — indexer-response-contract

Seed: `issues/open/indexer-response-contract.md`
Planning decision: `../planning/plan.md` (`## Decision`, approved `P-synth → I-draft`)

## Inherited Intent Snapshot

- **Requested change:** Align the Monkey Indexer submit-response model to the
  captured live schema and make multi-batch submission cumulative and resumable.
- **Execution outcome sought:** Successful submits parse as success, every batch of
  a >50-URL run submits, accepted URLs and tracking IDs are reported faithfully, and
  a mid-run halt is resumable without re-paying.
- **Why this implementation matters now:** The live parser converts every paid
  success into a false `SERVER_ERROR` and silently drops everything past batch 1
  while batch 1 is already charged — a credit-accounting integrity defect.
- **Constraints and exclusions:** Model the real schema exactly from the captured
  body; no permissive/fallback parsing; preserve the credential boundary, redaction,
  and one-line stdout JSON contract; the operational 42-URL remediation is out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the
  issue. Reuse, reshape, or remove existing code when safe instead of layering
  parallel paths.
- **Execution trigger:** Begins when the issue is `I-ready`.

## Implementation Scope

Two source files plus their tests, mock, and three docs:

- `scripts/libraries/monkey-indexer-rest.ts` — `MonkeyIndexerSubmit` type,
  `parseSubmit`, the `requireArray` helper, and removal of the body-parsed
  partial-submit model (`PartialSubmit`/`partialSubmitFrom`/`MonkeyIndexerHalt.partialSubmit`).
- `scripts/run-index-urls.ts` — `RunnerContract`, `RunnerHalt`, batch accumulation,
  the all-accepted gate, `credits_remaining` reconciliation, and the runner-computed
  `remaining_urls` resume field.
- `scripts/test/index-urls-runner.test.ts` and `scripts/test/_helpers/mi-rest-mock.ts`
  — rebind the mock and every success-shape assertion to the captured schema; add the
  new coverage cases.
- Docs: `docs/monkey-indexer-api-v1.md`, `SKILL.md` Runner Contract, and the
  `.claude/docs/reference-index.md` entry.

## Non-Goals

- The one-off local remediation to finish this site's remaining 42 URLs (operational).
- Weakening the parser into a permissive any-shape or fallback pass.
- Changing batching size, pacing strategy, the credential boundary, the envelope
  contract, or the health/`/me`/`/submissions` endpoints.
- "Fixing" the absent `X-RateLimit-Reset-*` headers (observed reality; parser already
  defaults).
- Guessing the element shape of the `errors` array (no non-empty sample exists).
- Fabricating per-URL accept attribution on a partially-rejected batch.

## Deliverables

- Corrected `MonkeyIndexerSubmit` response model + `parseSubmit`, including the
  `errors` array field via a new array-only boundary helper.
- Runner accepted-URL derivation from request batch, cumulative cross-batch
  aggregation, `credits_remaining` reconciliation, and resumable mid-run halt
  (accepted-so-far top-level + exact `remaining_urls` in the halt object).
- Updated mock + tests bound to the captured schema, including a >50-URL multi-batch
  success test, a tracking-ID/count-mismatch `SERVER_ERROR` test, and a mid-run-halt
  resume test.
- Corrected API doc, SKILL.md Runner Contract, and reference-index entry.
- `bun run hooks:typecheck` and the skill test suite green.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or
remove existing code when safe instead of layering parallel paths. This change
*removes* a model (`partialSubmit`) and reshapes existing aggregation; it adds no
parallel path.

## Risks

- **Partial-reject attribution is unknowable.** When `rejected > 0` with no per-URL
  enumeration, request order cannot identify which URLs were accepted
  (`monkey-indexer-rest.ts:74-80`). Mitigation: derive and zip accepted URLs only on
  the safe all-accepted shape (`rejected === 0` and `invalid_urls` empty), enforce
  exact length agreement there as `SERVER_ERROR`, and let the end-of-run
  `PARTIAL_REJECT` gate handle the ambiguous case — never fabricate a URL→ID map.
- **Test suite currently green against the wrong schema.** The mock reproduces the
  string-array shape (`_helpers/mi-rest-mock.ts:53-63`), so the suite proves the bug.
  Mitigation: rebind the mock *inside slice 1* so the schema-correctness slice is
  self-verifying — the parser retype and its fixtures move in the same slice, and the
  suite is green at the slice-1 boundary.
- **Indexed-loop refactor regresses existing halt tests.** Threading a batch index and
  moving submit accumulation touches the block the rate-limit, 429-retry, and 503
  tests exercise (`index-urls-runner.test.ts:100-142,188-216`). Mitigation: keep the
  `haltFrom`/`pace` helpers untouched; only add the index and the `remaining_urls`
  field; run the full suite after each slice.
- **`errors` may be absent on some real bodies.** The one captured sample includes
  `errors: []`; `requireArray` throws `SERVER_ERROR` if a real success omits it.
  Mitigation: model it required against the only grounded sample; do not add
  optionality speculatively (that would be guessing); record a follow-up if a
  no-`errors` body is ever observed.
- **Redaction must survive the parser edits.** The error path still constructs the
  halt from `redactedBody` (`monkey-indexer-rest.ts:231,245`); removing the
  `partialSubmit` argument must not touch redaction. Mitigation: the "redacts error
  bodies" test (`index-urls-runner.test.ts:32-40`) stays unmodified and must remain
  green.

## Ordered Execution Structure

Land in two slices, schema-correctness first. The two-slice **internal order** is the
de-risking mechanism: the success path is proven green before any resume logic is
added. Whether the slices ship as one commit or two is a rollout choice (see
`## Rollout Notes`); the order is fixed.

### Slice 1 — schema-correctness (atomic; typecheck + full suite green before slice 2)

The parser retype and the runner spread/gate rewrite are **one landable unit**: the
runner spreads `submitted.data.submitted`/`.rejected` into arrays
(`run-index-urls.ts:187-188`) and gates on `contract.rejected.length`
(`run-index-urls.ts:198`), so a parser-only number change neither typechecks (cannot
spread a `number`) nor runs (`number is not iterable`). The mock and success tests
move in this same slice, because the default `/submit` mock still returns URL arrays
(`_helpers/mi-rest-mock.ts:53-63`) — the instant the parser becomes `requireNumber`,
every success test throws `SERVER_ERROR` against the stale fixture, so a slice whose
fixtures lived later could not be green at its own boundary.

**Library (`monkey-indexer-rest.ts`):**

1. Retype `MonkeyIndexerSubmit.submitted` and `.rejected` from `string[]` to `number`;
   add `errors: JsonValue[]` (`monkey-indexer-rest.ts:74-80`). `JsonValue` is already
   exported (`monkey-indexer-rest.ts:16`).
2. Add a `requireArray` helper beside `requireStringArray`
   (`monkey-indexer-rest.ts:114-117`) that validates array-ness only and returns
   `JsonValue[]` — no element typing.
3. In `parseSubmit` (`monkey-indexer-rest.ts:198-207`), switch `submitted`/`rejected`
   to `requireNumber`, read `errors` with `requireArray`, keep `requireStringArray`
   for `invalid_urls`/`tracking_ids` and `requireNumber` for `credits_remaining`.
4. Remove the body-parsed partial-submit model entirely: `PartialSubmit`
   (`monkey-indexer-rest.ts:34-37`), `partialSubmitFrom`
   (`monkey-indexer-rest.ts:154-162`), the `MonkeyIndexerHalt.partialSubmit` field and
   constructor parameter (`monkey-indexer-rest.ts:44,46,53`), and the
   `partialSubmitFrom(parsed.data)` argument at the error-path construction
   (`monkey-indexer-rest.ts:245`). Do not touch the `redactedBody` construction
   (`monkey-indexer-rest.ts:231,245`).

**Runner (`run-index-urls.ts`):**

5. Change `RunnerContract.rejected` from `string[]` to `number`
   (`run-index-urls.ts:43`); seed it `0` in `emptyContract` (`run-index-urls.ts:77`).
6. Remove `RunnerHalt.partial_submit` (`run-index-urls.ts:27-30`) and the
   `partial_submit` spread in `haltFromError` (`run-index-urls.ts:103-106`);
   `haltFromError` becomes a plain passthrough for the error case.
7. Rewrite the batch body (`run-index-urls.ts:184-191`): derive `accepted = batch`
   minus `invalid_urls` (request order preserved), require
   `tracking_ids.length === accepted.length` before zipping, accumulate the derived
   accepted URLs into `contract.submitted` and the IDs into `contract.tracking_ids`,
   and accumulate the reject count (`contract.rejected += submitted.data.rejected`).
8. Add the integrity assertion on the all-accepted shape (`rejected === 0` and
   `invalid_urls` empty): `submitted.data.submitted === batch.length` and
   `tracking_ids.length === batch.length` must both hold, else a genuine
   `SERVER_ERROR` (no silent correction).
9. Reconcile `credits_remaining`: carry the last successful batch's
   `credits_remaining` onto the contract so the reported value reflects the real API
   delta (planning `## Acceptance Criteria`).
10. Update the end-of-run gate to
    `contract.rejected === 0 && contract.invalid_urls.length === 0`
    (`run-index-urls.ts:198`).

**Tests + mock + docs (same slice):**

11. `mi-rest-mock.ts` `submitData` (`_helpers/mi-rest-mock.ts:53-63`): numeric
    `submitted` (accepted count), `rejected: 0`, `invalid_urls: []`, `errors: []`, one
    ULID per accepted URL in `tracking_ids`, numeric `credits_remaining`.
12. Rebind shape assertions: "all accepted URLs produce an accepted contract"
    (`index-urls-runner.test.ts:56-63`) and "runner chunks 120 URLs"
    (`index-urls-runner.test.ts:218-226`) to the derived URL list.
13. Rework "rejected or invalid URLs halt with PARTIAL_REJECT"
    (`index-urls-runner.test.ts:65-78`) to numeric `rejected` plus enumerated
    `invalid_urls`.
14. Rework "mid-submit 402 carries partial submit context"
    (`index-urls-runner.test.ts:90-98`) to assert the halt **without** any
    `partial_submit` field (retired this slice; resume assertion arrives in slice 2).
15. Add a >50-URL multi-batch success test: every batch submits, `result.submitted`
    lists every URL, one ID per URL, `result.rejected === 0`.
16. Add a tracking-ID/count-mismatch test: an all-accepted batch whose
    `tracking_ids.length !== batch.length` (or `submitted count !== batch.length`)
    returns `SERVER_ERROR`, exercising the integrity branch.
17. Docs to the corrected `/submit` shape (integer counts + `errors` array, numeric
    `RunnerContract.rejected`): `docs/monkey-indexer-api-v1.md`, `SKILL.md` Runner
    Contract, `.claude/docs/reference-index.md`.
18. **Slice gate:** `bun run hooks:typecheck` and
    `bun test .claude/skills/dev-index-urls/scripts/test` both green before slice 2.

### Slice 2 — resume

19. Thread a batch index into the submit loop (`run-index-urls.ts:180`):
    `for (const [index, batch] of batches.entries())`.
20. Add `RunnerHalt.remaining_urls: string[]`, set only on the two in-loop halts —
    the pacing halt (`run-index-urls.ts:181-182`) and the submit-error catch
    (`run-index-urls.ts:192-194`) — as `batches.slice(index).flat()`. Preflight halts
    (health, `/me`, insufficient credits, missing env) leave it absent: there is no
    meaningful resume set before the loop, and accepted-so-far is already empty there.
21. Accepted-so-far stays in the top-level `submitted`/`tracking_ids` (F4), already
    satisfied because `halted()` spreads `contract` (`run-index-urls.ts:86-90`).
22. Add the mid-run-halt resume test: force a halt in batch 2 of 3; assert top-level
    `submitted` holds batch-1 accepted URLs, `halt.remaining_urls` equals batches 2+3,
    and `submitted` is never `[]` when batch 1 was accepted.
23. Update the `SKILL.md` Runner Contract halt section to document `remaining_urls`.
24. **Slice gate:** typecheck + full suite green; the redaction test
    (`index-urls-runner.test.ts:32-40`) untouched and passing.

## Review Addendum

No active repair items. Synthesis found no residual fork:

- **Architecture:** both consultants land the same two-internal-slice plan
  (schema-correctness first, resume second), retire `partialSubmit`, derive accepted
  URLs from `batch − invalid_urls` zipped with `tracking_ids`, make
  `RunnerContract.rejected` a count, compute `remaining_urls` as
  `batches.slice(index).flat()`, and treat tracking-ID/count mismatch as
  `SERVER_ERROR`.
- **Mock/test placement (one real disagreement, decided on evidence):** Codex's
  independent position put the fixture rebind in a separate third slice; Claude folded
  it into slice 1 so that slice is self-verifying, grounded in Codex's own
  "fixture inertia" risk contradicting its slice ordering. Resolved in favor of slice 1.
- **Partial-reject attribution:** Codex's rebuttal tightened the rule (derive accepted
  only when the response identifies the accepted set without guessing; any
  `rejected > 0` without URL identities halts `PARTIAL_REJECT`); Claude's position
  already stated the same. Merged verbatim into Slice 1 step 7-8 and `## Non-Goals`.
- **Adopted Codex refinements:** the dedicated tracking-ID/count-mismatch test
  (Slice 1 step 16) and explicit `credits_remaining` reconciliation (Slice 1 step 9).

### Review - Codex

- Last review date: 2026-06-29
- Checked by agent: Codex
- Checker LLM: GPT-5-based Codex session
- Addendum authored by: Codex
- Issue state: I-ready (mandatory implementation QA pass; no lifecycle transition applied)
- Merge readiness: not yet merge-ready (awaiting implement-issue phase handoff)
- Summary: No blocking contract findings. QA verified the final worktree against the
  integer submit schema, cumulative batching, resume remainder, redaction, stdout,
  credit reconciliation, and retired `partial_submit` contracts.

#### Fix Checklist

- [x] No required code fixes identified in this review.

## Regression Checklist

- [x] `bun run hooks:typecheck` clean in final QA review.
- [x] `bun test ./.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`
      green in final QA review; Bun 1.3.4 treats the plan's directory command as a
      filter, and `rg --files .claude/skills/dev-index-urls/scripts/test` shows this
      is the only suite file under that directory.
- [x] Redaction test (`index-urls-runner.test.ts:32-40`) unmodified and passing — no
      secret value logged or written.
- [x] One-line stdout JSON contract preserved (the "main prints exactly one parseable
      JSON object" assertion stays green).
- [x] Rate-limit / 429-retry / 503 halt tests
      (`index-urls-runner.test.ts:100-142,188-216`) still pass after the indexed-loop
      refactor.
- [x] `credits_remaining` in the result reconciles with the API delta.
- [x] No `partial_submit` field appears anywhere in output or types.

## Rollout Notes

- The slice **order** is mandatory; the commit **boundary** is optional. Slice 1 is
  independently shippable (it stops the false `SERVER_ERROR` and multi-batch
  truncation) but is not `I-ready`-complete on its own — the operator's resume
  requirement needs slice 2. Landing both as one commit is acceptable as long as the
  success path is verified green before the resume logic is added.
- This retypes `RunnerContract.rejected` and adds `halt.remaining_urls`, changing the
  one-line JSON shape. The only documented consumers are the skill's own subroutines
  (`SKILL.md` Runner Contract), updated in the same change; no external dependent.

## Done Means

The runner accepts real successful submissions, submits every batch, reports the true
accepted URLs and tracking IDs, reconciles credits, and on a genuine mid-run halt
hands back a resumable `remaining_urls` remainder with accepted-so-far in the
top-level fields — with code, tests, mock, and all three docs bound to the captured
live schema, and typecheck plus the test suite green.

## Grounding Anchors

- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`
- `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/docs/monkey-indexer-api-v1.md`
- `.claude/docs/reference-index.md`

The per-file line citations in `## Ordered Execution Structure` are carried from the
two consultants' grounded reads of these surfaces (`implementation/claude.md`,
`implementation/codex.md`); this synthesis pass did not re-open the live files.

## Doc/Code Tensions

Carried forward from the planning grounding pass; binding for implementation:

- The stale string-array `submitted`/`rejected` model is repo-wide — code
  (`monkey-indexer-rest.ts`), in-repo API doc (`docs/monkey-indexer-api-v1.md:77-87`),
  and the test mock (`mi-rest-mock.ts:53-63`) all model URL string arrays. The
  operator's captured live body is the only artifact reflecting reality. All four
  surfaces rebind to the captured schema (Slice 1).
- The captured body's `errors` array is modeled nowhere in the repo. Added as an
  untyped array; element typing deferred until a non-empty sample exists.
- The live API returns no `X-RateLimit-Reset-*` headers; the parser's `reset_*_seconds`
  reads (`monkey-indexer-rest.ts:148-150`) fall back to defaults. Confirmed not a
  defect; out of scope.

## Addendum Log

- 2026-06-29: Placeholder scaffold created during issue import.
- 2026-06-29: Implementation synthesis. Both consultant files draft-complete
  (independent positions + rebuttal addendums); no residual fork. Rewrote this brief
  into the execution contract: two-slice order (schema-correctness then resume), with
  the mock/test rebind folded into the self-verifying slice 1 (the one real
  disagreement, decided on Codex's own fixture-inertia evidence), Codex's
  partial-reject attribution tightening merged in, and the tracking-ID/count-mismatch
  test plus `credits_remaining` reconciliation made explicit. Awaiting operator
  approval to advance `I-synth → I-ready`.
- 2026-06-29: Codex QA review (GPT-5-based Codex session). No blocking findings in
  the implementation worktree. Verified with `bun run hooks:typecheck`,
  `bun test ./.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`,
  targeted `credits_remaining` runtime probe, and retired `partial_submit` search;
  recorded the Bun 1.3.4 directory-test filter caveat in the regression checklist.
