# Planning Brief — indexer-response-contract

Seed: `issues/open/indexer-response-contract.md`

## User Intent Snapshot

- **Requested change:** Fix the Monkey Indexer submit-response contract so the
  runner parses a real successful submission as success, reports the URLs
  actually accepted (with tracking IDs and credit cost), submits every batch of a
  multi-batch run, and on a genuine mid-run halt reports both what was accepted
  and the exact remaining URLs.
- **Outcome sought:** A sitemap of more than 50 URLs submits all of them; a
  success is never misreported as `SERVER_ERROR`; a paid, accepted submission is
  never reported as `submitted: []`; a mid-run halt is resumable without
  re-paying for already-accepted URLs.
- **Why this matters now:** The current parser types `submitted`/`rejected` as
  `string[]` and enforces an array shape, but the live API returns them as integer
  counts. Every successful submission on every site is therefore converted into a
  false `SERVER_ERROR`, and any site with more than 50 URLs silently drops
  everything past batch 1 while still being charged for batch 1 — a real
  credit-accounting integrity defect.
- **Constraints and exclusions:** Model the real schema exactly from the captured
  body — no permissive any-shape pass, no guessed shapes, validate once at the
  boundary. Preserve the credential boundary and the one-line stdout JSON
  contract. The one-off operational remediation of this site's remaining 42 URLs
  is out of scope.
- **Decision trigger:** Planning is approvable once both consultants hold
  substantive positions and rebuttals and the schema/derivation/resume/doc-scope
  decisions below are locked.

## How The System Actually Works

`dev-index-urls` is a credential-boundary Bun runner. Two files own the contract:

- `scripts/libraries/monkey-indexer-rest.ts` — the REST client. It validates the
  envelope (`success`/`message`/`data`), then runs a per-endpoint strict parser
  (`parseSubmit`) that coerces each `data.*` field through `requireString`,
  `requireNumber`, or `requireStringArray`. A shape mismatch throws
  `MonkeyIndexerHalt("SERVER_ERROR", …)`.
- `scripts/run-index-urls.ts` — the runner. It runs health + `/me` preflights,
  batches at 50 (`batchSize`), paces against rate-limit headers, submits each
  batch, accumulates results into a `RunnerContract`, and applies an end-of-run
  all-accepted gate (`rejected`/`invalid_urls` empty → accepted, else
  `PARTIAL_REJECT`). It prints exactly one JSON line.

The defect is in `parseSubmit`: `requireStringArray(record.submitted, …)` and
`requireStringArray(record.rejected, …)` reject the real integer-count fields, so
the strict parser is strict against the *wrong* schema.

## Scope

- `MonkeyIndexerSubmit` type and `parseSubmit` in `monkey-indexer-rest.ts` — retype
  `submitted`/`rejected` to integer counts; add the `errors` field; keep
  `invalid_urls`/`tracking_ids` as string arrays and `credits_remaining` as a
  number.
- `PartialSubmit` / `partialSubmitFrom` library-level partial-submit extraction —
  reconcile with the new schema and the runner-computed resume model.
- `run-index-urls.ts` `RunnerContract`, batch accumulation, the all-accepted gate,
  and the mid-run halt path — derive accepted URLs from the request batch, make
  cross-batch aggregation cumulative, and surface the exact unsubmitted remainder
  on a halt.
- `scripts/test/index-urls-runner.test.ts` and `scripts/test/_helpers/mi-rest-mock.ts`
  — rebind the mock and every success-shape assertion to the real schema.
- Docs: `docs/monkey-indexer-api-v1.md`, `SKILL.md` Runner Contract, and the
  `.claude/docs/reference-index.md` entry — correct the documented shape.

## Non-Goals

- The one-off local remediation to finish this site's remaining 42 URLs
  (operational, not the systemic contract).
- Weakening the parser into a permissive any-shape or fallback pass.
- Changing batching size, pacing strategy, the credential boundary, the envelope
  contract, or the health/`/me`/`/submissions` endpoints.
