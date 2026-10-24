# registry-env: slot C blind notes

## 1. Pick

Shield the staged run, targeted, inside `buildStagedLock` only:

- Spawn bun with the inherited env minus the registry-URL variables bun honors: `NPM_CONFIG_REGISTRY`, `npm_config_registry`, `BUN_CONFIG_REGISTRY`.
- Set `HOME` and `XDG_CONFIG_HOME` for the staged run to fresh temp dirs. Keep `BUN_INSTALL_CACHE_DIR` and all other env inherited.
- Source project `.npmrc`/`bunfig.toml` for staging from HEAD committed bytes, not disk (`diskText` today, `run-factory-update.ts:962`).

Reason: the lock must be reproducible from committed files, because consumer CI has only committed files. One correction to the carry from my rebuttal: a poisoned lock does not fail CI. Probe PA2 below reran plain `--lockfile-only` on a lock whose 742 tarball URLs point at `127.0.0.1:9` and bytes did not change. CI passes and the bad URLs ship silently, breaking later real installs. Silent corruption is the reason to shield, and it is worse than the CI failure originally claimed.

Cost: one small denylist of env names to maintain. Consumers whose private-registry auth exists only in `~/.npmrc` lose it in staging; a build that truly needs to fetch then fails loud, exit 1 with bun stderr before any write. Token env vars referenced by a committed `.npmrc` still flow, since only URL-setting vars are stripped. Staging cache is cold when `BUN_INSTALL_CACHE_DIR` is unset, because the default cache lives under `HOME`.

## 2. Rejected options

- Inherit everything (today). Probe-proved silent URL poisoning on any staged save. Under lock-shape O1 every lock-planning update runs staging, so the exposure is no longer rebuild-only.
- Full shield (empty or allowlisted env, no project config at all). Breaks every consumer whose deps resolve through a committed `.npmrc` registry, including the existing registry fixtures (`root-lock` Cases B, C, H depend on project `.npmrc` reaching staging). Broader than the harm.
- Pass `--registry=<url>` to override everything. `bun install --help` says it overrides `.npmrc`, `bunfig.toml` and env vars, so it also overrides the committed config we want to keep, and one URL cannot express scoped registries. Using it correctly means parsing committed config first, which is the work the shield avoids.
- Strip env vars only, keep user files. Leaves `~/.npmrc` and `$XDG_CONFIG_HOME/.bunfig.toml`, both probe-proved to rewrite all URLs.
- Shield `HOME`/`XDG` only, keep env. Leaves all three probe-proved env vars.
- Keep disk project config. A dirty or gitignored `.npmrc` is not in the update commit and CI never sees it, so building with it produces bytes the commit cannot reproduce.

## 3. Evidence

Better-than-training tier, live probes 2026-10-21, bun 1.4.3, fresh /tmp dirs with copies of framework `package.json`+`bun.lock`, save forced by trimming `trustedDependencies`, deleted after:

- PA1: `NPM_CONFIG_REGISTRY=http://127.0.0.1:9/` rewrote 742 tarball URLs.
- PA2: plain `bun install --lockfile-only` on that poisoned lock, no env, bytes unchanged. The consumer CI oracle does not catch poisoned URLs.
- PC1/PC2: `npm_config_registry` and `BUN_CONFIG_REGISTRY` each rewrote 742 URLs.
- PB1: `$HOME/.npmrc` registry rewrote 742. PB2: `$HOME/.bunfig.toml` had no effect. PX1: `$XDG_CONFIG_HOME/.bunfig.toml` rewrote 742. So the user bunfig lives under XDG, and shielding needs both vars set.
- PU1: `NPM_CONFIG_USERCONFIG` had no effect.
- PB3: empty `HOME` control produced only the 3-line trusted diff. A shielded run still works offline with a complete seed.

Practitioner tier, read 2026-10-21: `bun install --help` (`--registry` overrides `.npmrc`, `bunfig.toml` and environment variables; `-c/--config` names a bunfig path); `.claude/skills/admin-factory-update/scripts/root-files.ts:722` `buildStagedLock` (spawn inherits env, copies `.npmrc`/`bunfig.toml` it is handed); `run-factory-update.ts:962` (`diskText` reads project config from disk); `test/root-lock.fixtures.ts` registry cases.

Operator tier: `INTAKE.md` (#316, CI step) and this fork's Carries, 2026-10-21.

## 4. Pitfalls

- R1: the env denylist goes stale when bun adds a new registry variable. Remover: one fixture that sets all three proved vars, a fake `HOME/.npmrc`, a fake XDG bunfig, and an uncommitted project `.npmrc`, all pointing at a dead registry, forces a trusted save through the real updater, then asserts no dead URLs in the committed lock. The denylist lives in one place in `buildStagedLock`.
- R2: shielding `HOME`/`XDG` breaks private fetches whose auth is only in `~/.npmrc`. Remover: nothing to build, the failure is already loud and pre-write (staging failure exits 1, tree and marker untouched). The script-only empty-cache fixture in lock-shape's Taken proves the common no-fetch path still passes.
- R3: HEAD-sourced project config ignores a consumer's uncommitted `.npmrc` edit during the update. Remover: none needed. HEAD bytes are what CI runs, and the file is not an updater op path, so no refusal changes.
- R4: temp `HOME` makes the default bun cache cold, so a hidden network need in staging now surfaces as a failure instead of a cache hit. Remover: that surfacing is the point; keep `BUN_INSTALL_CACHE_DIR` inherited for speed, since cache contents do not set registry URLs.
- R5: config contents reach a temp dir, same as today. Remover: keep the existing never-log rule; the leaf must not print env or `.npmrc` contents in new error paths.

## 5. Questions the fork does not ask

- Q2: Should `runInstall` (post-staging `bun install --frozen-lockfile` in the consumer root) get the same shield? It cannot change the committed lock bytes, which are staged before it runs, but if a frozen install ever rewrote `bun.lock` on disk the consumer would be left with a dirty lock after the update commit. Unprobed either way.
- Q3: Does bun read any other global config location (`$PREFIX/etc/npmrc`, a system bunfig) that temp `HOME`/`XDG` does not shield? Unprobed; the R1 fixture would not catch a location nobody seeded.
- Q4: When a shielded build fails for missing private auth, bun's stderr alone may not tell the consumer the shield was the cause. Is a named updater line worth adding, or is bun's 401 enough?
