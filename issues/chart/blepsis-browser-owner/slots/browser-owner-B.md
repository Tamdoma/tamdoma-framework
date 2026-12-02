# Blind fork notes — browser-owner (Slot B)

Date: 2026-12-02
Subject: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/forks/browser-owner.md`

## System loops observed in current code

1. **R1 — Orphaned browser accumulation (reinforcing):** A session launches Chrome or triggers implicit headless launch via `getWsUrl()` (`cdp-core.mjs:488-557`), then exits without `blepsis quit` (crash, halt, auto-mode permission denial on `blepsis quit` per `INTAKE.md:40`, or "never quit a browser you did not launch"). Later callers attach to that live browser and add tabs (`INTAKE.md:36`), also never quitting it. Per-tab daemons auto-exit after 20 min (`IDLE_TIMEOUT`, `cdp-core.mjs:53,2717`) and detach via `Target.detachFromTarget` (`cdp-core.mjs:2691`), but never close tabs or the browser. Result: the browser stays alive forever.
2. **R2 — Blind-refusal escalation & retry burn (reinforcing):** `launchBrowser` (`cdp-core.mjs:799-812`) refuses `browser_already_running` with `{ mode, pages, port }` only — no live-daemon or activity signal — and enforces whole-browser exclusivity even for same-mode callers. `search-providers.md:13` halts `PROVIDER_MAPS_READ_FAILED` (~85–90K tokens/run, `INTAKE.md:64`) and retries fail identically until a human runs `blepsis quit`.
3. **R3 — Implicit headless launch leak (reinforcing):** `list_tabs`, `open_tab`, and every target command call `getWsUrl()` (`cdp-core.mjs:553,3322,3387,3248`), silently launching a headless browser that no caller explicitly owns or quits. Because Chrome allows only one process per `--user-data-dir`, that unowned headless browser permanently blocks future `launch --headed` runs (mechanism of #689; also makes any polling `blepsis list_tabs` watcher resurrect headless Chrome if it ever closes).

---

## Q1: When a caller needs the dedicated-profile blepsis browser and one is already up, what should happen?

### 1. Pick, reason, and cost

**Pick: `1c` — Share instead of own** (same-mode `launch` creates and returns a new window target for the caller, who closes only that target at the end; mode mismatch refuses with live-daemon holder detail and newest activity).

**Reason (systems view):**
- Chrome's real deterministic invariant (Signpost 2a) is **one browser process per `--user-data-dir` in one mode (`headless` or `headed`)**, not one session per browser. Refusing a same-mode `launch` is an artificial exclusivity lock that manufactures R2 and makes R1 fatal to every subsequent headed run.
- **Cuts R2 directly** for same-mode contention and eliminates all three halts in #959: Halt #1 (concurrent Maps read on a headed browser, `INTAKE.md:35`) and Halts #2–3 (5 leftover tabs from finished sessions in a headed browser, `INTAKE.md:36-39`) all succeed immediately without waiting 20 minutes or escalating to an operator.
- **Preserves operator headed logins:** If the operator is mid-login in a headed browser (0 blepsis daemons live), a headed agent opens its own separate window and closes only that window; a headless `launch` sees mode mismatch and refuses with holder detail. Neither ever closes the operator's window.
- **Supports two concurrent Maps sessions:** Both run `launch --headed`, each gets its own distinct `targetId` in its own window, both share the dedicated profile's Google consent cookies (`search-providers.md:27`, `SKILL.md:134`), and neither kills the other on completion.
- **Removes code/state complexity where it causes bugs, adds code only where missing:** Replacing whole-browser ownership with per-target ownership eliminates the fragile `list_tabs` → "pick first `about:blank`" + "did I launch this browser?" logic in `search-providers.md:13,18,27`. `Target.createTarget({ url: 'about:blank', newWindow: true, background: true })` already exists at `cdp-core.mjs:3392`. Adding per-target close (`close_tab`) and holder detail on mode mismatch is small, justified because the missing primitive (no `close_tab` exists in `blepsis.mjs:60-268`), not excess complexity, is the cause.

**Cost:**
- Adds a new `close_tab <target>` CLI operation (today `stop` only detaches the daemon and leaves the tab open, `cdp-core.mjs:2674-2705`, `page-measure.mjs:1404`) and extends `launch` output to print the target ID (and whether the browser was launched or shared).
- Breaking contract change for `launch` same-mode tests (`tests/unit/launch.test.mjs:555-658`, `tests/integration/launch.test.mjs:170-212`) and requires updating `search-providers.md:13,18,27` so callers close only their returned target instead of calling `blepsis quit`.
- Does not by itself clear a **mode-mismatch** stale browser (e.g., abandoned headless browser blocking `launch --headed`); relies on **Q2 (`2c`)** to clear idle headless browsers.
- Crashed headed sessions still leave an orphan tab inside the headed browser (though it no longer blocks future headed sessions).
- Two concurrent Maps sessions share profile cookies/storage and Google's rate-limit/captcha surface from one profile; creating a second headed window triggers one WM window-open event per concurrent session (#934 risk — unverified live).

### 2. Rejected options and reasons

- **`1a` (Report only):**
  - *Loops:* Leaves R1, R2, and R3 completely intact. Only improves diagnostics for the human who still has to run `blepsis quit`.
  - *What it breaks/leaves broken:* Every #959-style stall still halts `PROVIDER_MAPS_READ_FAILED` (85–90K tokens/run) for hours whenever a session ends without `quit` (or `quit` is denied by auto-mode permissions, `INTAKE.md:40`). Two concurrent Maps sessions still block each other (Halt #1). Also, `owner.json` today (`cdp-core.mjs:2936`) stores only `{ adapter_path, pid, started_at }` — no last-activity time — and a manual operator login has 0 daemons, so "0 live daemons" still cannot distinguish "operator typing 2FA" from "abandoned 3 hours ago."
  - *Operator headed login:* Safe (never closes). *Two concurrent Maps sessions:* Second halts.
- **`1b` (Reclaim when idle — close running browser when 0 live tab daemons):**
  - *Loops:* Partially cuts R1 on abandoned browsers after 20 min, but leaves R2 intact during active overlap AND during the 20-minute `IDLE_TIMEOUT` window (`cdp-core.mjs:53`) after unstopped sessions; introduces a destructive false-idle kill loop.
  - *Breaks operator's headed session with logins in progress (critical):* `launch --headed` (`cdp-core.mjs:780-898`), `list_tabs` (`cdp-core.mjs:3320-3331`), and `open_tab` (`cdp-core.mjs:3384-3486`) spawn **zero tab daemons**. Human clicks/typing in Chrome never spawn or refresh a CDP daemon. Any agent calling `launch` sees 0 live daemons and immediately sends `Browser.close`, destroying the operator's login window mid-2FA or mid-consent. Even adding a post-launch grace period fails once a human keeps a login/review window open past the grace window.
  - *Breaks two concurrent Maps sessions in TWO ways (critical):* (a) While Session 1 has a live daemon reading Maps, Session 2 still gets refused and halts (fails Halt #1 of #959, `INTAKE.md:35`). (b) Worse, in `search-providers.md:13-18`, Session 1 runs `blepsis launch --headed` in step 5, then runs **minutes of WebSearch** in steps 6–7 before running `list_tabs`/`navigate` (its first daemon attach) in step 8. During steps 5–7, Session 1 has **0 live daemons** — Session 2's `launch --headed` kills Session 1's browser out from under it!
- **`1d` (Per-session browsers — own runtime dir and profile per session):**
  - *Loops:* Eliminates contention, but replaces one shared leak with N unbounded orphaned Chrome processes and profile dirs on crashes/halts.
  - *Breaks dedicated-profile requirements (critical):* Directly contradicts Q1's premise ("caller needs the dedicated-profile blepsis browser") and breaks `search-providers.md:27` (Google Maps needs the operator's saved cookie consent choice in the dedicated profile) and `SKILL.md:134` (logins persist across launches/mode switches). Cloning the profile per session risks SQLite/LevelDB corruption on live profiles, duplicates disk/RAM, and discards any new login/consent cookies the operator enters. Note: callers that do *not* need the shared profile already have isolated `BLEPSIS_RUNTIME_DIR` + `CDP_PROFILE_DIR` (`cdp-core.mjs:79-82,331-333`, already used by `page-measure.mjs:920,1037` and framework tests).

### 3. Evidence

- **Tier 1 (live code & tests, read 2026-12-02):**
  - `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:53,2674-2725,2935-2937` — `IDLE_TIMEOUT = 20 * 60 * 1000`; `owner.json` records only `{ adapter_path, pid, started_at }` once on listen (no last-activity timestamp written on `handleCommand`); `shutdown()` detaches and exits without closing the tab or browser.
  - `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:780-812,840-851` — `launchBrowser` refuses `browser_already_running` with `{ mode, pages, port }` only and spawns no tab daemon.
  - `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:3078-3127` — `stopDaemons` iterates only `pages.json`, not `RUNTIME_DIR` owner files.
  - `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:3320-3331,3384-3486,3505` — `list` and `open` spawn no tab daemon (`open` uses `Target.createTarget({ url: 'about:blank', newWindow: true, background: true })` at line 3392, attaches temporarily, detaches); only target-bound commands call `getOrStartTabDaemon` (line 3505).
  - `/home/ivan/Work/infra/blepsis/scripts/blepsis.mjs:60-268` — `COMMAND_MAP` has `launch`, `open_tab`, `stop`, `quit`, and no `close_tab`.
  - `/home/ivan/Work/infra/blepsis/SKILL.md:31-33,121,126,132,134` — headed mode exists for interactive logins; shared profile preserves logins across mode switches; `BLEPSIS_RUNTIME_DIR`/`CDP_PROFILE_DIR` already provide per-session isolation.
  - `/home/ivan/Work/infra/blepsis/tests/unit/launch.test.mjs:555-658`, `/home/ivan/Work/infra/blepsis/tests/integration/launch.test.mjs:170-212` — lock current same-mode and cross-mode `browser_already_running` refusal.
  - `/home/ivan/Work/infra/blepsis/tests/integration/hidden-tabs.test.mjs:67-126` — proves multiple `newWindow: true, background: true` targets animate and scroll concurrently.
  - `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md:13-18,27` — step 5 launches `--headed`, steps 6–7 run WebSearch (0 daemons), step 8 picks first `about:blank` via `list_tabs`, needs dedicated-profile cookie consent, calls `blepsis quit` at end.
  - `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/page-measure.mjs:920,1037,1284,1404`, `.claude/skills/dev-build-emdash/test/spine.test.ts:21-22`, `.claude/skills/dev-build-astro/test/lead-trigger/run.js:343-348`, `.claude/skills/dev-build-astro/test/mpa-navigation/run.js:315-316` — automated non-login callers already isolate `BLEPSIS_RUNTIME_DIR` + `CDP_PROFILE_DIR`; `page-measure.mjs:1404` confirms `blepsis stop` leaves the tab open.
- **Tier 2 (incident intake & git history, read 2026-12-02):**
  - `/home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/INTAKE.md:29-42,64,81-82` — #959 report (2026-12-01): 3 halts on `mode: headed`, Halt #1 during active Maps read, Halts #2–3 on 5 tabs from finished CosMedic/Korvat sessions, `blepsis quit` denied by auto-mode classifier, 85–90K tokens/halt, #689 and #934 context.
  - Framework commit `3a3457e744` (2026-11-29): changed `search-providers.md` to reuse launch's `about:blank` tab instead of calling `open_tab` per provider because headed `open_tab` windows stole focus (#934).
- **Tier 3 (unverified live runtime behavior — brief forbids launching/attaching to a browser):**
  - Whether `Target.createTarget({ newWindow: true, background: true })` in headed Chrome steals focus on Linux/Hyprland when a second session shares an already-headed browser.
  - Whether closing the final page target via `Target.closeTarget` causes Linux Chrome to exit cleanly and drop `DevToolsActivePort` on its own in both headed and `--headless=new` modes.

### 4. Pitfalls and what removes each

1. **Unmodified caller calls `blepsis quit` on a shared browser (kills operator/peer session):**
   - *Removal:* Add `close_tab <target>` to blepsis (stops target's daemon + `Target.closeTarget`), print the full 32-char `Target: <targetId>` and `Shared: true|false` from `launch`, and update `search-providers.md:13,18,27` to navigate the returned target and call `blepsis close_tab <target>` instead of `list_tabs` + `blepsis quit`.
2. **Stale `.owner.json` / `.sock` files from crashed daemons reported as live holders on mode mismatch:**
   - *Removal:* Scan `RUNTIME_DIR` for `browser-core-*.owner.json`, verify liveness by probing the daemon socket (POSIX `ECONNREFUSED`/`ENOENT` = dead) and/or `process.kill(pid, 0)` (as in `migrate.mjs:62-71`), unlink confirmed-dead `.owner.json`/`.sock` files before reporting holders.
3. **Missing last-activity timestamp in `owner.json`:**
   - *Removal:* Have `runDaemon`'s `handleCommand` (`cdp-core.mjs:2724-2725`) update the `owner.json` mtime (`utimesSync` — one syscall, no JSON rewrite race) or record `last_activity_at` so mode-mismatch refusals report accurate newest activity without extra IPC.
4. **Concurrent `launch` race when no browser is running yet (two callers pass `checkRunningBrowser` simultaneously and spawn two Chromes against one `--user-data-dir`):**
   - *Removal:* Serialize the check-and-spawn/attach window in `launchBrowser` with a short runtime lockfile (e.g., `O_EXCL` lock in `RUNTIME_DIR` with PID liveness check, released once Chrome announces DevTools or target is created) so the second caller waits briefly and cleanly attaches in `1c` mode rather than colliding on Chrome's `SingletonLock`.
5. **Mode `unknown` (`browser-pin.json` deleted while `<profile>/DevToolsActivePort` is still live, `cdp-core.mjs:706-712`):**
   - *Removal:* Treat `mode: 'unknown'` as a mode mismatch (fail closed with holder detail) so `launch` never guesses headed vs headless.
6. **Headed window focus stealing (#934) on concurrent `launch --headed`:**
   - *Removal:* Keep `newWindow: true, background: true` (required so both concurrent sessions have an animating, non-paused page per `tests/integration/hidden-tabs.test.mjs`), which limits window creation to at most once per concurrent session rather than once per provider; verify live on Linux/Hyprland during implementation.

### 5. Questions this fork does not ask

1. **Should `close_tab <target>` be added to blepsis's canonical CLI (and `search-providers.md` updated to adopt it)?** Without `close_tab`, `1c`'s promise ("the caller closes only that target at the end") cannot be implemented using existing blepsis operations (`blepsis.mjs:60-268`), and leaving `search-providers.md` calling `blepsis quit` would make `1c` unsafe.
2. **Why did non-login checks (CosMedic/Korvat dev servers and workers.dev in `INTAKE.md:36`) attach to the shared dedicated-profile browser at all?** Skills that do not need saved logins/cookies (like `blepsis-verify` or ad-hoc rendered-site checks) pollute the shared browser unless they use isolated `BLEPSIS_RUNTIME_DIR`/`CDP_PROFILE_DIR` (as `page-measure.mjs` already does) or `render_*`.
3. **On a mode mismatch where the running browser is `headless` and has 0 live daemons (plus no recent activity), should `launch --headed` refuse (waiting for Q2's idle close) or reclaim that idle headless browser immediately?** Reclaiming an idle *headless* browser never risks an operator's headed login window, though it still needs a brief grace window after `launch`/`open_tab` so an attaching headless caller is not killed before its first daemon spawns.

---

## Q2: Should the dedicated browser end its own life when nothing uses it?

### 1. Pick, reason, and cost

**Pick: `2c` — Yes, only for a headless browser.**

**Reason (systems view):**
- **Cuts R3 (implicit headless launch leak):** `getWsUrl()` (`cdp-core.mjs:553`) implicitly launches a headless browser on `list_tabs`, `open_tab`, and every target command (`browser-automation.md:234`). Implicit birth without automatic death guarantees resource leaks and causes stale headless browsers to block future `launch --headed` calls (#689 cross-session variant).
- **Deterministic safety boundary (Signpost 2a):** A `--headless=new` browser has no GUI window (`cdp-core.mjs:841`, `SKILL.md:134`) — **100% of its activity flows through blepsis/CDP**. When no blepsis activity or daemon remains after idle, it is provably unused.
- **Protects operator headed logins (Stress Test A):** A headed browser has human keyboard/mouse interaction invisible to CDP daemons. Exempting headed browsers guarantees blepsis will never close an operator's visible login/2FA/inspection window behind their back.
- **Complements `1c` cleanly:** With `1c` handling headed-on-headed and headless-on-headless sharing, the only unblocked mode-mismatch stall left from finished sessions is an abandoned headless browser blocking `launch --headed`. `2c` closes that loop automatically without human intervention.

**Cost:**
- Adds headless auto-close logic in `cdp-core.mjs` (must check `browser-pin.json` confirms `mode === 'headless'` and no other live daemon exists before sending `Browser.close` and cleaning runtime files).
- Does **not** auto-close a leaked headed browser whose caller crashed before `close_tab` (acceptable because `1c` prevents that headed browser from blocking subsequent `launch --headed` calls, and the operator can see and close the window).
- Small edge window (up to the idle timeout) between a headless session ending and the browser closing, during which a `launch --headed` caller still sees a mode-mismatch refusal (now with accurate holder/activity details).

### 2. Rejected options and reasons

- **`2a` (No — lifetime stays explicit):**
  - *Loops:* Leaves R3 completely uncut. `getWsUrl()` (`cdp-core.mjs:553`) already broke explicit lifetime on the launch side; refusing auto-close on the teardown side leaves an asymmetric leak where every implicit headless launch lives until reboot or manual `blepsis quit` (which auto-mode permissions blocked in `INTAKE.md:40`).
  - *What it breaks:* Any skill running `list_tabs`/`open_tab`/`navigate` without `quit` (e.g. `write-network-link-plan/subroutines/connectors/blepsis-verify.md:9-10`) leaves an immortal headless browser that permanently blocks `arch-discover-providers` (`launch --headed`) on mode mismatch even under `1c`.
  - *Operator headed login:* Safe. *Two concurrent Maps sessions:* Unaffected once headed is up, but blocked beforehand if any prior headless session ran without `quit`.
- **`2b` (Yes, for every browser — close on last daemon idle exit):**
  - *Loops:* Cuts R1 and R3, but introduces a **false-idle kill loop** against headed sessions because CDP daemon activity is NOT a valid proxy for human activity in a visible window.
  - *Breaks operator's headed session with logins in progress:* If an agent opened a headed page (e.g. `search-providers.md:27` hitting Google cookie consent and halting for the operator to resolve it, or the operator ran `blepsis open_tab` + a command and then worked interactively in the window), when that tab's daemon hits `IDLE_TIMEOUT` (20 min, `cdp-core.mjs:53`), `2b` sends `Browser.close` and **destroys the operator's visible window mid-task**.
  - *Breaks two concurrent Maps sessions:* If Session 1's daemon idles out while Session 2 has already called `launch --headed` and is in steps 6–7 WebSearch (0 daemons attached yet, `search-providers.md:14-18`), `2b` closes the headed browser out from under Session 2!

### 3. Evidence

- **Tier 1 (live code & tests, read 2026-12-02):**
  - `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:488-557` — `getWsUrl()` calls `launchBrowser()` (default `headless: true`, line 783) implicitly whenever no valid pinned browser answers.
  - `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:53,2674-2725,2797-2798,2921` — `runDaemon` has `IDLE_TIMEOUT = 20 * 60 * 1000`, holds an open `cdp` browser WebSocket, and exits on idle, tab close, or `stop` without ever closing the browser.
  - `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:622-630,706-712` — `browser-pin.json` records `mode: 'headless' | 'headed'`; `checkRunningBrowser` falls back to `'unknown'` when pin is absent/mismatched.
  - `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:908-959` — `quitBrowser` closes Chrome via `Browser.close` and cleans `DevToolsActivePort`, `browser-pin.json`, `pages.json` via `removeRuntimeStateFiles` (lines 639-643).
  - `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:3320-3331,3384-3486` — `list` and `open` auto-launch headless Chrome via `getWsUrl()` while spawning zero tab daemons.
  - `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/subroutines/connectors/browser-automation.md:234` — explicitly documents implicit headless auto-launch on `list_tabs`, `open_tab`, and every target command.
  - `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-network-link-plan/subroutines/connectors/blepsis-verify.md:9-10` — live framework skill that uses `list_tabs`/`navigate`/`eval`/`network` and never calls `launch` or `quit`.
  - `/home/ivan/Work/infra/blepsis/tests/integration/launch.test.mjs:133-168` — locks current `list` auto-launch behavior.
- **Tier 2 (incident intake, read 2026-12-02):**
  - `/home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/INTAKE.md:38,40,81` — #689 (pre-launch `list_tabs` started a headless browser that blocked `launch --headed`), #959 watcher polling `list_tabs` every 60 s, and auto-mode permission classifier denying `blepsis quit`.
- **Tier 3 (unverified live runtime behavior):**
  - Exact timing/exit behavior of headless Chrome under `Browser.close` vs closing its last page target via `Target.closeTarget` on Linux — unverified today (brief forbids launching a browser).

### 4. Pitfalls and what removes each

1. **Zero-daemon headless leak (`list_tabs`, `open_tab`, or `launch` headless without any subsequent target command):**
   - Because `launch`, `list`, and `open` spawn **no** tab daemon (`cdp-core.mjs:780-898,3320-3331,3384-3486`), "when the last tab daemon exits on idle" never fires for a browser that never had a daemon!
   - *Removal:* Either stop `list_tabs` from auto-launching Chrome (see Question 1 below) AND ensure a headless browser tracks idle even at 0 daemons (e.g., `launchBrowser({ headless: true })` attaches a daemon to its initial tab or starts one lightweight idle timer reset by `open`/`list`/daemon commands), so an untouched headless browser still closes after `IDLE_TIMEOUT`.
2. **Explicit `blepsis stop <target>` exits the last daemon without hitting the idle timer:**
   - A well-behaved caller (e.g., `blepsis-verify` or a script) that finishes with `blepsis stop <target>` exits its daemon via `stopAfter: true` (`cdp-core.mjs:2797-2798,2921`), NOT on idle. If `2c` triggers only on idle timeout, `stop` leaks the headless browser forever; if `2c` triggers *immediately* on `stop`, sequential-tab callers (`stop <t1>` then `open_tab <url2>`, including `page-measure.mjs`) get their browser killed mid-run!
   - *Removal:* Do NOT close immediately on `stop`; either let a browser-level headless idle timer (pitfall 1) fire after quiet time with 0 live daemons, or close only when `close_tab` closes the last remaining page target (see Question 2 below).
3. **Mode `unknown` (`browser-pin.json` absent or mismatched):**
   - *Removal:* Auto-close ONLY when `browser-pin.json` matches the live browser's `port` and `ws_path` AND explicitly says `mode === 'headless'`. Never auto-close `mode: 'headed'` or `mode: 'unknown'`.
4. **Race between last daemon sending `Browser.close` and a concurrent `open_tab`/`navigate`/`launch`:**
   - *Removal:* Re-check for any live daemon (and recent `open`/`list` activity) immediately before `Browser.close` under the same short runtime lockfile used by `launchBrowser`; any caller that still hits a closing socket receives `connection_refused` / `websocket_dropped` (`retryable: true`, `cdp-core.mjs:253,265`).
5. **Unlinking runtime state files for a foreign/restarted browser:**
   - *Removal:* Confirm `DevToolsActivePort` still matches the daemon's own `port`/`ws_path` before calling `removeRuntimeStateFiles()` (`cdp-core.mjs:639-643`).

### 5. Questions this fork does not ask

1. **Should `blepsis list_tabs` stop auto-launching a headless browser?** Today `list_tabs` (`cdp-core.mjs:3320-3331`) calls `getWsUrl()`, so a read-only check — including the 60 s `list_tabs` polling watcher in `INTAKE.md:38` — silently spawns a headless Chrome when none is running! That directly contradicts `2c` (any watcher polling `list_tabs` will immediately resurrect a headless browser right after `2c` closes it) and was the root mechanism of #689. Making `list_tabs` report empty when no browser is running removes a perverse reinforcing loop with *less* code (requires updating `tests/integration/launch.test.mjs:133-168` and `browser-automation.md:234`).
2. **If `1c` adds `close_tab <target>`, should closing the last page target of a headless browser close the browser immediately (instead of waiting 20 minutes)?** When every caller closes its own target via `close_tab`, closing the final page of a headless browser (or verifying whether Linux Chrome exits automatically on last-target `Target.closeTarget` and cleaning runtime files) frees the dedicated profile in seconds rather than leaving a 20-minute headless window before `launch --headed` can run.
3. **Should `IDLE_TIMEOUT` (20 minutes, `cdp-core.mjs:53`) stay 20 minutes for headless browser auto-close, or use a shorter quiet window once 0 daemons are live?** A 20-minute daemon timer makes sense while a session is pausing between commands on an attached tab, whereas a headless browser with 0 live daemons (after explicit `stop` or `close_tab`) staying up 20 minutes still stalls an incoming `launch --headed` for up to 20 minutes unless the quiet window is shorter or `launch --headed` can reclaim a 0-daemon idle headless browser.
