# Judge verdict: framework-lint-environments

round: 1
code_sha: 06bd134360204bb23aaa2d8049b4aa5e7af38d09
seat: framework-verifier-0, attempt 1
range: 9cc65bf3a7df338b5f857766e24ac6095433f71e..06bd134360204bb23aaa2d8049b4aa5e7af38d09
spend: 2187570 tokens (harness field `message.usage` summed over 27 assistant messages in session transcript `c8dbfd73-c05b-4e65-8441-63a1de87f7d6.jsonl`: input 774, output 24112, cache_creation_input 192127, cache_read_input 1970557; snapshot 2026-09-07T12:05:56+02:00 before this file was written; token usage, not a dollar figure)

## Reports read

- `judge/reports/judge-0.md` at `06bd1343`: C1, FINDINGS (1), six blocks `F-framework-judge-0-1` to `F-framework-judge-0-6`.
- `judge/reports/judge-1.md` at `adac9608`: C1, SOUND, no findings. An uncommitted edit to that file (carry-over window extended to `d3130839`) sits in the worktree; it is not a committed proof and was not read as one or committed here.

## Commits after the last source change

Source last changed at `41ae8bae`. Every later commit through the code SHA touches only `.akrogon/framework-lint-environments/` (`git log --name-only 92d4f061..HEAD`: `d3130839` lint-evidence.md, `adac9608` judge-1.md, `06bd1343` judge-0.md). No code change after the reviewed snapshot, so no new hunt is owed.

## Random evidence re-run

Selection: `$((RANDOM % 8 + 1))` over the eight evidence lines across both reports returned 8, judge-1's repository lint line. Re-ran `bun run --cwd issues/.scripts lint` at `06bd1343`: exit 0, output `quality: step=lint complexity-red count=0`, `quality: step=lint complexity-info count=788`, `resultFiles=1127`. Reproduces.

## Independent verification at 06bd1343

All logs under `.evidence/framework-lint-environments/judge-verdict-round-1/framework-verifier-0/leaf/`.

| Check | Exit | Output |
|---|---|---|
| effective-config self-test | 0 | silent success |
| diff-scope self-test | 0 | `quality diff scope: self-test ok` |
| browser-policy harness | 0 | `Results: 7 passed, 0 failed` |
| motion vocabulary fixtures | 0 | `PASS motion vocabulary fixtures (60 corpus, 9 drift)` |
| astro motion coverage | 0 | 1 expected `MOTION_HIDE_WITHOUT_DRIVER`, `[PASS]` |
| pitch motion coverage | 0 | 1 expected `MOTION_HIDE_WITHOUT_DRIVER`, `[PASS]` |
| mockup prefix | 0 | `Mockup prefix fixtures: PASS` (Astro calibration unavailable, Astro not installed) |
| sitemap finalizer | 0 | `[PASS] sitemap finalizer architecture fixtures verified` |
| anonymizer boundary | 0 | 4 pass, 0 fail, 27 expect() calls |
| diff-gate self-test (mandatory) | 0 | `quality diff gate: self-test ok` |
| deploy-core (mandatory) | 0 | 136 pass, 0 fail, 732 expect() calls |
| repository lint (mandatory) | 0 | complexity-red 0, complexity-info 788, resultFiles 1127 |
| targeted ESLint, 21 paths (mandatory) | 0 | `{"reports":21,"errors":0,"warnings":0,"fatals":0,"noUndef":0,"unique":21}` |

Membership probe: `ts.parseJsonConfigFileContent` over `issues/run/quality/tsconfig.json` gave `errors 0 projectFiles 883`, each of the four browser-policy fixtures `count= 1`. Old-glob probe in a scratch tree with `include: [<root>/.claude/hooks/**/*.ts]`: nested `.claude/scripts/red-team.ts` false, `.hidden/nested.ts` false, `component.tsx` false, `ordinary.ts` true, so the committed membership assertions go red under the original selection.

Scope: `git diff --name-only 9cc65bf3 06bd1343` minus `.akrogon/` gives 24 paths, contract Owned paths 27 entries, `comm -23` empty.

