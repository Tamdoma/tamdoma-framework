# Blind notes: browser-owner (slot C)

Read 2026-12-02. blepsis at HEAD 75f1c16. `cdp-core.mjs` means `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`. No blepsis command was run. Chrome behavior not readable from code is marked unverified.

## The loops (both questions)

- L1, reinforcing leak. Every control command starts a browser when none answers (`cdp-core.mjs:553`). Every `open_tab` adds a window (`:3392`). blepsis has no command that closes a tab: `Target.closeTarget` appears only in the render path (`scripts/render.mjs:430`), and `stop` ends the daemon, not the tab (`:2690-2703`). So tabs and browsers only grow.
- L2, the only balancing step is global. `quit` closes the whole browser and every session's pages (`:934-942`). Because it is global, `search-providers.md` step 5 forbids it to anyone who did not launch. The agent's `quit` was also denied by the permission classifier (#959). So the only actor who can balance L1 is the operator.
- L3, ownership is claimed at the wrong level. `launch` refuses whenever a browser runs (`:799-811`), and step 5 uses that refusal as "the status check for an occupied profile". But every other command shares the browser freely: `getWsUrl` reuses any live pinned browser without checking mode or holder (`:518-552`). The browser is already shared. Only `launch` pretends it is owned.
- In #959 the running browser was `mode: headed`, the mode the caller needed. The caller needed a tab in a headed browser. It was refused because it asked for a browser.

## Q1

### Pick: 1c, as "launch means a browser in this mode is up"

`launch` in the mode of the running browser succeeds and gives the caller its own target. Mode mismatch still refuses.

- Reason: it cuts L3. Ownership moves from the browser, which is shared, to the tab, which is not. The question "is the holder idle or busy" stops existing in the same-mode case, so no owner report is needed. Both #959 halts with a headed holder would have run, including the first one, where the other session was really busy. 1a and 1b would both have made that run wait.
- Code size: the refusal branch at `:799-811` gains one condition (`running.mode === mode` returns instead of throwing). No new state file.
- Cost C1: a tab-close command is needed (new code, one `Target.closeTarget` call). Without it "the caller closes only that target" cannot be done and L1 grows faster. This is added code where missing function, not complexity, is the cause.
- Cost C2: the contract of `launch` changes. Tests that pin the refusal change: `tests/integration/launch.test.mjs:170` ("launch and --headed refuse while a dedicated browser runs") and the unit refusal cases in `tests/unit/launch.test.mjs`.
- Cost C3: framework text changes in `search-providers.md` step 5 and line 18 (it resolves "the `about:blank` target the launch opened (the first when several show)", which is wrong in a shared browser), and in `browser-automation.md` lines 39, 151, 234. Text only, no wrapper, so signpost 5a holds.
- Cost C4: "quit only the browser this invocation launched" (`search-providers.md` line 27) becomes unsafe, because another session may have joined after the launch. The rule becomes "close your tab, never quit". A headed window can then stay open after the last Maps run until the operator closes it.

### Rejected

- 1a report only. It leaves L2: the operator is still the only one who can free the browser. It also needs new state. The owner record holds `adapter_path`, `pid`, `started_at` (`:2936`) and no activity time. The idle clock lives only in daemon memory (`:2717-2721`). "Newest activity" means a file write on every command. And a daemon is per tab, not per session, so the report still cannot say which session holds the browser.
- 1b reclaim when idle. "No live daemon" is not "idle". Three cases have no daemon and are in use: (1) the operator typing a login in the headed window by hand, (2) a tab opened by `open_tab` and not yet targeted, since `open` uses a temporary session and starts no daemon (`:3398`), (3) a session paused more than 20 minutes (`IDLE_TIMEOUT`, `:53`). 1b would close the operator's login in progress. It adds a destructive path decided by a proxy signal.
- 1d per-session browsers. It already exists for callers that want it: `BLEPSIS_RUNTIME_DIR` plus `CDP_PROFILE_DIR` (`cdp-core.mjs:79-80`, `:331-332`), used by the framework at `.claude/skills/_shared/libraries/page-measure.mjs:920` and `:1037`. It cannot serve the Maps read, which depends on "the operator's cookie choice in blepsis's dedicated profile" (`search-providers.md` line 27). A fresh profile per session loses that and every login.

### Evidence

- better-than-training · `cdp-core.mjs:799-811` · 2026-12-02 · refusal carries `{mode, pages, port}` only and fires for any running browser, same mode or not.
- better-than-training · `cdp-core.mjs:518-552` · 2026-12-02 · every non-launch command reuses the live browser with no mode or holder check. Sharing is the existing behavior.
- better-than-training · `cdp-core.mjs:3392` · 2026-12-02 · `open` already creates `newWindow: true, background: true` targets, the mechanism 1c needs.
- better-than-training · `cdp-core.mjs:2936`, `:2717-2721` · 2026-12-02 · owner record has no activity time. 1a needs new writes.
- better-than-training · `scripts/render.mjs:430` is the only `Target.closeTarget` in `scripts/` (grep 2026-12-02) · the control path cannot close a tab.
- better-than-training · `search-providers.md` step 5 and lines 18, 27 · 2026-12-02 · the skill treats launch as ownership and depends on the shared profile's cookies.
- operator · INTAKE #959 · 2026-12-02 · holder was `mode: headed` in all three halts. Unverified intake, I did not see the run log.

### Pitfalls

- P1 Two sessions reading Maps at once share one profile and one IP. Google may answer with captcha or unusual-traffic sooner. Removed by: nothing in blepsis. The read already halts on captcha (`search-providers.md` line 27). Not verified whether two parallel reads trigger it.
- P2 `pages.json` is one shared file rewritten by every `list_tabs`, `open_tab` and full-ID resolve (`:3327`, `:3251`). A prefix that was unique for session A can become ambiguous once B opens tabs. Removed by: callers use the full targetId that `open_tab` and the new `launch` output print (`SKILL.md` line 86 already supports it).
- P3 Bare `blepsis stop` stops every session's daemons (`:3082-3084`). Removed by: callers pass a target, as `search-providers.md` line 27 already does.
- P4 The operator's own headed window gains agent windows next to a login in progress. `background: true` is set (`:3392`), and #934 is closed. Focus behavior with two agent windows opening during a manual login is not verified.
- P5 The fresh-launch `about:blank` window (`:848`) becomes a stray tab if the caller is handed a different new target. Removed by: on a fresh launch the caller's target is that first window.
- P6 A headed page in a background window may not draw, and `wheel` refuses then (`SKILL.md` line 75). Two Maps sessions mean one window is always behind. Not verified whether the Maps read uses `wheel`.

### Questions the fork does not ask

- QC1 Does the Maps read need a headed browser, or only a non-headless user agent (`set_user_agent`, `SKILL.md` line 69)? If headless is enough, agents never need a mode, mismatch refusals disappear, and headed stays an operator-only login tool. This would remove more than any option listed.
- QC2 Should blepsis get a tab-close command? 1c depends on it.

## Q2

### Pick: 2a, no self-ending timer. Release an idle headless browser at the headed launch instead.

After 1c one block is left: a headless browser that some session's `list_tabs` or `open_tab` started (`:553`) refuses a later `launch --headed`. That is the #689 mechanism across sessions. A lingering headed browser blocks nothing, because every other command attaches to whatever runs (`:518-552`).

Proposed rule for that one case: `launch --headed` finding a headless browser with no live tab daemon runs the existing `quitBrowser` (`:908`) and then launches. With a live daemon it refuses and names the daemon targets. This is 1b limited to a headless holder.

- Reason: the decision is made once, in one process, at the only moment the idle browser costs anything. It reuses `quitBrowser` and the socket probe `stopDaemons` already does (`:3093`). No background actor, no "am I the last daemon" check across processes.
- It never touches a headed browser, so an operator login in progress cannot be closed by it.
- Cost C5: a headless tab with no live daemon is lost when a headed launch arrives. That hits a session paused more than 20 minutes and the gap between `open_tab` and the first target command. The session then gets `target_not_found` (`:3259`) and must reopen. Headless has no human in it, logins are kept in the profile (`SKILL.md` line 134), and daemon-held overrides are already gone at that point (`SKILL.md` lines 65-72).
- Cost C6: an idle headless browser and its tabs stay in memory until a headed launch or a `quit`. No report names this as a problem (signpost 1a).

### Rejected

- 2b close every browser when the last daemon idles out. An agent touches one tab of the operator's headed browser, the daemon idles out 20 minutes later, and the browser closes while the operator is mid-login in another window.
- 2c close a headless browser when the last daemon idles out. Second choice, same principle (what starts implicitly may stop implicitly). Rejected on its trigger: (1) a browser started by `list_tabs` never has a daemon, since `list` connects directly (`:3320-3325`), so the #689 case never closes, (2) "last daemon" is a check across separate detached processes (`:2974-2978`), and two daemons exiting together each see the other and neither closes, (3) it adds code to the daemon shutdown path (`:2674-2705`) that runs on every tab close. If the operator wants memory reclaimed on a timer, 2c is the option, and hole (1) must be accepted in words.

### Evidence

- better-than-training · `cdp-core.mjs:488-557` · 2026-12-02 · any control command launches headless when no pinned browser answers. Nothing records who caused it.
- better-than-training · `cdp-core.mjs:3320-3331` · 2026-12-02 · `list` starts no daemon.
- better-than-training · `cdp-core.mjs:53`, `:2717-2721`, `:2697-2703` · 2026-12-02 · daemon exits after 20 idle minutes, removes its socket and owner file, leaves the tab and browser.
- better-than-training · `browser-automation.md` line 234 · 2026-12-02 · documents the implicit headless start and that `launch` then refuses.
- model-knowledge · Chrome lifecycle · headed Chrome on Linux exits when its last window closes, and `--headless=new` keeps running with no pages. Not verified today (no browser may be launched). If true, tab close alone ends an unused headed browser with no blepsis code.

### Pitfalls

- P7 Open-tab gap (C5). Removed by: nothing cheap. Accept it, or have `open_tab` leave a daemon running, which is more code.
- P8 Mode `unknown`: with pin files missing the mode reads `unknown` (`:706-712`), covered by `tests/integration/launch.test.mjs:214`. Removed by: treat `unknown` as mismatch that refuses, never as headless.
- P9 Daemon liveness must be read from the socket, not from the owner file. A crashed daemon leaves its owner file behind (`issues/closed/blepsis-v1/runtime-migrate/plan.md:44` notes the same for sockets). Removed by: connect to each `browser-core-*.sock` in the runtime dir, as `stopDaemons` does.
- P10 `stopDaemons` lists targets from `pages.json` (`:3079-3084`), which can be stale, so a daemon for a tab opened after the last snapshot is missed by `quit`. Removed by: the release check scans the runtime dir for sockets instead of reading `pages.json`.

### Questions the fork does not ask

- QC3 Is the cross-session headless-blocks-headed case seen in the field since #689 closed? If not, signpost 1a says ship 1c alone and add nothing for Q2.
- QC1 applies here too: if Maps can run headless, Q2 needs no change at all.

## Short form

Q1: 1c, plus a tab-close command. Q2: 2a, with an idle headless browser released at the headed launch (1b limited to headless), 2c as second choice. Check QC1 first, because it could remove the mode conflict entirely.
