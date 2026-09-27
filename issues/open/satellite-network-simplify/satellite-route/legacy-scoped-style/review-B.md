# Review B: legacy-scoped-style (check.review)

Base: `c537b316d`. Reviewed head: `a9f0bcc4b`. Debate off; no positions/rebuttals expected.

## Scope checked

Diff is 9 files, matches the report: verifier change, 4 fixture files, 600-line runner, build-doc line, runbook section, package.json wiring. No AREA.md in diff. Shared astro config template byte-unchanged (empty diff on `kit/`). All design exclusions respected: no anonymizer deletion, no selector rewriting in `strip-generator-fingerprints` (untouched), selector coverage stays a fixture assertion, no old-network rebuild, no `dist_tree_hash` unification attempt.

## Verification evidence (rerun by this seat at reviewed head)

- `bun run test:legacy-scoped-style`: exit 0, all 10 PASS lines (`class-build` through `default-build-pipeline-halt`).
- `bun test ./.claude/skills/dev-anonymize-dom/test/`: 62 pass, 0 fail across 22 files.
- Report's `hooks:typecheck`, `hooks:verify`, parity (17/17), contracts (`ok`, pre-existing backlink-portfolio warnings only) accepted as evidence; no code change since, no rerun needed.
- Test-to-criteria mapping: C1/C8 verified by diff inspection; C2 by brief-2 red/green record plus live case 10 (`VERIFY_FAILED`, `detail: "data-astro in index.html"`); C3-C6 by the 10 runner cases using the real astro build, real pipeline, real `runPerSite` (`overall_status: pass`), real `assertBuildFresh`, and one isolated browser-core launch reading `7px` pre and post. No mocks of any unit under test; recorded lighthouse/contrast/exif JSON follows the established `run-fixtures.ts` hermetic pattern for absent binaries, sanctioned by the plan's implementation notes.

## Findings

### F1 (Fix): two anonymizer docs contradict the new residual-check behavior

C2 changed the check: `astro_references_absent` now fails on `data-astro` in HTML/CSS/JS/SVG, not only `_astro/`. Two doc lines still describe the old behavior:

- `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md:31`: "`astro_references_absent` | Fails when `_astro/` remains in HTML, CSS, JS, or SVG." Wrong claim: omits the `data-astro` failure condition the code now enforces.
- `.claude/skills/dev-anonymize-dom/kit/quickref.md:25`: "Re-scans anonymized output for residual fingerprints, residual `_astro/`, primitive class names, and ledger collision evidence." Stale enumeration of the same check's scope.

Repair: add `data-astro` to both lines (one line each). No test impact; rerun the changed-tests command after the edit.

No other findings. The verifier change preserves check key, file set, `_astro/` behavior, and halt shape; the runner covers every acceptance criterion with the real chain; the `hashAssetFilenames` empty-`_astro/` observation in the report is pre-existing out-of-scope behavior, correctly left untouched.

## Verdict

`fix` (F1 only; docs repair, no code defect).
