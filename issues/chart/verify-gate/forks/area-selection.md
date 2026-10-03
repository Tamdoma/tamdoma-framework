# Area selection

## Question
Q1: How are area suites selected by changed paths: explicit ownership lists or automated impact analysis, and how do shared schema or library changes expand the selection?

### Carries
- test_changed asserts AKROGON_BASE but selects nothing.

## Findings
See INTAKE.md Agent findings.

### Research 2026-10-03 (A, single slot)
- better-than-training · `issues/config.yaml` (HEAD 23fe38631) · `test_changed` asserts `AKROGON_BASE`, then runs only `hooks:parity` and `contracts:verify`. It selects no area suite. akrogon passes `AKROGON_BASE` as the leaf's branch point, refreshed on rebase (akrogon `src/next.ts:378`, `skills/init-akrogon/SKILL.md:44`). Workers run only `test_changed` as work lands (akrogon `skills/implement-issue/brief-template.md:37`, `SKILL.md:55`).
- better-than-training · `bun test --help`, Bun 1.4.2 (2026-10-03) · `--changed=<ref>` runs only test files affected by changed files, by import graph. `package.json`: 19 of 96 test/validator/verify scripts use `bun test`. 77 are custom runners (`bun <script>.ts`, `node`, `tsc`, `playwright`). Changed: `--changed` alone cannot reach most area suites.
- better-than-training · `package.json` scripts, 86 `test:`/`validators:` scripts excluding e2e (2026-10-03) · 74 name exactly one `.claude/skills/<skill>/` folder in their command, 4 name several, 8 name none (`integrations/`, `.claude/hooks/tests/`, `.claude/workflow/scripts/`, `.claude/workspaces/seo/satellite-network/`). Changed: folder ownership can be derived for 74 and listed by hand for 12.
- practitioner · Paul Hammant, "The Rise of Test Impact Analysis", martinfowler.com, 2017-08-22, https://martinfowler.com/articles/rise-test-impact-analysis.html, read 2026-10-03 · Google selects tests from a directed build graph with explicit BUILD dependencies. Hand-made suites and tags are often "insufficiently, inexactly, and incorrectly grouped". When a test depends on resource files, "the user needs to explicitly specify all these files". Changed: import-graph selection misses fixture, schema and SKILL.md reads, so selection here must be path-based with a run-everything rule for shared paths.
- Carry from gate-composition 2c: merge runs the full set, so a selection miss delays detection to merge and never lets breakage land.

## Taken
Operator 2026-10-03, verbatim: "1a | 2a |" (after a simpler restatement on request, "eli, keep response structure same")

- Q1 1a: `test_changed` selects area suites by folder ownership. A selector diffs `$AKROGON_BASE...HEAD` and runs every area script whose owned folder holds a changed path. Ownership is read from the `.claude/skills/<skill>/` folder in each script's command (74 of 86 today). The 4 multi-skill and 8 non-skill scripts are listed by hand. A check fails when an area script has no owner, so a new script cannot be skipped silently. Reason: path-based selection catches data-file reads that import graphs miss (Hammant 2017). Foreclosed: 1b `bun test --changed` alone, 1c no selection.
- Q2 2a: a changed path outside every owned folder (`_shared/`, `.claude/hooks/`, schemas, `package.json`, lockfile and any other shared path) runs every area suite. Reason: no consumer list to drift. Foreclosed: 2b per-shared-folder consumer lists.
- Merge still runs the full set (gate-composition 2c), so selection only changes how early a worker sees a break.
