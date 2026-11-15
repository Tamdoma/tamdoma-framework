# Leaf review: B

## LR1 — Give required regression work explicit ownership and an observable result

Evidence: `skill-type-fixes/design.md` Standing design requires an existing or new red-first owning test for a runtime-affecting repair, but Leaf architecture grants the failing scripts, related type definitions, config and dependency files without granting their tests or fixture data. Its brief's four criteria cover compilation, membership, dependency declarations and prohibited syntax, with no observable behavior criterion. Thus the required runtime proof is not attached to a stated behavior result, and the implementer must infer ownership. `skills-typecheck-switch/design.md` also grants straggler repairs while its Exclusions assigns “the fixes” to skill-type-fixes without qualifying that exception.

Change: explicitly include the affected scripts' owning regression tests and necessary existing fixture data in skill-type-fixes' owned surfaces. Add a result criterion that accepted inputs retain documented outputs and existing refusal behavior, with any intended runtime defect repair naming its before/after behavior before implementation. Keep test filenames and assertions in the design/proof, not the criterion. For the switch, qualify the fixes exclusion as the repairs already delivered by skill-type-fixes and explicitly grant files necessary for its authorized type-only stragglers. Retain its stop on behavior-changing stragglers and the settled small/large review judgment.

## LR2 — The readiness proof names an install operation it did not exercise

Evidence: `skill-type-fixes/design.md` names `bun add -d @types/babel__traverse`. Its readiness proof labels that operation but records only `bun info ... version` and `npm view ... version`. Backlog Proof P1 confirms those metadata reads. They establish registry metadata availability, not execution of the named add operation. The chart-issues Take rule requires an observation of each named external operation. This is separate from whether the newly installed types fit the importer, correctly left to the implementation's criterion 3.

Change: run the named `bun add -d @types/babel__traverse` in a disposable project outside the repository using the declared Bun version and registry identity. Record its actual command, dependency/lockfile result and checked cleanup in readiness and the fork proof. Keep declaration integration and zero diagnostics as the fixes leaf's own proof. Do not claim metadata reads exercised bun add.

## LR3 — The fixes brief double-counts the Babel file

Evidence: `skill-type-fixes/brief.md` What describes 75 real errors in 18 files, lists nine files totaling 66 diagnostics, then says “one each in ten more files” and adds Babel's TS7016 separately. That description totals 77 errors in 20 files. B's observed settled-config run at HEAD `10d79e7a75` was 76 errors in 19 files, including Babel's one error.

Change: replace “one each in ten more files” with “one each in nine more files” within the real-error population, then retain the separate Babel diagnostic. Keep the moving-base qualification.
