# Final-shape check: browser-owner (slot C, round 1)

Read 2026-12-02, blepsis HEAD 75f1c16. `cdp-core.mjs` means `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`. No contradiction with the signposts or between lines. Four places leave the implementer to guess.

## F1 · Line 17, quit then launch in one process

- Line: "Headless browser running with no live tab daemon: run the existing `quitBrowser`, then launch headed as above."
- Fact: `quitBrowser` returns when the CDP port stops answering (`cdp-core.mjs:944-951`). That is not proof the Chrome process has exited and released the profile. A launch on a profile still held fails as `browser_launch_failed`, `retryable: true` (`cdp-core.mjs:875-877`, `:863-867`). The only existing proof of quit followed by launch runs them as separate processes with a 5 s fetch between (`/home/ivan/Work/infra/blepsis/tests/integration/quit.test.mjs:74-88`). A back-to-back launch in the same process is not covered. Whether the gap is real is not verified, since no browser may be launched.
- Fix: add to line 17: "A launch that fails `browser_launch_failed` right after the release is retried within a bound. The leaf's proof is one integration test that releases and launches inside one `open_tab --headed` call."

## F2 · Line 15, which target is "the launch's own window"

- Line: "launch headed, and the launch's own window is the caller's target".
- Fact: `launchBrowser` returns `{binary, pid, port, profile, portFile, mode}` and no target ID (`cdp-core.mjs:890`). The window is known only as the `about:blank` argument on the command line (`cdp-core.mjs:848`).
- Fix: add: "The target is the single page target `getPages` returns right after the launch. Any other count is an error, not a pick of the first."

## F3 · Line 27, fate of `blepsis stop <target>`

- Line: "finish with `blepsis close_tab <target>` on success and on a read failure".
- Fact: the current read-end paragraph of `search-providers.md` runs `blepsis stop <target>` once after the last provider's read. The shape neither keeps nor drops it. Line 23 accepts `cdp.cleanup_failed` log lines when a tab closes under a live daemon (`cdp-core.mjs:2680-2688`). Keeping `stop <target>` before `close_tab` avoids them for this caller.
- Fix: say one of: "`stop <target>` stays and runs before `close_tab`" (my pick, no log noise in the Maps read) or "`stop <target>` is removed".

## F4 · Line 20, Windows

- Line: "Liveness of a tab daemon is a connect to its `browser-core-*.sock` in the runtime dir".
- Fact: on Windows the daemon endpoint is a named pipe outside the runtime dir (`cdp-core.mjs:203-207`), so there is no socket file to list.
- Fix: add: "On Windows `open_tab --headed` refuses a running headless browser without release." Hidden and headed behavior is tested on Linux only (`/home/ivan/Work/infra/blepsis/SKILL.md` section "State and environment", last paragraph), so this costs nothing in use.
