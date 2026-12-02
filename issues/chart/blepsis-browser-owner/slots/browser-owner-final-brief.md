# Final-shape check brief: browser-owner (round 1, A's pick)

You are a consultant slot in a chart-issues door. Read-only. Do not edit any repository file and do not run any blepsis command that launches, quits or attaches to a browser.

## Task

Below is A's pick for the fork with the corrections marked [corr]. Run one focused check: does any line contradict the code, the signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/forks/signposts.md), or another line of this shape, or leave an implementer to guess? Return only defects, each with the line, the fact, path:line evidence read today and the fix. If none, write "No defect." with one line of reason.

## Proposed final shape

Q1: 1c, placed on a new `open_tab --headed`. Q2: 2a, plus a lazy release at the headed request.

Leaf 1, blepsis (registered at /home/ivan/Work/infra/blepsis):
1. `blepsis open_tab --headed [url]` gives the caller its own window in a headed dedicated-profile browser and prints its full target ID, as `open_tab` does today.
   - No browser running: launch headed, and the launch's own window is the caller's target (no stray `about:blank`).
   - Headed browser running: create a new `newWindow: true, background: true` target, as `open` does today.
   - Headless browser running with no live tab daemon: run the existing `quitBrowser`, then launch headed as above.
   - Headless browser running with a live tab daemon, or mode `unknown`: refuse `browser_already_running` naming the mode and each live daemon's target ID.
   - Two callers starting a browser at once: the one that loses Chrome's profile lock shares the winner's browser instead of failing. How is open for the plan.
   - Liveness of a tab daemon is a connect to its `browser-core-*.sock` in the runtime dir, not `pages.json` and not the owner file alone.
2. [corr C R2] The release applies only to `open_tab --headed`. `launch` and `launch --headed` keep today's refusal unchanged, so a caller on the current framework text behaves exactly as today.
3. [corr C R1] `serve` refuses `open_tab --headed`, so a long-lived serve process never launches or quits a browser.
4. [corr C tab-close] `blepsis close_tab <target>` sends `Target.closeTarget` on a browser-level connection and nothing else. It never starts a daemon. A live daemon for that target already shuts itself down on target destroy and removes its socket and owner file. Its cleanup drain may log `cdp.cleanup_failed` lines against the closed target; that cost is accepted.
5. Plain `open_tab` (no flag), `launch`, `quit`, `stop` and every other command keep their current behavior.

Leaf 2, framework (registered at /home/ivan/Work/infra/tamdoma/framework), handed off only after leaf 1 has landed on blepsis main, because blepsis runs from its local checkout and no cross-repo `blocked-by` exists:
6. `search-providers.md` step 5, the batch-tab paragraph and the read-end paragraph: open the batch tab with `blepsis open_tab --headed` and use the printed target, navigate only that target, finish with `blepsis close_tab <target>` on success and on a read failure, and never run `launch`, `list_tabs` for tab lookup, or `quit`. A `browser_already_running` refusal still halts `PROVIDER_MAPS_READ_FAILED`, now naming the busy headless holder.
7. `browser-automation.md` lines that teach `launch --headed` first and the `browser_already_running` repair: point headed callers at `open_tab --headed` and `close_tab`.

Recorded only, not charted: running the Maps read headless with a normal user agent; `list_tabs` no longer starting a browser; non-login checks using isolated runtime dirs.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, for process text. Code under study is the subject of the work and may be read in full.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/slots/browser-owner-final-check-<X>.md where <X> is your slot letter (B or C). Then run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/slots/browser-owner-final-check-<X>.md"
