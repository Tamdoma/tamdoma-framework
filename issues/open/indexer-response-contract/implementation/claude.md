# Position

The planning decision is locked, so this is purely an execution-ordering and
seam-precision question, not a design question. The change touches exactly two
source files plus their tests, mock, and three docs, and the live code makes the
seams concrete:

- The library and the runner are coupled through the parsed submit fields: the
  runner spreads `submitted.data.submitted`/`.rejected` into arrays
  (`run-index-urls.ts:187-188`) and gates on `contract.rejected.length`
  (`run-index-urls.ts:198`). Retyping the parser to numbers without the matching
  runner rewrite breaks `bun run hooks:typecheck` and throws at runtime — so the
  parser retype and the runner spread/gate rewrite are one atomic landable unit
  (the **schema-correctness slice**).
- The resume field is genuinely separable: nothing on the success path reads
  `halt.remaining_urls`, and computing it needs only a batch index the loop does
  not yet carry (`run-index-urls.ts:180`). It lands second (the **resume slice**).

The single hard execution decision the planning brief leaves open is **per-URL
accept attribution on a partially-rejected batch**: the live API returns `rejected`
as a bare count with no per-URL enumeration (`monkey-indexer-rest.ts:74-80`), so a
batch with `rejected > 0` cannot have its accepted URLs identified by request order
without fabricating attribution. The clean execution stance is to derive accepted
URLs by zipping `tracking_ids` against `batch − invalid_urls` only when the lengths
agree, enforce that agreement as a `SERVER_ERROR` on the all-accepted path, and let
the end-of-run gate keep halting `PARTIAL_REJECT` for the ambiguous case — never
guess which URL was rejected.

# Recommended Direction

Land in two slices, schema-correctness first, in the order below.

## Slice 1 — schema-correctness (atomic; typecheck + suite green before slice 2)

**Library (`monkey-indexer-rest.ts`):**

- Retype `MonkeyIndexerSubmit.submitted` and `.rejected` from `string[]` to `number`,
  and add `errors: JsonValue[]` (`monkey-indexer-rest.ts:74-80`). `JsonValue` is
  already exported (`monkey-indexer-rest.ts:16`), so no new type is needed for the
  element.
- Add a `requireArray` helper beside the existing `requireStringArray`
  (`monkey-indexer-rest.ts:114-117`) that validates array-ness only and returns
  `JsonValue[]` — no element typing, matching the no-guessed-shapes constraint.
- In `parseSubmit` (`monkey-indexer-rest.ts:198-207`), switch `submitted`/`rejected`
  to `requireNumber`, read `errors` with `requireArray`, keep `requireStringArray`
  for `invalid_urls`/`tracking_ids` and `requireNumber` for `credits_remaining`.
- Remove the body-parsed partial-submit model entirely: the `PartialSubmit` type
  (`monkey-indexer-rest.ts:34-37`), the `partialSubmitFrom` helper
  (`monkey-indexer-rest.ts:154-162`), the `MonkeyIndexerHalt.partialSubmit` field and
  constructor parameter (`monkey-indexer-rest.ts:44,46,53`), and the
  `partialSubmitFrom(parsed.data)` argument at the error-path construction
  (`monkey-indexer-rest.ts:245`).

**Runner (`run-index-urls.ts`):**

- Change `RunnerContract.rejected` from `string[]` to `number`
  (`run-index-urls.ts:43`) and seed it as `0` in `emptyContract`
  (`run-index-urls.ts:77`).
- Remove `RunnerHalt.partial_submit` (`run-index-urls.ts:27-30`) and the
  `partial_submit` spread in `haltFromError` (`run-index-urls.ts:103-106`);
  `haltFromError` becomes a plain `haltFrom` passthrough for the error case.
- Rewrite the batch body (`run-index-urls.ts:184-191`): derive `accepted = batch`
  minus `invalid_urls` (preserving request order), require
  `tracking_ids.length === accepted.length` before zipping them, accumulate the
  derived accepted URLs into `contract.submitted` and the IDs into
  `contract.tracking_ids`, and accumulate the reject count
  (`contract.rejected += submitted.data.rejected`).