Verification gaps preserved: the full `bun run quality` gate is RED at `3aeb64e7` per `verification.md` (345 typecheck errors, 21 architecture violations, 48 clones / 950 lines), matched to the same counts at merge base `9cc65bf3` in the historical carrier. Not re-run here: no source changed since, and A10 forbids repeats without changed evidence. This verdict makes no repository-wide gate claim. Judge-0's unevidenced concern stands as a premise for any later round: the two `@ts-expect-error` directives on scanner-negative fixture imports would become typecheck errors if Playwright were ever installed, which the contract currently forbids.

## Final duty

- Reference index: `bun issues/.scripts/audit-reference-index-drift.ts --worktree framework-lint-environments` exit 0, `rows: []`, `unscriptable_reasons: []`. No ambiguous rows to rule on, no index edit.
- Documentation: skipped. The change is fixture lint annotations, statement-level directives, and internal quality-machinery tsconfig selection. `grep -rn -iE 'tsconfig|include glob' README.md .claude/docs/` finds no passage describing the gate's file selection, so nothing became stale.
- Commits between code SHA and this verdict: only this verdict file.

## Verdict

| Finding | Disposition | Reason | Evidence |
|---|---|---|---|
| F-framework-judge-0-1 | confirmed | Verified defect with a verified hunter fix at `d3130839`. The original sentence claimed the app fixture line was unchanged while `41ae8bae` changed its quoting. Fix touched only `lint-evidence.md`, an Owned path (chunk-03), and corrected the sentence rather than the fixture; the formatter mandates single quotes. No repair owed. | `git show --stat d3130839`: 1 file, `.akrogon/framework-lint-environments/lint-evidence.md`. `grep -n 'line is unchanged' lint-evidence.md` exit 1, no output; `grep -c single-quote lint-evidence.md` = 1. `git log -S 'line is unchanged'` returns `d3130839` and `3aeb64e7` (introduced by this leaf). `quality-contract.ts:209` `QUALITY_PRETTIER_ARGS` includes `--single-quote`. Anonymizer suite 4 pass, 0 fail at `06bd1343`. |
| F-framework-judge-0-2 | confirmed | CHECKED claim holds: explicit `files` selection adds exactly the four filed fixtures. | Membership probe over `issues/run/quality/tsconfig.json`: 883 project files, 0 parse errors, each of the four fixtures present once. `sourceFiles` filters `\.(ts|tsx)$` after `walkFiles`, which skips only `node_modules`, `worktrees`, `run`; `isExcludedFromFullProject` adds the four excluded roots. |
| F-framework-judge-0-3 | confirmed | CHECKED claim holds: the new assertions discriminate against the original defect. | Scratch-tree old-glob probe: nested hidden `.ts` false, `.hidden/nested.ts` false, `component.tsx` false, `ordinary.ts` true. `runTsconfigSelfTest` (`diff-scope.ts:252-278`), `assertConfigMembership` (`quality-effective-config.ts:84-97`) and `runSourceRouteSelfTest` (`diff-gate.ts:516-523`) assert count 1 for those shapes; all three self-tests exit 0 at `06bd1343`. |
| F-framework-judge-0-4 | confirmed | CHECKED claim holds: the 21-path targeted lint set is clean, bounded to those paths. | Contract command re-run at `06bd1343`: exit 0, `reports 21, errors 0, warnings 0, fatals 0, no-undef 0, unique 21`. |
| F-framework-judge-0-5 | confirmed | CHECKED claim holds: every negative fixture keeps its outcome after the directives. | Twelve verification commands above all exit 0 with the quoted outputs; both coverage runners retain exactly one expected negative finding; sitemap self-test still rejects both fixtures. Diff review: each `/* global */` list names only `document`, `window`, `IntersectionObserver`, `HTMLRewriter`; directives are statement-level, none file-wide. |
| F-framework-judge-0-6 | confirmed | CHECKED claim holds: no changed source path lies outside Owned paths. | `comm -23 changed.txt owned.txt` empty; changed 24, owned 27. |

Result: no accept rows, no repair owed. Clean verdict at code SHA `06bd134360204bb23aaa2d8049b4aa5e7af38d09`.

Verification output last line: `quality: step=lint scope=issues/.scripts,.claude/hooks,.claude/skills,.claude/shared,.claude/workspaces,.claude/browser-core,.claude/workflow,.claude/scripts,integrations,shared resultFiles=1127`
