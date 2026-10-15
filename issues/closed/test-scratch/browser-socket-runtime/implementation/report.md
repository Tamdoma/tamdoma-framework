# Implementation report — browser-socket-runtime

Base: `176e96f2d` (origin/main at fork). Head: `69af6896b`. Verify scope: leaf — `verify cheap: 0`, `verify leaf 69af6896b… green` (receipt recorded, log `implementation/check-cheap-1792059024714-523466.log`).

## Changed files and reasons

### U1 — browser-owner helpers (`e9a9178ee`, worker sa-1)
- `index.mjs`: added `mintBrowserRuntime(prefix)`, `removeBrowserRuntime(pair)`, `stopBrowsersByProfile(s)`, `procCmdlineArgs`. Mint sweeps only stale user-owned `pm-*` symlinks; throws naming `XDG_RUNTIME_DIR` when unset/not a dir; no `/tmp` fallback.
- `index.d.mts`: declared the five signatures.
- `10a6e48eb` (A): mint suffix shortened to `pm-<8 hex>` — the 36-char UUID overflowed the socket budget under deep XDG roots.

### U2 — reaper shares the stop rule (`8700f6df7`, worker sa-2)
- `reaper.mjs`: imports `procCmdlineArgs`/`stopBrowsersByProfiles`; local `cmdlineArgs`/`killPid`/`killByDirs` deleted; stale `/tmp`-fallback comment rewritten. Removal targets unchanged (temp roots only, never the link).

### U3 — page-measure runtime pair (`ff373cfe9`, worker sa-3)
- `page-measure.mjs`: `launchIsolatedBrowser` mints `{link,dir}`; profile/registration/`TAMDOMA_BROWSER_DIR` on the real dir; TMPDIR and blepsis pin/ops on the link; `bc()` sets `CDP_PROFILE_DIR` from `realpathSync` and resolves non-zero (naming the missing target, never spawning) on a dead link; post-mint throw and `closeBrowser` both remove the pair.
- `page-measure.d.mts`: `IsolatedBrowser.realDir: string`.

### U4 — /tmp anchors migrated (`470d097ba`, A)
- `simple-banner.test.ts`, `scratch-writer-isolation.test.ts`, `mpa-navigation/run.js`: runtime pairs via `mintBrowserRuntime` (`TAMDOMA_BROWSER_HELPER` indirection in run.js), `BLEPSIS_RUNTIME_DIR`/`CDP_PROFILE_DIR` split, `stopBrowsersByProfile` replaces `pkill -f`.

### U5 — consumers onto `realDir` (`470d097ba`, A)
- `page-measure-lifecycle.test.ts`, `browser-owner.test.ts` (`realDir` for removal polling; links via `tmpDirs`).

### A repairs to planned tests (pin order preserved)
- `5172fe105` — daemon `browser-core-<id>.sock` binds on first resolved-target attach, not at pin: socket re-walk moved after a target op.
- `b4e645431`, `2b984223e` — fake-XDG fixtures minted under `/tmp` (mirroring short real `/run/user/<uid>`); nesting under a deep run TMPDIR overflowed the budget the link exists to satisfy.
- `9e7d50498` — target op switched from `about:blank` to a loopback http page (blepsis rejects non-http).
- `69af6896b` — **lane self-kill fix**: U5 had registered pm- links in `cleanup` with a fake `pid: 0`; `afterEach` calls `process.kill(0, 'SIGKILL')`, which group-kills the test's whole process group (incl. `akrogon verify`/`run-check` callers under systemd-run). Links now removed via `tmpDirs`.

## Proof results (Shared context order)

