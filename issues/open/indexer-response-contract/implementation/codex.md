# Position

Codex should implement this as a narrow contract repair in the Monkey Indexer
skill, not as a broader runner redesign. The planning decision is already
specific enough to execute, but the implementation brief is still mostly a
placeholder, so the implementation synthesis must turn the planning checklist
into an execution-grade `implementation/plan.md` before the issue becomes
`I-ready`.

The first executable slice must update the REST submit parser and the runner
consumer together. The current REST type still models `submitted` and `rejected`
as `string[]`, and `parseSubmit` still reads both through `requireStringArray`;
the runner then spreads both fields and checks `contract.rejected.length`, so a
parser-only change to numeric counts is neither typecheckable nor runnable.
`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`;
`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`.

The second slice should add the resumable halt shape after the corrected success
path works. The runner already knows the full ordered `batches` list and the
current batch when an error occurs, so `halt.remaining_urls` should be computed
in the runner from the current batch plus later batches, while accepted-so-far
stays in the top-level `submitted` and `tracking_ids` fields.
`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`.

# Recommended Direction

Use a two-slice implementation plan with one final verification pass:

1. **Schema-correctness slice.** In `monkey-indexer-rest.ts`, retype
   `MonkeyIndexerSubmit.submitted` and `MonkeyIndexerSubmit.rejected` to
   `number`, add `errors: JsonValue[]`, add a strict array-only helper for
   `errors`, and remove `PartialSubmit`, `partialSubmitFrom`, and the optional
   `partialSubmit` payload on `MonkeyIndexerHalt`. Then update
   `run-index-urls.ts` in the same slice so it no longer spreads numeric counts:
   `RunnerContract.rejected` becomes a number, accepted URLs are derived from the
   request batch for accepted responses, and the accepted gate checks numeric
   rejected count plus `invalid_urls.length`.
   `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`;
   `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`.
2. **Resume slice.** Add `remaining_urls: string[]` to `RunnerHalt`, route
   submit-loop halts through a helper that receives the current batch index, and
   compute the remainder from `batches.slice(index).flat()`. Do not carry forward
   the old body-parsed `partial_submit`; the response body no longer has enough
   per-URL information to make that contract honest.
   `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`.
3. **Coverage and docs slice.** Rebind the mock, runner tests, API doc, skill
   Runner Contract, and reference index to the corrected schema. The mock still
   returns URL arrays for `submitted`/`rejected`, and the API doc still shows
   arrays, so tests will otherwise keep proving the stale contract.
   `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`;
   `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`;
   `.claude/skills/dev-index-urls/docs/monkey-indexer-api-v1.md`;
   `.claude/skills/dev-index-urls/SKILL.md`;
   `.claude/docs/reference-index.md`.

# Risks

- **Invented partial-success detail.** A nonzero `rejected` count has no per-URL
  reject list in the captured schema. The implementation must not fabricate which
  URLs were accepted if the API reports rejected count without identities. Keep
  the exact accepted-URL derivation on the all-accepted path, and treat partial
  reject handling as a halt unless the response shape gives enough data.
- **Tracking ID mismatch.** The accepted path depends on one tracking ID per
  accepted URL in request order. A count/ID mismatch should become a real
  `SERVER_ERROR`, not a best-effort success.
  `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`.
- **Test fixture inertia.** Existing tests and the mock encode the old array
  shape, so a code-only change can look broken until the fixture contract is
  updated in the same patch. `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`;
  `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`.
- **Implementation brief drift.** `implementation/plan.md` still says the ordered
  execution structure is pending, while `state.yaml` is already `I-draft`. The
  synthesis pass needs to rewrite that brief into the current execution contract
  before implementation begins. `issues/config.yaml`.

# Simpler Alternative

