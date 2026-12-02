# Browser owner

## Question

Q1. When a caller needs the dedicated-profile blepsis browser and one is already up, what should happen?

Today `launchBrowser` (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`, `launchBrowser`) refuses `browser_already_running` with `{mode, pages, port}` only, and `search-providers.md` step 5 halts `PROVIDER_MAPS_READ_FAILED` and never quits a browser it did not launch. In #959 the browser stayed up for hours after its sessions ended and only the operator could free it.

- 1a Report only: the refusal also names the live tab daemons (from the existing `browser-core-<targetId>.owner.json` records) and their newest activity, so a caller or operator can tell idle from busy. Freeing the browser stays a human step.
- 1b Reclaim when idle: `launch` closes a running browser itself and starts its own when no blepsis tab daemon is live (every daemon exited on its 20-minute idle timer or its tab closed), and refuses with the holder detail otherwise.
- 1c Share instead of own: `launch` in the same mode as the running browser gives the caller its own new window target instead of refusing, and the caller closes only that target at the end. A mode mismatch still refuses with the holder detail.
- 1d Per-session browsers: each session gets its own runtime dir and profile.

Q2. Should the dedicated browser end its own life when nothing uses it?

Control commands (`list_tabs`, `open_tab`, every target command) start a headless browser when none is running (framework `.claude/skills/_shared/subroutines/connectors/browser-automation.md`), and nothing ever closes a browser no caller launched explicitly.

- 2a No: lifetime stays explicit (`launch` and `quit`).
- 2b Yes, for every browser: when the last tab daemon exits on idle, the browser closes.
- 2c Yes, only for a headless browser.

### Carries

- Signposts (A's, Full autopilot): 1a keep a report only when current code on a live path has the defect, fix by changing or deleting code; 2a narrow blocking authority to deterministic invariants, untouchable: client-original write protection, secrets, live-change and spend grants; 5a fix the cause in the owning repo (blepsis for #959), add no framework-side wrapper. Full record: /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/forks/signposts.md.
- Operator instruction, 2026-12-02 door message 2, every chart: "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code."
- Shared opening map positions carried into this chart (issue-loops/CHART.md `## Map`): F5.1 report plus reap dead owners (C, rebuttal R11) vs also reap idle owners (B). C's map also named an option to close a headless browser when its last daemon idles out.
- Related: Tamdoma/tamdoma-framework#689 (closed, same halt code, pre-launch `list_tabs` started a headless browser), #934 (closed, headed windows taking focus).
- Destination repo: blepsis, registered at /home/ivan/Work/infra/blepsis (origin Tamdoma/blepsis), HEAD 75f1c16.
- Operator 2026-12-02, sent during A's headed probes, verbatim: "test in the backgroun" and "this is annoying". A's reading: no probe or test opens a visible window (INTAKE.md `## Agent findings`).

## Findings

Exchange files: slots/browser-owner-B.md, -C.md, -merged.md, -rebuttal-B.md, -rebuttal-C.md, -final-check-B.md, -final-check-C.md, -final2-check-B.md, -final2-check-C.md.

- Blind notes: B and C both picked 1c (share the browser, own the tab) and rejected 1a, 1b, 1d. On Q2, B picked 2c and C picked 2a plus a release of an idle headless browser at the headed request. A first proposed 1b with an age bound and withdrew it: a headed operator login has zero daemons and no age signal (B,C), and a session that launched in step 5 has zero daemons through its WebSearch steps (B).
- Rebuttals: B and C accepted A's placement of 1c on `open_tab --headed` (D1) and the lazy release over 2c (D2).
- Round-1 final check: C F1-F4 and B 1-4 accepted (bounded retry after release, fresh-launch target rule, `stop` fate, Windows, `close_tab` never launching, `--port`, timed-out probe, halt wording).
- Charting proofs, A, 2026-12-02, Chrome 158.0.8127.88, Linux Hyprland/Wayland, blepsis HEAD 75f1c16, isolated `BLEPSIS_RUNTIME_DIR` under `/tmp/bp-*`, all browsers ended and dirs removed (checked with `pgrep -f user-data-dir=/tmp/bp-` = 0):
  - P1 `Target.closeTarget` on a page target, headless and headed (scratchpad probe.mjs via `cdp-core.mjs` `launchBrowser`, `CDP`): `{success: true}`, target gone from `Target.getTargets` 500 ms later. Limits: one target, no live daemon attached.
  - P2 last page closed: headed browser exits; headless keeps running with zero pages. Limits: Chrome 158 on Linux only.
  - P3 second Chrome on the same profile while one runs: headless exits status 21; headed exits status 0 and opens an extra window in the running browser. Limits: not through blepsis.
  - P4 headed `blepsis open_tab https://example.com/` six times per run, four runs, with and without `--disable-backgrounding-occluded-windows` (via a `CDP_BROWSER_BINARY` wrapper): `Page drawing: paused` in 1-2 of 6 per run in both cases. Pausing is the compositor's, not Chrome's switch. These runs opened visible windows; the operator objected and headed probing stopped.
  - P5 the real dedicated profile, through the shared headless browser that was already running (another session's live daemon present): `blepsis open_tab "https://www.google.com/maps/search/?api=1&query=Katz%27s%20Delicatessen%2C%20New%20York"`, `blepsis eval` read: `HeadlessChrome` UA, redirected to `consent.google.com`, title "Before you continue to Google Maps". Cleanup: `blepsis stop <target>` then `Target.closeTarget`; the target was still listed at once and gone 2 s later. Limits: proves the consent page, not a Maps value read headless.
- Round-2 final check (on 1e): C F1-F5 accepted. B 1, 3, 4 accepted. B 2 split with C F4 on a live daemon not owned by this install: B refuse `daemon_foreign` without closing, C close the tab without sending `stop`.

## Taken

A's pick under Full autopilot, 2026-12-02. Not operator words.

Q1: 1e, agents never own the browser (new option, replacing A's round-1 pick of 1c on `open_tab --headed`). Q2: 2a, nothing closes itself on a timer.

Reason: P4 shows a shared headed browser leaves some sessions' windows not drawing, every headed agent window shows on the operator's screen (operator, "this is annoying"), and P5 shows the Maps read needs the operator's cookie choice in either mode. Without a headed agent path the mode conflict and the `browser_already_running` halt leave the agent path entirely, with the least new code: one blepsis command. Signposts 1a, 2a and 5a and the operator's "reduce the code ... first" decided it.

Binding shape:

blepsis leaf:
1. `blepsis close_tab <target>` closes that one page target.
   - It reads the running browser with `checkRunningBrowser`, never `getWsUrl`, so it never starts a browser; a timed-out probe is rethrown as `port_unreachable`.
   - It resolves a full target ID or an unambiguous prefix against the live page list on that connection; a prefix matching several targets refuses.
   - It connects to that target's daemon socket directly (not `pages.json`). An owned live daemon is sent `stop` first; a stop error is printed and closing continues, as in `quitBrowser`. A live daemon not owned by this install is not sent `stop`; the tab is still closed and that daemon ends itself on target destroy. It never starts a daemon.
   - It sends `Target.closeTarget` and returns after the target is gone from `Target.getTargets`. If the browser exits because that was its last page, the target counts as closed, the runtime state files are removed as `quitBrowser` does, and it exits 0. A target still listed at the bound exits non-zero with a named error carrying the target ID.
   - No browser running, or no such target: exit 0 and say which.
   - `serve` and `--port` refuse `close_tab`.
2. Every existing command keeps its behavior. No test opens a visible window.

framework leaf, handed off only after the blepsis leaf lands on blepsis main, after the operator's cookie choice, and after one live headless Maps read with the dedicated profile shows every required value (with `set_user_agent` tried). If that read does not show them, the framework leaf is not handed, this fork reopens on the headed path, and the blepsis leaf stands:
3. `search-providers.md`: step 5 opens no browser before WebSearch; the read opens the batch tab with `blepsis open_tab` (about:blank), runs `blepsis set_user_agent <target>` only if the charting read needed it, navigates that printed target for every provider including the first, and finishes with `blepsis close_tab <target>` on success and on a read failure. No `launch`, no `list_tabs` lookup, no `stop`, no `quit`. Both "headed requirement" clauses go; the consent repair names the operator's cookie-choice steps.
4. `browser-automation.md`, `arch-discover-providers/SKILL.md` and `kit/quickref.md`: no headed requirement for agents; headed `launch` is an operator tool for logins and the cookie choice; the `browser_already_running` repair names `quit` as the operator's step. Accepted edge case, in words: a batch that starts while the operator's own headed browser is up opens one window there and proceeds; it reads with `navigate` and `eval`, never `wheel`.

Human-only prerequisite, owner the operator, pending: make the Google cookie choice once in the dedicated blepsis profile (`blepsis quit` when nothing else uses it, `blepsis launch --headed`, open Google Maps, choose, `blepsis quit`).

Rejected: 1a (leaves the operator as the only release), 1b (no daemon is not idle: operator logins, fresh launches), 1c on `launch` or on `open_tab --headed` (P4 paused windows, windows on the operator's screen, more code), 1d (loses the dedicated profile's cookies), 2b (closes an operator's headed window), 2c (never fires for daemon-less browsers, cross-process race).

Standing dissent: B, round-2 check item 2, would refuse `daemon_foreign` without closing a tab whose live daemon belongs to another install. A took C's F4: the caller opened the tab and owns it; closing ends that daemon without a stop the other install would have to accept.

Recorded only: `list_tabs` no longer starting a browser (B); non-login checks using isolated runtime dirs (B); whether the old headed decision in framework `0b9849fc73` had a reason not written down (A).