- Add the integrity assertion on the all-accepted shape of a batch (`rejected === 0`
  and `invalid_urls` empty): `submitted.data.submitted === batch.length` and
  `tracking_ids.length === batch.length` must both hold, else throw/return a genuine
  `SERVER_ERROR` (no silent correction).
- Update the end-of-run gate to `contract.rejected === 0 &&
  contract.invalid_urls.length === 0` (`run-index-urls.ts:198`).

**Tests + mock:**

- `mi-rest-mock.ts` `submitData` (`_helpers/mi-rest-mock.ts:53-63`): return numeric
  `submitted` (accepted count) and `rejected: 0`, `invalid_urls: []`, `errors: []`,
  `tracking_ids` one ULID per accepted URL, numeric `credits_remaining`.
- Rebind shape assertions: "all accepted URLs produce an accepted contract"
  (`index-urls-runner.test.ts:56-63`) and "runner chunks 120 URLs"
  (`index-urls-runner.test.ts:218-226`) still expect the derived URL list in
  `result.submitted`, which the derivation preserves.
- Rework "rejected or invalid URLs halt with PARTIAL_REJECT"
  (`index-urls-runner.test.ts:65-78`) to a numeric `rejected` count plus enumerated
  `invalid_urls`.
- Rework "mid-submit 402 carries partial submit context"
  (`index-urls-runner.test.ts:90-98`) to assert the `INSUFFICIENT_CREDITS` halt
  **without** any `partial_submit` field (that context is retired this slice; the
  resume assertion arrives in slice 2).
- Add a >50-URL multi-batch success test: every batch submits, `result.submitted`
  lists every URL, `result.tracking_ids` has one ID per URL, `result.rejected === 0`.
- Docs (`docs/monkey-indexer-api-v1.md`, `SKILL.md` Runner Contract,
  `.claude/docs/reference-index.md`): correct the `/submit` shape to integer counts +
  `errors` array and numeric `RunnerContract.rejected`.

## Slice 2 — resume

- Thread a batch index into the submit loop (`run-index-urls.ts:180`) — `for (const
  [index, batch] of batches.entries())` — so the remainder is computable.
- Add `RunnerHalt.remaining_urls: string[]` and set it only on the two in-loop
  halts: the pacing halt (`run-index-urls.ts:181-182`) and the submit-error catch
  (`run-index-urls.ts:192-194`), as `batches.slice(index).flat()`. Preflight halts
  (health, `/me`, insufficient credits, missing env) leave it absent — there is no
  meaningful resume set before the loop, and accepted-so-far is already empty there.
- Keep accepted-so-far in the top-level `submitted`/`tracking_ids` (F4), already
  satisfied because `halted()` spreads `contract` (`run-index-urls.ts:86-90`).
- Add the mid-run-halt resume test: force a halt in batch 2 of 3, assert top-level
  `submitted` holds batch-1 accepted URLs, `halt.remaining_urls` equals batches 2+3,
  and `submitted` is never `[]` when batch 1 was accepted.
- Update the `SKILL.md` Runner Contract halt section to document `remaining_urls`.

# Risks

- **Partial-reject attribution is unknowable.** When `rejected > 0` with no per-URL
  enumeration, request order cannot identify which URLs were accepted
  (`monkey-indexer-rest.ts:74-80`). Mitigation: zip `tracking_ids` to
  `batch − invalid_urls` only when lengths agree; on the all-accepted path enforce
  exact length agreement as `SERVER_ERROR`; for the ambiguous case rely on the
  existing end-of-run `PARTIAL_REJECT` gate rather than fabricating a URL→ID map.
- **Indexed-loop refactor regresses existing halt tests.** Threading an index and
  moving the submit accumulation touches the same block the rate-limit, 429-retry,
  and 503 tests exercise (`index-urls-runner.test.ts:100-142,188-216`). Mitigation:
  keep the `haltFrom`/`pace` helpers untouched; only add the index and the
  `remaining_urls` field; run the full suite after each slice.