| Criterion | Command / evidence | Commit | Result |
|---|---|---|---|
| 1 pm- link launch & sockets under link | `akrogon run-check bsr-runtime-green: bun test ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts` | lane @ post-8700f6df7 | **5/5 pass** — SingletonSocket + browser-core-*.sock under link, 78B max |
| 2 launch failure removes pair | same file, case 2 | " | pass (31s browser-fail path) |
| 3 post-mint throw removes pair | same file, case 3 (`--preload` fetch rejection) | " | pass |
| 4 broken-link sweep, no cross-kill | same file, case 4 + U2 end-to-end reaper check | " | pass |
| 5 real-dir/registry/profile pinning + dead-link bcOk contract | `bsr-crit5-green2: bun test --test-name-pattern 'launch registers the real dir\|dead runtime link' page-measure.test.ts` | lane @ post-8700f6df7 | **2/2 pass** |
| 6 anchored paths no longer under /tmp | swi 10/10, simple-banner 1/1, mpa-navigation all gates pass | lane | green |
| lifecycle | `bsr-lifecycle: page-measure-lifecycle.test.ts` | lane | 2/2 pass |
| browser-owner suite | `bun run test:browser-owner` (in-worktree) | `69af6896b` | **5/5 pass, 13.84s** |
| full cheap set | `akrogon verify` (fresh checkout worktree) | `69af6896b` | **green** |

## Commands run
- `akrogon run-check --name …` per proof above (receipts under `implementation/check-*.log`).
- `akrogon verify` → `verify cheap: 0 … verify leaf 69af6896b… green` (after three earlier attempts were killed by the lane group-kill bug found above).
- `bun run test:mpa-navigation` → `mpa-navigation: ok` (all 13 gates).
- Manual: `stopBrowsersByProfiles` killed two leaked browsers (smoke of U1).

## Worker returns folded in
- sa-1 `b17327837` → `e9a9178ee` (U1), clean.
- sa-2 `3d9c18a7b` → `8700f6df7` (U2); suite blocked on host at the time by the lane group-kill bug — final suite proof ran green on lane head `69af6896b` (see above). U2 also verified reaper behavior end-to-end with fake processes.
- sa-3 `8dfb447c8` → `ff373cfe9` (U3), all its §7 commands green after two upstream test corrections.

## Known limitations
- `mintBrowserRuntime` EEXIST retry / non-EEXIST link-error cleanup: review-only (UUID collision can't be forced cheaply).
- `test:browser-owner` remains timing-heavy (~15s real browser kills); it passed standalone and inside verify cheap.
- Stale ignored `node_modules`/`dist` in main's mpa-navigation fixture predate this leaf (Oct 11) and are untouched.

## Unverified criteria
None. Every planned criterion has green proof on `69af6896b` plus a green leaf `akrogon verify` receipt.

## check.fix (round 1) — A seat

Review B verdict `fix` (F1–F3); review A `nits`. B repaired F1+F2 in `check.repair` at `f34b8aa9c` (reproduction `0fb06b373`/`47028d00c`, fixes `2797933ba`/`9e2a751f5`, regression wiring `f34b8aa9c`; verify green `check-cheap-1792060025568-2653815.log`). A's sole item: **F3** — criterion 6 lacked the planned before/after cleanup captures.

Before the captures A removed stale host residue left by the group-killed lanes earlier in the session: `/tmp/swi` (pre-leaf layout), three `pm-*` links, three `page-measure-*` real dirs and their three live browsers (exact-profile `stopBrowsersByProfiles`, then `removeBrowserRuntime`).

| Criterion-6 command | Minted pair observed | After |
|---|---|---|
| `run-check bsr-c6-banner2: bun test ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts` (1/1) | `pm-dd90a083 → run-jiV71Z/bc-sb-xcWqhk` | link+dir gone; no `/tmp` anchors |
| `run-check bsr-c6-swi: bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts` (10/10) | `pm-7d0fd2c7 → run-lSXxxz/swi-TsZFoX` | link+dir gone; `/tmp/swi` absent |
| `run-check bsr-c6-mpa: bun run test:mpa-navigation` (all gates) | `pm-c1615bab → run-GiWVE9/mpa-br-QFJS4w` | link+dir gone; no `mpa-br` profile process; run root removed |

Full captures: `implementation/criterion-6-captures.md`; receipts `check-bsr-c6-{banner2,swi,mpa}-*.log`. Base `176e96f2d`, handed-off head `f34b8aa9c` (reviewed head was `69af6896b`; check.repair added B's five commits). No code changed this pass; verify receipt on `f34b8aa9c` is already green (B's repair pass).
