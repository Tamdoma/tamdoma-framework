# Final-shape check: merge-suite-truth / replay-consumer-cost, slot B

Checked 2026-11-23 on HEAD `cd021adb3d`, bun 1.4.5. One defect, in a done-criterion. The shim works on all three tests.

## D1. Done-criterion 2 cannot see the one write path the shim opens

The criterion reads: `node_modules/js-yaml/package.json` exists and `git status --porcelain` is unchanged. The Pitfalls line counts "a consumer write landing in the checkout" as removed by it.

- With the shim, the consumer reaches the checkout only through the `node_modules` link. `.gitignore:9` ignores `node_modules/`, so `git status --porcelain` stays unchanged whatever is written there.
- One file existing shows one package was not deleted. It shows nothing about writes elsewhere in the folder.

Change needed: the criterion also takes a marker before each run and requires `find node_modules -newer <marker> -not -type l` to print nothing after it. It holds today (probes below).

## Probes (free, local, no checkout edit, scratch removed)

Shim used in all three: `install` runs `ln -s <root>/node_modules node_modules`, every other call execs the real bun, each call logged.

- **T1, dirty checkout.** Scratch copy of `capture-review.test.ts` with the shim folder first on the spawn's `PATH` and the preload as it is. Result: 1 pass in 2.2 s. Shim calls: 1 `install`, 9 consumer scripts. `git status --porcelain` unchanged, `find node_modules -newer` empty.
- **T2, clean tree.** `git clone --local --no-hardlinks` of HEAD into scratch, a real `bun install --frozen-lockfile` there, the shim written into `prepareRoots`' existing `bin` (`capture-failure-mode.test.ts:121-124`), committed in the clone only. Result: 1 pass, 21 expects, 1.7 s (2.4 s before the shim). Shim calls: 2 `install`, 2 `validate-handoff.ts`, 2 `release-session-lease.ts`, so the clean branch ran. The clone stayed clean, its `node_modules/js-yaml/package.json` exists, `find -newer` empty.
- **T3, dirty checkout.** A's P-shim command repeated with the write check. Result: exit 0, no plan folder left, `find node_modules -newer` empty. The shim sees only the `install` call here, because print-plan's consumer scripts do not go through `bun` on `PATH`.

## Checked, no defect

- Evidence cleanup removes the link and not its target: `cleanup` uses `fs.rmSync(evidenceDir, { recursive: true, force: true })` (`capture-shared.ts`, `cleanup`).
- T2 has one driver spawn site, `spawnChild` with `prepareRoots`' env (`:147-149`), so one `PATH` entry covers it.
- No step in the three chains runs `git status` inside the consumer, so the untracked link there affects nothing.
- A real frozen install still runs before every merge verify (`issues/config.yaml:3`).
