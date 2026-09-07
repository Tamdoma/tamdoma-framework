# Judge verdict: framework-lint-environments

round: 2
code_sha: ddf50ac7e18a71fb9636376c13fdb5e2c58fa584
seat: framework-verifier-0, attempt 1
range: 7c2f10159e3c5f66660271d8cb2da21f7799feb4..ddf50ac7e18a71fb9636376c13fdb5e2c58fa584 (merge base with main is `7c2f1015`; the prior reviewed snapshot `06bd1343` is not an ancestor after the branch rewrite)
spend: 3093093 tokens (harness field `message.usage` summed over 36 assistant messages in session transcript `82f3ec33-273c-459e-bf5a-41987644bb3e.jsonl`: input 1062, output 28589, cache_creation_input 190642, cache_read_input 2872800; snapshot 2026-09-07T12:26:53+02:00 before this file was written; token usage, not a dollar figure)

## Reports read

- `judge/reports/judge-0.md` at `bd30fec5`: C2, FINDINGS (2), seven blocks `F-framework-judge-0-7` to `F-framework-judge-0-13`.
- `judge/reports/judge-1.md` at `ddf50ac7`: C2, SOUND, no findings, one verification line.

## Commits after the last source change

Source last changed at `e92e7bf5`. `git log --name-only 7c2f1015..HEAD` shows every later commit (`c6c9095f`, `faf839a4`, `803b4894`, `4427cfa4`, `7d531b2a`, `39c1d993`, `bd30fec5`, `ddf50ac7`) touching only `.akrogon/framework-lint-environments/`. No code change after the reviewed snapshot, so no new hunt is owed. The leaf diff is byte-identical across the rewrite: `git diff 9cc65bf3 92d4f061 -- . ':!.akrogon' | git hash-object --stdin` and `git diff 7c2f1015 HEAD -- . ':!.akrogon' | git hash-object --stdin` both return `ed391946d343a5ef3dea02bb90905185c1629552`.

## Random evidence re-run

