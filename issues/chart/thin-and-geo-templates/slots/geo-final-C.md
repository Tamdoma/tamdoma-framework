# Final-shape check, geo-reads-leave-ia-plan, slot C

Main checked: bc8ea67550.

## Resolved

- Correction 5 bullets 1 to 5: resolved. B G1 to G5 and C F1 to F3: resolved. The binding-decisions copy in the design is byte-identical to the fork's `## Taken`, restamping the three recorded plans on main today is a 0-line diff (so the restamp changes only geo `reads`), the re-cut scope derivations in `page-identity.test.ts` (`scope.yaml` dumped from `scopeOf`, inputs as scope plus locks, `scope-first.yaml` as scope minus the cockroach rows) are all computed from the live `cut-scope.ts` code the leaf owns, and no replay or byte-equal check outside the owned geo `reads` assertions reads a geo `reads` value.

## Not resolved

- N1 (new, draft only): two readiness proof limits still describe the replaced route. Proof 1's limits say "the geo refusal and the re-recorded chain are this leafs own criteria" and proof 2's limits say "a fresh Buffalo plan is checked again by criterion 4". Under the stamp route no chain is re-recorded and criterion 4 checks the restamped recorded plans, not a fresh plan. Smallest fix: reword both limits to the restamp and replay criteria (for example "the stamp drop, the refusal and the restamped replay are this leaf's own criteria" and "holds for the recorded plans the stamp and re-cut consume").
