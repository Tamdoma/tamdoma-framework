# Slot C — Blind Fork Notes: `root-install` (#803, build half)

Date: 2026-11-24 | Slot: C | HEAD: `cd021adb3d`

---

## Q1: How does a consumer checkout with no root `node_modules` stop hanging silently (sharp loaded from Bun's global cache, wasm fallback, 33-minute favicon-assign hang) and fail by name before work?

### 1. Pick, Reason, and Cost

**Pick: `(a)`** — Add `[install]\nauto = "disable"` to the framework-owned root `bunfig.toml` (which ships in the release and is managed outside `SHARED_ROOT_PATHS`).

**Systems reason (loops, stocks, flows):**
- **Eliminates an entire hidden failure class at the runtime boundary:** Bun's default `install.auto = "auto"` silently abandons local `node_modules` resolution whenever `node_modules/` is absent, resolving bare imports out of `~/.bun/install/cache` (or fetching unpinned versions from npm). That single runtime default creates an entire class of silent misbehavior when a consumer checkout lacks root `node_modules`: unlinked native addons (`sharp` / libvips falling back to slow wasm, `ffmpeg-static`, `ffprobe-static`), version drift away from `bun.lock`, and multi-minute hangs or subtle behavioral bugs instead of a crisp error. Setting `auto = "disable"` in root `bunfig.toml` removes the entire class in 2 lines — zero new TypeScript, zero new guards to keep in sync.
- **One executable definition (signpost 3a) already proven in this repo:** The repository *already* writes `[install]\nauto = "disable"` in `.claude/skills/_shared/libraries/fixture-install/index.mjs` and `.claude/hooks/tests/video-intake-optimizer.test.ts` specifically to block Bun auto-install. Putting it in root `bunfig.toml` promotes an already-trusted mechanism to the project boundary.
- **Fails at step 0 of a walk, not deep in Phase 3 (`favicon-assign.ts`):** Because `.claude/hooks/infrastructure/` (`hash-canonical.ts`, `operator-invariants.ts`, `git-config.ts`, `pack-registry.ts`) imports `js-yaml`/`ajv` and `.claude/settings.json` sets `"onFailure": "block"` on `PreToolUse` for `Skill` and `Agent` (while `pretool-bash-lease.ts` on `Bash` has **no** npm imports and **no** `onFailure: "block"`), a walk started in a checkout without `node_modules` halts immediately on the very first `Skill` dispatch with Bun's `Cannot find package`, while the operator's `Bash` tool remains unblocked to run `bun install --frozen-lockfile`!
- **Clean ownership in `framework:update`:** `root-files.ts`'s `SHARED_ROOT_PATHS` does not contain `bunfig.toml`, so `bunfig.toml` is strictly framework-owned and ships cleanly to every consumer checkout on `framework:update`.

**Cost:**
- **Subdirectory-`cwd` blind spot (critical empirical finding — see Pitfall 1):** On Bun 1.4.5, `bunfig.toml` is only loaded from the process `cwd` (and `$HOME/.bunfig.toml`), **not** walked up from subdirectories. Any script launched with `cwd` set inside a subdirectory (instead of repo root) will not see root `bunfig.toml` unless it runs from repo root or sets `BUN_CONFIG` / `--config`.
- Bun's native error (`error: Cannot find package 'sharp' from '...'`) names the missing package clearly, though it does not print the literal remediation command `bun install --frozen-lockfile`.
- Any consumer who locally edited root `bunfig.toml` will see a standard `framework:update` local-edit stop on the release that introduces these 2 lines (by design of framework-owned files).

---

### 2. Rejected Options

- **`(b)` A check at walk start halts naming `bun install --frozen-lockfile` when root `node_modules` is absent or older than `bun.lock`:**
  - *Reason:*
    1. **Narrow coverage:** Only guards the walk-start entry point. Completely misses `--at <phase>` re-entries, standalone script runs (`favicon-assign.ts`, `photo-intake-optimizer.ts`, `social-card.ts`, `integrations/seo-spider`), astro/emdash builds, and ad-hoc operator scripts.
    2. **Fragile `mtime` heuristic:** Comparing `node_modules` mtime against `bun.lock` mtime produces chronic false positives after `git checkout`, `git pull`, or fresh clones (where git sets file timestamps to checkout time, making `bun.lock` newer than `node_modules` even when nothing changed, or vice versa). `run-factory-update.ts` (`needsInstall`) already avoids raw mtime drift via tracked lockfile changes.
    3. **Leaves Bun auto-install armed:** Even with a walk-start check, Bun still silently auto-installs packages anywhere the check was bypassed.
