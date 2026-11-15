# Review A: recorder-local-probe

Initial review, slot A, blind (no peer contact). Base `cafcde718c`, reviewed head `ab87e03ee` (code head `d5159e1f7` + trailer-only `ab87e03ee`).

## Diff scope

`recorder.js` (new), `probe-ignore.js` (new test), `run.js` (listener swap), `package.json` (chain step). Matches plan's owned surfaces exactly; nothing outside.

## Criteria vs diff

1. Path-only `127.0.0.1:<port>` and `localhost:<port>` ignored + printed with method/URL/Host/UA/remotePort — `recorder.js` matches exact Host forms against `server.address().port`; `probe-ignore.js` asserts all five fields per probe and `log` staying empty. Green.
2. Other host, other port, HTTP/1.0 no-Host, full-URL, CONNECT each counted — five raw cases assert exact `log` entries; CONNECT handled by the untouched connect path. Green.
3. Planted fetch fails / clean build passes — `test:remote-image` green: `proxy-control` counted `CONNECT cdn.shopify.com:443` (exit 1 inside self-test), `run.js` `[PASS] no network attempts during build`. Green.

## Concrete-defect inspection

- `server.address().port` in handler: verified live — `server.close()` closes idle keep-alive sockets before `address()` returns null; a request cannot dispatch into the handler after close begins. No crash window.
- `remotePort` substring assertion: `localPort` equals the server's remote port (verified in kept run output); substring-of-Host false positives unreachable — ephemeral client ports are 5 digits and `P` is bound, so client can't take `P`; the printed `host` field differs by construction.
- Ignored requests still get `502` — same response shape as counted; only counting and printing differ, per the locked rule.
- `req.headers.host` exact-match: case variants, extra Host headers, IPv6 forms all fall through to counted — the operator's two exact forms only.
- `report` optional (`report?.`) — module stays usable without a reporter; run.js always passes one.
- run.js `import os` unused predates this leaf; untouched.

## Checks and evidence

- `akrogon verify` on `d5159e1f7`: green (pass `541e94d9-…`). Trailer commit is metadata-only; merge re-verifies anyway.
- Run-check logs cited in `implementation/report.md` all present and consistent with the count (3 plan/implement logs + setup/cheap captures).
- `Test-Change:` trailers: `d5159e1f7` cites `run.js`, `ab87e03ee` cites `recorder.js`; phase guard accepted. `probe-ignore.js` recorded as planning-added.
- No grants, no paid/live ops, `env_names: []` — no count lines owed.
- AREA.md files in diff: none. Documented behavior: unchanged — no doc page describes the listener internals; one line recorded here: nothing documented changed.

## Findings

None. No Fix, no Nit worth recording (the `send()` timeout resolving rather than rejecting is test-internal; the count/entry assertions still catch a dropped request deterministically — below the Nit bar).

## Verdict

`ready`
