# Implementation report: crawl-project-strip

Slot A, delegated run (config `implement: subagents`, wave 1 = U1 + U2). Base `0b8ae046ae8be815e8fdb85345c837b95f0be1b0` (origin/main). Committed head `286d6d7fd`.

## Refreshes

- Pre-unit refresh: fetched origin; rebased `edc27a38b` → `841a46fa3` onto `e2592cf56` → `0b8ae046a` (docs commit landed). AKROGON_BASE refreshed to `0b8ae046a`.
- Post-land refresh: fetch + rebase no-op; base unchanged `0b8ae046a`.

## Changed files and reasons

- `integrations/seo-spider/shared.ts` (U1, cherry-picked `bd1cb20a5` → `c5a7145d7`): both pull paths stage under one `fsp.mkdtemp` private parent inside `.temp/integrations/seo-spider/` (`<runId>` fresh / `.staging-<runId>` reuse); `stripProjectFiles` recursively deletes `*.seospider`/`*.dbseospider` in the staged `crawl/` before publish; `publishStagedRun` backs up existing `raw/` into the scratch parent as `prev-raw-<runId>`, moves staged `crawl` to `raw/` via new `runtime.rename` hook, restores the backup on move failure, then copies provenance; one `try/finally` removes the private scratch parent on success and every error; `classifyFileEntry` loses only `.seospider`. Implements D1–D7.
- `integrations/seo-spider/README.md` (U2, cherry-picked `af695d9cc` → `286d6d7fd`): "Where Crawl Results Go" states the project file stays on the server and names the move-out recovery + unpushed-commit caveat. Implements D8.
- `integrations/tests/seo-spider.test.ts` (`841a46fa3`, committed at plan.synthesis): criterion tests, unchanged this pass.

No doc besides the README needed updating (plan's doc list).

## Commands run

- `bun test --isolate ./integrations/tests/seo-spider.test.ts ./integrations/tests/seo-spider-shared.test.ts` after each cherry-pick: `check u1-landed-tests: 0`, `check u2-landed-tests: 0` — 52 pass, 0 fail on `286d6d7fd`'s tree at each step.
- Criterion proofs (head `286d6d7fd`): `check c1-final: 0`, `check c2-final: 0` (10 `--skip-crawl` cases incl. extended mismatch), `check c3-final: 0`, `check c4-final: 0`, `check c5-final: 0`.
- `akrogon verify` (fresh checkout, head `286d6d7fd`): `verify leaf 286d6d7fd...: green`. Wall time ~minutes (fresh-clone cheap suite).
- No paid or live launches; zero count lines. No grants used. No `.env` touched.

## Worker returns

- **U1** (sa-1, worktree `crawl-project-strip-u1`, removed): commit `bd1cb20a5`, `shared.ts` only, `check seo-spider-pull-strip: 0` (52/52). Return accepted — diff reviewed by A, matches D1–D7.
- **U2** (sa-2, worktree `crawl-project-strip-u2`, removed): commit `af695d9cc`, README only, `check c5-readme-final: 0`. Return accepted.

## Proof results per criterion

| C | Proof | Head | Result |
|---|-------|------|--------|
| 1 | `-t 'pull strips downloaded project files'` | 286d6d7fd | pass (c1-final: 0) |
| 2 | `-t 'pull --skip-crawl'` (strip + mismatch cases) | 286d6d7fd | 10 pass (c2-final: 0) |
| 3 | `-t 'leaves no scratch\|leaves no run folder\|staged move'` | 286d6d7fd | 4 pass (c3-final: 0) |
| 4 | `-t 'pull crawls into\|downloads the named run'` | 286d6d7fd | 2 pass (c4-final: 0) |
| 5 | README section grep (plan command) | 286d6d7fd | exit 0 (c5-final: 0) |

## Known limitations

- A killed process can leave scratch under `.temp/integrations/seo-spider/` (gitignored + step-commit blocklisted; removed by manual cleanup or next pull's private-parent removal — disjoint per pull).
- A killed-process mid-swap can leave `prev-raw-<runId>` under the scratch parent (same inert status).
- EXDEV between `.temp` and `seo/` is produced only via the `runtime.rename` hook in tests; a real cross-mount layout refuses loudly at the backup step or the move (D4/D9).

## Unverified criteria

None. All five done-criteria proven green on committed head `286d6d7fd`; `akrogon verify` green.

## check.fix repair: merge-gate F1 (2026-11-18)

**Finding** (review-B.md, merge attempt `f730ed66`): `bun run framework:verify` red on rejected head — `scratch-root inventory > no scratch root reachable` flagged `integrations/seo-spider/shared.ts:1018/1019/1101` as `checkout-write` (`check verify: 1` log `implementation/check-verify-1795041010924-1933491.log`). Rejected run's base/head: `1f1bd84c` / `31cd44aa1` (range-diff confirmed the three leaf commits replayed equal).

**Reproducing command** (narrowest failing, per B): `bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts -t 'no scratch root reachable'`. Red on rejected head `31cd44aa1`: `check merge-gate-repro: 1` — same three `checkout-write` violations.

**Repair** `667950ab9` — `.claude/hooks/tests/scratch-root-inventory.test.ts` only (test correction, the route B named): the classifier exempts `repoRoot()` in a file that declares a `function repoRoot` whose body reads `process.env` (an env-pinned resolver — `shared.ts` honors `CLAUDE_PROJECT_DIR`, pinned under `os.tmpdir()` by the pull tests). Files importing `repoRoot` or defining it without an env read keep the `checkout` verdict; a new scanSource case covers pinned and unpinned. `Test-Change` trailer cites merge F1.

**Rerun** (after-commit head `667950ab9`, base `1f1bd84c`): `check merge-gate-rerun: 0` — reproducer green; `check gate-file: 0` — all 8 file cases pass (unpinned declaration still flagged `checkout-write:5`, protection preserved). `akrogon verify` on `667950ab9`: `verify leaf 667950ab9...: green` (hooks:typecheck + lint clean).

**Rerun rule**: done-criterion proof inputs unchanged by this repair — prior proofs stand on the rebased content (shared.ts, README, tests byte-identical to the green runs; only the gate file changed). No grants, launches or paid ops this pass.
