# Plan: library-tests-wired (slot A, plan.synthesis)

Scope: wire the 11 unwired top-level `*.test.ts` files of `.claude/skills/_shared/libraries/` into `test:audit-satellite-network`, and rescope the three machine-wide `/tmp` reads in `page-measure-runtime.test.ts` to the test's own child. No brief/design conflict found. `env_names: []` and `akrogon status` prints no `Missing:` lines — no credential blockers. `grants: []` — no covered or paid operations; no count lines required.

## Read-first

- `brief.md`, `design.md`, `readiness.yaml` (leaf folder)
- `package.json` — `test:audit-satellite-network` (line ~33), `framework:verify:core` (~182)
- `.claude/skills/_shared/libraries/page-measure-runtime.test.ts` — all edits land here
- `.claude/skills/_shared/libraries/page-measure.mjs` — `launchIsolatedBrowser` (mint → try → catch removes runtime), `closeBrowser` (finally removes runtime)
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `mintBrowserRuntime` (XDG check, sweep, `mkdtempSync(join(tmpdir(), 'page-measure-'))`, `pm-*` link), `removeBrowserRuntime`, `registerRuntimeDir`/`browserEnvTags` (registry file `join(tmpdir(), 'tamdoma-browser-dirs')/<owner>.dirs`)
- `.claude/hooks/tests/verify-aliases.test.ts` — `bunTestInvocations`, `expandScriptFiles`, `coreCoverage`, `unwiredNewTests` (binds only with `AKROGON_BASE`), conflict tests
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — stays the first `&&` segment
- `.claude/guides/testing.md` — paste sorted `Done in` lines for the grown suite
- `learnings/LESSONS.md` — 2026-09-13 `bun test` operands need `./`; 2026-11-12 sibling test no configured check runs (this leaf's driver)
- `issues/config.yaml` — `pass_env` carries `XDG_RUNTIME_DIR`; merge_checks `bun run framework:verify`

## Decisions

- **D1** (design 1b/2a, binding): append the 11 file names as `./.claude/skills/_shared/libraries/<name>.test.ts` operands to the existing `bun test --isolate` call in `test:audit-satellite-network`, after the `./.claude/skills/test-audit-satellite-network/test/` directory operand. `run-fixtures.ts &&` stays first. No flags added (files set own timeouts). Names, never a glob: `expandScriptFiles` only counts tokens that are files or directories; a glob would orphan the moved files and unwired-flag new ones.
- **D2** (design 3b, binding): the five files already wired elsewhere stay put — `landing-census.test.ts` (`test:landing-census`), `provider-ranking.test.ts`, `ranked-window.test.ts` (`test:satellite-content`), `site-design.test.ts`, `site-design-constraint.test.ts` (`test:homepage-design`). With named operands nothing runs twice.
- **D3** Own-child leak judgment, replacing the three machine-wide `/tmp` reads (answers the design's `Open for the plan:`). The only mint site is `mkdtempSync(join(tmpdir(), 'page-measure-'))` inside `mintBrowserRuntime`; own-child artifacts therefore land under the child's `TMPDIR` (real dirs), the fake `XDG` (pm- links), or — under a `/tmp`-mint defect — the path the child itself reports.
  - **D3a** long-TMPDIR test: drop the `tmpPmEntries` before/equal pair. The child already asserts `real` starts under its padded TMPDIR and removes link+real in `finally`. Parent parses the child's `LAUNCHED {link, real, pid}` line (asserted present) and asserts both paths gone after the run; keeps the existing fake-XDG `pm-` assertion. This catches leftovers of a `/tmp`-mint defect too, because the reported paths carry the real mint location.
  - **D3b** XDG-refusal test: drop the `tmpPmEntries` before/equal pair. After each of the two child runs assert `readdirSync(tmp)` holds no `page-measure-*` entry. `mintBrowserRuntime` refuses on XDG before minting at HEAD, so a correct child mints nothing; a mint-then-refuse defect leaves its dir under the child's own TMPDIR. A refuse-after-`/tmp`-mint variant cannot exist under D3's mint contract unless combined with the D3a-covered `/tmp` defect — the XDG check precedes the only `mkdtemp` call and TMPDIR is always set in this child env; traced reason, no case.
  - **D3c** post-mint-throw test: replace `[...tmpEntries(tmp), ...tmpEntries('/tmp')]` before/leaked sets with the registry boundary: read each `*.dirs` line under `join(tmpdir(), 'tamdoma-browser-dirs')` in the child before and after the second launch; the failed launch's registered dirs are `after - before` that still exist on disk, and must be none. The registry line is appended by the child's own `browserEnvTags` at `bc` launch, so attribution is exact and a mint under `/tmp` is still named. The existing `links` deep-equal on the fake XDG after `closeBrowser(other)` stays.
  - `tmpPmEntries` helper is deleted once its three uses are gone.
- **D4** Criterion 2's "exactly one script" gets a new case inside `verify-aliases.test.ts` — the file that already owns script-coverage: for each top-level `*.test.ts` of the libraries folder, count covering scripts across **all** `package.json` scripts (`bunTestInvocations` + `expandScriptFiles` per script body, not only `framework:verify` coverage) and assert the count is exactly 1. Red pre-wiring (11 files count 0), green post. Note for review: design's owned-surfaces names two files; the existing conflict tests cover only `framework:verify` coverage, so criterion 2a has no committed proof without this case — extending the guard's own test file is the smallest real boundary, not a scope conflict.
- **D5** Proofs per design: green run of the edited script from the repo root (sorted `Done in` lines pasted below), one temporary failing assertion in `build-record.test.ts` turning the script red (reverted before commit), the guard file run with `AKROGON_BASE=<merge-base>`, the runtime file run green beside a temporary `/tmp` churn loop (`while :; do d=$(mktemp -d /tmp/page-measure-churn-XXXXXX) && rmdir "$d"; done` — uncommitted setup, killed after the run), and each kept leak check shown red on temporary edits to `page-measure.mjs`/`browser-owner/index.mjs`, reverted before commit.
- **D6** Commit order: test commit first — `page-measure-runtime.test.ts` and `verify-aliases.test.ts` together, one `Test-Change:` trailer per file — then the `package.json` operand commit. The new guard case is intentionally red between the two commits (missing operands); recorded below as intended red.

## Checklist / waves

- **W1**
  - U-A (owns `.claude/skills/_shared/libraries/page-measure-runtime.test.ts`): apply D3a–D3c edits. Uses headless Chromium via child launches (shared browser test resource; sole member that uses it).
  - U-B (owns `.claude/hooks/tests/verify-aliases.test.ts`): add the D4 exactly-one case. No shared resource.
- **W2**
  - U-C (owns `package.json`): apply D1 operand append. Lands after U-A+U-B commit (tests-first order; its criterion-2 proof needs U-B's case committed).

Docs: no agent or human doc affected — the only doc mention of the script (`test-audit-satellite-network/SKILL.md:136`) names the script, not its operands; no doc names the libraries test files or `tmpPmEntries`.

## Verification

### Criterion 1 — script runs all 11 added files and goes red on a failing assertion

- Observation: real boundary is `bun run test:audit-satellite-network` from the repo root. Before: `bun test` output covers only the skill test directory. After: bun's per-file output/`Done in` lines name the 11 added files and every one passes; `run-fixtures.ts` still runs first. Product failure caught: an added file silently not run, or a failing assertion masked. Proof command (existing script): `bun run test:audit-satellite-network`. Red case: temporary `expect(false).toBe(true)` appended to a `build-record.test.ts` test → same command exits non-zero, then revert. Size: minutes (~205 s for the 11 + ~83 s existing). Rerun trigger: any edit under `.claude/skills/_shared/libraries/` or the script itself; rerun at merge via `framework:verify:core`. Restart boundary: the single script command.
- Condition trace: "runs every file no other script runs" → D1; covered by the run output plus the D4 case (a dropped operand flips the file's count to 0). "alongside the audit skill's own tests" → keeping the directory operand; a removal is caught by `findOrphaned` in the guard (audit test files were covered at base). "goes red" → the temporary-assertion run. "run-fixtures stays first" → traced: same `&&` segment, unchanged.

### Criterion 2 — exactly one script per top-level file; guard green

- Observation: boundary is the guard test file. Before (at HEAD): the 11 count 0. After: every top-level file counts exactly 1; `unwiredNewTests`/`findOrphaned` report empty. Product failure caught: a file run by zero or two scripts, or a glob breaking coverage accounting. Proof: `AKROGON_BASE=$(git merge-base HEAD origin/main) bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` (runner exists at base). Red case: same command on the un-wired `package.json` → new case red naming the 11 files with count 0. Size: seconds. Rerun trigger: `package.json` script edits, library test file add/rename; rerun at merge inside `hooks:selftest`.
- Condition trace: "exactly one script" → D4 case. "counts the added files as run" → named operands are real files, so `expandScriptFiles` counts them (verified in readiness.yaml proof 3). "nothing orphaned or unwired" → same run's existing expectations with `AKROGON_BASE` set. "no other script already ran an added file" → D2 + D4 count=1.

### Criterion 3 — runtime tests pass beside foreign `/tmp` churn and still fail on own-child leftovers

- Observation: boundary is `page-measure-runtime.test.ts` running real Chromium launches in a padded-TMPDIR child. Before: HEAD file fails beside foreign churn (B reproduced: post-mint-throw test lists only foreign `/tmp` paths). After: whole file green while a background loop creates/removes `/tmp/page-measure-churn-*`. Product failure caught: cleanup regressions on close, on XDG refusal, and between mint and return; a mint falling back to literal `/tmp`. Proof: `bash -c '<churn loop> & bun test --isolate ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts; kill %1'` from the repo root; plus the HEAD-file churn rerun for fail-before. Size: minutes (~90 s). Rerun trigger: edits to `page-measure.mjs`, `browser-owner/*.mjs`, or this test file; rerun at merge via the criterion-1 script.
- Red cases (temporary product edits, reverted before commit; each run through `akrogon run-check`, `--test-name-pattern` scoped):
  - C3-R1 close leaves runtime: remove `removeBrowserRuntime({ link: browser.runtimeDir, dir: browser.realDir })` in `closeBrowser` (`page-measure.mjs`) → long-TMPDIR test red via child `finally` and parent `LAUNCHED`-path asserts.
  - C3-R2 refusal leaves runtime: move `mkdtempSync(join(tmpdir(), prefix))` above the XDG check in `mintBrowserRuntime` (`browser-owner/index.mjs`) → XDG-refusal test red via the parent's `readdirSync(tmp)` assertion.
  - C3-R3 throw leaves runtime: remove `removeBrowserRuntime(runtime)` in the `catch` of `launchIsolatedBrowser` → post-mint-throw test red via registry-dir leftover.
  - C3-R4 mint under `/tmp`: `join(tmpdir(), prefix)` → `'/tmp/page-measure-'` in `mintBrowserRuntime` → long-TMPDIR test red via `real.startsWith(tmp)`.
  - C3-R5 fail-before: HEAD file, post-mint-throw test under the churn loop → red naming foreign paths.
- Condition trace: "pass beside foreign churn" → the churn run judges only own paths (D3), so foreign entries never enter the assertion sets. "still fail after close / refusal / throw / `/tmp` mint" → C3-R1..R4. "judge only what the test's own children created" → D3a reported paths, D3b own TMPDIR, D3c registry lines the child itself appended; foreign `/tmp` entries are unreachable in all three.

## Records

All runs through `akrogon run-check`; kept logs under `implementation/` in the leaf folder. Commits on the leaf branch: `b902689c6f` (test files, tests-first), `a4bae2b472` (package.json operands).

- C1 green: `check c1-green: 0` — `bun run test:audit-satellite-network`, 271 pass 0 fail, 23 files, 199.06 s; run output names all 11 added files plus the 12 audit-skill test files.
- C1 red: `check c1-red: 1` — same command with a temporary `expect(false).toBe(true)` in `build-record.test.ts`: 270 pass 1 fail, script exits code 1. Reverted before commit.
- C2 red: `check guard-c2-red-before: 1` — new exactly-one case at pre-wiring state names all 11 files `none`; 29 pass 1 fail.
- C2 green: `check c2-guard-green: 0` — `AKROGON_BASE=<merge-base>` run, 30 pass 0 fail; nothing orphaned or unwired, each top-level file exactly one script.
- C3 fail-before: `check churn-red-before2: 1` — HEAD post-mint-throw test red beside the churn loop, naming only foreign `/tmp/page-measure-churn-*` paths.
- C3 green: `check runtime-churn-green: 0` — edited file, 5 pass 0 fail in 33.75 s beside the churn loop.
- C3-R1 `check break-close-leak: 1` — `removeBrowserRuntime` dropped from `closeBrowser`: long-TMPDIR test red on surviving link (`[eval]:43`). Reverted.
- C3-R2 `check break-refuse-leak: 1` — `mkdtempSync` moved above the XDG check: refusal test red, own-TMPDIR assertion named `page-measure-euEyrA` and `page-measure-l5qqe9`. Reverted.
- C3-R3 `check break-throw-leak: 1` — `removeBrowserRuntime` dropped from the launch catch: post-mint-throw test red on surviving `pm-00f5d4c6` link. Reverted.
- C3-R4 `check break-tmp-mint: 1` — `join(tmpdir(), prefix)` replaced by `'/tmp/page-measure-'`: long-TMPDIR test red on `real dir escaped TMPDIR`. Reverted.

Suite-cost note (testing guide): bun prints per-test durations, not `Done in` lines; sorted slowest individual tests of the wired run — 34.3 s, 31.1 s, 30.0 s, 11.5 s, 7.2 s, 6.9 s, 5.7 s, 5.2 s, then under 5 s; total 199.06 s (was ~80–83 s before the 11 files).

Env note: this worktree had no `node_modules`; ran the configured `bun install --frozen-lockfile --backend=copyfile` (845 packages) before the first proof.

## Implementation notes (2026-11-13, slot A implement)

- The worktree shipped without `node_modules`; `bun install --frozen-lockfile --backend=copyfile` (the configured `setup`) is a prerequisite of every proof here. Refines D5's proof commands, changes none.
- `git interpret-trailers` reads only the final contiguous block of a commit message: multiple `Test-Change:` lines must sit adjacent with no blank line between them, or `requireTestChangeCitations` misses the earlier ones. Applies to the tests-first commit and any later `Test-Change` commit in check.fix.
- The two planned commits were amended together: the package.json operand change lives in `90ace7eabc`/`171c6733aa` (post-rebase), whose message says `test(libraries)` but carries both the wiring and the two `Test-Change` trailers; the net branch diff is exactly the three frozen paths.
