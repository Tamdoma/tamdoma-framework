# Rebuttal: browser-owner (slot C)

Read 2026-12-02, blepsis HEAD 75f1c16. `cdp-core.mjs` means `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`.

## D1: I accept A's position (`open_tab --headed`, `launch` unchanged)

I withdraw "on `launch`". A's transition fact holds: the current framework text, on a `launch` that starts succeeding, would run `blepsis quit` when it finds no `about:blank` target (`search-providers.md` batch-tab paragraph), closing other sessions' pages. `open_tab --headed` also fits the code better: plain `open_tab` already starts a headless browser when none runs (`cdp-core.mjs:553`, `:3387`), so the flag is the headed form of an existing behavior, and callers stop calling `launch` at all.

Two changes I want recorded with it:

- R1 Serve mode. `open_tab` is an accepted `serve` command, and `launch` is refused there (`/home/ivan/Work/infra/blepsis/SKILL.md` section "Session mode"). `open_tab --headed` can launch a browser and, under the Q2 release, quit one. Change: the leaf states that `serve` refuses `open_tab --headed`, so a long-lived serve process never quits the browser its own pending requests use.
- R2 Scope of the lazy release. The merged Q2 line says "a headed request". Change: name it as `open_tab --headed` only. `launch --headed` keeps today's refusal unchanged, or A's "old text plus new blepsis behaves exactly as today" is false for a caller that meets an idle headless browser.

## D2: I keep lazy release (A,C), not 2c

No new fact. B's 2c trigger never fires for a browser started by `list_tabs` (`cdp-core.mjs:3320-3325`, no daemon), which is the #689 case, and the merged notes already record this.

## Q1 tab-close line: one correction

Point: "`close_tab <target>` stops that target's daemon and runs `Target.closeTarget`".

Fact: a live daemon already shuts itself down when its target is destroyed (`cdp-core.mjs:2707-2709`), and that shutdown removes the socket and owner file (`:2697-2703`).

Change: `close_tab` sends `Target.closeTarget` on a browser-level connection and nothing else. It must not go through `getOrStartTabDaemon` (`:2995`), which would start a daemon for a tab that has none only to stop it. Cost to accept in words: the daemon's cleanup drain then runs against a closed target and may log `cdp.cleanup_failed` lines (`:2680-2688`). If the plan wants those gone, it stops an already live daemon first and never starts one.