The smallest safe alternative is to ship only the schema-correctness slice first:
REST parser retype, runner aggregation/gate rewrite, mock update, and the
single-batch plus >50-URL tests. That would stop false `SERVER_ERROR` reports and
multi-batch truncation. It is not sufficient for `I-ready`, because the user
explicitly requires exact resumable mid-run halts and the planning decision has
locked `halt.remaining_urls`.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer reads as
      a placeholder and names the execution order, target files, regression
      checks, and verification commands.
- [ ] In `monkey-indexer-rest.ts`, change submit counts to numbers, model
      `errors` as array-only `JsonValue[]`, and remove `PartialSubmit` plumbing.
- [ ] In `run-index-urls.ts`, change `RunnerContract.rejected` to a count, remove
      `partial_submit`, add `remaining_urls`, and compute accepted URLs from the
      request batch only when the response gives enough information to do so
      truthfully.
- [ ] Update `mi-rest-mock.ts` so default `/submit` responses use the live shape:
      numeric `submitted`, numeric `rejected`, `errors: []`, `invalid_urls: []`,
      tracking IDs, and numeric `credits_remaining`.
- [ ] Update existing tests for accepted output, partial reject behavior, chunked
      120-URL submission, one-line stdout JSON, and mid-submit halt payloads.
- [ ] Add explicit tests for real captured-style success, >50-URL cumulative
      success, tracking ID/count mismatch as `SERVER_ERROR`, and mid-run halt
      `remaining_urls`.
- [ ] Update `docs/monkey-indexer-api-v1.md`, `SKILL.md` Runner Contract, and
      `.claude/docs/reference-index.md`.
- [ ] Verify with `bun run hooks:typecheck` and
      `bun test .claude/skills/dev-index-urls/scripts/test`.

## Rebuttal Addendum

Claude's implementation position is directionally right: the parser retype and
runner consumer rewrite are one atomic schema-correctness slice, while
`halt.remaining_urls` can land as a second resume slice. That matches the live
coupling: `parseSubmit` still returns URL arrays for `submitted`/`rejected`,
while the runner spreads those fields and later checks `contract.rejected.length`,
so a parser-only count change would fail both the type boundary and runtime
behavior. `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`;
`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`.

The one place I would tighten Claude's plan before synthesis is the accepted-URL
derivation rule for partial rejects. Claude correctly calls out that a nonzero
`rejected` count has no per-URL identities, but the proposed batch-body wording
still risks deriving `accepted = batch - invalid_urls` before the partial-reject
gate has made the ambiguity explicit. The implementation plan should say the
runner may derive and zip accepted URLs only when the response shape identifies
the accepted set without guessing: the all-accepted path
(`rejected === 0`, `invalid_urls.length === 0`, submitted count and tracking ID
count both equal `batch.length`) is safe; invalid-only responses can be handled
only to the extent the enumerated `invalid_urls` and counts prove the accepted
candidate list exactly; any `rejected > 0` without URL identities must halt as
`PARTIAL_REJECT` without fabricating accepted URLs for that batch.
`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`;
`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`.

I also agree with Claude that removing `partial_submit` in slice 1 is safe, but
the final implementation brief should keep the user-visible resume promise tied
to submit-loop halts only. Preflight failures do not have an ordered remainder
with accepted-so-far, while submit-loop failures do because the runner already
has `batches` and, after Claude's indexed-loop refinement, the current batch
index. `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`.

For synthesis, I would merge Claude's extra precision into the Codex direction:
two internal slices, schema-correctness first, resume second; no new API
abstraction; `errors` stays library-only; `partial_submit` is retired; and the
execution plan must explicitly ban partial-reject URL attribution unless the
response gives enough per-URL evidence to make it true.

## Addendum Log

- 2026-06-29: Placeholder scaffold created during issue import.
- 2026-06-29: Codex wrote the independent implementation position from the
  implementation scaffold, the approved planning synthesis, and the live Monkey
  Indexer runner/parser/test/doc surfaces without reading Claude's implementation
  consultant file.
- 2026-06-29: Codex wrote the implementation rebuttal addendum against Claude's
  independent implementation position, confirming the two-slice order and
  tightening partial-reject attribution.
