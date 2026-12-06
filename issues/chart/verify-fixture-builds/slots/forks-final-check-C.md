# Focused check on A's fork picks (slot C)

## Specific check: `.claude/skills/dev-build-astro/test/emdash-kit/` ownership

- **Correction (`shared-setup.md` bullet 6):** `site-build-trim-area` does **not** own `emdash-kit` (`grep -rn "emdash-kit" issues/open/lean-tests/test-trim/site-build-trim-area/` returns no matches). **`emdash-trim-area`** owns all 18 files of `.claude/skills/dev-build-astro/test/emdash-kit/` plus `test:e2e:emdash-kit` (`issues/open/lean-tests/test-trim/emdash-trim-area/design.md:206,232-249`).
- **Fix:** Attribute `dev-build-astro/test/emdash-kit/` to `emdash-trim-area` in `shared-setup.md`. Drop `site-build-trim-area` from direct `blocked-by` (already transitive via `verify-collapse`, `verify-collapse/state.yaml`) unless `emdash-shared-setup` edits `_shared/libraries/fixture-install/index.mjs`.

---

## `verify-input-cache/forks/lane-cache.md` (`## Taken`)

- **Item 1 (`Unit`) & `Split` — missing `blocked-by` and single cross-area serial group:**
  - *Fact & evidence:* `Split` omits `verify-lane-ledger`'s `blocked-by` (`verify-lane-split`, `verify-collapse`), even though Item 1 keys post-`verify-collapse` members. Meanwhile `issues/open/lean-tests/test-trim/verify-collapse/brief.md` puts **every** surviving browser/server/build test into **one** serial group; keying strictly per member leaves all heavy tests under one key that busts on any area edit.
  - *Fix:* State `blocked-by: [verify-lane-split, verify-collapse]` on `verify-lane-ledger`, and state whether `verify-lane-ledger` (or an amendment to `verify-collapse`) splits the serial group into per-area serial members.

- **Item 2 (`Inputs`) — non-frozen install ban disqualifies `test:emdash-conversion` + attribution:**
  - *Fact & evidence:* Item 2 rules out caching any member with *"a non-frozen install ... unless its list covers them"*. `.claude/skills/dev-build-emdash/scripts/write-profile.ts:689` runs `bun install --backend=copyfile` with **no `--frozen-lockfile`** on 3 fixtures (`fixture`, `fixture-root-routes`, `fixture-simple-banner`) that have **no `bun.lock`**. Registry state cannot be listed in a tracked file, so Item 2 literally disqualifies `test:emdash-conversion` (the #1 V3 target, 670.8 s wall / 29.7% of `bun test` seconds). Also minor mis-attribution: `package.json` without `scripts` + resolved script bodies was C's point (`map-merged.md` K2 line 17), cited as `(B)`.
  - *Fix:* Allow `test:emdash-conversion` under an explicit record age limit (TTL) (or freeze its fixture lockfile) instead of banning non-frozen installs outright; fix `(B)` → `(C)`.

- **Item 3 (`Record`):** Agree.

- **Item 4 (`Window`) — child CPU capture mechanism & first-leg exit source:**
  - *Fact & evidence:* `run-verify-stages.ts:5,77` uses `node:child_process.spawn` (no per-child `rusage`), and `/usr/bin/time` is absent on this host (`which /usr/bin/time` empty). Tested live: `Bun.spawn(...).resourceUsage().cpuTime.total` works and includes waited grandchildren (`16363n` µs on nested `sh -> bun`), **but** detached unwaited children (`startLocalEmDash` `detached: true` + `proc.unref()`, `kit/emdash/local-dev.ts:213,218`; `detachRm`, `dev-boot.ts:26`) are excluded from `wait4` rusage. Also, scraping first-leg per-member exits from verify logs (which pack/move on owner close) is fragile when `run-verify-stages.ts:210-217` already holds every member's exit code.
  - *Fix:* Specify switching `spawnLane` to `Bun.spawn` for `.resourceUsage()` (noting detached-server CPU is a lower bound, while 3a proof still uses cgroup `cpu.stat`), and have `run-verify-stages.ts` write each member's first-leg exit directly to the ledger row (joining `verify-runs.jsonl` only for post-rerun final outcome).

- **Item 5 (`Safety`) — dropped periodic audit and record age limit (TTL):**
  - *Fact & evidence:* `map-merged.md` K5 (B, C, D) required both a **periodic uncached audit** (every Nth would-skip runs fresh; red after rerun disables the lane) and a **record age limit** (B, C), because nothing runs on `main` post-merge and emdash has a non-frozen install. Both are missing from Item 5. (Minor factual note: B's caution that red-delete alone covers `main-red` fails when `K_head != K_base` or `redRun` skips head in `akrogon/src/verify.ts:1341-1357`; keeping both conditions is right.)
  - *Fix:* Add both the periodic audit interval (every Nth would-skip runs fresh, post-rerun red triggers false-green disable) and record age limit (TTL) back into Item 5.

---

## `verify-fixture-builds/forks/shared-setup.md` (`## Taken`)

- **Bullet 1, 4, 5:** Agree.
- **Bullet 2 (per-run `$TMPDIR` snapshot leaks outside akrogon under `bun test`):**
  - *Fact & evidence:* `_shared/libraries/fixture-install/index.mjs:66-67` documents that `process.on('exit')` **never runs under `bun test`** (root cause of `#987`). While akrogon's `startRunGuard` deletes per-run `$TMPDIR` (`akrogon/src/scope.ts:104-111`), standalone developer runs and the leaf's own signpost 3a `systemd-run --user --scope` paired lane runs use shared `/tmp` and would leak snapshot trees.
  - *Fix:* Require cross-file snapshot caching to write only into a caller-owned per-run dir (`TAMDOMA_V2_CACHE_DIR` created and deleted by `run-verify-stages.ts` or the 3a wrapper, or guarded `$TMPDIR` when `AKROGON_RUN` is set), disabling cross-file caching when no cleanup owner exists.
- **Bullet 3 (worth-it choice vs signpost 3a "pass line fixed before any run"):**
  - *Fact & evidence:* Saying *"Whether a measured saving is worth the change is the implementer's recorded choice... The door sets no number"* conflicts with `forks/signposts.md` 3a (*"Pass line fixed before any run"*) and `slots/plan-final-shape.md` `## After the final check` #6 (*"The minimum median CPU-seconds saving is fixed in the leaf before any run"*) if read as judging *after* the paired proof runs.
  - *Fix:* Clarify that after the initial phase-measurement probe (and **before** editing code or running the paired before/after proof), the implementer records the fixed minimum median CPU-seconds pass line in `plan.md` (or stops as a no-op if no material duplicate exists).
- **Bullet 6 (`Blocked by`):** Fix `emdash-kit` ownership (`emdash-trim-area`, not `site-build-trim-area`) per the Specific check above.
