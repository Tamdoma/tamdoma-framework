# Review A: variant-count-and-briefs (check.review)

Base: `0b980618412a2ebfcf487598b5076bba53050d0c`.
Reviewed head: `713afb3876b4ad65c9cdcd27e11eeb39b49fa75e` (121 files, +5992/−52).
Seat A, blind initial review. No reruns: HEAD is unchanged since the
implement pass's final verification, whose evidence below still stands.

## Verification evidence

- Scope: 18 product files + 5 test files + fixtures + recordings. No
  `AREA.md`, selection, lens, or asset-bundle file in the diff; exclusions
  hold. No `issues/` files on the branch. `docs/reference-index.md` is
  area-level; no new area added.
- `bun run hooks:selftest` 2454 pass / 0 fail at HEAD, including the replay
  test running (not skipping) both replay cases. `hooks:parity` 23 pass,
  `contracts:verify` ok (only pre-existing backlink warnings),
  `test:variant-plan` green.
- Recordings: all three cases captured at single revision `8073aa581`;
  checker replay PASS × 3 (exit 0). Transcripts show real Sonnet 5.5
  sessions; sha/verdicts recomputed from committed bytes.
- Criteria 1–6 verified against evidence: explicit/default count_source,
  verbatim supplied bytes with sha provenance + Hard requirements appendix,
  real blueprint identity on every walk handoff, no-reference targeted edit
  with selection refresh, planner manifest exactly per D1, mini-batch
  routeless phase matches the worker's routeless skill (no `routes:` map).
- Lane fixes re-read and probed: canonical blueprint identity
  (fail-closed on traversal/unresolvable), spec-path lanes (capture groups
  and anchoring intact), batch blueprint normalization (no traversal
  through the single-slash output; fail-closed downstream), trace
  collector skip (zero-collected still throws), walk state advance
  (phase/index values match blueprint order 12–16).
- `handoff-schema.md` still correctly documents the contract (names);
  tolerance added, contract unchanged. `.claude/docs/validation.md`
  mismatch paragraph still true.

## Findings

### F1 — criterion 7 has no regression test (Fix)

The plan's proof map promises the removed fields are gone from the two doc
sites with "(checker asserts absence)". No mechanical check exists:
`contracts:verify` parses frontmatter manifests only, not the prose
`json`/`yaml` examples, and the proof checker never greps docs. Both files
are clean today (verified by diff review), so nothing is broken yet — but
the criterion's failure mode has zero detection.

- Realistic source: any future edit to `variant-planner.md` or
  `admin-design-mini-blueprint/SKILL.md` re-adding the removed fields.
  They were the documented form for a long time; reintroduction via
  muscle memory or copy-paste from unmigrated docs is routine.
- Consequence today: the next doc touch can silently regress criterion 7;
  an orchestrator following the regressed example writes refused handoffs.
- Criterion/gap: done-criterion 7 + plan proof-map row 7. A done-criterion
  with no test that would catch its failure.
- Remedy: add a small test asserting, for both files, that after stripping
  backtick spans there is no `\bsubroutines\b` and no `\bdeliverable_path\b`
  (word boundary excludes the legal `deliverable_paths` input key; stripping
  excludes the intentional prose mention). New test, no source needed; if it
  extends an existing test file, carry the `Test-Change:` trailer.

### N1 — targeted replay doesn't assert the Sonnet child model (Nit)

Walk cases assert `child_models`; the targeted branch returns before the
model check. Recorded evidence is correct (`["claude-sonnet-5-5"]`), so
nothing fails today. Deferred for that reason. Promotion: if targeted is
ever re-recorded with a drifted model and replay still passes, assert the
model there too. Foldable into the F1 repair.

### N2 — conflict reporting proven by doc instruction only (Nit)

No fixture pins `conflicts[]` shape and no recording exercises a
conflicting brief (the recorded tension was soft-direction, not a hard
requirement). Deferred: planner record-keeping compliance is reliable, the
failure needs model-behavior proof, and no machine consumer reads
`conflicts[]` today (operators read YAML tolerantly). Promotion: a walk
showing a dropped or malformed conflict report — then add `conflicts[]`
shape validation plus a fixture to `verify-variant-plan.ts`.

### N3 — `nonempty` accepted but ignored on non-path arrays (Nit)

The manifest validator allows `nonempty: true` on any array type but only
enforces it for path items. No manifest declares it today (ours is
path-typed). Deferred: zero consequence today. Promotion: a manifest
declaring `nonempty` with string items — then tighten
`validateManifestEntryBounds` to reject it.

Considered, not findings: walk-state file edits instead of `advance-phase.ts`
(scaffolding only; passing sequence checks prove consistency);
`includes()`-vs-prefix verbatim (brief-authorized, plan core met);
5-minute posttool grace (reasoned from session/hook timing, fail-visible).

## Verdict

`fix` — F1 only. All else ready.
