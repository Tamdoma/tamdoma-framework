# Proposed final shape: consumer-tooling (A's picks under full autopilot, 2026-11-24)

Corrections against the merged notes are marked [new] or [changed].

## list-mode (#799)
Pick (a). `pull --list <file>`, re-fit to HEAD's scratch staging.
1. The crawl script writes the list fact into `provenance.json` (list file base name, or null). `parseRunProvenance` validates it explicitly as an optional field read as null when absent; unknown keys stay refused. The manifest carries it. `executeCrawlAndFetch` skips `writeLatestPointer` when the run's provenance names a list, on fresh and `--skip-crawl` runs alike. [changed: provenance, C yields]
2. One `uploadToRunFolder(folder, localPath)` serves the profile and list uploads; the upload keeps the list file's base name and extension.
3. Refused before any local scratch folder or SSH call: `--list` with `--skip-crawl`, bare or empty `--list`, a path that is missing, not a file, or empty.
4. README line for `--list`, kept apart from `build-redirect-inventory.ts --url-list`.
Proof: pull-boundary cases through `setSeoSpiderRuntimeForTests`: T1 list pull (upload to `<run>\list` before the crawl script; `--crawl-list '<remote path>'`, no `--crawl '<url>'`; provenance names the list; existing `latest.json` byte-identical); T2 `--skip-crawl` of a list run leaves `latest.json` unchanged; T3 refusal table, zero SSH calls, no scratch folder. Existing approved-profile upload test proves the helper. No builder unit test. [C yields]
Operator step after release, in the reporting consumer: run `framework:update` without the flag, confirm the stop list names only the seo-spider files, then `--overwrite`. [changed: B L3] On the first list run, compare the manifest's `url_count` with the list's line count (Screaming Frog with a saved profile in list mode is not observed at charting).

## tool-install (#803 deploy half)
Pick (a), inside the pages skill's `assertWranglerVersion` (not the shared resolver).
1. Any probe status other than `ok` runs one install: print one line naming the tool folder and the pinned version, remove `<root>/node_modules`, run `bun install --frozen-lockfile --cwd <root>`, remove `node_modules` again if the install fails, probe again. A second non-ok probe halts (`WRANGLER_NOT_INSTALLED` for missing, `WRANGLER_VERSION_MISMATCH` for failed or mismatch) carrying the install output, the expected and the reported version and the probe's stderr. [changed: install on failed too, B; C dissents]
2. No install is attempted when the root holds no `package.json` (nothing to install from; `bun install --cwd` without one installs the nearest parent project, B probe); the existing halt fires. [new: C's guard]
3. The installer is a parameter of `assertWranglerVersion` with the real install as default, so the failed-install halt is proven without a network call. [B]
4. `run-network.ts` calls it once before the reconcile loop on a real run; a tool fault is one halt with no per-site failed ledger entry. [B]
5. No lock: the orchestration lease is one per checkout and lease-scoped skills cannot deploy twice from one checkout; a hand-started race at worst halts once and the next run repairs. [B; C dissents]
6. The updater keeps its own `runInstall` (it inherits stdio and exits the process; the runner captures output).
Proof: own test of the failed-install halt through the parameter; `admin-factory-update/test/project-wrangler.fixtures.ts` C4 rewritten so the first pages preflight after an update installs the tool folder from the shipped manifest and lock and passes (the one real network install); `deploy-core.test.ts` "the named install command installs the real 4.54.0 pin from another directory" deleted, its command no longer exists. [changed: B T4]

## root-install (#803 build half)
Pick (a): root `bunfig.toml` gains `[install]` `auto = "disable"`.
1. `.claude/settings.json` PreToolUse Write and Edit entries gain `onFailure: "block"`, so an uninstalled checkout cannot write unchecked; the Bash entry stays open so the install can run. [new: B R2]
2. `.claude/docs/commands.md` framework-update line says the updater installs only on an applied update, not on "Already at" or `--check`. [new]
3. B's (e), moving `needsInstall`/`runInstall` above the no-op exit, is rejected: it runs before lock staging (index empty), before the exit-2 local-edit stop, and breaks `root-lock.fixtures.ts` Case O (`lock-same-release-noop`, no `node_modules`, dead registry, asserts an untouched tree). [C]
Proof: the implementation report records one real invocation: a copy of the leaf's root `package.json`, `bun.lock` and `bunfig.toml` with no `node_modules`, a script importing sharp run from that root, exits non-zero at once naming the package; and one invocation of a Write-hook entry in the same copy exits non-zero. No kept test of Bun.
Limits recorded in the leaf: Bun reads `bunfig.toml` from the working directory only; the hook block relies on hosts at or above 2.1.295 (`effort-guard.ts` `LIVE_SKILL_HOST_VERSION_FLOOR`, `pretool-agent.ts` comment), not observed at charting (a session probe needs a paid launch, needs row N5 denied); a consumer keeping registry lines in `bunfig.toml` meets the local-edit stop on this release (pre-existing ownership of a framework-owned file, recorded only).

## Leaves (one epic, two issues)
- issue seo-spider-list: leaf list-crawl (sources #799).
- issue tool-installs (sources #803 on both leaves): leaf wrangler-self-install; leaf no-auto-install. Independent, no blocked-by.
