# Review A: drop-source-text-pins

Base: `538f99ce310f5e35291c266ad3ae568f0768da60`
Reviewed head: `650ef456267dd88c9f4ff160bf20ce7f11358bc0` (single commit, 2 test files, 4 insertions / 149 deletions)

## Verification evidence

- `akrogon verify` receipt on the reviewed head: `verify leaf 650ef456267dd88c9f4ff160bf20ce7f11358bc0: green` (setup 0, cheap 0). Logs: `implementation/check-setup-*.log`, `implementation/check-cheap-*.log`.
- Proof P1 (`check impl-crit1-final`): all 12 titles absent from the two owned files, 0 added test cases in the leaf diff — criterion 1 shown on the committed head.
- Proof P2 (`check impl-crit2-green`): all 12 titles present in `implementation/report.md` — criterion 2 record completeness.
- Proof P3 (`check impl-owned-final`): 37 pass / 0 fail in the two edited files (49 pre-deletion minus the 12 deleted).
- Coverage spot run (`check impl-coverage-spot`): 184 pass / 0 fail across the nine runtime files the report names.
- Mutation-probe evidence exists and matches the report's claims: `probe-unrun-dropped` fails `effort-g` and `satellite token gate runner` (verified in kept log), `probe-progression-exit-off` records 20 failing assertions across promotion-recheck and siblings, `probe-shell-exec` / `probe-drop-completion-guard` / `probe-excused-inverted` green.

## Diff judgment against plan, brief and design

- Exactly the 12 design-named cases are deleted, no more, no fewer. I compared the diff line by line against the design list: the surviving tests are the runtime-executing ones the design says stay (`satellite token gate runner`, `route-bound gates record outcomes`, `posttool blueprint mismatch`, the dist_root batch, the settings readers). No test that runs hook code was removed.
- The 4 insertions are renumbered section banners and the header-comment cleanup; no added test cases, no replacement check, lint rule or source scan — the design exclusion holds.
- No product code changed; branch touches only the two owned test files. `Test-Change:` trailers present on the deletion commit, citing design hook-gates answer 3a — a real cited source for the deletions, satisfying the deletion-requires-source rule.
- Report rows 1-12 each carry the pinned-only statement or the covering runtime test names as criterion 2 requires; the pinned-only claims are backed by recorded mutation probes, and rows 8/9/10/11 name surviving runtime tests whose existence and green state I confirmed in the spot run.
- Pitfall check (deleting a test guarding a real past regression): the runtime-covered rows name live tests; the pinned-only rows have probe evidence that no suite test is sensitive to the pinned property. The batch judgment the design sanctions is honestly executed.
- Remaining `readFileSync` uses in the two files target only `.json`/`.md`/fixture files and `settings.json` — no surviving test reads hook `.ts` source, so criterion 1's forward clause holds for the files as left.
- Doc surface: no documented product behavior changed (test-only leaf); grep of `.claude/skills`, `docs/`, README and workflow docs finds no reference to either test file. No `AREA.md` in the diff. No lessons touched. No operator actions.

## Findings

### Nits

- **N1 — plan.md misstates what `cheap` exercises.** The P3 commentary says the coverage tests are "exercised by the configured cheap check … through `hooks:selftest`'s inclusion in the verify chain", but `framework:verify:cheap` does not include `hooks:selftest` (confirmed against package.json: cheap is typecheck/lint/scans plus skill-lane tests; the hook suite lives in `framework:verify:core`). Concern only: no proof depends on the sentence — the coverage evidence is the explicit nine-file run (`impl-coverage-spot`, green), and P1/P2/P3 are independent of it. Deferred because correcting a commentary sentence in a planning artifact buys nothing at repair-round cost. Promotion evidence: a future leaf citing that sentence to skip an explicit coverage run.

## Verdict

`nits` — no Fixes; the one Nit does not gate any done-criterion.
