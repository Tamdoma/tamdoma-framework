# Review A: verify-pile-rules

Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`
Reviewed head: `aedd90176` (`97b58a6c0` U1, `04c7507cc` U2, `a6b0cc552` U3, empty trailer-only `aedd90176`)
Verdict: nits

Blind initial review; no peer review read. No questions held.

## What was checked

- Full branch diff (10 files): `package.json` 2 hunks, `review-variants.mjs` import/case removal, 2 new skill files, new guide plus index line, rewritten alias test, regenerated checksums, 2 deleted fixture files. No `AREA.md` in the diff.
- Plan decisions D1-D10 plus implementation notes, brief criteria 1-5, design exclusions, report evidence against live behavior.
- Behavior-describing docs even where unchanged: `test-audit-design-impeccable/SKILL.md`, `subroutines/phases/rendered-variant-review.md` (only `disallowed_files` semantics mentioned; behavior byte-identical), hooks AREA/README (regen duty followed). No doc enumerates self-test cases, the `test:variant-review` segments, or the closure test, so no doc went stale. One line: no documented behavior changed.
- Reruns at the reviewed head (cheap, seconds): alias file test 8 pass, new filesystem test 3 pass. The 472 s browser suite and 110 s selftest were not rerun: report evidence is complete and the tree is unchanged since.

## Verification evidence

- C1: core line diff is exactly the 4 removals (`removed: [4 names]`, `added: []`, order preserved, checked programmatically); each name occurs exactly once elsewhere in `package.json`; the four standalone scripts exit 0 in the report logs; conflicts test green proves at most one covering core script per file and the orphan-empty closure proves at least one.
- C2: report red log names all 5 live double-runs as `file: script-a, script-b`; failure message format confirmed in code (`findConflicts`); fixture negative test green.
- C3: planted-drop red names 19 orphaned files including `prepare-briefs-live-plan.test.ts`; non-`bun test` scripts keep name closure in code with a deleted-script branch; fixture negative test green.
- C4: both rule clauses present verbatim in meaning in `.claude/guides/testing.md`, linked from the Guides line with the same relative style as its siblings.
- C5: moved function body diffed identical to the base version; set literal identical; `disallowed_files` call site unchanged; new test imports the same module the script uses; planted-break red (2 fail) then green; browser self-test 15 cases pass with no `otf-asset`; no `otf-asset` refs remain; fixture dir deleted.
- Fifth double-run fix: `test:variant-plan` keeps the file through its dir run (it must keep the dir for `variant-plan-runner.test.ts` plus its self-test), so dropping the explicit-file segment from `test:variant-review` is the minimal correct direction. Mixed `&&` expansion stays live-exercised by `test:variant-plan`, `test:audit-design-impeccable`, `test:satellite-network-decommission`, and `test:audit-satellite-network`.
- Expansion blind spots checked live: no bare `bun test`, no `;`- or `||`-separated `bun test`, no `bun -e` beside `bun test` in any script, so the `&&`-split plus existence-gated resolver misses nothing present.
- Checksums: touched entry hash matches the live file; full regen matches repo practice (`chore: regenerate checksums` history); no live gate verifies the manifest beyond the utils tests, which pass inside the green selftest.
- Exclusions honored: no lanes/manifest/concurrency/audit changes, standalone scripts kept with untouched bodies, removal plus closure rewrite in one commit with the fail-first breaks shown.

## Fixes

None.

## Nits

- N1: deleting or renaming a covered test file trips the closure test with no carve-out; reproduction is deleting any covered `.test.ts` and watching it land in `orphaned`. Deferred because this leaf deletes no covered file (the removed fixture was referenced only by its own deleted case, which the suite proves), the design wants deletion scrutiny, and the failure names the file to justify. Promotes to Fix when a real leaf must delete an obsolete covered file with no duplicate-test to name and no mechanism to record the justification.
- N2: report erratum, immaterial: the planted-drop red named 19 orphaned files, not 20 as the report prose states; the log is preserved and the outcome plus naming behavior are correct. Deferred because report gaps block only when material. Never promotes; corrected by this note.

## Lessons

None. No reusable mechanism found here.
