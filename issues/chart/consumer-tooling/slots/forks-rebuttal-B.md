# Rebuttal, slot B: consumer-tooling (three forks)

Code read at HEAD cd021adb3d on 2026-11-24. Only the three merged files were read from `slots/`. Probes ran in the session scratch folder on Bun 1.4.5. No `.env` read, no VPS or Cloudflare call, no tracked file changed.

## list-mode

### Differ

L1. Where the list fact lives: I hold provenance.

- `integrations/seo-spider/shared.ts` `executeCrawlAndFetch` calls `writeManifest` and then `writeLatestPointer` after both branches. The manifest is rebuilt locally on every pull, including `--skip-crawl`.
- In the skip branch the only record that comes from the run itself is `provenance.json`, which `stageSkippedRun` reads from the staged copy. A field that exists only in the manifest has no source there except the CLI flag or an older local manifest. The CLI flag is the hole in the consumer's diff. An older local manifest is absent on a machine that never pulled the run.
- So the field must be in provenance for the pointer rule to hold. The manifest copy is derived from it.

L2. Builder test: I hold dropped.

- INTAKE.md, the consumer's diff, builder test: it asserts `--crawl-list 'C:\data\crawls\example-com\run-id\list\urls.txt'`. T1 asserts the same string through the real wiring. Signpost 5a deletes the second proof.

### Merged line I did not write

L3. "one `framework:update --overwrite` there, which now loses nothing (A,B,C)". My note said only that one overwrite is needed.

- `run-factory-update.ts`, the local-edit stop: `--overwrite` is one flag for every local edit and every shared-root stop, not for chosen files.
- "Loses nothing" holds only when the seed's diff is that consumer's whole stop list. Smallest fix: the operator step is "run without the flag, confirm the stop list names only the seo-spider files, then run with `--overwrite`".

## tool-install

### Differ

T1. Install on `failed`: I hold yes, and it needs the removal that A and C propose.

- Probe: after deleting a file inside an installed package, `bun install --frozen-lockfile` printed "no changes" and did not restore it. A damaged install is repaired only when `node_modules` is removed first. Without an install on `failed`, the operator has to work that out from the stderr text. Today's `failed` halt names no command.
- C's first worry, a clobbered test shim: removed when the removal sits inside the passed-in installer (T3). A test's installer then removes nothing.
- C's second worry, a masked environment defect: the second probe still fails and the halt carries its stderr and the install output. The cost is one reinstall from Bun's cache per run while the defect lasts.
- The rule also gets shorter: any status other than `ok` runs the one installer, and the status only shapes the final halt.

T2. Concurrency: no lock. This replaces my blind note's probe.

- A's grep answered the probe: no pages deploy lock exists.
- `.claude/hooks/infrastructure/session-lease.ts`, header and `isLeaseScoped`: one orchestration lease per checkout, and a skill dispatched with a handoff is lease-scoped. Two walks cannot deploy from one checkout at once. I did not trace an operator starting two deploy scripts by hand.
- A race needs both processes to see a status other than `ok`. The worst result is one process halting with the install output. With T1 the next run repairs it.
- An O_EXCL lock adds a stale-lock state after a crash, with its own halt and clearing rule. That is a new failure class to guard a rare, self-healing one.

T3. Test seam: I hold the passed-in installer. C's guard does not replace it.

- With the manifest-presence guard alone, the criterion "a failed install ends in one halt that carries the install output" has no proof without a network call or a real failing install.
- New fact for the door. Probe: `bun install --cwd <folder>` with no `package.json` in the folder installs the nearest parent project (it wrote `node_modules` and `bun.lock` in the parent). With none above, it fails at once with "Bun could not find a package.json file". So without a seam or a guard, the missing-binary fixture depends on what sits above `os.tmpdir()` on the host.
- In the product the tool folder's `package.json` is a tracked file in every release, so I add no guard. If the door keeps C's guard for the parent-install case, it is an addition to the seam, not a substitute.

### Pitfall removal I think is wrong

T4. "`project-wrangler.fixtures.ts` ... is rewritten to the self-install property (C)" together with my "the existing real-install test becomes the self-install proof". Taken together these keep two network installs for one property. I revise my own note.

- `dev-cf-pages-deploy/test/deploy-core.test.ts`, test "the named install command installs the real 4.54.0 pin from another directory": it generates its own lock, and its comment says "the shipped files' frozen install is proven by criterion 4's consumer".
- `admin-factory-update/test/project-wrangler.fixtures.ts`, header, C4: it installs from the shipped manifest and lock in a consumer copy. `test/run-fixtures.ts` in that folder runs the fixture scripts.
- Smallest fix under signpost 5a: the fixture's C4 half becomes the one real proof of the self-install, over the shipped files. The `deploy-core.test.ts` test is deleted, because the named command it tests no longer exists.

### Merged line that overreads my fact

T5. "the updater's three files import only Node built-ins (B), so the updater keeps its own." My fact shows the updater must not gain a package import. A shared file with built-ins only would keep that. The conclusion still holds for a different reason: `runInstall` inherits stdio and exits the process, and the runner must capture the output for its halt. One function for both would need a mode flag.

## root-install

### Merged lines that state more than was observed

R1. "the Skill and Agent hooks (settings `onFailure: block`) cannot load `js-yaml` and stop a walk at its first dispatch ... (B,C)".

- My probe showed the Skill hook exits 1. It did not show the host blocking the call. The source for the block is `.claude/hooks/pretool/pretool-agent.ts`, the comment above `main().catch`: "Hosts below 2.1.295 ignore `onFailure: "block"` and treat exit 1 as allow". `LIVE_SKILL_HOST_VERSION_FLOOR` in `hooks/infrastructure/effort-guard.ts` is 2.1.295. So the Skill stop holds on supported hosts, by the repository's own account, not by observation.
- The Agent hook is a different case. It loads without `js-yaml` and refuses through its own catch. My probe hit an invalid payload before that path, so I did not observe it with a missing package.
- The pick does not depend on this stop. The first package import in any script fails at once either way. Smallest fix: the leaf states the hook stop as expected, with one handoff probe in a scratch consumer copy.

### Pitfall with no removal

R2. "Write/Edit hook has no `onFailure: block`; in an uninstalled checkout writes are unchecked until the install". The merge records it and drops the removal. This is the one place where (a) is worse than today, because today the same hook validates from the global cache.

- The same comment in `pretool-agent.ts` confirms that exit 1 is treated as allow, so the gap is real for the Write/Edit and Bash entries.
- My removal: the Write/Edit entry in `.claude/settings.json` gets `onFailure: "block"`. `hooks/tests/hook-runtime-overhead.test.ts` gives the reason the Skill entry has it: "so a hook timeout or failure blocks the Skill call (issue #337)". The Bash entry stays open so the install can run. It is a hard safety guard, so signpost 4a allows it.
- If the door does not take it, the leaf records the gap as accepted in words.

R3. "A consumer that edited `bunfig.toml` meets the updater's local-edit stop once (B,C)". My note said more, at low confidence, and the merge dropped it.

- `run-factory-update.ts`, the comment above `diskText`: "Consumer registry config read for staging (N1)". `root-files.ts` `buildStagedLock` copies the on-disk `bunfig.toml` into its staging folder. The updater expects a consumer to keep registry settings in this file.
- Such a consumer is stopped on every update, not once, and `--overwrite` deletes their registry lines.
- That is true today for any change to the file. This leaf is the first to ship one. Removed by a probe before handoff: check whether either consumer has a local `bunfig.toml` edit. If one does, the door needs a decision on who owns the file (signpost 1a).

### Differ

none
