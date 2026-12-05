# Merged map: parked-needs

Sources: map-A.md, map-B.md, map-C.md, written blind, 2026-12-03, main 7277b65be1. Slot tags show who holds each line.

## Agreed (A, B, C)

- Split: signpost 7a's five charts in its order. 1 build-gate port (#809, #810, #811). 2 research isolation (#856). 3 worker stop truth (#848, #858). 4 analytics live readback (#795). 5 satellite edge check (#855).
- No report closes whole as already fixed. #795, #810, #848, #856 and #858 are half landed. #809, #811 and #855 reproduce whole.
- #795: the code port landed (5fe7237ca2, f699ac723f; leaves in issues/closed/analytics-apply-port). Only the `Done when:` live readback remains. The earlier draft analytics-port/slots/leaves/buffalo-live-readback is the base. The guard client forwards GETs and throws on POST and DELETE, and a plan that is not `readback-only` stops as a needs row (5a limit 1).
- #809: verify-variant-parity.ts on main has the same blob as the stash base (A and B checked `git rev-parse`), so the stash's script diff applies whole. The markdown hunks are re-placed by hand. The earlier draft truthful-gates/slots/leaves/parity-mockup-scope is the base (A, B; C names the same leaf).
- #809 item 8: the `code-selectors` failure names the cause and the owner (design-create-components), proven by one fixture. Nothing ties client review to a `_variant-code/` refresh (B K1a, C 1.1; A deferred to the draft).
- #810: the font half landed in a0b0d4ef78 and closes with that evidence. The embed half adds `csp-embed-*.json` discovery to `csp/discovery.ts`, whose header already reserves it. `--embed` leaves every caller and joins main's removed-flag list (exit 2). Callers the earlier draft missed: build-entry.ts:14,38,89,216 (B, C) and whole-skill-default.md:1147,1158 (B). verify-csp-freshness.ts `hasInputs` counts the discovered notes (C).
- #811: every custom utility in the guide becomes `@utility`, the surface classes included (Buffalo did not move them). Line 9 is corrected, the duplicate in tailwind-integration-reference.md is deleted, and the guide says a carried heading inside `.prose` takes `not-prose` (B, C). Proof is one compile test of the guide's CSS on the kit's pinned Tailwind 4.3.3, which adds `tailwindcss`, `@tailwindcss/node` and `@tailwindcss/typography` as framework devDependencies (B K5a, C 1.3; A had the guide only and takes it).
- #855: the Cloudflare setters (`always_use_https`, the www Worker) stay off route under 5a limit 2 and N7. One leaf records no-follow requests to `http://<domain>/` and `https://www.<domain>/` after a custom-domain deploy, as a report, not a block. It is red-first on a local seam. An unresolved www is recorded, not thrown, and requests are bounded, never the 1800 s settle loop (B, C; A conceded the block in favour of the report).
- #848 and #858 share one SubagentStop refusal, decided earlier (walk-stop-truth/forks/step-outcome.md:41,51). It refuses once before `recordAgentStop` when a terminal stop lacks its declared log, or when a handed-back stop is suspended only by the worker's own shell. A nested `claude -p` probe with named tools runs first and must show that a refused fork continues, can write a file, and can stop its own shell (A, B, C).

## Settled by fact

