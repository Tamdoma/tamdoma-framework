# Slot C — Blind Fork Notes: `tool-install` (#803, deploy half)

Date: 2026-11-24 | Slot: C | HEAD: `cd021adb3d`

---

## Q1: Where is the `.claude/tools/pages-wrangler` install guaranteed, so a satellite walk never learns it is missing after domains are bought?

### 1. Pick, Reason, and Cost

**Pick: `(a)`** — `assertWranglerVersion` in `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` self-installs the tool folder on demand: when `resolveWrangler` returns `missing` or `mismatch` (and the resolved `root` contains both `package.json` and `bun.lock`), it runs `bun install --frozen-lockfile --cwd <root>` once (clearing `<root>/node_modules` first on `mismatch` and on install failure), then re-probes; it halts `WRANGLER_NOT_INSTALLED` or `WRANGLER_VERSION_MISMATCH` carrying the install stdout/stderr only if installation or the re-probe fails.

**Systems reason (loops, stocks, flows):**
- **Eliminates the entire "missing tool binary" halt class instead of relocating when the halt fires:** Options `(c)` and `(d)` still halt the walk and ask a human to run a manual command; they only move the interruption earlier. Option `(a)` closes the loop autonomously at the exact point of use: the consumer gets a working pinned `wrangler 4.54.0` without ever stopping a walk (unless genuinely offline or registry-blocked).
- **Covers every entry path via one executable home (signpost 3a):** `assertWranglerVersion` is the single chokepoint called by `preflightSite`, `deploy-core`, `run-network`, `run-per-site`, `run-per-pitch`, and Stage-1 `shutdown-core`. Because of that, `(a)` guarantees the install across:
  - fresh clones,
  - post-`framework:update` checkouts,
  - `--at <phase>` re-entries that skip `foundation-init`,
  - `existing`-domain-only networks that skip `purchase-domains.ts`,
  - update-cycle redeploys (`run-satellite-update-replay.ts`), and
  - future `pages-wrangler` version bumps (via the `mismatch` self-heal).
- **Keeps the 179 MB tool stock scoped strictly to consumers that actually deploy Pages:** Non-satellite website consumers never download or store `pages-wrangler/node_modules`, preserving the isolation goal of `pages-wrangler-home` (design 2a) and avoiding the updater's chicken-and-egg "old updater runs before new updater arrives" lag.
- **Avoids collision with open leaf `preflight-before-spend`:** `issues/open/satellite-spend-shown/purchase-preflight/preflight-before-spend/` already owns `runPurchase`'s run-start preflight (`#853`). `(a)` touches only `wrangler-runner.ts` (and its tests/fixture), creating zero `blocked-by` edge and zero cross-skill coupling.
- **Removes a hidden harness divergence:** Inspecting `.claude/workflow/scripts/run-satellite-update-replay.ts` revealed the replay harness itself was manually running `bun install --frozen-lockfile --cwd <toolRoot>` during consumer setup — which is *why* the replay never caught `#803` before production. Once `(a)` ships, production self-heals the same way (the replay only needs pre-install because `installOfflineCloudflare` hides the real binary before launch).

**Cost:**
- The very first live deploy (or first deploy after a wrangler pin bump) pays a one-time ~5–15 s `bun install --frozen-lockfile` inside `.claude/tools/pages-wrangler` (warm Bun global cache makes repeat checkouts near-instant).
- Requires network access (or warm Bun cache) at deploy time if not already installed; if a host is strictly offline at deploy time, it still fails after purchase (see Pitfall 5 / Unasked Question on offline environments).
- Slightly expands `assertWranglerVersion` (~25–35 lines, plus clean-install + lock serialization) and updates the `admin-factory-update/test/project-wrangler.fixtures.ts` assertion that previously tested `pages-wrangler-home` 2a's manual-halt behavior.

---

### 2. Rejected Options

