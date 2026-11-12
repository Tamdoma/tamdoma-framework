# Merged notes: fork repairs

Merged by A, 2026-11-11, from slots/repairs-A.md and slots/repairs-B.md. Tags cite a line that slot wrote. New evidence gathered by A after both notes is at the end and is marked as such.

## Q1 Remote-image (C1)

- 1a ignore a request addressed to the recorder itself, print it with sender facts (A). Reason: exact, holds whoever the sender is, a wrongly formed build request to a remote host still carries the remote Host and counts (A). Cost: a build step that talks to the proxy's own address as a server is not counted (A).
- 1c find the sender and stop it at the source, recorder unchanged (B). Reason: scope Taken Q2 requires attribution before a fix (B). Cost: diagnosis may take longer, and if the sender cannot be attributed the leaf is unresolved (B).
- 1b rejected (A,B): leaves the repeat failure in place.
- B against 1a: target shape is not sender attribution. User-Agent and remote port are observations, not provenance. The rule changes which requests make the proof red, with neither attribution nor operator approval (B).
- A against 1c: the sender may be outside this repo (A).
- Evidence: `run.js` records method and URL only (A,B). Probes P1 and P2: Node, Bun and curl send full-URL or CONNECT requests through the proxy, and a stray direct request arrives as `GET /` with the recorder's own Host (A). P1's limit stands (B).
- Witnesses. A: a stray request fired on purpose passes and is printed, the planted fetch and a path-only request with another Host stay red. B: reproduce the identified sender against a private recorder, remove its send path, keep the planted control red.
- Open question (B Q1a): what ties the socket to a process and parent before it closes. Answered by probe P3 below.

## Q2 Font browser (C2)

- 2a the existing helper for both the font check and the version read, every unscoped lifecycle call deleted (A,B).
- 2b rejected (A,B): a second owner for the same mechanism.
- Pitfalls and what removes them: `chromeVersion` left unscoped still quits a sibling. Remove every unscoped call, error and finally paths included (A,B). Version or binary drift: keep the real binary and version identity and the existing lighthouse-major mismatch refusal, no re-record to accept drift (B). The helper prefers `CDP_BROWSER_BINARY` over `CHROME_PATH`: name the expected binary when they differ (A,B Q2a).
- Witnesses (A,B): two font checks with lifetimes held overlapping by a barrier, once with both passing and once with the first refusing a font. The held browser finishes its own check. Private runtime folders are gone after their owners finish. Broken: one unscoped quit restored on the first owner's exit path makes the witness red. All font negatives, the refresh refusal, `document.fonts.ready` and platform-font evidence stay (B).
- Recorded only: `run-formspark-build-wiring-proof.ts:1420` runs an unscoped `blepsis launch`, outside the verify suite (A).

## Q3 Capture settle (C3)

- Agreed (A,B): no new quiet-window constant. The order must be shown on the request-observation path that feeds `pending`, not inferred from another page round-trip. A controlled delay of that observation is the witness: red against the old rule, green against the replacement.
- 3a the two bound tests go to Off route (A). Reason: one flip each, an empty unfinished list cannot be named, 2,404 ms against 1,800 ms has no shown mechanism (A).
- 3b the two bound tests stay in the leaf (B). Reason: the leaf changes the wait those tests use, and moving them out lets the leaf call itself done without showing the failure and cancel behaviour (B).
- B's bound witnesses: once a hung request is deliberately observed, route, width and URL are named at the bound. With page work held blocked, the Node deadline rejects without that page task finishing, with no unhandled rejection. A request that never reaches observation is not invented in the message. The `<1800` live assertion is not weakened (B).
- Pitfalls (B): the barrier waits behind page tasks and defeats the deadline. The deadline must be able to reject and cancel the barrier. "No earlier request unobserved" must not become "no future request can occur". The continued-ping case stays.
- Open (A,B Q3a): which request stream supplies the order, intercepted requests and requests started from response callbacks included. A's unproven candidate: a marker request the page sends, fulfilled locally, observed through the same `request` path. B: the mechanism is not ready until a local witness shows it orders the real stream.
- Evidence: trace of 2026-11-05 (A,B). The second navigation's own document request also reached Node about 1.9 s after its `goto` start (A).

