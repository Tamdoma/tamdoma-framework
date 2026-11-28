# Review A — canonical-list-binding (initial review)

- Base: `bc8ea67550` — Reviewed head: `f2dd82946725586c4bd026abb9d507ca58a39f0b`
- Diff size: 9 files, +586/-17 (3 new/changed test files, 6 product files)
- Verdict: **nits**

## Verification evidence read

- `implementation/report.md` and kept logs: criteria 1–3 green (`check final-criteria-123: 0`, 17 pass/0 fail/960 expects), criterion 4 whole-file green (`check final-criterion-4: 0`, 18 pass), regressions green (extract-family 54/54, composition-spine 105/105, check-extracted-entries pass), `framework:verify:cheap` exit 0, `akrogon verify` receipt green on the reviewed head.
- Red-first evidence present from planning (`check-plan-red-*.log`) with the recorded vacuity note for the check-mode case; the report links each criterion to its proof with commit.
- The `Test-Change` correction (planner-era import specifier in `projection-builder.test.ts`) is committed separately at `216e21646` with the trailer and no expectation change; judging it against its source is B's listing duty, but reading it here: the corrected specifier matches the sibling-test convention `../../skills/...` and the old one cannot resolve, so the cited source is real.

## Diff walk against plan, design and criteria

1. **D1 parser** (`binding-resolution/index.js`): projection branch sits after both ref branches and before literal — `{ ref, projection }` parses as ref for compat, derivation refuses it on the raw read. `resolvePropValue` returns the empty triple before iterating refs; non-string `projection` falls to literal. Consumers (`candidate-binding.js`, `section-contract.js`, `check-extracted-entries.js`) branch on `kind === 'ref'` first and are untouched — verified by reading and by the green regression suites.
2. **D2 builder** (`projections.ts`): membership, office+area own-town exclusion, plan order, verbatim `{title, href}` all match the plan; route normalization applies to matching only, never to the emitted href. `null` for unmatched routes and non-geo roles. `normalizeRoute` is verbatim the deleted extractor copy.
3. **D4 derivation** (`derive.ts`): raw-value classification before `propBinding`; refusal order dual-key → unknown → (write-only) plan-missing → unmatched; refused props never build; write-mode built items land in `values` in binding.props declaration order; projection props carry `refs: []` and pass every claiming phase inertly. The leaf-parity fold cannot confuse an empty list for a fold skip because fold reads sections, not items. `shownErrors` skip sits before the blank-kind branch and is check-mode only; write-mode keeps the standing `SECTION_FIELD_EMPTY` rule, matching the plan's recorded limitation.
4. **D3 flag chain**: optional everywhere, no defaults, validated once at the extractor boundary (`INVALID_INPUT` on missing file, unparseable YAML, or no `routes` array), forwarded uniformly to every spawn; secondary/status kinds ignore it by construction of their derive paths. `check-review-edit.ts` is untouched and spawns with no plan — valid, because check mode builds nothing and the two write-mode-only refusals stay silent there, while unknown/dual-key still refuse (per criterion 3).
5. **Docs**: no `AREA.md` in the diff. The three scripts' usage headers gained the `--page-plan` line as D7 requires. The only `normalizeRoute` doc hit (`meta-slice.md`) names that library's own `normalizeRouteKey`, not this function — no documented behavior changed beyond the intended header lines.
6. **Criteria**: each of the four numbered criteria has a discriminating test at the real boundary (extractor CLI as subprocess, real build-entry chain); criterion 5 (independently editable authority) holds by construction — items copy plan strings verbatim, no composition or kit file is in the diff.

## Fixes

None found.

## Nits

- **N1 — dead defensive arm in derive.ts** (`derive.ts` ~line 536): the `parsed.kind === 'projection'` branch in the final classification ternary is unreachable — every projection shape is intercepted by the raw-value read above, and the parser's projection condition is identical to `projectionNameOf`. If reached, it would mis-record the prop as refused without any misfit. Deferred: unreachable today, consequence zero; promoted to a Fix only if the interception order or the parser's projection condition ever changes without touching this arm (the lesson-worthy general shape, conditions drifting between two readers of the same shape, is already covered by the worker-protocol do-not-edit-shared-file rules; not a new lesson).
- **N2 — malformed `--page-plan` entries crash opaquely instead of `INVALID_INPUT`**: input passing the extractor's boundary validation (`routes` is an array) but with entries missing `route`/`name` throws `TypeError: undefined is not an object (evaluating 'route.toLowerCase')` inside `buildOfficeTownList` (probed on the reviewed head). Realistic source today: only a manual mis-invocation — no production caller passes `--page-plan` yet (the subroutine/blueprint wiring is composition-contract-by-prop's scope), and the plan pins entry-shape validation out of scope under the upstream `ia-plan.ts` invariant. Would promote to a Fix when any real pipeline invocation can hand the extractor a plan whose entries lack `route` — or if the upstream invariant weakens.
- **N3 — parser comment inaccuracy**: the new comment says "the writer fills the prop" where the derivation fills it; cosmetic, no consequence.

## Operator actions

None.

## Notes for B

- The vacuous-at-base check-mode pass test is recorded honestly in the plan's limitations; its discriminating power arrived with the implementation, as the plan states.
- `implementation/report.md` lists wall time only implicitly for the minute-scale runs (the build-entry whole-file run at ~14s in A's lane run vs the plan's minutes estimate); not a material gap since the commands and results are pasted with logs kept.
