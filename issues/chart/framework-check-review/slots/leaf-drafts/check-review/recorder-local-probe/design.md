# Design: recorder-local-probe

## Binding decisions, verbatim

From issues/chart/framework-check-review/forks/named-removals.md `## Taken` (operator 2026-11-13T12:14:55Z, door t3k, verbatim `c2 - all recommended | ...`, accepting `checks 1a 2a 3a 4a 5a 6a 7a`):

- 7: 7a. Path-only requests to the listener's own address and port are printed and ignored; everything else still fails.
- Option text as presented: "**7a (recommended)** The listener prints and ignores a request that has only a path and is addressed to the listener's own address and port. A real download still fails the test, and so does any other host or port. Reason: the false red comes from another program, not from the build. Cost: a build that sent a path-only request to the listener's own address would not be counted."
- Foreclosed: 7b keep it (about 1 false red in 40 runs).
- Pitfall avoided, binding: "An exception that grows: the work order must show both allowed address forms passing and printed, and a full web address, a tunnel request, another port and a missing address each still failing."

Carried proposal, verbatim (issues/chart/unnamed-verify-reds/forks/repairs.md Taken Q1, A's pick under autopilot 2026-11-11, decided here by the operator): "the recorder stops counting, from every sender, a path-only request whose Host is the recorder's own listener in exactly two forms, `127.0.0.1:<recorder port>` and `localhost:<recorder port>`, and prints each one with method, URL, Host, User-Agent and remote port. Every full-URL request, every `CONNECT`, every path-only request with another Host or port, and a request with no Host still fail. Stated cost: a build step that sends a path-only request to the recorder's own address is no longer counted. Proof asked of a later leaf: both P3 requests together pass and are printed, another Host and another port are red, the planted build fetch stays red. Evidence: P1, P2, P3."

Exclusions: other named-removals questions belong to other leaves. Not promised: that the test never goes red on a starved host for other reasons. Not changed: an HTTP/1.1 request with no Host is answered `400` by Node before the handler runs, so it is not counted today and stays uncounted; counting it would need `requireHostHeader: false`, outside the operator's rule. (C,D free probes, node v26.13.1)

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: the rule is logic at a real boundary (an HTTP listener). Criteria 1 and 2 are proven by sending real requests over a raw socket to the listener on its ephemeral port (HTTP clients will not emit several of these shapes), each with one deliberate break turning the case red; criterion 3 by the existing `proxy-control.js` self-test and `run.js`. No outside call, no machinery. (C)

## Leaf architecture

Owned surfaces, all in `.claude/skills/dev-build-astro/test/remote-image/`:
- `run.js`: the recording listener (`http.createServer` handler pushing `${req.method} ${req.url}` to `proxyLog`, the `connect` handler, `proxy.listen(0, '127.0.0.1')`) and the `no network attempts during build` check. It imports the listener from the new module.
- A small module holding the listener and its request classification, imported by `run.js`. Today the listener is created inline in `run.js` mid-script, so no test can reach it without an Astro build. (C)
- A node test for criteria 1 and 2, run as a step in the existing `test:remote-image` chain beside `proxy-control.js`, so it runs in `framework:verify:rest-d`. `package.json` `test:remote-image` is owned for that one step. (B,C,D)

Facts checked at charting (HEAD 7f6b9be9a4, 2026-11-13):
- The handler counts every request and never reads the Host header; `CONNECT` is counted by its own handler; the listener binds `127.0.0.1` on an ephemeral port.
- `proxy-control.js` is the planted-fetch self-test; `test:remote-image` (`package.json`) runs it, then `run.js`, and sits in `framework:verify:rest-d`.
- `bun run test:remote-image` passed (proof P-RL1).
- No `bun test` glob or `hooks:selftest` covers this folder; `test:remote-image` is `node proxy-control.js && node run.js`. (B,D)
- The printed line goes to stdout beside the existing `[PASS]` lines. A path-only request is one whose `req.url` starts with `/`.
