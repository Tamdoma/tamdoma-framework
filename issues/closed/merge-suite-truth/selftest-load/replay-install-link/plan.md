# Plan: replay-install-link

Source: brief.md + design.md (fork `issues/chart/merge-suite-truth/forks/replay-consumer-cost.md`, pick O1 link-install shim). Standing-design reading: no test is added; the three tests stay proofs of what they prove; the helper is temporary setup replacing a cost, so no red-first case applies. Criteria 2–3 are report evidence taken around the runs.

## Read first

- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer` spawns `bun install --frozen-lockfile` by name with `cwd` = consumer root and env copied from `process.env` (PATH kept); throws on non-zero exit.
- `.claude/workflow/scripts/lib/phase-capture.ts:179-196` — `spawnBun` spawns `bun` by name with `env: consumer.env`; every post-install consumer script resolves through the same PATH.
- `.claude/hooks/tests/_concurrent-writer-helper.ts` — `_*-helper.ts` precedent.
- `issues/chart/merge-suite-truth/forks/replay-consumer-cost.md` — P-shim, P-shim-all, P-decoy records (probe limits noted below).
- `learnings/LESSONS.md` — 2026-09-13 fixture-shim exec bit (`chmod 0o755`, `writeFile` yields 0o644); 2026-09-13 `bun test` needs `./` prefix.
- `package.json` `framework:verify:cheap` / `hooks:typecheck` (`tsc -p tsconfig.hooks.json`, includes `.claude/hooks/**/*.ts`).

## Decisions

- **D1 — Helper** `.claude/hooks/tests/_linked-install-helper.ts` exports `writeLinkedInstallShim(folder: string): void`. It `mkdirSync(folder, { recursive: true })`, writes `<folder>/bun` mode `0o755`:

  ```sh
  #!/bin/sh
  if [ "$1" = "install" ]; then
    ln -s "<checkoutRoot>/node_modules" node_modules && exit 0
    exit 1
  fi
  exec "<process.execPath>" "$@"
  ```

  `<checkoutRoot>` is `resolve(import.meta.dir, '../../..')` embedded at write time, quoted — survives spaces (design correction C2). `ln` failure exits 1 so a failed link is loud inside `createReplayConsumer`, never silent. `install` matches only as first argument, exactly the `Bun.spawnSync(['bun','install','--frozen-lockfile'])` call shape; the shim intercepts the arg vector, so the decoy log (separate proof channel) still sees the real bun's `install` line only when the shim is absent.

- **D2 — T1** `capture-review.test.ts`: `const shimBin = join(scratch, 'bin')`, `writeLinkedInstallShim(shimBin)` inside `try` (removed with scratch by `rmSync`), spawn env `PATH: shimBin + delimiter + (process.env.PATH ?? '')`, drop `BUN_INSTALL_CACHE_DIR`, drop `homedir` from the `node:os` import, add `delimiter` to the `node:path` import, delete the trailing install-load comment. Preload unchanged.

- **D3 — T2** `capture-failure-mode.test.ts`: in `prepareRoots`, after the `claude` stub `chmodSync`, call `writeLinkedInstallShim(bin)` — the existing `bin` already prefixes `PATH` for spawned runs, and roots written by spawn-free witnesses are removed by `drainPending`. Delete `realBunCache`, the `cache` local, the `BUN_INSTALL_CACHE_DIR` env spread, and both cache comments (`prepareRoots` block + the realBunCache-adjacent line); update the file header sentence so `bin` names both the stub `claude` and the `bun` shim.

- **D4 — T3** `satellite-live-replay-cases.test.ts`: in the print-plan test, `const shimBin = path.join(scratch, 'bin')` (under `tmpdir('replay-print-plan-')` scratch — answers the design's open question: removed with the scratch by `afterAll`), `writeLinkedInstallShim(shimBin)`, spawn env gains `PATH: shimBin + path.delimiter + (process.env.PATH ?? '')`, delete the trailing selftest-in-core install comment.

- **D5 — Verification is report evidence, not new tests.** Criteria are proven by decoy-PATH runs plus checkout-untouched checks recorded in `implementation/report.md`. No criterion needs new proof machinery: every proof command is `bun test` plus `find`/`git status`/`grep` on paths that exist.

- **D6 — Untouched surfaces.** `createReplayConsumer` and every product script stay unchanged (locked). 300 s/480 s limits stay (Off route M3). `satellite-replay-consumer.test.ts` keeps pinning the real `install --frozen-lockfile`.

## Checklist / waves

| Wave | Unit | Owned paths | Prereq |
|---|---|---|---|
| 1 | U1 helper | `.claude/hooks/tests/_linked-install-helper.ts` | none |
| 2 | U2 T1 edit | `.claude/hooks/tests/capture-review.test.ts` | U1 |
| 2 | U3 T2 edit | `.claude/hooks/tests/capture-failure-mode.test.ts` | U1 |
| 2 | U4 T3 edit | `.claude/hooks/tests/satellite-live-replay-cases.test.ts` | U1 |

U2/U3/U4 own disjoint files, share no test resource, so they share wave 2 (3 units max).

Docs affected: none — grep finds no doc/agent referencing these tests' install behavior; only the deleted in-file comments change.

## Verification (report evidence)

Precondition: run `bun install --frozen-lockfile --backend=copyfile` in the worktree first — the checkout's `node_modules` is the link target and `node_modules/js-yaml/package.json` must exist. Leaf commits must land before T2's run (a dirty worktree makes T2 assert the refusal branch instead).

- **C1 (install cost removed)** — for each of the three files, one run of `bun test ./.claude/hooks/tests/<file>` launched by absolute bun path with a decoy folder first on outer PATH; the decoy `bun` appends `"$@"` to `<decoy>/log` and execs the real bun. Expect: test passes; `log` holds no `install` line (`[ ! -f log ] || ! grep -q install log`). Boundary: real spawn env of each driver. Catches: silent shim fallthrough (non-executable, wrong env object, PATH ordering — P-decoy showed a non-executable shim is skipped silently). Size: minutes. Rerun trigger: edits to helper or test files. Base side: P-decoy (fork record, HEAD cd021adb3d = this leaf's base) already logged `install --frozen-lockfile` without the shim; cite it in the report, no new base run.
- **C2 (checkout untouched)** — `touch /tmp/replay-link-marker` before each run; after it `find node_modules -newer /tmp/replay-link-marker -not -type l` prints nothing, `node_modules/js-yaml/package.json` exists, `git status --porcelain` equals the pre-run value (clean). Size: seconds per run.
- **C3 (T2 clean branch)** — `test -z "$(git status --porcelain)"` immediately before `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` passes; its output assertions include `claude exited 1` (the test's own clean-branch expects). Size: minutes.
- **C4 (structural cost)** — proven by C1's empty decoy `install` lines across all three files (four installs intercepted).
- **Typecheck** — `bun run hooks:typecheck` green (covers the helper and edited tests).

## Conditions traced (design conditions → what could break them)

- C1 "no `bun install` copy runs": broken by shim not first on PATH, non-executable shim, or `install` not matching argv[0] — caught by the decoy observation (red side recorded at base by P-decoy; leaf-side a regression would leave an `install` line in the decoy log). Broken by `ln` writing into the checkout — impossible: `ln` targets the shim's cwd, which `Bun.spawnSync` sets to the consumer root.
- C2 "checkout untouched": broken by cleanup following the link into `node_modules` — refuted by P-shim-all (`rmSync` removes the link, not the target) and re-observed by the `find` evidence each run. Broken by a consumer write landing in the checkout — consumer `.claude` is a real `tar` tree; the `find` plus `js-yaml` presence checks cover both deletion and writes through the link.
- C3 "clean-tree branch runs": broken by a dirty worktree at proof time — guarded by the pre-run `git status --porcelain` emptiness check itself; leaf commits land first.
- Shim recursion (shim execing itself): impossible — `exec` uses the embedded absolute `process.execPath`, never PATH lookup.

## Env

`akrogon status replay-install-link` shows no `Missing:` lines; `env_names` empty; no credential named by the design. No grants needed — all proofs are free local runs.