- "Fixing" the absent `X-RateLimit-Reset-*` headers: the live API omits them, the
  parser already falls back to defaults, and pacing still works — this is observed
  reality, not a defect.
- Guessing the element shape of the `errors` array (no non-empty sample exists).

## Deliverables

- Corrected `MonkeyIndexerSubmit` response model + `parseSubmit`, including the
  `errors` array field.
- Runner accepted-URL derivation from request batch, cumulative cross-batch
  aggregation, and resumable mid-run halt (accepted-so-far top-level + exact
  remaining URLs in the halt object).
- Updated mock + tests bound to the real schema, including a >50-URL multi-batch
  success test and a mid-run-halt resume test.
- Corrected API doc, SKILL.md Runner Contract, and reference-index entry.
- `bun run hooks:typecheck` and the skill test suite green.

## Inputs Reviewed

- Seed report: `issues/open/indexer-response-contract.md`.
- **Authoritative captured live body** (operator-supplied, 2026-06-29, real paid
  42-URL run against `/submit`) — the binding source of truth for the new schema
  (see `## Locked Live Schema`).
- Live code: `monkey-indexer-rest.ts`, `run-index-urls.ts`,
  `test/index-urls-runner.test.ts`, `test/_helpers/mi-rest-mock.ts`.
- Docs: `SKILL.md`, `docs/monkey-indexer-api-v1.md`, `.claude/docs/reference-index.md`.

## Locked Live Schema

From the captured 200 body (`{"success":true,"message":"42 URL(s) submitted
successfully","data":{…}}`):

| `data` field      | Live type                          | Current model        | Action |
|-------------------|------------------------------------|----------------------|--------|
| `submitted`       | integer count (`42`)               | `string[]`           | retype → `number` (`requireNumber`) |
| `rejected`        | integer count (`0`)                | `string[]`           | retype → `number` (`requireNumber`) |
| `invalid_urls`    | `string[]` (`[]`)                  | `string[]`           | keep |
| `errors`          | array (`[]`, element shape unknown)| not modeled          | add as array; do not type elements |
| `tracking_ids`    | `string[]` ULIDs, one per accepted URL, request order | `string[]` | keep |
| `credits_remaining` | number (`8408`)                  | `number`             | keep |

- Envelope unchanged: `success: boolean`, `message: string`, `data: object`.
- Rate-limit headers present: `x-ratelimit-remaining-{minute,hour,day}` and the
  `-limit-` variants. **No `X-RateLimit-Reset-*` headers** — parser falls back to
  defaults (`monkey-indexer-rest.ts:148-150`); not a defect, no change.

## Findings

1. **Strict-against-wrong-schema.** `parseSubmit` (`monkey-indexer-rest.ts:198-207`)
   calls `requireStringArray` on `submitted`/`rejected`; the live values are
   integers, so success → `SERVER_ERROR`. This is the root cause and reproduces on
   *every* submission, single-batch included.
2. **Silent truncation + charge.** `batchSize = 50` (`run-index-urls.ts:52`). On a
   >50-URL run, batch 1 is accepted and charged server-side, then the parser throws
   before `contract.submitted` accumulates, the catch returns `halted(contract, …)`
   with `contract.submitted === []`, and batches 2..N never send.
3. **`errors` field is unmodeled everywhere** — type, parser, mock, and doc all
   omit it. The current parser ignores unknown keys, so its presence does not break
   parsing today, but the operator requires it modeled (as an array, element shape
   deferred until a non-empty sample exists).
4. **Accepted URLs must be derived, not read.** With `submitted` now a count, the
   accepted URL list comes from the request batch minus `invalid_urls` (and any
   rejects), paired with `tracking_ids` by request order. On the all-accepted path
   (`rejected == 0`, `invalid_urls == []`) accepted = full batch and
   `tracking_ids.length` should equal the batch length — a mismatch is a genuine
   contract violation and a real `SERVER_ERROR`.
5. **Resume model.** The runner already accumulates per-batch results into
   `contract`, and `halted()` spreads `contract`, so accepted-so-far survives a halt
   once the source is fixed. The missing piece is the *exact remaining URLs*: there
   is no field for the unsubmitted remainder today.