- **`(c)` A guard around `sharp` only (the fork notes "its six product importers"):**
  - *Reason:*
    1. **Whack-a-mole stock that is already out of date:** Grepping HEAD `cd021adb3d` found **13** non-test files importing `sharp` (not 6): `.claude/shared/favicon-marks/draw.ts`, `dev-render-satellite/scripts/favicon-assign.ts`, `_shared/scripts/photo-intake-optimizer.ts`, `_shared/scripts/video-intake-optimizer.ts`, `dev-build-astro/scripts/social-card.ts`, `site-media-publisher.ts`, `patch-social-tags.ts`, `dev-build-emdash/scripts/lib/compare.ts`, `crawl-compare.ts`, `workflow/scripts/record-mockup-bundle.ts`, `record-mockup-video.ts`, `integrations/lens/scripts/prove-mockup-video.ts`, and `e2e.spec.ts`. Every new script that imports `sharp` can forget the guard.
    2. **Misses every other dependency:** Does nothing for `ffmpeg-static`, `ffprobe-static`, `js-yaml`, `ajv`, `playwright`, or future native/locked dependencies.
    3. **Adds maintenance code to guard one symptom** instead of removing the root cause in 2 config lines.
- **`(d)` Recorded only: the hang cause is unverified on HEAD:**
  - *Reason:*
    - Even without reproducing the exact 33-minute libvips-to-wasm hang on HEAD (which depends on host cache/binary state), the *enabling mechanism* — Bun 1.4.5 silently resolving `sharp` from global cache when root `node_modules` is missing — **is directly verified on HEAD today** (see Evidence below).
    - Refusing a 2-line config fix that the repo already relies on in `fixture-install` leaves every consumer checkout without `node_modules` vulnerable to silent global-cache resolution and unpinned installs.

---

### 3. Evidence

| Tier | Source | Date | What it establishes |
|---|---|---|---|
| `better-than-training` | Primary docs (local & web): `node_modules/bun-types/docs/runtime/auto-install.mdx`, `node_modules/bun-types/docs/runtime/bunfig.mdx`, and `https://bun.com/docs/runtime/auto-install` | 2026-11-24 | Documents that Bun's default `install.auto = "auto"` auto-installs bare package imports when `node_modules` is absent, and that `[install]\nauto = "disable"` disables auto-install so Bun throws a package-not-found error immediately. |
| `better-than-training` | Empirical probe on Bun `1.4.5` (temp dirs under `/tmp/bunfig-probe-*`, zero repo edits) | 2026-11-24 | 1. With `[install]\nauto = "disable"` in `bunfig.toml` and no `node_modules`, `bun sub/test.ts` (importing `sharp`) from **repo root cwd** exits `1` in <50 ms with `error: Cannot find package 'sharp' from '.../sub/test.ts'`.<br>2. Running `bun test.ts` from **subdirectory cwd** (`sub/`) exited `0` and resolved `sharp` from global cache — proving Bun 1.4.5 does **not** walk up parent dirs for `bunfig.toml`.<br>3. `bun install --lockfile-only --ignore-scripts` and `--frozen-lockfile` in a staged dir containing `[install]\nauto = "disable"` both exit `0` cleanly (matching `root-files.ts` `buildStagedLock`). |
| `better-than-training` | Inspected code: root `bunfig.toml` (HEAD `cd021adb3d`) | 2026-11-24 | Currently contains only `[test]\npreload = ["./.claude/hooks/tests/harness/spec-sandbox-preload.ts"]`; no `[install]` section. |
| `better-than-training` | Inspected code: `.claude/skills/_shared/libraries/fixture-install/index.mjs` & `.claude/hooks/tests/video-intake-optimizer.test.ts` | 2026-11-24 | Repo already uses `[install]\nauto = "disable"` in temp/fixture `bunfig.toml` files to prevent Bun auto-install. |
| `better-than-training` | Inspected code: `.claude/skills/admin-factory-update/scripts/root-files.ts` (`SHARED_ROOT_PATHS`, `buildStagedLock`) & `run-factory-update.ts` (`needsInstall`, `runInstall`) | 2026-11-24 | `bunfig.toml` is NOT in `SHARED_ROOT_PATHS`, so it is framework-owned and ships in releases; `framework:update` already runs `bun install --frozen-lockfile` when `node_modules` is missing or `bun.lock` changed. |
| `better-than-training` | Inspected code: `.claude/settings.json`, `.claude/hooks/pretool/pretool-bash-lease.ts`, `infrastructure/hook-logger.ts`, `infrastructure/session-lease.ts` | 2026-11-24 | `PreToolUse` `Skill`/`Agent` hooks have `onFailure: "block"` (and transitively import `js-yaml`/`ajv` via `infrastructure/`), failing fast at walk start; `pretool-bash-lease.ts` on `Bash` has no `onFailure: "block"` and no npm imports, so `Bash` is never deadlocked from running `bun install`. |
| `better-than-training` | Inspected code: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (`plantCallLogShim`) | 2026-11-24 | Prepends top-level `preload = [...]` to consumer `bunfig.toml`, which remains valid TOML above `[test]` and `[install]` sections. |
| `better-than-training` | Inspected code: grep for `sharp` imports across HEAD `cd021adb3d` | 2026-11-24 | Found 13 non-test product/workflow files importing `sharp` (not 6), demonstrating why per-importer guards (`(c)`) drift. |
| `operator` | `issues/chart/consumer-tooling/INTAKE.md` (`#803`) | 2026-11-24 | Consumer checkout without root `node_modules` hung 33 minutes inside `favicon-assign.ts` after Bun loaded `sharp` from global cache and fell back to wasm. |