- **`(b)` `framework:update` installs every `.claude/tools/*` folder beside the root install:**
  - *Reason:*
    1. **Tax on every consumer:** Downloads ~179 MB (`wrangler` + `workerd` + `esbuild`) into every website-only consumer that never touches satellite Pages deploys.
    2. **Incomplete coverage (doesn't close the stock):** A fresh git clone or new checkout that runs `bun install --frozen-lockfile` at root without running `framework:update` *still* lacks `.claude/tools/pages-wrangler/node_modules` and hits `#803` after buying domains.
    3. **Updater lag & prior decision reversal:** Reverses `pages-wrangler-home` design 2a without solving the fresh-clone case; moreover, `framework:update` runs the *old* release's updater on the first update after this lands, so the very next consumer update still misses the install.
- **`(c)` A satellite phase-1 (`foundation-init`) preflight probes the tool binary and halts naming the install command:**
  - *Reason:*
    1. **Guards one path instead of removing the problem class:** Skipped by `--at <phase>` re-entries, update-cycle redeploys, standalone `dev-cf-pages-deploy` invocations (`run-per-site`, `run-per-pitch`), and `shutdown-core`.
    2. **Cross-skill coupling:** Forces `foundation-init` (planning/briefing phase) to know about `dev-cf-pages-deploy`'s private tool root and version pin (`dev-cf-pages-deploy/data/wrangler-version.txt`).
    3. **Still halts the operator for a deterministic mechanical step:** Why stop a walk and ask a human to copy-paste `bun install --frozen-lockfile --cwd ...` when the script can execute that exact locked command itself?
- **`(d)` The purchase route's run-start preflight probes the tool binary before the first registration POST:**
  - *Reason:*
    1. **Same incomplete coverage + manual halt as `(c)`:** Does not run at all for `existing`-domain networks (which skip purchase), update-cycle redeploys, or standalone deploys, and still forces a human halt on a mechanical install.
    2. **Active leaf collision:** Directly overlaps open leaf `issues/open/satellite-spend-shown/purchase-preflight/preflight-before-spend/` (`#853`) and blurs domain-registration responsibilities with Pages-deploy tooling.

---

### 3. Evidence

| Tier | Source | Date | What it establishes |
|---|---|---|---|
| `better-than-training` | Inspected code: `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (`assertWranglerVersion`) & `.claude/skills/_shared/libraries/wrangler-bin.ts` (`resolveWrangler`, `pagesWranglerRoot`) | 2026-11-24 | `assertWranglerVersion` is the single executable check used by deploy/preflight/shutdown; `resolveWrangler` cleanly distinguishes `ok`, `missing`, `mismatch`, and `failed` (broken binary / non-zero exit). |
| `better-than-training` | Inspected code: `.claude/tools/pages-wrangler/package.json` & `bun.lock` | 2026-11-24 | Tool folder is private, self-contained (`"wrangler": "4.54.0"`), and ships with a committed `bun.lock` so `bun install --frozen-lockfile --cwd <root>` is deterministic and lock-verified. |
| `better-than-training` | Inspected code: `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (tests around `TAMDOMA_WRANGLER_ROOT`, `WRANGLER_NOT_INSTALLED`, `WRANGLER_VERSION_MISMATCH`) | 2026-11-24 | Existing unit tests redirect `TAMDOMA_WRANGLER_ROOT` to temp directories *without* `package.json`/`bun.lock` to test halt behavior deterministically offline. |
| `better-than-training` | Inspected code: `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` | 2026-11-24 | Currently asserts `pages-wrangler-home` 2a: first preflight after `framework:update` halts with `WRANGLER_NOT_INSTALLED` naming the manual install command, while the consumer's root `wrangler` remains untouched. |
| `better-than-training` | Inspected code: `.claude/workflow/scripts/run-satellite-update-replay.ts` (`setupStage` around `pagesWranglerRoot`) | 2026-11-24 | Replay harness explicitly ran `bun install --frozen-lockfile --cwd <toolRoot>` manually during consumer setup before placing the offline seam, hiding `#803` from replay coverage. |
| `better-than-training` | Inspected code: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`runInstall`) & `.claude/skills/_shared/libraries/fixture-install/index.mjs` | 2026-11-24 | `runInstall` deletes `node_modules` on failure to avoid half-installed leftovers; `fixture-install` documents `--backend=copyfile` to avoid Bun hardlink cache poisoning across worktrees. |
| `better-than-training` | Inspected code: `issues/closed/pages-wrangler-home/pages-wrangler-home/design.md` (decision 2a) & `issues/open/satellite-spend-shown/purchase-preflight/preflight-before-spend/brief.md` | 2026-11-24 | Confirms `pages-wrangler-home` 2a explicitly kept `run-factory-update.ts` root-only and `preflight-before-spend` actively owns `runPurchase`'s run-start preflight. |
| `operator` | `issues/chart/consumer-tooling/INTAKE.md` (`#803`) & `forks/tool-install.md` (`## Question`) | 2026-11-24 | In a real satellite walk after `#803`, domains were purchased and built, then Phase 5 deploy halted because nothing installed `.claude/tools/pages-wrangler`. |

---

### 4. Pitfalls and Removals

1. **Test suite (`deploy-core.test.ts`, `shutdown-core.test.ts`) triggering real network installs under `TAMDOMA_WRANGLER_ROOT`:**
   - *Pitfall:* Unit tests point `TAMDOMA_WRANGLER_ROOT` at temp directories containing no `package.json`/`bun.lock` (or a fake `wrangler` script printing `3.0.0`) and expect immediate `WRANGLER_NOT_INSTALLED` / `WRANGLER_VERSION_MISMATCH` halts without spawning `bun install`.
   - *Removal (part of option + done-criterion):* Attempt auto-install *only* when both `path.join(root, 'package.json')` and `path.join(root, 'bun.lock')` exist (and support an injectable installer / env guard for unit tests). Temp roots without a manifest+lockfile immediately halt with the existing codes — keeping all existing unit tests fast, offline, and untouched.