6. **`RunnerContract.rejected` is `string[]`** but the API only returns a reject
   *count* with no per-URL enumeration. The contract field must become a count to
   report honestly.

## Decision Framing

Resolved during the planning grill (operator-locked):

- **F1 — Schema source.** Operator supplied the verbatim captured 200 body; model
  types from it exactly. **Settled.**
- **F2 — `tracking_ids` correlation.** One ID per accepted URL, in request order →
  zip URL↔ID by index on the all-accepted path. **Settled.**
- **F3 — Doc scope.** Fix all three: `docs/monkey-indexer-api-v1.md`, SKILL.md
  Runner Contract, and the reference-index entry. **Settled.**
- **F4 — Resume placement.** Accepted-so-far stays in top-level
  `submitted`/`tracking_ids`; the exact unsubmitted remainder goes inside the halt
  object. **Settled.**

Resolved at synthesis (both consultants concur; both rebuttals conceded):

- **F5 — `RunnerContract.rejected` shape.** Change `string[]` → `number` (count).
  The live `/submit` body returns only a reject count with no per-URL enumeration
  (`run-index-urls.ts:43`), so an array would be fiction. **Settled.**
- **F6 — Library `partialSubmit` vs runner-computed remainder.** Retire body-parsed
  `PartialSubmit`/`partialSubmitFrom` and `RunnerHalt.partial_submit`
  (`run-index-urls.ts:27-30`, surfaced at `:105`); replace with a runner-computed
  `halt.remaining_urls` (deterministic from the known batch list). The field name is
  `remaining_urls`, not a bare `remaining`, to match the `invalid_urls`/`tracking_ids`
  URL-list field style and avoid ambiguity with credits, batches, or retry count.
  **Settled.**
- **F7 — Surface `errors` in the runner contract?** Keep it library-only. No
  non-empty sample exists, so there is nothing actionable to expose, and an untyped
  passthrough on the one-line contract would invite a future shape change. Element
  shape stays untyped in the library model. **Settled.**

## Judge Synthesis

Both consultants reached the same plan from independent reads: a strict,
schema-faithful retype plus a deterministic runner-computed resume — not a parser
redesign. The parser is already boundary-strict; it is strict against the *wrong*
schema, so the fix corrects the schema and the runner code that consumes it, and
never loosens validation.

The single rebuttal round produced no residual fork — both rebuttals conceded:

- **Landable slice boundary.** Claude's independent position floated retyping the
  parser alone ("Workstream A alone") as a first landable step. Codex refuted it and
  Claude conceded: the runner spreads the parsed fields into arrays
  (`run-index-urls.ts:187-188`) and gates on `contract.rejected.length`
  (`run-index-urls.ts:198`), so a number-returning parser without the matching runner
  change fails `bun run hooks:typecheck` (cannot spread a `number`) and throws
  `number is not iterable` at runtime. The smallest landable unit is therefore the
  **schema-correctness slice** — parser retype plus the runner spread/gate rewrite
  that consumes it, together. The **resume slice** (`halt.remaining_urls` plus the
  mid-run-resume test) is genuinely separable and may land second, because nothing on
  the success path depends on it.
- **Halt field name.** `remaining_urls` over a bare `remaining`, for one-line
  contract clarity.

Judged through the planning lenses: Intent and Systems both favor the merged path —
it fixes the root schema mismatch and the credit-integrity blast radius without a
parallel parser. DRY is satisfied by collapsing the two response models (body-parsed
`partialSubmit` and the corrected submit model) into one. Security is unaffected: the
credential boundary, redaction, and one-line stdout contract are preserved. QA and
Scale are covered by the two added coverage cases (>50-URL multi-batch success,
mid-run-halt resume). No lens favors keeping `partialSubmit` or surfacing `errors`
now.

## Decision

Approve the planning phase with this locked direction:

1. **Library schema correction** (`monkey-indexer-rest.ts`): retype
   `MonkeyIndexerSubmit.submitted`/`.rejected` to `number` (`requireNumber`); add
   `errors` as an untyped array through a new array-only boundary helper
   (`requireArray`); keep `invalid_urls`/`tracking_ids` as string arrays and
   `credits_remaining` numeric. Remove `PartialSubmit`/`partialSubmitFrom`.
2. **Runner aggregation + resume** (`run-index-urls.ts`): derive accepted URLs from
   `batch` minus `invalid_urls`, zipped with `tracking_ids` by request order;
   accumulate cumulatively across batches; change `RunnerContract.rejected` to a
   numeric count and the all-accepted gate to
   `rejectedCount === 0 && invalid_urls.length === 0`; assert
   `tracking_ids.length === submitted count === batch.length` on the accepted path
   (mismatch → genuine `SERVER_ERROR`); remove `RunnerHalt.partial_submit`
   (`run-index-urls.ts:27-30`) and its `haltFromError` passthrough
   (`run-index-urls.ts:105`); add `RunnerHalt.remaining_urls` carrying the current
   failing batch plus all later batches, with accepted-so-far kept in the top-level
   fields.
3. **Tests/mock + docs**: rebind to the captured schema; add the >50-URL multi-batch
   success and mid-run-halt resume tests; fix all three docs.

Land order: schema-correctness slice first, resume slice second. `errors` stays
library-only.

Status: Awaiting operator approval to advance planning → implementation planning
(`P-synth → I-draft`).

## Detailed Checklist

### Workstream A — Response model + parser (`monkey-indexer-rest.ts`)

- [ ] Retype `MonkeyIndexerSubmit.submitted` and `.rejected` from `string[]` to
      `number`.
- [ ] Add `errors` to `MonkeyIndexerSubmit` as an array of `JsonValue` (no element
      typing). Add a boundary helper (e.g. `requireArray`) that validates
      array-ness without asserting element shape, reusing existing helper style.
- [ ] In `parseSubmit`, switch `submitted`/`rejected` to `requireNumber`, add the
      `errors` array read, keep `requireStringArray` for `invalid_urls`/`tracking_ids`
      and `requireNumber` for `credits_remaining`.
- [ ] Remove `PartialSubmit` / `partialSubmitFrom` (F6 settled: retire the
      body-parsed partial-submit model entirely; the runner computes the remainder).

### Workstream B — Runner aggregation + resume (`run-index-urls.ts`)

- [ ] Derive accepted URLs per batch from `batch` minus `invalid_urls` (paired with
      `tracking_ids` by request order); accumulate into `contract.submitted` /
      `contract.tracking_ids`.
- [ ] Add an integrity assertion: on the all-accepted path,
      `tracking_ids.length === submitted count === batch.length`; mismatch → genuine
      `SERVER_ERROR` (no silent fix).
- [ ] Change `RunnerContract.rejected` to a numeric count (F5); accumulate the
      reject count; update the all-accepted gate to `rejectedCount === 0 &&
      invalid_urls.length === 0`.
- [ ] Remove `RunnerHalt.partial_submit` (`run-index-urls.ts:27-30`) and its
      `haltFromError` passthrough (`run-index-urls.ts:105`); add
      `RunnerHalt.remaining_urls` (F6 settled name) carrying the current failing
      batch + all later batches; keep accepted-so-far in the top-level fields (F4).
- [ ] Keep `errors` library-only (F7 settled); do not surface it on `RunnerContract`.
- [ ] Reconcile `credits_remaining` reporting with the last successful batch's
      value so credit spend reconciles with API deltas.

### Workstream C — Tests + mock

- [ ] Update `mi-rest-mock.ts` `submitData` to the real shape: `submitted` =
      accepted count, `rejected` = 0, `invalid_urls` = [], `errors` = [],
      `tracking_ids` = one ULID per accepted URL, `credits_remaining` numeric.
- [ ] Rebind success-shape assertions (e.g. "all accepted URLs produce an accepted
      contract", "main prints exactly one parseable JSON object", the 120-URL
      chunk test) to the derived accepted list and numeric `rejected`.