- **`errors` may be absent on some real bodies.** The one captured sample includes
  `errors: []`; `requireArray` will throw `SERVER_ERROR` if a real success omits it.
  Mitigation: model it required against the only grounded sample; do not add
  optionality speculatively (that would be guessing) — record as a follow-up if a
  no-`errors` body is ever observed.
- **Test suite currently green against the wrong schema.** The mock reproduces the
  string-array shape (`_helpers/mi-rest-mock.ts:53-63`), so the suite proves the bug.
  Mitigation: rebind the mock first in slice 1, watch the success assertions fail,
  then re-green them against the derived accepted list.
- **Redaction must survive the parser edits.** The error path still constructs the
  halt from `redactedBody` (`monkey-indexer-rest.ts:231,245`); removing the
  `partialSubmit` argument must not touch the redaction. Mitigation: the
  "redacts error bodies" test (`index-urls-runner.test.ts:32-40`) stays unmodified
  and must remain green.

# Simpler Alternative

Land both slices as one atomic change. The resume slice is small (an index plus one
field), nothing ships between slices, and a single PR means one typecheck/test-green
checkpoint instead of two. The cost is a larger single diff and losing the
verified-success-path-before-resume-logic checkpoint. Recommendation: keep the
two-slice **internal order** (verify the success path green before adding resume
logic) even if it lands as one commit — the order is what de-risks it, not the
commit boundary.

# Checklist

## Slice 1 — schema-correctness

- [ ] `monkey-indexer-rest.ts`: `MonkeyIndexerSubmit.submitted`/`.rejected` → `number`;
      add `errors: JsonValue[]`.
- [ ] Add `requireArray` (array-only, returns `JsonValue[]`); `parseSubmit` uses
      `requireNumber` for `submitted`/`rejected`, `requireArray` for `errors`.
- [ ] Remove `PartialSubmit`, `partialSubmitFrom`, `MonkeyIndexerHalt.partialSubmit`
      field + ctor param, and the `partialSubmitFrom(parsed.data)` arg at `:245`.
- [ ] `run-index-urls.ts`: `RunnerContract.rejected` → `number`; `emptyContract`
      seeds `0`; remove `RunnerHalt.partial_submit` and the `haltFromError` spread.
- [ ] Batch body: derive `accepted = batch − invalid_urls`, zip `tracking_ids` by
      order, accumulate accepted URLs + IDs + reject count.
- [ ] Integrity assertion on all-accepted batch (`rejected === 0`, `invalid_urls`
      empty): `submitted count === tracking_ids.length === batch.length`, else
      `SERVER_ERROR`.
- [ ] End-of-run gate → `contract.rejected === 0 && contract.invalid_urls.length === 0`.
- [ ] Mock `submitData`: numeric `submitted`/`rejected`, `errors: []`, ULID per URL.
- [ ] Rebind success/120-URL tests; rework PARTIAL_REJECT and the ex-402-partial test
      (no `partial_submit`); add >50-URL multi-batch success.
- [ ] Docs: `monkey-indexer-api-v1.md`, `SKILL.md` Runner Contract, reference-index.
- [ ] `bun run hooks:typecheck` + `bun test .claude/skills/dev-index-urls/scripts/test` green.

## Slice 2 — resume

- [ ] Indexed submit loop (`batches.entries()`).
- [ ] Add `RunnerHalt.remaining_urls: string[]`; set on pacing + submit-error halts as
      `batches.slice(index).flat()`; preflight halts leave it absent.
- [ ] Accepted-so-far stays top-level (already via `halted()` spread).
- [ ] Mid-run-halt resume test: halt in batch 2/3 → top-level accepted from batch 1,
      `halt.remaining_urls` = batches 2+3, never `submitted: []` when accepted.
- [ ] `SKILL.md` halt section documents `remaining_urls`.
- [ ] Typecheck + full suite green; redaction test untouched and passing.

## Rebuttal Addendum

