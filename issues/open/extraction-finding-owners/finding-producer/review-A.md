# Review A: finding-producer

- Base: `afcdff6a9e` (AKROGON_BASE); reviewed head: `bcf68da33`
- Commits: `675e8fed6d` (tests), `bcf68da33` (product)

## Findings

None.

## Notes

- `report` default arg, `producerOf` map, `checkSecondaryUnit` `PRODUCER`
  pin and the shown-misfit override port Buffalo `61909e327` verbatim in
  mechanism; the only deviation is `props-misfit` leaving `COMPONENT_RULES`,
  which the brief's per-artifact rule mandates (plan D5 records it for
  review). Verified: `producerOf('props-misfit')` → `dev-extract-batch`,
  override → `design-create-compositions` only for shown-not-in-Props.
- `binding-invalid` from the value-binding pass stays unreachable for
  synthesized bindings (`outside` is copied through only via
  `binding.outside` read in `synthesize`; refs derive from
  `normalized.sources`); the malformed-`outside` fixture case proves the
  composition stamp on the reachable path.
- `props-unavailable` and `binding-invalid` coexist correctly on one
  section (`promo-c` reports both) — the `continue` sits after the
  binding-missing report, not after props-unavailable.
- No `REPAIR_OWNERS` row; `check-candidate-bindings.js` untouched
  (already stamps `design-create-compositions`); no `sectionComponent`
  wiring (sibling leaf `variant-component-lookup` owns it — the fixture's
  `props-unavailable` arises through the loader's matched-missing-file
  state, which the criterion names).
- Consumers: `finalize/coverage.md` reads `EVIDENCE ... <producer>` and
  makes no fixed-producer claim — no documented behavior changed beyond
  the checker's own header comment, which the diff updates. No AREA.md in
  the diff.
- Tests: `producer-routing` exercises the real CLI; producers asserted in
  `expectIncludes`/`expectEvidence`; `fail-n1-ambiguous` and
  `fail-missing-unit` expectations strengthened with `Test-Change`
  trailers citing the brief criterion. Red evidence on unmodified head and
  under the discarded all-`design-create-compositions` temp edit is
  recorded in `implementation/report.md` with run-check logs; green on
  head `bcf68da33`.

## Verification evidence

- `check-producer-routing-red2` (unmodified head): 2 cases failed —
  `producer-routing` all lines `dev-extract-batch`,
  `fail-n1-ambiguous` both lines `dev-extract-batch` (criterion's
  "failing on main" proof).
- `check-producer-routing-temp-edit-red2` (discarded temp edit): every
  extract needle red — each assertion binds the stamp.
- `check-producer-routing-green` on `bcf68da33`: all fixtures pass.
- `akrogon verify` on `bcf68da33`: green receipt in report.md.

## Counts

No paid or live launches this leaf (run-check local only).

## Verdict

`ready`