- [ ] Add a >50-URL multi-batch success test: all batches submit, result lists
      every tracking ID and the true submitted count.
- [ ] Rework "rejected or invalid URLs halt with PARTIAL_REJECT" to the new shape
      (numeric `rejected` / enumerated `invalid_urls`).
- [ ] Add a mid-run-halt resume test: a halt in batch N reports accepted-so-far in
      top-level fields and the exact remaining URLs in the halt object, never
      `submitted: []` when URLs were accepted.

### Workstream D — Docs

- [ ] `docs/monkey-indexer-api-v1.md`: correct the `/submit` example and field
      descriptions to integer counts + `errors` array.
- [ ] `SKILL.md` Runner Contract: update field descriptions for `submitted`
      (derived accepted URLs), numeric `rejected`, and the halt remainder.
- [ ] `.claude/docs/reference-index.md`: adjust the `dev-index-urls` entry so the
      "strict REST envelope parser" description reflects the corrected schema.

### Verification

- [ ] `bun run hooks:typecheck` clean.
- [ ] Skill test suite green: `bun test .claude/skills/dev-index-urls/scripts/test`.
- [ ] No secret value logged or written (preserve redaction behavior).

## Acceptance Criteria

- A successful submit (HTTP 200, `success:true`, integer `submitted`,
  `tracking_ids` array) parses without error and is reported as accepted.
- A sitemap with more than 50 URLs submits all of them across batches; the result
  lists every tracking ID and the true submitted count.
- A mid-run halt reports the accepted-so-far URLs and credits plus the exact
  remaining URLs, and never reports `submitted: []` when URLs were accepted.
- Credits spent in the result reconcile with the API's `credits_remaining` deltas.
- The `errors` field is modeled as an array without a guessed element shape; doc,
  mock, and parser agree on the real schema.

## Done Means

The runner accepts real successful submissions, submits every batch, reports the
true accepted URLs and tracking IDs, and on a genuine halt hands back a resumable
remainder — with code, tests, mock, and all three docs bound to the captured live
schema and the type-check and test suite green.

## Grounding Anchors

- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`
- `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/docs/monkey-indexer-api-v1.md`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- The seed claimed only the *code* modeled `submitted`/`rejected` as `string[]`.
  The grounding pass found the in-repo API doc
  (`docs/monkey-indexer-api-v1.md:77-87`) and the test mock (`mi-rest-mock.ts:53-63`)
  *also* model URL string arrays — so the stale model is repo-wide (code + doc +
  tests + mock), and the operator's captured live body is the only artifact that
  reflects reality. Resolved: all four surfaces rebind to the captured schema.
- The captured body contains an `errors` array that is modeled nowhere in the repo
  (type, parser, mock, doc). Resolved: add it as an untyped array; defer element
  typing until a non-empty sample exists.
- The live API returns no `X-RateLimit-Reset-*` headers; the parser's
  `reset_*_seconds` reads (`monkey-indexer-rest.ts:148-150`) silently fall back to
  defaults. Confirmed not a defect — pacing still works; out of scope.

## Addendum Log

- 2026-06-29: Imported from seed `issues/open/indexer-response-contract.md` via
  consult-issue. Planning grill run (4 batched questions): schema source
  (captured body), tracking_ids correlation (one-per-URL request order), doc scope
  (fix all three docs), resume placement (top-level accepted + halt remainder).
  Operator then supplied the verbatim captured 200 body, which surfaced the
  unmodeled `errors` field and the absent reset headers.
- 2026-06-29: Planning synthesis. Both consultants converged with no residual fork;
  both rebuttals conceded. Settled F5 (`rejected` → numeric count), F6 (retire
  body-parsed `partialSubmit`/`partial_submit`; add runner-computed
  `halt.remaining_urls`), and F7 (`errors` library-only). Locked the landable slice
  order (schema-correctness slice first, resume slice second). Awaiting operator
  approval to advance `P-synth → I-draft`.