2. **Stale/partial `node_modules` on `mismatch` or interrupted install:**
   - *Pitfall:* On `status === 'mismatch'` (after a future wrangler pin bump) or an interrupted/failed install, leftover files in `<root>/node_modules` can leave a broken binary or partial tree that confuses the next run.
   - *Removal (part of option + done-criterion):* Mirror `run-factory-update.ts` `runInstall`: remove `<root>/node_modules` before running `bun install --frozen-lockfile` on `mismatch`, and remove `<root>/node_modules` on non-zero install exit before throwing `WRANGLER_NOT_INSTALLED` / `WRANGLER_VERSION_MISMATCH` (with capped install stdout/stderr attached).
3. **Never auto-install on `status === 'failed'` or inside `dryRun`:**
   - *Pitfall:* If `<root>/node_modules/.bin/wrangler` exists but fails with non-zero exit (e.g., corrupted OS library, permissions, or broken shim), blindly wiping and reinstalling could mask an environment defect or clobber a test shim; and `dryRun` must never mutate disk or hit the network.
   - *Removal (part of option + done-criterion):* Trigger auto-install strictly on `probe.status === 'missing' || probe.status === 'mismatch'` (never on `'failed'`), and preserve `preflight/index.ts`'s existing skip of `assertWranglerVersion` when `dryRun` is true.
4. **Breaking `admin-factory-update/test/project-wrangler.fixtures.ts`:**
   - *Pitfall:* That fixture explicitly asserts the old `pages-wrangler-home` 2a manual-halt behavior and will fail once `(a)` self-installs on first preflight.
   - *Removal (done-criterion + signpost 5a):* Update `project-wrangler.fixtures.ts` to prove the new contract: after `framework:update`, the first deploy preflight auto-installs `.claude/tools/pages-wrangler` (`4.54.0`), passes version verification, and leaves the consumer's own root `wrangler` byte-identical. Delete/replace the obsolete manual-halt assertion rather than keeping a conflicting test.
5. **Concurrent `run-per-site` invocations racing on `.claude/tools/pages-wrangler/node_modules`:**
   - *Pitfall:* `run-network.ts` deploys sites sequentially today, but two parallel `run-per-site` calls (or two concurrent sessions in one checkout) could race two `bun install --frozen-lockfile --cwd <root>` processes against the same `node_modules` directory.
   - *Removal (part of option):* Acquire a simple `O_EXCL` lockfile (e.g. `<root>/.install.lock`, same pattern as `session-lease.ts` / `hook-state-core.ts`) around the install, re-probing `resolveWrangler` immediately after acquiring the lock so the second caller skips installation once the first finishes.
6. **Hardlink cache poisoning inside git worktrees / CI temp copies:**
   - *Pitfall:* As documented in `.claude/skills/_shared/libraries/fixture-install/index.mjs`, Bun's default hardlink backend can interact badly when multiple worktrees share `~/.bun/install/cache` or when a test mutates `node_modules/.bin/wrangler` (like `installOfflineCloudflare` renaming/replacing `.bin/wrangler`).
   - *Removal (probe before handoff):* Verify whether `bun install --frozen-lockfile --cwd <root>` works cleanly with `installOfflineCloudflare` and worktree deletion, or pass `--backend=copyfile` if needed (note: in `run-satellite-update-replay.ts:2438`, plain `bun install --frozen-lockfile --cwd <toolRoot>` already runs cleanly today).

---

### 5. Unasked Questions & Missed Options

- **Unasked question 1:** What if a consumer checkout runs in a strictly air-gapped / offline environment where `bun install --frozen-lockfile` at deploy time fails *after* domains were already purchased?
  - *Why it matters:* If the machine can reach Cloudflare's registrar API to buy domains, it has outbound internet access (and Bun's cache / npm registry is reachable unless corporate firewall blocks `registry.npmjs.org` specifically). Still, noting that `WRANGLER_NOT_INSTALLED` now carries both the install error *and* the exact manual retry command handles firewall/offline edge cases cleanly.
- **Unasked question 2:** Should `.claude/tools/pages-wrangler/bunfig.toml` exist (or inherit root `bunfig.toml` when `--cwd` is passed)?
  - *Why it matters:* Combined with fork `root-install` (adding `[install] auto = "disable"` to root `bunfig.toml`), we empirically verified on Bun 1.4.5 that `bun install --frozen-lockfile` is unaffected by `[install] auto = "disable"`, and `pages-wrangler` invokes the binary via `.bin/wrangler` directly (`wrangler-bin.ts`), not via Bun module auto-install.
- **Missed option:** **`(a)` + optional `npm` / cache warmup check, OR moving `.claude/tools/pages-wrangler` into root `package.json`:**
  - Moving `wrangler` back to root `package.json` was *already explicitly rejected* in `issues/closed/pages-wrangler-home/` because consumer websites frequently pin their own root `wrangler` version (e.g., for Cloudflare Workers/Astro), causing version collisions. Keeping the isolated tool folder + `(a)` self-install in `wrangler-runner.ts` is the cleanest synthesis of both constraints.
