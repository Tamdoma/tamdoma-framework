# Position

The defect is a single misaligned response model with a downstream
credit-integrity blast radius, and the captured live body removes all schema
ambiguity. The right planning posture is a **minimal, schema-faithful retype plus
a deterministic resume**, not a parser redesign. The parser is already strict and
boundary-validated — it is strict against the wrong schema. Fix the schema it is
strict about; do not loosen it.

Two coupled corrections, in dependency order:

1. **Model correction (library).** `submitted`/`rejected` become integer counts
   (`requireNumber`); `errors` is added as an untyped array; `invalid_urls`,
   `tracking_ids`, `credits_remaining` are already correct. This single change ends
   the false `SERVER_ERROR` on every submission.
2. **Aggregation + resume correction (runner).** Accepted URLs are derived from the
   request batch (paired with `tracking_ids` by request order), aggregation is
   cumulative across batches, and a genuine mid-run halt surfaces accepted-so-far
   (top-level) plus the exact unsubmitted remainder (in the halt object).

The credit-integrity property is the real prize: a paid, accepted batch must never
report as `submitted: []`, and a halt must be resumable without re-paying.

# Recommended Direction

- Retype `MonkeyIndexerSubmit.submitted`/`.rejected` to `number`; add a
  `requireArray` boundary helper in the existing helper idiom and read `errors`
  with it (no element typing — there is no non-empty sample, and guessing the
  element shape would violate the no-guessed-shapes constraint)
  (`monkey-indexer-rest.ts:74-80,114-117,198-207`).
- Derive accepted URLs in the runner from `batch` minus `invalid_urls`, zipped with
  `tracking_ids` by request order, and add an integrity assertion that on the
  all-accepted path `tracking_ids.length === submitted === batch.length`; a
  mismatch is a genuine `SERVER_ERROR`, surfaced not swallowed
  (`run-index-urls.ts:180-196`).
- Change `RunnerContract.rejected` from `string[]` to a numeric count (F5): the API
  does not enumerate rejects, so an array would be a fiction. Update the
  all-accepted gate to `rejectedCount === 0 && invalid_urls.length === 0`
  (`run-index-urls.ts:198-200`).
- Adopt a **runner-computed `halt.remaining`** (F6): the runner already knows every
  batch, so the unsubmitted remainder on a halt is deterministic. Retire the
  body-parsed `PartialSubmit`/`partialSubmitFrom`, which parses a partial submit out
  of an *error* body we have no real sample of and which now mis-types `submitted`.
  This both honors F4 and avoids modeling an unobserved shape.
- Keep `errors` library-only for now (F7): without a non-empty sample there is
  nothing actionable to surface on the runner contract, and adding an untyped
  passthrough to the one-line contract invites a future shape change. Revisit when a
  real `errors` element is observed.
- Rebind the mock and every success-shape assertion to the captured schema, and add
  the two missing coverage cases: a >50-URL multi-batch success and a mid-run-halt
  resume.
- Correct all three docs (F3) so no surface continues to assert the stale string-array model.

# Risks

- **Public contract change.** Retyping `RunnerContract.rejected` to a number and
  adding `halt.remaining` changes the one-line JSON shape. Mitigation: the only
  documented consumers are the skill's own subroutines (`SKILL.md` Runner Contract);
  update the doc in the same change and there is no external dependent.
- **Reject/accept ambiguity on the halt path.** When `rejected > 0` but rejects are
  not enumerated, exact URL→outcome pairing is impossible. Mitigation: the
  all-accepted gate means the *accepted* path always has `rejected == 0`, so
  pairing is exact there; on a partial-reject halt we report counts honestly and do
  not fabricate per-URL attribution.
- **`errors` element shape unknown.** Modeling it as a typed array later could be a
  breaking change. Mitigation: validate array-ness only now; defer element typing
  behind a captured non-empty sample (recorded as a non-goal).
- **Test drift hiding the bug.** The mock currently *reproduces* the wrong schema,
  so the suite is green against a fiction. Mitigation: rebind the mock first, then
  watch the existing success tests fail and re-green them against derived accepted
  URLs — proving the tests now bind to reality.

# Simpler Alternative

