# Implementation report: spawn-deadlines

Base: `5cb74c3c6002f12a5d463e5728dd5763cd828188`
Head: `0baff8780` (branch `spawn-deadlines`, rebased onto `origin/main` `279180f21`; refreshed AKROGON_BASE `4584cf7cb3f09041f99a22251b2fe2cf08342d7c`)

## Changed files (committed, lane)

1. `73e8d907a` — `package.json`: `--timeout=30000` (equals form) added to `hooks:selftest`, `test:cf-workers-deploy`, `test:render-satellite`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: `pinned Wrangler bundles ...` test gains third-argument `120_000` deadline covering both dry-runs.
   - Test-Change trailer: deploy-core.test.ts (deadline added per plan D6; no existing expectation changed).
2. `ac0349c33` — `.claude/hooks/tests/video-intake-optimizer.test.ts`: C8 hides the resolved binary path instead of the package dir (see defect below). **Dropped on rebase**: upstream `ffaa233f4` landed a stronger fix (isolated spec-root with symlinked deps), so the rebase dropped this commit as redundant; C8 coverage now comes from `ffaa233f4` on main.

`apply-change-routes.test.ts` is unchanged — the pinned-runtime re-run recorded zero failing children, satisfying criterion 3's "none failed" branch; the record is `apply-change-children-*.jsonl` in this folder.

## Defects found and fixed in-branch (brief clause B)

**C8 missing-dependency simulation broken in nested worktrees (red before, green after).**
`spawnSync('bun', [OPTIMIZER_SRC])` in C8 renamed `node_modules/ffmpeg-static`/`ffprobe-static` dirs and expected the child to exit non-zero. Leaf worktrees sit inside the registered checkout (`issues/worktrees/<slug>`), so Bun's `createRequire` walks ancestors and resolves both packages from `framework/node_modules`; the child exited 0. Both system Bun 1.4.2 and pinned 1.4.3-canary additionally auto-install missing packages into `~/.cache/.bun/install/cache`, a second bypass of dir-hiding. Evidence at base: a detached worktree at `/tmp` (no ancestor node_modules) passes C8 (`base-c8-test.log` rc=0); the same test fails in the leaf worktree (rc=1, `Expected: not 0`). Fix: hide the file the test's own `createRequire` resolves (`ffmpegPath`/`ffprobePath`); the child's `binaryPath` then throws the "no usable binary" error naming the package, on any checkout layout. No production code touched; assertions unchanged (non-zero exit + package named).

Fail-first: `(fail) ... C8 ... Expected: not 0` at base and in-leaf before the edit; `1 pass / 0 fail` after; full file `19 pass / 0 fail / 5.34s`.

## Done-criteria proof

**Criterion 1 — three scripts carry measured `--timeout` values.**
`grep -n 'test --timeout' package.json` → lines 8, 48, 194 only. Sizing source: `measurements.jsonl` — two measured runs per script on Bun revision `620b50f6abea3413a30235c5885bfe8cbffd592d` (devDependency `bun@1.4.2-canary.20261008.1`, `node_modules/.bin/bun` 1.4.3) with `/proc/loadavg` and `/proc/pressure/cpu` recorded per run. Loads during measurement: 17-85 (loadgen `yes` workers plus parallel suites). Floor rule `max(30000, 3 × max untimed test)`: untimed maxima 2.07 s (selftest), 0.06 s (cfdeploy), 0.93 s (render) → 30_000 everywhere. Deliberate-break check: `bun test --timeout=1 --isolate apply-change-routes.test.ts` killed 10 spawn tests (`5 pass / 10 fail`), proving the flag is the enforced floor; explicit per-test timeouts still override (e.g. `300_000` join-prep tests ran to 136 s green inside cfdeploy).

**Criterion 2 — deploy-core two-dry-run test inside a sized deadline.**
`bun test ./.claude/skills/dev-cf-workers-deploy/test/ -t "pinned Wrangler"` → `(pass) [1502.84ms]` under the new `120_000` deadline; both dry-runs ran including the expected missing-contract refusal (second spawn rc=1 as asserted). Measured halves (preload-instrumented spawnSync): bundle dry-run 635 ms, unresolved dry-run 645 ms (`deploy-core-spawns.jsonl`); deadline floor 120_000 per plan D6 covers cold bunx resolution.

**Criterion 3 — apply-change-routes re-run on pinned Bun with child start/exit recorded; none failed.**
PATH-wrapper shim (`.temp/spawn-deadlines/bin/bun`) logged every `bun` child: start_ns, end_ns, rc, argv, real_bun. Three recorded legs (`apply-change-children-{standalone,load,final}.jsonl`):
- standalone: 9 children, 15–18 ms each
- under load (load1 ≈ 60-85): 9 children, 41–59 ms each
- at landed head under `--timeout=30000`: 9 children, 23–47 ms
All children ran the pinned `node_modules/.bin/bun`. Zero timeouts; the 47-failure signature is the Bun 1.4.2 spawnSync stall class (bun-runtime-pin.test.ts), not child slowness — children are 1-3 s only if measured with the 5000 ms default including scheduler delay, which the 30 s floor now covers.