Codex's independent position and mine land the same execution architecture: couple
the parser retype and the runner spread/gate rewrite into one schema-correctness
unit (a parser-only change can neither typecheck nor run because the runner spreads
`submitted.data.submitted`/`.rejected` and gates on `contract.rejected.length`,
`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`), retire
`PartialSubmit`/`partialSubmitFrom`/`partial_submit`, derive accepted URLs from
`batch` minus `invalid_urls` zipped with `tracking_ids` by request order, make
`RunnerContract.rejected` a count, compute `halt.remaining_urls` as
`batches.slice(index).flat()`, and treat a tracking-ID/count mismatch as a genuine
`SERVER_ERROR` rather than a best-effort success
(`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`). There is no design or
schema fork between the two positions.

One real disagreement, decided on evidence: **where the mock and tests land.**
Codex's `# Recommended Direction` enumerates a separate third "coverage and docs
slice" that rebinds `mi-rest-mock.ts` and the runner tests after the
schema-correctness and resume slices. That decomposition is not independently
verifiable: the default `/submit` mock still returns URL arrays for
`submitted`/`rejected` (`.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`),
so the instant the parser is retyped to `requireNumber`, every test that exercises a
success goes red — `parseSubmit` throws `SERVER_ERROR` against the stale fixture
shape. A schema-correctness slice whose verification fixtures live two slices later
cannot be green at its own boundary. Codex's own `# Risks` already names this ("Test
fixture inertia... a code-only change can look broken until the fixture contract is
updated in the same patch"), which contradicts its numbered slice ordering. My plan
resolves the tension the coherent way: the mock rebind and the success/PARTIAL_REJECT
test reworks are *inside* slice 1, so `bun run hooks:typecheck` and
`bun test .claude/skills/dev-index-urls/scripts/test` are both green at the slice-1
boundary before any resume logic is added. Docs are trivially same-slice (no runtime
coupling). The numbered "two-slice plan" header over three numbered items is itself a
symptom of this seam being misdrawn.

Two refinements from Codex I adopt:

1. **A dedicated tracking-ID/count-mismatch test.** My checklist carries the
   integrity *assertion* (`submitted count === tracking_ids.length === batch.length`
   on the all-accepted path → `SERVER_ERROR`) but does not enumerate a test that
   drives the mismatch branch. Codex lists one explicitly, and it is a real coverage
   gap — an unexercised `SERVER_ERROR` path is an untested invariant. I fold a
   "tracking-ID/count mismatch → `SERVER_ERROR`" case into slice 1's test set
   (`.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`).
2. **`credits_remaining` reconciliation as an explicit slice-1 item.** The planning
   decision requires credit spend to reconcile with API `credits_remaining` deltas
   (`issues/open/indexer-response-contract/planning/plan.md` `## Acceptance
   Criteria`), and Codex surfaces it on its runner checklist where my position left
   it implicit. It belongs in the slice-1 runner aggregation rewrite, carrying the
   last successful batch's `credits_remaining`
   (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`).

I do not adopt Codex's framing that the resume slice is gated behind a separate docs
slice; the `SKILL.md` halt-section update for `remaining_urls` is part of the resume
slice, not a deferred third pass. Net: no residual fork — same architecture, with the
mock/test rebind pulled into slice 1 so the schema-correctness slice is self-verifying,
plus the mismatch test and credits reconciliation made explicit. Synthesis can
finalize without a user decision.

## Addendum Log

- 2026-06-29: Placeholder scaffold created during issue import.
- 2026-06-29: Claude wrote its independent implementation position from the approved
  planning synthesis (`../planning/plan.md`) and the live execution surfaces
  (`monkey-indexer-rest.ts`, `run-index-urls.ts`, the runner test, and the REST
  mock), without reading the peer file. Defined the two-slice execution order
  (schema-correctness then resume), the concrete per-file seams, and the per-URL
  accept-attribution stance for partially-rejected batches.
- 2026-06-29: Claude wrote its implementation rebuttal addendum against Codex's
  independent position only. No architecture fork; decided the one disagreement
  (mock/test placement) in favor of folding the fixture rebind into the
  schema-correctness slice so it is self-verifying — grounded in Codex's own
  fixture-inertia risk contradicting its separate coverage slice. Adopted two Codex
  refinements (a dedicated tracking-ID/count-mismatch `SERVER_ERROR` test and an
  explicit `credits_remaining` reconciliation item).