The smallest change that clears the false `SERVER_ERROR` is Workstream A alone
(retype the two fields + add `errors`). That restores correct single-batch and
clean multi-batch submission immediately. But it leaves the credit-integrity gap:
a genuine mid-run halt would still discard the remainder and offer no resume point.
Since the seed's core intent is the integrity property, A-alone is a real
fast-path but not a complete fix — I recommend A+B together, with A landable first
if the operator wants an incremental rollout.

# Checklist

- [ ] Retype `submitted`/`rejected` → `number`; add `requireArray` + `errors` read.
- [ ] Reconcile/retire `PartialSubmit` / `partialSubmitFrom` (F6).
- [ ] Derive accepted URLs from batch − `invalid_urls`, paired with `tracking_ids`.
- [ ] Integrity assertion: `tracking_ids.length === submitted === batch.length` on
      the accepted path; mismatch → `SERVER_ERROR`.
- [ ] `RunnerContract.rejected` → numeric count; update the all-accepted gate.
- [ ] `halt.remaining` = exact unsubmitted URLs; accepted-so-far stays top-level.
- [ ] Mock + tests rebound; add >50-URL success and mid-run resume tests.
- [ ] Fix API doc, SKILL.md Runner Contract, reference-index entry.
- [ ] `bun run hooks:typecheck` + skill test suite green; redaction preserved.

## Rebuttal Addendum

Codex's independent position and mine converge on the core: a strict schema
correction (numeric `submitted`/`rejected` via `requireNumber`, `errors` as an
untyped array behind a narrow array-only helper), runner-derived accepted URLs
(`batch` minus `invalid_urls`, zipped with `tracking_ids` by request order),
numeric `RunnerContract.rejected`, retiring body-parsed
`partialSubmit`/`partialSubmitFrom`, keeping `errors` library-only, and rebinding
mock/tests/docs in one patch. Against the captured live body and the host runner
there is no schema or architecture fork between the two positions — they are the
same plan. `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`;
`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

Codex raised two corrections against my independent position; per the operator's
explicit deeper-debate request I answer both, and I concede both:

1. **The "Workstream A alone" fast path is wrong — conceded.** I verified the live
   runner: `run-index-urls.ts:187-188` spreads `...submitted.data.submitted` and
   `...submitted.data.rejected` into arrays, and the all-accepted gate at
   `run-index-urls.ts:198` reads `contract.rejected.length === 0`. Retyping
   `parseSubmit` to return numbers without touching the runner fails
   `bun run hooks:typecheck` (cannot spread a `number`) and throws `number is not
   iterable` at runtime. A parser-only slice is not landable.
   `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

   The refinement I keep: the correct landable seam is not "parser alone" but
   "parser retype + the runner spread/gate rewrite that consumes it" as one
   schema-correctness slice (numeric fields, derived accepted URLs, numeric-count
   gate). The resume work — the halt `remaining_urls` field plus the
   mid-run-resume test — is genuinely separable and can land second, because
   nothing on the success path depends on it. So the incremental boundary still
   exists; it is just drawn one step later, at schema-correctness vs. resume rather
   than library vs. runner. `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

2. **`halt.remaining` → `remaining_urls` — conceded.** Codex's name is better: it
   matches the existing `invalid_urls`/`tracking_ids` URL-list field style and
   removes the ambiguity of a bare `remaining` (which could read as credits,
   batches, or a retry count). I adopt `remaining_urls` as the halt-object field
   name. `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

Net: no residual fork. The merged plan is the strict retype plus the runner
aggregation/resume correction, landed as a schema-correctness slice first and a
resume slice second, with `remaining_urls` as the halt field name. Synthesis can
finalize on this without a user decision.
`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`

## Addendum Log

- 2026-06-29: Initial independent planning position written from the sharpened
  `plan.md`, the live code surfaces, and the operator's captured 200 body.
- 2026-06-29: Claude wrote its planning rebuttal addendum against Codex's
  independent position and, per the operator's explicit "rebuttal of rebuttal"
  request, engaged Codex's two rebuttal corrections — conceding both
  (A-alone not landable, verified at `run-index-urls.ts:187-188,198`; and the
  `remaining_urls` field name) and keeping the schema-correctness-vs-resume slice
  boundary.
