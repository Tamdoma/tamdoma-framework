# Leaf review: close-tab (slot C)

Read 2026-12-02, blepsis HEAD 75f1c16. `cdp-core.mjs` means `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`. No blepsis command was run. No criterion names a test file or count, and none needs a visible window. Six disagreements.

## F1 · Criterion 5, first clause cannot fail

- Text: "A target whose tab daemon is live and owned by this install has that daemon stopped before the close: its socket and owner file are gone afterwards."
- Fact: a live daemon removes its socket and owner file on its own when its target is destroyed (`cdp-core.mjs:2707-2709`, `:2697-2703`). So "gone afterwards" holds with or without the `stop`. The daemon's output is discarded (`stdio: 'ignore'`, `cdp-core.mjs:2974-2977`), so nothing else shows the order. Removing the `stop` call would not turn a test of this clause red, which standing-design's deliberate-break line requires.
- Fix: reword to "an owned live daemon for the target receives `stop` before `Target.closeTarget` is sent". The design names the proof: a stand-in socket at the target's socket path with an owned owner record records the request, the same way the existing foreign-daemon case records that no `stop` arrived (`/home/ivan/Work/infra/blepsis/tests/unit/daemon-ownership.test.mjs:226`).

## F2 · Criterion 8 removes state files on any dropped connection

- Text: "When the browser connection closes after the close was sent ... `close_tab` exits 0 and the runtime state files `quitBrowser` removes are removed."
- Fact: the design leaves open how to tell "browser exited" from "socket dropped while the browser lives" (design, "State the change alters", third bullet). The criterion as written passes an implementation that deletes `browser-pin.json` and `DevToolsActivePort` of a live browser. `quitBrowser` removes them only after its probe stops answering (`cdp-core.mjs:947-950`).
- Fix: criterion 8 becomes: "When the connection closes after the close was sent and `checkRunningBrowser` then reports no browser, exit 0 and remove the files. When it still reports the browser running, the files stay and the target check continues on a new connection. A timed-out probe exits `port_unreachable` and removes nothing." Close the open point in the design to match.

## F3 · Design claims existing seams for criteria 6-8, none exists for the CDP connection

- Text: design, standing-design paragraph: "Criteria 5-8 may use unit tests with the module's existing dependency-injection seams".
- Fact: `launchBrowser` and `quitBrowser` build their connection with `new CDP()` inline (`cdp-core.mjs:802`, `:922`). `quitBrowser`'s deps are `env` and `closeTimeoutMs` only (`cdp-core.mjs:905`). No test or helper holds a stand-in CDP WebSocket endpoint (grep for `WebSocketServer`, `upgrade`, `Sec-WebSocket` under `tests/` returned nothing, and `tests/helpers/` holds `fail-rename.mjs`, `migrate-harness.mjs`, `render-harness.mjs`, `test-env.mjs`). A target that never leaves the list (criterion 7) and a connection that closes after the close (criterion 8) cannot be produced by headless Chrome, so they need a seam that does not exist.
- Fix: the design says the new close function takes a `deps` object in the style of `launchBrowser` (`cdp-core.mjs:770-777`) with an injectable connection and close bound, and that this seam is new. Otherwise the implementer must choose between a new seam and building a stand-in CDP server, and the second is machinery.

## F4 · Criterion 4 against the named helper

- Text: criterion 4 "no page target matching, `close_tab` exits 0", and design "Reuses ... `resolvePrefix`".
- Fact: `resolvePrefix` throws `prefix_not_found` when nothing matches (`cdp-core.mjs:976-982`). Used as is, criterion 4 fails with a non-zero exit.
- Fix: one design line: "No match, by full ID or by prefix, is the exit-0 `target not found` result. `prefix_not_found` never reaches the caller of `close_tab`."

## F5 · Criterion 10 asks README for content it does not carry

- Text: "`SKILL.md` and `README.md` list `close_tab` with its argument and the behaviors above."
- Fact: `README.md` has no command list. It shows six example invocations (`/home/ivan/Work/infra/blepsis/README.md:16-23`) and a serve paragraph. The command table lives in `SKILL.md` section "Operations". Writing "the behaviors above" in both files duplicates them.
- Fix: "The `SKILL.md` Operations table lists `close_tab <target>` with a one-line summary, and `blepsis --help` shows it." Help is built from `COMMAND_MAP` (`/home/ivan/Work/infra/blepsis/scripts/blepsis.mjs:331`), so that half comes free. Drop `README.md` from the criterion and from owned surfaces.

## F6 · The `stop` to a live daemon has no bound

- Text: Taken, third bullet: "An owned live daemon is sent `stop` first; a stop error is printed and closing continues".
- Fact: `sendCommand` waits for a reply line with no timeout (`cdp-core.mjs:3027-3071`). A daemon that accepts the connection and never answers makes `close_tab` hang, and criterion 7's bound never starts.
- Fix: design line: "The `stop` wait is bounded. At the bound the error is printed and the close continues." No new criterion needed if the design says it, since "a stop error is printed and closing continues" then covers it.

## Not a disagreement, one line

The `pages.json` open point in the design can be closed as "not touched": Taken says `close_tab` does not use `pages.json`, and a stale entry already exists today whenever a tab is closed by hand.
