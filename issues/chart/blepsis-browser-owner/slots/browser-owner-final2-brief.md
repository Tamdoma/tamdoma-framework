# Final-shape check brief: browser-owner (round 2, A's revised pick)

You are a consultant slot in a chart-issues door. Read-only. Do not edit any repository file. Do not run any blepsis command or launch any browser: the operator asked during this round that nothing opens a window on their screen ("test in the background", "this is annoying", 2026-12-02).

## Why the shape changed

A's charting probes on 2026-12-02 (Chrome 158.0.8127.88, Hyprland/Wayland host, isolated runtime dirs, all cleaned up):
- `Target.closeTarget` closes a page target in headless and headed browsers. It returns `success: true` while the target is still listed for a short moment; a re-read 2 s later showed it gone.
- Closing the last page ends a headed browser. A headless browser keeps running with zero pages.
- A second Chrome on the same profile exits: headless with status 21, headed with status 0 after opening an extra window in the running browser.
- In a headed browser, new `open_tab` windows (`newWindow: true, background: true`) reported `Page drawing: paused` in 2 of 6 opens per run across 4 runs, with and without `--disable-backgrounding-occluded-windows`. Pausing is decided by the compositor, not by Chrome's switch. So a shared headed browser can leave a session's Maps window not drawing.
- The dedicated profile, read headless through a probe tab of the currently running shared headless browser (the probe opened and closed only its own tab), got Google's "Before you continue to Google Maps" consent page. A Maps read halts today on this in either mode until the operator makes the cookie choice.

## Proposed final shape (replaces round 1)

Q1: a new option 1e, "agents never own the browser". Q2: 2a, nothing closes itself on a timer. Dropped from round 1: `open_tab --headed`, the lazy release of an idle headless browser, the `launch` and refusal changes.

Leaf 1, blepsis (/home/ivan/Work/infra/blepsis):
1. `blepsis close_tab <target>` closes that one page target.
   - It reads the running browser with `checkRunningBrowser`, never `getWsUrl`, so it never starts a browser; a timed-out probe is rethrown as `port_unreachable`.
   - It resolves a full target ID or an unambiguous prefix against the live page list on that connection.
   - It stops that target's live daemon first when one answers on its socket, and never starts a daemon.
   - It sends `Target.closeTarget` and returns only after the target is gone from `Target.getTargets`, within a bound.
   - No browser running, or no such target: exit 0 and say which. A prefix matching several targets refuses.
   - `serve` and `--port` refuse `close_tab`.
2. Every existing command keeps its behavior. No test opens a visible window.

Leaf 2, framework (/home/ivan/Work/infra/tamdoma/framework), handed off only after leaf 1 lands on blepsis main and after the operator's cookie choice (below), with one live headless Maps read observed at charting first:
3. `search-providers.md` step 5, batch-tab paragraph and read-end paragraph: no `launch`, no `list_tabs` lookup, no `stop`, no `quit`. The batch opens its own tab with `blepsis open_tab <first Maps URL>` (headless when no dedicated browser runs, the running browser otherwise), navigates only that printed target, and finishes with `blepsis close_tab <target>` on success and on a read failure. A user-agent override (`set_user_agent`) is added only if the charting read shows it is needed. The consent repair stays.
4. `browser-automation.md`: drop "headed work needs the windowed browser launched first" for agents; headed `launch` stays an operator tool for logins and the cookie choice; the `browser_already_running` repair names `quit` as the operator's step.

Human-only prerequisite, owner the operator, pending: make the Google cookie choice once in the dedicated blepsis profile (`blepsis quit` when nothing else uses it, `blepsis launch --headed`, open Google Maps, choose, `blepsis quit`).

Recorded only: `list_tabs` no longer starting a browser; non-login checks using isolated runtime dirs.

## Task

One focused check: does any line contradict the code, the signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/forks/signposts.md), or another line, or leave an implementer to guess? Does dropping the headed agent path lose anything #959 (/home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/INTAKE.md) or the Maps procedure needs? Return only defects, each with the line, the fact, path:line evidence read today and the fix. If none, write "No defect." with one line of reason.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, for process text. Code under study is the subject of the work and may be read in full.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/slots/browser-owner-final2-check-<X>.md where <X> is your slot letter (B or C). Then run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/slots/browser-owner-final2-check-<X>.md"
