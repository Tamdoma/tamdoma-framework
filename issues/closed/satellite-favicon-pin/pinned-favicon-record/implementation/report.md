# Implementation report: pinned-favicon-record

Base: `fe67110ec` after the merge-stage rebase (the leaf implemented and reviewed on base `ff9c9a8ea`; B's merge applied the rebase and `git range-diff` showed all commits unchanged apart from SHAs).
Head: `de47ddc0e` after the second check.fix round (first repaired head `e41bfe664`, reviewed head `5bc7c6c6b`). Mode: subagents, one wave of 2 units.

## 2026-10-21 F4: exact merge-repair command record

Working directory for the targeted commands: `/home/ivan/.akrogon/worktrees/framework/pinned-favicon-record`.
Rejected base: `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`.
Rejected head: `64acbf724b5187651540f6a2ff1d54f062cf0356`.
Final repair base: `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`.
Final repair head: `de47ddc0ee7534b4345cd4b000f83398ce7ab943`.

The rejected merge invocation was `akrogon verify --attempt 4442d1bb-ce33-4ae4-9310-8c57908d55fd`, which ran this configured command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: exit 1, `test:render-satellite` reported 239 pass and 2 fail. The navigation child halted because site-4 linked a missing `/favicon.png`; the migration test expected `result.first.ok` true and received false. Full output: `check-verify-1792603586296-3673570.log` in this report's directory.

Recovered the targeted invocations from A's execution session `2026-10-21T16-41-29-360Z_01a15f56-d810-77a2-ad64-e58b94f192e3.jsonl`, rather than inferring flags from test output. Recovery evidence: `check repair4-B-command-recovery: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-repair4-B-command-recovery-1792604407947-3928800.log`.

Exact recorded targeted invocations (the display-only tail pipelines follow the log-keeping runner):

```sh
akrogon run-check --name fix-red-nav -- bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts 2>&1 | tail -12
akrogon run-check --name fix-red-upgrade -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renderer_upgrade migrates" 2>&1 | tail -15
akrogon run-check --name fix-green-nav -- bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts 2>&1 | tail -12
akrogon run-check --name fix-green-upgrade2 -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renderer_upgrade migrates" 2>&1 | tail -15
akrogon run-check --name fix-upgrade-final -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts 2>&1 | tail -25
```

The runner's kept exit statuses, not the display pipeline statuses, are the evidence:

| Run | Tree and result | Log in this directory |
|---|---|---|
| fix-red-nav | Rejected head, exit 1, navigation failure reproduced | `check-fix-red-nav-1792604038814-3873621.log` |
| fix-red-upgrade | Rejected head, exit 1, migration failure reproduced | `check-fix-red-upgrade-1792604041416-3874657.log` |
| fix-green-nav | Working-tree navigation repair later committed as `4e2d3aa18`, exit 0, 1 test / 150 assertions | `check-fix-green-nav-1792604111764-3881479.log` |
| fix-green-upgrade2 | Working-tree upgrade repair later committed as `de47ddc0e`, exit 0, targeted migration test | `check-fix-green-upgrade2-1792604137816-3891015.log` |
| fix-upgrade-final | Final committed repair head, exit 0, 15 tests / 213 assertions | `check-fix-upgrade-final-1792604217729-3902026.log` |

The earlier summary incorrectly grouped the two working-tree green runs under the final committed head. B reran both test files on the final committed head to make the final proof explicit, with the same base stated above:

```sh
akrogon run-check --name repair4-B-nav -- bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts
akrogon run-check --name repair4-B-upgrade -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts
```

- `check repair4-B-nav: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-repair4-B-nav-1792604438275-3933559.log`: 1 pass, 0 fail, 150 assertions, 9.09 seconds.
- `check repair4-B-upgrade: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon-pin/pinned-favicon-record/implementation/check-repair4-B-upgrade-1792604442675-3933561.log`: 15 pass, 0 fail, 213 assertions, 13.49 seconds.

These reproduce the rejected failing units using their existing runner. They do not replace the full merge receipt required at the next merge attempt. No product, fixture, test or proof command was changed for F4.

After this artifact repair, `akrogon verify` reused green receipt `9428db62-becf-43bc-9570-cd02c4db49ed` for unchanged tree `061e5201ec0c5c646a339126aefbea2613dfd277`. Head remains `de47ddc0ee7534b4345cd4b000f83398ce7ab943`.

## 2026-10-21 check.fix (B's F1, Handed to A)

- `f882bf00c` reverts `5bc7c6c6b`, restoring `render-fixture-run.ts` to base contents — F1: the locked design forbids extending that runner.
- `e41bfe664` repairs the fixture state through the runner's existing `--pin-version` option instead: both `--photo skip` callers (`favicon-e2e.test.ts` `fav-photo`, `operator-photos-e2e.test.ts` canned skip via a new `extraArgs` param on `runPhoto`) pin the archived recordless site-4 to 1.6.3. Same prior-build-record state the reverted runner branch produced, no machinery change. `Test-Change` trailers on both edited test files.
- Proofs rerun on `e41bfe664`: `check photo-fix-run: 0` (operator-photos skip), `check favicon-e2e-all-3: 0` (14/14), `check op-photos-all: 0` (4/4), `check fixtures-fix: 0` (audit suite), `akrogon verify` green (`verify leaf e41bfe664: green`).

## 2026-10-21 check.fix after red merge verify (B's F2, F3)

Rejected run `d98a9068` (merge attempt `4442d1bb`): `akrogon verify` on applied top `64acbf724` over tested base `fe67110ec` ran the configured command `flock … bun install … && akrogon guard own-modules && bun run framework:verify`; exit 1, `test:render-satellite` 239 pass / 2 fail — `check verify: 1` …/check-verify-1792603586296-3673570.log.

- F2 `site-nav e2e`: `site-4` (recordless 1.8.4 pin) halted `ICON_LINK_TARGET_MISSING` mid-render, so the child produced no result.json. Reproduced on rejected head: `check fix-red-nav: 1` …/check-fix-red-nav-1792604038814-3873621.log. Repair `4e2d3aa18` seeds real favicon records for the pinned sites (recorded pinned sites now rebuild their favicon — this leaf's own new behavior), keeping every navigation scenario and assertion.
- F3 `run-render-sites.test.ts` `renderer_upgrade migrates`: the 0.9.0 pin's recordless dist now halts `ICON_LINK_TARGET_MISSING` before comparison, so the helper returned early at `pin-old` expecting the old `favicon-assignment.json` network refusal. Reproduced: `check fix-red-upgrade: 1` …/check-fix-red-upgrade-1792604041416-3874657.log. Repair `de47ddc0e` seeds a record for site-3 into a cloned seed so pin-old renders its favicon and passes; `pinOld.ok` flips to `true`, all migration assertions unchanged. `render-fixture-run.ts` untouched.
- Rerun on repaired head `de47ddc0e`: `check fix-green-nav: 0` (site-nav 1/1), `check fix-green-upgrade2: 0` (upgrade-migrate), `check fix-upgrade-final: 0` (15/15 run-render-sites), and `akrogon verify` green — `verify cheap: 0` …/check-cheap-1792604248116-3905326.log, receipt `verify leaf de47ddc0ee7534b4345cd4b000f83398ce7ab943: green`. (One intermediate `check-green-upgrade` run failed ENOENT on the missing `07-build` dir — test-authoring slip fixed in-place before `fix-green-upgrade2`.)
- The `render-fixture-run.ts` line below now describes the reverted commit, kept as history of the reviewed head.

## Changed files and reasons

- `render-sites.ts` — removed `input.rendererVersion === RENDERER_VERSION` from `verifyFaviconRecord` and both `commitFavicon` calls in `renderSiteRecorded`; commit stays before `treeHash`; comment now states the record rule (D1, D5).
- `favicon-assign.ts` — `old-pin site` comment → `no record` (D5).
- `audit-core.ts` — new `verifyIconLinks` halts `ICON_LINK_TARGET_MISSING` for local `rel="icon"` hrefs resolving outside dist / to a missing or non-file target / unparseable percent sequences; called from `runPerSiteStrict` only when `verifyFavicon` returns null (recordless site), preserving recorded-site `FAVICON_RECORD_MISMATCH` precedence (D2–D4). `sep` imported; `verifyFavicon` docblock updated.
- `audit-core.ts` `failPerSite` — rewrites `audit.log.json` at `log_path` after the `08-audit.failed.event-N` rename so the declared operation log stays readable at its handoff path (worker U2's correction; the criterion-4 e2e reads it).
- `audit-core.ts` `verifyIconLinks` — skips `//` protocol-relative hrefs (my fix after worker land: `//host/icon.png` is external and must be skipped per criterion 5).
- `quickref.md`, `per-site.md` — `ICON_LINK_TARGET_MISSING` row/bullet (D3).
- Tests (planning-era commit `8e77f33d7`): new pinned-record + recordless-pin e2e cases, extended `fav-oldpin`, two `icon-link` fixture cases, `writeSiteDist` favicon placeholder.
- `render-fixture-run.ts` — reverted to base contents by `f882bf00c` (F1). On the reviewed head it pinned held-out archived sites to 1.6.3 in the `--photo skip` baseline; that preparation now happens at the two skip callers via `--pin-version`.
- `site-nav-e2e-run.ts` — seeds `favicon-assignment.json` records for its six 1.8.4-pinned sites (SHAPES/ACCENTS order per index, site's brand letter, shared draw library for svg/png shas): the 1.8.4 bundle's `/favicon.png` links now resolve through rebuilt recorded favicons, while archival keeps these sites out of the held comparison (F2).
- `run-render-sites.test.ts` — `runChild` accepts a seed override; the `renderer_upgrade migrates` test clones `SEED` and writes a `favicon-assignment.json` for site-3 (same draw recipe), and `pinOld` now asserts `ok` because the recorded site rebuilds its favicon on the 0.9.0 pin rather than refusing (F3). `render-fixture-run.ts` stayed untouched per the locked boundary.

## Waves and workers

- U1 `brief-1.md` → worker commit `adf90fcc` cherry-picked as `46acb085b`; targeted `pinned`-record e2e green on its worktree.
- U2 `brief-2.md` → worker commit `4a00e69f` cherry-picked as `aa91a434d`; targeted `icon-link` fixtures, recordless e2e, fav-mismatch and a full fixture run green on its worktree.
- A's lane fix `ca956591c` (`//` skip) + fixture repair `5bc7c6c6b` (later reverted per F1; equivalent state now prepared by caller args in `e41bfe664`).
- Both worker worktrees removed. One regression found and fixed: `favicon-e2e photo-gate` red → root cause was fixture state (archived recordless site rendering on current renderer), repaired by pinning it to 1.6.3 — not a product defect.

## Proof results (committed head `de47ddc0e`; `favicon-e2e-all-3`/`fixtures-fix` logs ran on `e41bfe664` before the merge rebase — content identical by range-diff — and the repaired-head runs are `fix-green-nav`, `fix-green-upgrade2`, `fix-upgrade-final` plus `cheap` @1792604248116)

| Criterion | Command | Result |
|---|---|---|
| 1 | `bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` (`recorded site pinned to 1.8.4`) | pass — `check favicon-e2e-all-2: 0` …/check-favicon-e2e-all-2-1792602722288-3442793.log (~10 s) |
| 2 | same file, `1.6.3` oldpin test (extended) | pass — same log |
| 3, 4 | same file, `recordless site pinned to 1.8.4` | pass — same log (`ICON_LINK_TARGET_MISSING` in audit log, no record allocated) |
| 4, 5 | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (two `icon-link` cases + full suite) | pass, 165 PASS / 0 FAIL — `check fixtures-full: 0` …/check-fixtures-full-1792602783959-3445676.log |
| 6 | same suite, `FAVICON_RECORD_MISMATCH halts the per-site audit` | pass — same log |

- `akrogon verify` on `de47ddc0e`: green — `verify cheap: 0` …/check-cheap-1792604248116-3905326.log, receipt `verify leaf de47ddc0ee7534b4345cd4b000f83398ce7ab943: green`. Earlier green receipt on `e41bfe664`: `verify cheap: 0` …/check-cheap-1792603289224-3661550.log.
- Pre-fix red evidence (planning): `check icon-link-cases-2: 1` …/check-icon-link-cases-2-1792601670032-3375475.log; `check favicon-e2e-pinned-2: 1` …/check-favicon-e2e-pinned-2-1792601695146-3377543.log.
- Pick-stage checks: `check u1-pick-check: 0`, `check photo-skip: 0`, `check favicon-e2e-all: 1` (the regression that produced `5bc7c6c6b`).

## Known limitations

- None. All done-criteria proven green on the committed head.
- Noted for review: `verifyIconLinks` scans index pages first so the halt names the site's index page; every dist HTML file is still scanned. `failPerSite` now re-writes `audit.log.json` post-rename — a behavior addition beyond plan D2/D3, kept because `log_path` is the declared handoff output the criterion-4 proof reads.

## Unverified criteria

None.