## Commands run (results pasted)

- `flock ... bun install --frozen-lockfile` — 619 packages, clean (lane + both worker worktrees + base worktree).
- `AKROGON_BASE=5cb74c3c6 sh -c 'bun run hooks:parity && bun run contracts:verify'` — exit 0; parity `23 pass / 0 fail`; `contracts: ok` with pre-existing `malformed outputs_written` warnings in test-audit-backlink-portfolio (unrelated, present at base).
- `bun run hooks:selftest` (new flag active) — `3491 pass / 0 fail / 22933 expect()` in 175.90 s pre-rebase (`selftest-final.log`) and 274.29 s post-rebase (`selftest-final2.log`, SELFTEST_EXIT=0). Wall: ~3–5 min.
- `bun test ./.claude/hooks/tests/video-intake-optimizer.test.ts` — `19 pass / 0 fail`, 5.34 s.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/ -t "pinned Wrangler"` — `1 pass`, 1.79 s.
- `PATH=.temp/spawn-deadlines/bin:$PATH bun test --timeout=30000 --isolate ./.claude/hooks/tests/apply-change-routes.test.ts` — `15 pass / 0 fail`, 479 ms; children log above.
- `bun run framework:verify` run 1 (pre-rebase, head ac0349c33) — **exit 1**, ~15.5 min wall, sole failure `test:motion-probe` (red at base; evidence `verify-evidence.md`).
- `bun run framework:verify` run 2 (post-rebase head 0baff8780, base 4584cf7cb) — **exit 0**, ~15.4 min wall, Bun.revision 620b50f6a, loadavg/pressure in `.temp/spawn-deadlines/verify-evidence2.md`; cfdeploy lane `Ran 352 tests ... [453.31s]` under `--timeout=30000`.

## Base-run outcome (resolved by upstream)

`test:motion-probe` was red in the first verify run with no cause in the leaf diff; identical failure reproduced at base `5cb74c3c6` (`base-motion-probe.log`) and the pass ended `failed`. During the block, `origin/main` landed `4584cf7cb` (fix(motion-probe): re-activate probe tab before scrolled snap; poll for post-scroll visibility — framework#220) and `ffaa233f4`+`0d45bb3fd` (C8-class fix — framework#221). Rebased the lane onto `origin/main`; `test:motion-probe` now exits 0 (`motion-probe: ok — probe records match playwright observations on 4 pages`), and the second `framework:verify` run exited 0 with all stages green (`verify-run2.log`, `verify-evidence2.md`).

## Worker returns folded in

- U4 (worker sa-1, commit dc8858af cherry-picked as 73e8d907a): package.json + deploy-core edits; `hooks:parity`+`contracts:verify` green in its worktree; no limitations.
- U4b (worker sa-2, commit a87a82df cherry-picked as ac0349c33): C8 repair; fail-before/pass-after pasted above; `hooks:typecheck` clean; noted limitation: the hidden-binary window (~250 ms per package) briefly removes the binary other in-flight tests could spawn — same hazard class as the original dir-rename, window kept tight.

## Docs

No doc changes needed (plan: none affected). The diff does not touch any file a doc names.

## Known limitations / unverified criteria

- Nothing blocking: post-rebase `framework:verify` is fully green.
- Child-timing evidence covers `apply-change-routes`'s 9 `bun` children only; other spawn sites were measured only through suite totals (floor sizing used untimed maxima from real logs, so coverage is adequate for criterion 1).
- The C8 hidden-binary window can flake a concurrently-spawning sibling that calls the real ffmpeg/ffprobe within ~250 ms; judged acceptable (same exposure as the original mechanism it replaces).
- `.temp/spawn-deadlines/` holds raw run logs (measure-*.log, verify-run.log, shim); gitignored, available until cleaned.


## Re-dispatch addendum (2026-10-10T16:53Z)

Re-entered implement after the failed move. `test:motion-probe` re-ran in the leaf worktree: identical `MISMATCH reveal/reveal-section after.visible: expected true, got false` — deterministic, load-independent, environmental at base (probe's `checkVisibility` false while `in_viewport` true; Playwright spec sees it visible). Tracked upstream as framework#220. No leaf mechanism touches it (leaf diff: package.json flags, deploy-core deadline, C8 binary-hiding). The base-run rule outcome stands: red on base `5cb74c3c6`, verified twice. C8 repair additionally resolves the mechanism tracked as framework#221 in-branch.

## Re-dispatch addendum 2 (2026-10-10T17:4xZ)

Re-entered implement a second time; `origin/main` had landed the fixes for both blockers. Rebased lane onto `origin/main` (new base 4584cf7cb): my C8 commit was dropped as redundant against upstream `ffaa233f4` (supersedes binary-hiding with isolated spec-root); final lane diff is `package.json` + `deploy-core.test.ts` only. Post-rebase results: `test:motion-probe` exit 0; `hooks:parity && contracts:verify` exit 0; `hooks:selftest` 3491/0 in 274 s; `framework:verify` exit 0 (~15.4 min, full stage set green). All done-criteria proven at head `0baff8780`.