- F1 (C claimed drift): C says main's verify-variant-parity.ts gained shared-browser injection, `clock-step` and `--check-mime` since the stash, so the hunks "must be merged". The blob check shows the stash base equals main, so those features were already in the base. The stash diff applies whole (A, B).
- F2 (A's #856 pick withdrawn): A's 4a choice was that build-pools freezes only observations matching the session's own captures. `topic-facts.ts --capture` fetches each citation URL fresh, so a copied entry with a live URL gets its own fresh capture and passes. satellite-state-truth/forks/unit-outputs.md:62 rejected it for that reason (B). A withdraws it.
- F3 (A's #858 W2 withdrawn): A's "script owns the wait" is already true. run-sites.ts:113 blocks until done (B). The worker backgrounded a blocking command on its own.
- F4 (#795 drift, C): main's apply-gtm-api.ts now requires `--integrations-path` (parseArgs :618-624), and `runApply` takes a fourth `googleAds` argument. The draft's CLI line fails on main. The leaf passes the integrations file and `googleAds: null` (Buffalo's file holds `google_ads: { method: none }`).

## Open forks

M1 · #809 and #810 gate registration. The earlier truthful-gates destination says every gate "runs once, through the runner".
- M1a (C) Register `variant-parity` and `csp-freshness` in verification-gates.json on build-verify, with a new parity CLI (`--variant --library --dist --out`) that reads `_variant-code/` beside `--library`, and delete the prose steps in post-build-gate.md. Could break: every parity fixture and the gate-binding tests move. A gate that newly blocks sites ships in its first release.
- M1b (B, A) Out. The reports do not name it, and the operator verified the walk without it. Could invite: the prose step stays the only hand-run gate (C).

M2 · `data:` embed sources (Buffalo 96fc42a5b).
- M2a (B) Same leaf, `data:` accepted only for kind `font`, with a test. B's reason: after Buffalo's next update, discovery finds `website/csp-embed-elfsight-fonts.json`, `urlOrigin` rejects `data:` and the compile exits 1. The new leaf would cause that break.
- M2b (C) Same leaf, kinds `font`, `img` and `style`.
- M2c (A, before B's reason) Off route, with no report.

M3 · #856 Bash route.
- M3a (B, conditional) Charting proof first: read the r1 worker transcript (N9) and count which tool loaded the sibling files. If it was Read, Grep or Glob, close #856 on the landed read scope and name the Bash route as open and bounded by the host setting.
- M3b (C, and B if Bash) A leaf in pretool-bash-lease.ts that reuses pretool-read.ts's bound-worker check.
  - C's form: arch-discover-providers gets a script allowlist with no chaining. Every other forked worker has its path tokens checked against the allowed roots.
  - B's form: path tokens only, with the allowed set taken from what workers run today.
  - Lexical, not a sandbox. Could break legitimate commands that name outside paths.
- M3c (none) Prose only. Rejected earlier: 2 of 65 topics still matched after a handoff ban.

M4 · #858 line in run.md ("run `run-sites.ts` in the foreground, never poll").
- M4a (C) Add it, to remove the free choice at the producer.
- M4b (B) Out. It is per-skill prose, and the script already blocks. The refusal is the mechanism.

M5 · The #848 fallback if the probe shows a refused fork does not continue.
- M5a (B) Print the log step where the context is built for every handoff skill (the #731 shape, one place). Cut #858 with the reason, since the notice already names the shell.
- M5b (C) Refuse missing logs only, and keep #858 as a notice plus the run.md line.
- M5c (A, earlier) Close #848 on the recorded NO_LOG block with the probe as evidence.

M6 · What the #795 leaf commits.
- M6a (C) Commit Buffalo's three deliverable files, a google-analytics.yaml fixture, the sanitized GET recording, and an offline replay test in apply-gtm-api.test.ts.
  - Pitfall (A): these are client deliverables in framework fixtures. 5a limit 3 says no client content enters fixtures.
- M6b (B, A) The leaf runs the guard and CLI on a temp copy of Buffalo's deliverables, read in place, and commits no client file. The run's output is evidence in the leaf's report, not a fixture.

M7 · #855 home and close.
- M7a (B) Beside liveness, through its injected `fetch` seam (liveness/index.ts:40-48), because url-smoke fails on any redirect by design. #855 closes, since its expected behaviour allows "or the deploy reports that it does not". The setter cut is named in the close.
- M7b (C) In url-smoke. Keep #855 open for the setters.

## Pitfalls carried into the charts

- P1 (A) apply-gtm-api.ts:532 `ensureKeyEvents` POSTs any missing GA4 key event before the plan, on every run, readback-only included. The guard throws on it, so a missing key event stops the run as a needs row. The leaf states this.
- P2 (B) The OAuth token refresh is a POST. The guard wraps the client after the refresh, or it blocks its own login.
- P3 (A, C) The guard run goes first. The CLI run, which has no guard, happens only after the guard run proved `readback-only` and `matched: true`.
- P4 (A) The six new parity fixtures came from a client walk. They are grepped for Buffalo names, phone numbers and copy, and made synthetic before handoff.
- P5 (B) A site holding only the design-stage `_font-delivery.json` compiles with no font sources and exits 0 (discovery.ts:15-16). The #810 leaf tests whether a set-up site always has `font-delivery.json`.
- P6 (C) The refusal loop is capped: `stop_hook_active`, or at most one refusal per dispatch, proven in the probe and in unit tests.
- P7 (B) Liveness resolves A records only (liveness/index.ts:30). The report saw an AAAA-only apex, so the #855 leaf checks how resolution is done.
- P8 (B, C) L2 follows L1 in chart 1, because both edit post-build-gate.md.

## External operations and charting proofs

| Leaf | Operation | Charting proof |
|---|---|---|
| parity-mockup-scope | local browser | `bun run test:variant-parity` on main (B) |
| csp-embed-notes | none | none |
| tailwind-v4-guide | npm install of 3 devDependencies | scratch compile on the pinned versions (B, C) |
| #856 | sibling transcript read (N9) | the read itself (B) |
| stop-refusal | paid nested `claude -p`, Haiku, named tools | the probe (A, B, C) |
| buffalo-live-readback | OAuth refresh, Tag Manager and GA4 Admin GETs | key-name presence plus read-only `check-google-access.ts` (B, C) |
| edge check | public no-follow HTTP requests | two requests to a deployed satellite domain (B) |

## Watchpoints, outside the handed list

- W1 (B) Commit 32ad6d738d "add issues" (operator, 2026-11-30) deleted the offer-import path: prepare-offer-import.js, verify-offer-import.js, the offer-import fixtures and 318 lines of serialize-gtm-import.js. Buffalo's 88adce702 says "offer-import removed", which reads as intended. Two of #795's listed self-tests no longer exist. That matters only if the #795 close comment cites them.
- W2 (B) #810 cites `admin-design-mini-blueprint`. On main it is `admin-mini-blueprint`.
