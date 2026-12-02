# Final-shape check, round 2: browser-owner (slot C)

Read 2026-12-02, blepsis HEAD 75f1c16. `cdp-core.mjs` means `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`. No blepsis command was run. No contradiction with the signposts. The shape removes #959's halt for the Maps read, because the read no longer calls `launch`. Five defects, all of the "implementer must guess" kind except F1.

## F1 · Line 29, "The consent repair stays" contradicts dropping headed

- Line: "The consent repair stays."
- Fact: the consent repair sentence in the read-end paragraph of `search-providers.md` ends "needs the operator's cookie choice in blepsis's dedicated profile and the headed requirement restated". Step 5 also ends "halts `PROVIDER_MAPS_READ_FAILED` naming the headed requirement". Under 1e the agent has no headed requirement.
- Fix: line 29 says the consent repair keeps the operator's cookie choice and names the operator steps of line 32, and both "headed requirement" clauses are removed.

## F2 · Line 28, no outcome when the headless charting read fails

- Line: "with one live headless Maps read observed at charting first".
- Fact: the whole of 1e rests on that read. The brief's probe got only the consent page, so no Maps value has yet been read headless. Line 29 covers the user-agent case and nothing else. Framework commit `0b9849fc73` made the read headed with no recorded reason (merged notes, Evidence), so a headless limited view is a live possibility.
- Fix: add: "If the read does not show every required value headless, with `set_user_agent` tried, leaf 2 is not handed and this fork reopens on the headed path. Leaf 1 still lands."

## F3 · Line 29, the tab can land in the operator's headed browser

- Line: "headless when no dedicated browser runs, the running browser otherwise".
- Fact: `getWsUrl` reuses any live pinned browser without reading its mode (`cdp-core.mjs:518-552`), and `open` creates a new window there (`cdp-core.mjs:3392`). While the operator's headed browser is up (line 32 step, or any login), each Maps batch opens a visible window on the operator's screen and may report `Page drawing: paused` (brief probe, 2 of 6). The read uses `navigate` only among the commands named in `search-providers.md`, so a paused page probably still reads. Not verified.
- Fix: say in words which holds: "accepted: a batch that starts while the operator's headed browser is up shows one window and proceeds", or "the batch halts when `open_tab` prints `Page drawing: paused`". My pick is the first, and line 32 tells the operator to quit the headed browser when the cookie choice is done, which it already does.

## F4 · Line 22, daemon not owned by this install

- Line: "It stops that target's live daemon first when one answers on its socket".
- Fact: a live socket can belong to another install or have no owner record. `stopDaemons` refuses to stop those and sets a failure exit (`cdp-core.mjs:3105-3111`). The shape does not say what `close_tab` does then.
- Fix: add: "A live daemon that is not `owned` is not sent `stop`. The tab is still closed, and that daemon ends itself on target destroy (`cdp-core.mjs:2707-2709`)."

## F5 · Line 23, bound exceeded

- Line: "returns only after the target is gone from `Target.getTargets`, within a bound".
- Fact: no outcome is given for a target still listed at the bound. `quitBrowser` has the matching case and throws `browser_close_failed`, `retryable: false` (`cdp-core.mjs:954-958`).
- Fix: add: "At the bound it exits non-zero with a named error carrying the target ID", so line 29's "finishes with `close_tab`" has a defined failure.
