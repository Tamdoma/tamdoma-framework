# Review A: library-tests-wired (check.review, slot A)

Base reviewed: merge-base `d610227a89` (rebased). Reviewed head: `171c6733aa`.
Leaf diff: `package.json`, `.claude/skills/_shared/libraries/page-measure-runtime.test.ts`, `.claude/hooks/tests/verify-aliases.test.ts`.

## Evidence read

- Full `git diff origin/main...HEAD` (shown above); both commit trailers verified via `git log --format=%(trailers:key=Test-Change,valueonly)` — two `Test-Change` lines in a contiguous block.
- Kept run-check logs in `implementation/`: `c1-green` (271 pass, 23 files, names all 11 added files), `c1-red` (temporary assertion → exit 1, reverted), `guard-c2-red-before` (new case red naming all 11 `none`), `c2-guard-newbase` (30 pass with `AKROGON_BASE=d610227a89`), `churn-red-before2` (HEAD file red on foreign churn paths), `runtime-churn-green` (5 pass under churn), `break-close-leak`, `break-refuse-leak`, `break-throw-leak`, `break-tmp-mint` (each red on its named surface, all reverted — product diff is empty).
- `akrogon verify` green on `171c6733aa` (recorded in report.md).
- Code-path checks: `page-measure.mjs:939` `browserEnvTags(runtime.dir)` runs inside `launchBrowser` before the `/json/list` throw site, so the failed launch's real dir is registered under the child's own `tamdoma-browser-dirs` — the `minted()` diff is exact own-attribution, and a `/tmp`-escaped mint is still named (registered path is `runtime.dir` wherever minted). `mintBrowserRuntime` mints via `mkdtempSync(join(tmpdir(), 'page-measure-'))` — the only `page-measure-*` mint site, so D3b's own-TMPDIR scan covers the mint-then-refuse class.
- Docs check: no `AREA.md` in the diff (vacuous); `test-audit-satellite-network/SKILL.md:136` names the script, not its operands — no documented behavior changed.
- The 11 appended operands match the brief's list verbatim, `./`-prefixed, `run-fixtures.ts &&` first, no flags; the five already-wired files untouched; no test deleted; no glob; no hand-copied script list in tests (the new case derives from the live manifest).
- The D4 guard extension (a third edited file beyond the design's two owned surfaces) is accepted: the existing conflict tests cover only `framework:verify` coverage, so criterion 2's "exactly one script" has no committed proof without it. Smallest real boundary, noted in plan.md.

## Findings

### N1 (Nit) — dir arm of the post-mint-throw test never observed firing
The C3-R3 break removed `removeBrowserRuntime` wholesale (link + dir), and the `links` assertion fired first; the `leaked` arm never ran. Wiring verified statically: the failed launch registers at `launchBrowser` before the throw, `minted()` diffs registry lines, `existsSync` gates, `assert.deepEqual(leaked, [])` runs after the links check, so a dir-only-leave break turns red. Deferred because the criterion's design asked for one deliberate break per kept check (shown), and both arms share the same `removeBrowserRuntime` removal point. Promotes to Fix if a dir-only-leave break is run and stays green.

### N2 (Nit) — registry-reliance blind spot
`registerRuntimeDir` is best-effort (`catch {}`); if it silently fails, `leaked` misses a dir leftover the `links` arm may not cover. Deferred: a registration failure plus a dir-only leak is a two-fault escape with no realistic source traced to it. Promotes on a reproduced miss.

### N3 (Nit) — second commit's subject understates content
`package.json` rides inside the commit whose subject says `test(libraries)` (amend folded the wiring into the test commit). `git log --oneline` is misleading; the frozen record and the diff itself are unaffected and correct. Deferred: rewriting accepted commits to relabel costs more than the bookkeeping gain.

### N4 (Nit) — `Done in` substitution in the cost record
The testing guide asks for sorted `Done in` lines; `bun test` (the direct call) prints per-test durations, not `Done in`. plan.md records sorted slowest per-test durations plus total 199.06 s vs ~80–83 s before. Same substance, different field. Deferred: mechanical, already recorded.

## Verdict: `nits`

No Fix: every done-criterion has a test that would catch its failure and all planned proofs are green on the reviewed head or shown red by deliberate break; no realistic source traced to any defect.