## Q4 Kit teardown (C4)

- 4a rely on the library's process-exit removal (A). Refuted by B's probe: under `bun test`, plain, `--isolate` and `--isolate --parallel=2`, with the repo's Bun `1.4.3-canary.1+620b50f6a` and system Bun 1.4.4, the exit callback did not remove the roots. The same library removed its root in a direct `bun` script (B, probes P2 and P3 in slots/repairs-B.md). A withdraws 4a.
- 4d, new, from B: remove the aggregate `afterAll` in `local-dev.test.ts` and call `dispose` in each allocating test's `try/finally`, inside that test's existing 300,000 ms lifetime, wrapped so a failed server start still disposes. The other two files and their guard are unchanged (B). A agrees.
- 4b rejected (A,B): deletes a blocking guard without the operator. `worker-response.test.ts` `afterAll` also awaits `mf.dispose`, which the root removal does not replace (B).
- 4c rejected (A,B): a larger hook budget and a longer hand-kept guard list.
- Witnesses (B): a parent runs an isolated child test with the real helper and per-case disposal, and finds no root after success, an ordinary failure and a start rejection. Broken: a child without the per-case dispose passes its own assertion and the parent's leftover-root check is red. No dependency installs in the witness.
- Pitfall (B): a test timeout or forced kill bypasses `finally`. Not claimed by this leaf.
- Recorded only (A): the library comment says the exit registration covers module-scope throws. B's probe shows it does not under `bun test`.

## New evidence since the notes (A)

Probe P3, 2026-11-11, free, local, 15:44:27Z to 15:45:50Z, Node v26.13.0, `ss` from iproute2. Scratch folder deleted and the process stopped. A script opened a fresh HTTP listener on 127.0.0.1 port 0 every 3 s, each alive 3 s, like the recorder. For each request it logged method, URL, Host, User-Agent and the peer process, found from the peer port with `ss -Htnp "sport = :<port>"` and `/proc/<pid>/cmdline` with parents. A self-test request from `curl` was attributed correctly.

Result: two cycles, 45 s apart, each with exactly two requests to the listener open at that moment:

```text
15:44:48.565Z GET / host=127.0.0.1:<port> ua=Go-http-client/1.1 peer=/home/ivan/.local/bin/moshi-hook serve <- systemd --user
15:44:48.600Z GET / host=localhost:<port>  ua=Go-http-client/1.1 peer=/home/ivan/.local/bin/moshi-hook serve <- systemd --user
15:45:33.565Z GET / host=127.0.0.1:<port> ua=Go-http-client/1.1 peer=/home/ivan/.local/bin/moshi-hook serve <- systemd --user
15:45:33.596Z GET / host=localhost:<port>  ua=Go-http-client/1.1 peer=/home/ivan/.local/bin/moshi-hook serve <- systemd --user
```

No other sender appeared. `moshi-hook.service` is a user service on this machine ("Moshi hook daemon"), not part of this repo. It probes each newly listening local port with two `GET /`, every 45 s. A recorder alive 1 to 2 s is hit about once in 22 to 45 runs, which fits 8 reds in about 310 runs. The red logs' `GET /; GET /` is this pair.

Limits: 83 seconds on one machine. It does not show that every historical red was this sender, only that this sender produces the exact signature at a fitting rate. It was not tested with the service stopped.

What it changes for Q1: the sender is attributed, with process and parent. It is outside this repo, so 1c as written (stop it at the source) is a change to the operator's machine setup, not a leaf here. A holds 1a on that evidence, with the check's statement written where it lives: the outcome it prevents is a build that asks the network for anything, and the valid variation it accepts is a local process outside the build touching the recorder's port.
