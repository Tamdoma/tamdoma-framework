# Plan: route-buckets-disposal

Slot A, plan.synthesis, 2026-11-19. Worktree `/home/ivan/.akrogon/worktrees/framework/route-buckets-disposal`. Base `f491e9678f308cae631c51e3f430026684ea8f06` (head equals base at planning). bun 1.4.4.

## Read-first

- `.claude/skills/dev-build-emdash/test/route-buckets.test.ts`: the only owned file. Five cases, deadlines 60 / 300 / 180 / 180 / 300 s, `trackScratch` + `afterEach` removal under bun's 5 s hook default.
- `.claude/skills/dev-build-emdash/test/helpers/index.ts:24`: `copyFixture(name, scratchRoot)` makes `mkdtemp(<scratchRoot>/<name>-XXXX)` and copies into `<root>/<name>`; the removable unit is `path.dirname(dest)`.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts:560`: `bun install --backend=copyfile` inside the copy (cases 2 and 5), the slow-removal source. Install failure throws `WRITE_PROFILE_FAILED`, exit 1.
- `package.json:222`: `test:emdash-routes` = `bun test --isolate` over route-buckets, served-rest-routes, add-offer-sitemap.
- `issues/closed/verify-flake-repairs/kit-fixture-dispose/plan.md` (D3, D3a): precedent shape, removal in each test's own `finally`, never module scope.
- `learnings/LESSONS.md:225` (source-regex hook pins go red on restructure, so no source pin here), `:273` (read per-case results from junit, not console lines), `:213` (bun test never runs exit handlers), `:61` (`./` path prefix).
- `docs/reference-index.md`, `.claude/guides/testing.md`: no route-buckets content (grep empty).

## Interfaces

- `copyFixture(name: string, scratchRoot: string): Promise<string>` returns `<root>/<name>`.
- `rm(path, { recursive: true, force: true })` from `node:fs/promises`.
- `bun test --isolate --reporter=junit --reporter-outfile=<f> ./<file>`: junit `<testcase time=…>` with `<failure type="TimeoutError" message="test timed out"/>` for both hook and test timeouts (observed at base).
- `systemd-run --user --scope -p CPUQuota=15% <cmd>`: works on this host (probed).

## Decisions

- **D1. Removal shape (answers the design's open question).** `trackScratch`, `scratchParents` and the `afterEach` hook go, and `afterEach` leaves the import. One file-local function `removeFixtureCopy(projectDir: string): Promise<void>` runs `rm(path.dirname(projectDir), { recursive: true, force: true })`. Each of the five cases becomes `const projectDir = await copyFixture(...); try { <existing body unchanged> } finally { await removeFixtureCopy(projectDir); }` inside its existing deadline. Reason: no module state shared across cases, the removal path is written once, and each case owns its copy as in kit-fixture-dispose.
- **D2. Removal lives inside the test callback.** Never a module-scope `finally` (precedent D3a: that removes before the registered body runs).
- **D3. Expectations and deadlines unchanged.** No hook timeout raise, no retry, no global timeout change (merge-gate operator rule). `served-rest-routes.test.ts` and `add-offer-sitemap.test.ts` are not touched.
- **D4. Criterion-1 junit reading.** Per case: a `TimeoutError` failure whose junit `time` is below that case's own deadline is a hook timeout, and the console line `a beforeEach/afterEach hook timed out` corroborates it. A failure at or past the case's own deadline is a test timeout, which the brief excludes. Head passes when no case has a hook timeout.
- **D5. Criterion-2 assertion failure without an edit.** The run sets `BUN_CONFIG_REGISTRY=http://127.0.0.1:9/` and an empty `BUN_INSTALL_CACHE_DIR`. `bun install` inside write-profile and `emdash seed --validate` then fail, so cases 2, 3 and 5 fail by `expect` (exit code / `not.toContain("FAILED")`). Cases 1 and 4 pass. That gives passing and assertion-failing cases in one committed-file run. The listing check fails on any entry: `sh -c 'L=$(find "$1" -mindepth 1 -maxdepth 1); printf "%s\n" "$L"; test -z "$L"' _ $R`.
- **D6. No new test file, no test commit.** The owned file is itself the product, and the design forbids a committed child-process witness. Criteria are proven by recorded runs of the committed file. There is no `Test-Change` trailer because there is no planned test commit.
- **D7. Base proofs taken at planning.** Head equals base here, so the base throttled run below is the base proof on committed code. The head runs happen in the implement pass after the D1 commit.

Brief and design agree. No conflict note.

## Criteria → observations