Selection: `$((RANDOM % 8 + 1))` over the eight evidence lines across both C2 sections (judge-0 F-7 to F-13 in order, then judge-1's verification line) returned 4, judge-0's `F-framework-judge-0-10` membership probe. Re-ran at `ddf50ac7`: regenerated `issues/run/quality/tsconfig.json` through `bun run --cwd issues/.scripts lint` (which calls `writeEffectiveConfigs`), then `ts.parseJsonConfigFileContent` over it. Output: `errors 0 projectFiles 888`, and count `1` for each of `scanner-negative/.claude/browser-core/internal.ts`, `scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts`, `scanner-positive/.claude/scripts/red-team.ts`, `scanner-positive/.claude/workspaces/site/scripts/red-team.ts`. Reproduces exactly. Log: `.evidence/framework-lint-environments/judge-verdict-round-2/framework-verifier-0/leaf/13-membership-probe.log`.

## Independent verification at ddf50ac7

All logs under `.evidence/framework-lint-environments/judge-verdict-round-2/framework-verifier-0/leaf/` and `.../gate/`.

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
| repository lint (mandatory) | 0 | complexity-red 0, complexity-info 788, resultFiles 1132 |
| targeted ESLint, 21 paths (mandatory) | 0 | `{"reports":21,"errors":0,"warnings":0,"fatals":0,"noUndef":0,"unique":21}` |

These re-runs discharge the nine checks the dispatch marked `DUE: rerun-unknown-input`.

Full gate re-measured at `ddf50ac7` because the merge base moved: `bun run --cwd issues/.scripts quality` exit 2 at typecheck, 345 `error TS` lines across 74 files, intersection with the 24 changed non-`.akrogon` paths empty. `bun run --cwd issues/.scripts architecture` exit 1, 21 error-severity violations (`child-process-capability-imports-are-adapted=8, no-circular-runtime-dependencies=8, production-does-not-import-tests=5`); one names `quality-effective-config.ts -> quality-count-fixtures.ts`, and that import exists at merge base `7c2f1015` line 10 and was introduced by `3867c70a`, so it is inherited. `bun run --cwd issues/.scripts duplication` exit 1, 48 clones over 950 lines, intersection with changed paths empty. The RED is inherited debt at the new base, matching the three counts in `verification.md`.

Scope: `git diff --name-only 7c2f1015 ddf50ac7 -- . ':!.akrogon'` gives 24 paths; `comm -23` against the contract's Owned paths is empty. `main` did not touch the three quality files the leaf edits (`git diff --stat 9cc65bf3 7c2f1015 -- diff-scope.ts diff-gate.ts quality-effective-config.ts` empty).

Verification gaps preserved: the full gate stays RED on inherited debt as recorded; this verdict makes no repository-wide gate claim. Judge-0's unevidenced concern still stands as a premise for a later round: the two `@ts-expect-error` directives on scanner-negative fixture imports would become typecheck errors if Playwright were ever installed, which the contract forbids. `verification.md:28` still names `9cc65bf3` as the merge base at its own pinned revision `3aeb64e7`; the current merge base is `7c2f1015`, and the attribution re-verifies there, so the shifted citation is a nonblocking observation (see F-framework-judge-0-7).

## Final duty

- Reference index: `bun issues/.scripts/audit-reference-index-drift.ts --worktree framework-lint-environments` exit 0, `base_ref 7c2f1015`, `rows: []`, `unscriptable_reasons: []`. No ambiguous rows, no index edit.
- Documentation: skipped. The change is fixture lint annotations, statement-level directives, and internal quality-machinery tsconfig selection. `grep -rn -iE 'tsconfig|include glob|no-undef' README.md .claude/docs/` returns 16 hits, all naming the repository's checked-in `tsconfig.*.json` files or TypeScript compiler options; none describes the gate's effective-config file selection, so nothing became stale.
- Commits between code SHA and this verdict: only this verdict file.

## Verdict

| Finding | Disposition | Reason | Evidence |
|---|---|---|---|
| F-framework-judge-0-7 | reject | The block's evidence does not reproduce and its mechanism is false. It claims `9cc65bf3` is unreachable from any ref so a reader "finds no such base"; `9cc65bf3` is an ancestor of `main` and of HEAD and is reachable from 15 refs. The sentence at `verification.md:28` records the merge base at its own pinned revision `3aeb64e7`, where it was correct. The surviving observation, that the current merge base is `7c2f1015`, is a shifted citation whose acceptance evidence still verifies, so it is nonblocking and no repair is owed. | `git for-each-ref --contains 9cc65bf3` lists 15 refs including `refs/heads/main` and `refs/remotes/origin/main`; `git merge-base --is-ancestor 9cc65bf3 7c2f1015` yes; `git merge-base main HEAD` = `7c2f1015`. Gate steps re-measured at `ddf50ac7`: typecheck 345/74 files, architecture 21 (8/8/5), duplication 48/950, no leaf-introduced path in any. |
| F-framework-judge-0-8 | confirmed | Verified self-correction of judge-0's own C1 wording; the probe is re-runnable, only "committed" was wrong. Nonblocking, no repair. | `git ls-files issues/run/` empty; `git check-ignore -v issues/run/quality/tsconfig.json` = `.gitignore:47:issues/run/`; `git log -S 'the committed generated config' -- judge-0.md` returns `7d531b2a` (introduced) and `bd30fec5` (quoted in C2). |
| F-framework-judge-0-9 | confirmed | CHECKED claim holds: the rewrite preserved the leaf diff byte-for-byte and no overscope entered with the new base. | Both range diffs hash to `ed391946d343a5ef3dea02bb90905185c1629552`; `git diff --stat 9cc65bf3 7c2f1015` over the three edited quality files is empty; changed 24, `comm -23` against Owned paths empty. |
| F-framework-judge-0-10 | confirmed | CHECKED claim holds. This was the random re-run and reproduces exactly. | `errors 0 projectFiles 888`, each of the four browser-policy fixtures count 1 at `ddf50ac7`. |
| F-framework-judge-0-11 | confirmed | CHECKED claim holds: all nine leaf checks and four mandatory checks exit 0 at `ddf50ac7` with the quoted outputs; `resultFiles` 1132 is a base drift and the qualified `complexity-red 0` result is unchanged. | Table above; logs under `.evidence/.../judge-verdict-round-2/framework-verifier-0/leaf/`. |
| F-framework-judge-0-12 | confirmed | CHECKED conclusion holds: all three RED steps reproduce the carried counts at the new base and are inherited. One inexact sentence: the block says none of the three steps names a leaf-changed path, but the architecture step does name `quality-effective-config.ts`; that edge predates the leaf (`3867c70a`, present at merge base `7c2f1015` line 10), as `verification.md` and judge-1 already record, so the inherited attribution stands. Nonblocking. | `bun run quality` exit 2, 345 `error TS` / 74 files, changed intersection empty; architecture 21 with breakdown 8/8/5, `production-does-not-import-tests quality-effective-config.ts -> quality-count-fixtures.ts`, `git show 7c2f1015:issues/.scripts/quality/quality-effective-config.ts` line 10 carries the import; duplication 48 clones / 950 lines, changed intersection empty. |
| F-framework-judge-0-13 | confirmed | CHECKED claim holds: the C1 repair to `lint-evidence.md` carried through the rewrite. | `git diff --stat 92d4f061 HEAD -- .akrogon/framework-lint-environments/ ':!.../judge'` shows only `lint-evidence.md`, 1 insertion, 1 deletion; `grep -c 'line is unchanged' lint-evidence.md` = 0. |

Result: no accept rows, no repair owed. Clean verdict at code SHA `ddf50ac7e18a71fb9636376c13fdb5e2c58fa584`.

Verification output last line: `quality: step=lint scope=issues/.scripts,.claude/hooks,.claude/skills,.claude/shared,.claude/workspaces,.claude/browser-core,.claude/workflow,.claude/scripts,integrations,shared resultFiles=1132`