---

### 4. Pitfalls and Removals

1. **Subdirectory `cwd` bypasses root `bunfig.toml` (empirically proved on Bun 1.4.5):**
   - *Pitfall:* Our Bun 1.4.5 probe proved that if a script is invoked with `cwd` inside a subdirectory (e.g. `cd .claude/skills/dev-render-satellite && bun scripts/favicon-assign.ts` or `Bun.spawn(['bun', ...], { cwd: subDir })`), Bun does **not** inherit root `bunfig.toml` and falls back to `auto = "auto"`, silently loading `sharp` from the global cache again!
   - *Removal (probe before handoff + done-criterion):* Audit all internal `Bun.spawn` / `execFileSync` / `spawnSync` callers of `bun <script>` across `.claude/skills/` and `.claude/workflow/` to verify they invoke with `cwd: repoRoot` (or pass `--config <repoRoot>/bunfig.toml` if a different `cwd` is required). Keep the done-criterion test explicitly testing a repo-root invocation against a checkout lacking `node_modules`.
2. **Pre-existing `run-formspark-build-wiring-proof.ts` or other scripts rewriting `bunfig.toml`:**
   - *Pitfall:* Any script that appends keys to the end of `bunfig.toml` without a section header would accidentally nest those keys under `[install]` instead of top-level TOML! (`plantCallLogShim` prepends to the top, which is safe, so we must verify no other writer appends blindly.)
   - *Removal (probe before handoff):* Grep all writers of `bunfig.toml` across the repo before handoff to verify none append top-level keys after `[install]`. (Putting `[install]` last or verifying all writers prepend / parse cleanly removes the risk.)
3. **Hooks deadlocking `Bash` when `node_modules` is absent:**
   - *Pitfall:* If `pretool-bash-lease.ts` (the `PreToolUse` `Bash` hook) ever failed closed when `node_modules` is absent, a Claude session couldn't run `bun install --frozen-lockfile` via `Bash` to recover.
   - *Removal (probe before handoff):* Verified `pretool-bash-lease.ts` has no `onFailure: "block"` in `.claude/settings.json` and imports only local modules (`hook-logger`, `session-lease`); confirm in a one-shot probe in a temp copy without `node_modules` that `pretool-bash-lease.ts` exits `0` cleanly (no transitive `js-yaml`/`ajv` import through `skill-registry.ts` -> `hook-state-tracking.ts`).
4. **Consumer local edits to `bunfig.toml` tripping `framework:update`:**
   - *Pitfall:* If an existing consumer manually modified `bunfig.toml`, `framework:update` will refuse to overwrite it until reconciled.
   - *Removal (expected behavior / operator step):* `framework:update`'s local-edit stop already handles this explicitly and safely; no migration code needed (signpost 8a).
5. **Subtle test regression if any test relies on Bun auto-install in a temp dir copying root `bunfig.toml`:**
   - *Pitfall:* Any test copying root `bunfig.toml` into an isolated temp dir without `node_modules` will now fail fast if it expected Bun to auto-fetch a package. (That is actually a test bug worth surfacing.)
   - *Removal (done-criterion):* Add one focused test (in an existing test file, e.g. `admin-factory-update` or `hooks` harness) proving that copying root `bunfig.toml` into a temp dir without `node_modules` causes `bun` importing `sharp` from that root to exit non-zero in <2 s with `Cannot find package`, while normal `bun install --lockfile-only` still succeeds.

---

### 5. Unasked Questions & Missed Options

- **Unasked question 1:** Does `pretool-bash-lease.ts` → `session-lease.ts` → `skill-registry.ts` transitively import `js-yaml` or any npm package?
  - *Why it matters:* `session-lease.ts` imports `getSkillByName` from `./skill-registry`. Even though `Bash` has no `onFailure: "block"` in `.claude/settings.json`, if `skill-registry.ts` imports `js-yaml`, `pretool-bash-lease.ts` would emit a noisy error on every Bash call when `node_modules` is absent. Checking that one import chain before handoff is a 5-second probe.
- **Unasked question 2:** Why was root `node_modules` missing in `#803` in the first place?
  - *Why it matters:* `framework:update` *already* runs `bun install --frozen-lockfile` when `node_modules` is missing (`run-factory-update.ts` `needsInstall`). So `#803` happened on a checkout that was freshly cloned, restored from archive, or had `node_modules` pruned *without* running `bun install` or `framework:update`. Option `(a)` covers *all* of those origins (not just `framework:update`), because the guard lives in the runtime config itself.
- **Missed option:** **`(a)` + optional `exact = true`? No — don't bundle unrelated `[install]` changes.** What *is* a worthwhile small companion question: should `bunfig.toml` stay the sole mechanism (`(a)`), or should `CLAUDE.md` / operator docs (or a `bun.lock` check) ever advise `bun install --frozen-lockfile`? Because `(a)` already stops the run in <50 ms with `Cannot find package '<pkg>'`, no second code guard is warranted; keeping `(a)` alone honors simplicity and signpost 3a (one home).