| # | Boundary and observation | Before / after | Failure it catches | Command (through `akrogon run-check`) | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1a | Real bun runner, file alone under 15% CPU. Junit per case (D4) plus console | Base: case 2 hook timeout. Head: no hook timeout | A 5 s hook deadline failing slow `node_modules` removal | `systemd-run --user --scope -p CPUQuota=15% bun test --isolate --reporter=junit --reporter-outfile=$J ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts`, then `cat $J` | ~1.5 min | any edit to route-buckets.test.ts |
| 1b | Configured script, unthrottled | Base: 15 pass. Head: must pass | The edit breaking a case | `bun run test:emdash-routes` | ~1.5 min | same |
| 2 | Real runner under private `TMPDIR`, cases pass and fail by assertion (D5). Then listing of `TMPDIR` | Head: listing empty | A copy left when a case fails, or removal placed in the body instead of `finally` | `R=$(mktemp -d); C=$(mktemp -d); env TMPDIR=$R BUN_INSTALL_CACHE_DIR=$C BUN_CONFIG_REGISTRY=http://127.0.0.1:9/ bun test --isolate ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts` (exit 1 expected: 2 pass, 3 fail), then the D5 listing check (exit 0 required) | ~10 s | same |

Criterion 2's case-run exit 1 is by design. Its proof is the listing check. Both kept logs go in `implementation/report.md`.

### Checked conditions

- **C1, removal inside the case's own deadline (criterion 1, D1).** It is broken if any removal stays in a hook. Case: the base throttled run, which is the hook form. Red recorded below. Head proof is row 1a.
- **C2, copy removed when a case fails by assertion (criterion 2, D1).** It is broken if removal sits after the body instead of in `finally`. Case: D5 run plus listing. A temporary edit (afterEach deleted, `rm` appended at the end of each body) was shown red, then discarded. Red recorded below.
- **C3, copy removed when a case passes (criterion 2).** The same run covers cases 1 and 4. The violation edit left no copy from them, which shows the run separates the two paths.
- **C4, removal does not run before the body ends (D2).** Traced: the body's work is `Bun.spawnSync` plus awaited `Bun.write` and `copyFixture`, with no un-awaited promise, and the `finally` is inside the awaited test callback. It cannot break while D2 holds. Rows 1b and 2 would fail if a copy vanished mid-body (later `readFileSync` throws).
- **Not claimed (brief):** a case killed by its own timeout, and `copyFixture` throwing after `mkdtemp` (root untracked at base and head alike, unreachable with `TMPDIR` outside git).

## Planning red record

- `c1-base-throttled-15`: exit 1, `implementation/check-c1-base-throttled-15-1795117633508-3284256.log`. Case 2 `(fail) ... [31116.16ms]  ^ a beforeEach/afterEach hook timed out for this test.` Junit: case 2 `time="31.116162"` (deadline 300 s) with `TimeoutError`, so it is a hook timeout by D4. The other 4 cases pass. CPUQuota 15 was enough, so no other quota is needed.
- `c2-base-assert-fail`: exit 1 (2 pass, 3 fail by `expect`), `check-c2-base-assert-fail-1795117680512-3346739.log`. `c2-base-listing`: empty, `check-c2-base-listing-1795117680672-3348750.log`. Base removes on failure via `afterEach` when unthrottled, which confirms D5 produces the planned case mix.
- `c2-violation-body-removal`: temporary edit with the hook deleted and `rm` at the end of each body. Exit 1, same 2 pass / 3 fail, `check-c2-violation-body-removal-1795117699897-3351841.log`. `c2-violation-listing` printed `fixture-root-routes-hVDhLk`, `fixture-root-routes-RbDU5V`, `fixture-GnTraJ` (exactly the 3 failed cases). `c2-violation-empty-check`: exit 1, `check-c2-violation-empty-check-1795117717747-3358574.log`. The edit was discarded with `git checkout`, and the tree is clean.
- `c1-base-unthrottled-script`: exit 0, 15 pass across 3 files, 94.96 s, `check-c1-base-unthrottled-script-1795117816453-3359687.log`.

Log paths are under `implementation/` in this leaf.

## Waves

Serial-solo. One unit, so A implements without workers.

- **Wave 1, U1.** Owns `.claude/skills/dev-build-emdash/test/route-buckets.test.ts`. Shared test resource: none (private `TMPDIR`, local scratch). Depends on: none. Apply D1 and D2, commit, then run rows 1a, 1b and 2 on the committed head and record them in `implementation/report.md`.

Docs: no agent or human doc is affected (grep of `docs/`, `.claude/guides/`, and dev-build-emdash docs for route-buckets is empty).

## Env, grants, credentials

The design names no credential, `akrogon status` shows no `Missing:` line, and there are no grants, paid calls or live actions.

## Open limitation

At 15% CPU a case may exceed its own deadline at head. D4 excludes that case from criterion 1, and the report must name it if it happens.
