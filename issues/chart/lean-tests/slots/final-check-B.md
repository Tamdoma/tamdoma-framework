# Final check B (regenerated drafts, 2026-12-04)

Scope: my 28 items from slots/leaf-review-B.md against the regenerated drafts, plus defects the fixes introduced. Ownership recheck: 1,000 tracked test files, no file in two lists, every listed file tracked, 168 outside the lists (155 walk-control wait, 12 N1 wait, 1 production module `freeze-check.spec.ts`).

## My items

| Item | Result |
|---|---|
| U1 list holds file paths | landed |
| U2 named pins narrowed, deletion criterion | landed |
| U3 criteria as command exits | landed |
| R1 on-demand entry in Owned | landed |
| R2 proof for the newest-renderer run | landed |
| C1 proof-runner check, test-read half of D4 | criterion 6 landed. Standing-design paragraph not landed, see below |
| C2 size check scope and exception list | landed |
| C3 tests reading removed script names | landed (criterion 8, Owned) |
| C4 serial group decided by the collapse | landed |
| C5 wall time as a door step | landed |
| C6 lesson files on main | landed (9e0b7d8aa7 holds both, `git show HEAD:learnings/LESSONS.md` has the line) |
| C7 scratch release build | landed |
| S1 trims count every reader | landed |
| S2 T5 stamps and prep script | landed |
| S3 `mockup-video`, `mockup-bundle` owned outright | landed |
| S4 technical-SEO spine and `ia-spine/seo-planning` | landed, with two stale lines, see N2 |
| S5 walk-replay criterion 1 | landed |
| K1 class script rerun | not landed, see below |
| A-1 A4 against A5 | landed |
| A-2 cause fix outside the list | landed |
| A-3 shared fixture folders | landed. Every folder from my oversize list has one owner |
| A-4 safety proof for a trimmed file | landed |
| A-5 grep before a script line goes | landed |
| H1 double-run lines owned once | landed |
| H2 `skills:scan` out of hook-lane | landed |
| G1 `unit-verdict-blocks.test.ts` in hook-guard | landed (now in its list, 77 files) |
| G2 `skills:scan` double run in hook-guard | landed |
| I1 hook-cli without the unlock blocker | landed |
| I2 `removal-pins.test.ts` moved | landed (shared-workflow list, hook-cli 99) |
| W1 held runners named | landed |

### C1, not landed in one place

The standing-design paragraph in the three test-wiring designs still reads "a runner is named as a capture command by a tracked stamp". Replacement: "a runner is named as a capture command by a tracked stamp or read by a tracked test".

### K1, not landed

The design now says "The worker checks each listed file against its predicate by reading it; no script under `issues/` is needed." Split 3a (binding) says "the leaf reruns the script on its head and deletes only approved members." The predicates are script-decided by definition (cut-rule 1a step 1). Evidence: `git ls-files issues/chart/lean-tests | wc -l` gives 0, so the script is still untracked.

Replacement for that sentence: "The worker reruns `issues/chart/lean-tests/slots/split-B-scripts/table.py \"$PWD\"` and `classes.py <table> --accept-d` on the leaf head with both outputs under `$TMPDIR` (split 3a), and deletes a listed file only when the rerun still lists it. Nothing is written under `issues/`. Precondition (door step on main): the chart folder is committed before dispatch."

If A keeps the reading check instead, split.md needs a dated operator correction to 3a.

## New defects from the fixes

- N1 `scripted-class-cut` criterion 3 cannot pass. It asks that a `git grep` for each deleted file's name "finds nothing". Evidence: `git grep -l -F blueprint-team-record.test.ts` hits `.claude/hooks/selftest-timings.json`, one recorded transcript and 11 files under `issues/`. `run-log-facts-proof.ts` hits 2 transcripts and 19 `issues/` files. `pool-smell.test.ts` hits 4 transcripts and 23 `issues/` files. The leaf may not edit `issues/` or patch recordings. Replacement: "3. No surviving code references a deleted file: `bun run hooks:typecheck` passes on the leaf head, and a `git grep` for each deleted file's name over `*.ts`, `*.js`, `*.mjs`, `package.json` and `tsconfig*.json` outside `issues/` finds nothing outside the deleted set. Recordings and `selftest-timings.json` are not counted."
- N2 Two stale lines after the technical-SEO spine was narrowed. `seo-planning-spine-trim` What says the recordings stay valid "for stage 7 and for `technical-seo-spine`", but that leaf now excludes the folder. Replacement: "stay valid for stage 7". The standing-design paragraph in all seven kept-spines designs says "No paid call is made unless a stage has no recording (technical-seo-spine only, standing grant)", but that leaf has `grants: []` and "no paid capture". Replacement: "No paid call is made."
- N3 `backlink-spine-trim` and `satellite-spine-trim` T4 now reads "no file outside them is edited", where "them" is the owned fixture folders. That bars the spine test file, the `test:backlink-audit-spine` line and the backlink rescue's cause fix, all of which the same brief assigns. Replacement: "T4 · No step-bench capture script lives in the owned folders (recorded); no file outside this leaf's owned files and folders is edited."
- N4 Small. The audit Owned sentence says shared folders are "assigned to this leaf below", but the assignments sit in each brief's What. Replacement: "assigned in this leaf's brief".

## Count

26 of 28 landed in full. C1 is landed except one paragraph. K1 is not landed and contradicts split 3a. Four new defects, of which N1 and N3 block a criterion.
