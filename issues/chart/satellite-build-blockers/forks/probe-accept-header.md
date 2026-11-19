# Dilutor probe request headers (#695)

## Question

Q1. What headers do the two dilutor probes send, and where is that request shape defined?

### Carries

- Signposts: forks/signposts.md.
- Locks: issues/chart/dilutor-liveness/forks/liveness-agreement.md (no UA spoof, identical header sets, 5xx to dead, no bypass); #313 removed a browser UA (commit 152ea7a238).
- Off route there: probe-once cache across sites changes per-site evidence ownership (issues/chart/dilutor-liveness/CHART.md:25).

## Findings

Merged notes: slots/map-merged.md (Q3). Rebuttals: slots/rebuttal-{B,C,D,E}.md.

- Reproduced on loopback 2026-11-18 (B, C, D, E): Bun 1.4.4 sends `accept: */*`, `user-agent: Bun/1.4.4`; server answering 500 unless Accept holds `text/html` gives `DILUTOR_LIVENESS_FAILED dead status-500 attempts 2` (C, E); HTML Accept gets 200 (B, C, E). Real host not reproduced: #695 names no URL; it answered 200 earlier in the same run (low confidence that Accept is the only cause).
- Two copies: `audit-core.ts:1143` (`fetchDilutorOnce`, manual redirects), `probe-source.ts:25` (follow); `dilutor-probe-identity.test.ts:78-107` asserts equal header sets and no Mozilla UA, not the Accept value (B, E).
- Both probes already import from `.claude/workspaces/seo/satellite-network/lib/` (`audit-core.ts:13-17`).
- Options 3a (A,B,C,D,E), 3b (rejected by A,D,E). C's `application/xml;q=0.9` and pre-pass dedup rejected by B, D, E.

### Proof P695-1 (charting, free)

- Command: `bun -e` loopback `Bun.serve` on port 0 answering 500 unless request Accept contains `text/html`; one bare `fetch`, one `fetch` with `accept: text/html,application/xhtml+xml,*/*;q=0.8`.
- Identity: local Bun 1.4.4, no network beyond 127.0.0.1; date 2026-11-18.
- Result: bare request seen as `accept: */*`, `user-agent: Bun/1.4.4`, status 500; HTML Accept seen verbatim, status 200.
- Cleanup: server stopped in the same process; nothing written.
- Limits: proves the runtime default the probes inherit and that the header reaches the server as written. Does not prove the client host in #695 rejects `*/*`, nor behavior through `fetchDilutorOnce` redirects (that is the leaf's done-criterion).

Final-shape check: slots/final-check-shapes.md (Round 3), returns slots/final-check-{B,C,D,E}.md, 2026-11-18: no objection from B, C, D or E.

## Taken

A's pick (autopilot, 2026-11-18): **3a** without C's additions, by signpost 7a and the evidence. One definition removes the copy the identity test exists to hold equal. The Accept value is the one with recorded evidence (#695: 19 of 19 consumer tests).

Binding decisions:

1. One exported header constant in `.claude/workspaces/seo/satellite-network/lib/` with `Accept: text/html,application/xhtml+xml,*/*;q=0.8` and no User-Agent. `fetchDilutorOnce` (`audit-core.ts:1136-1146`, every redirect hop) and `probe-source.ts:25` import it.
2. No `application/xml` token. No pre-pass URL dedup.
3. The `dilutor-probe-identity.test.ts` assertions stay unchanged. Its runtime-default wording is corrected.
4. Done-criteria (signpost 4a; the test checks the response, not the string): a loopback server answering 500 unless Accept holds `text/html` reads live through `runNamedCheck('check-dilutor-liveness')` and through `probe-source.ts`. An always-500 server still reads dead after 2 attempts.
5. One framework leaf.

Rejected: 3b (keeps two copies); a browser UA (#313 lock); 5xx to unverified and a second header-shape retry (liveness-agreement locks).

Standing dissent: C wanted `application/xml;q=0.9` and pre-pass dedup (dedup recorded off route).

Correction 2026-11-18 (leaf review B, C, D; restatement, pick unchanged): decision 4 states results per caller: the liveness check goes from dead after two 500s to live, and the sourcing probe reports `http_status: 200` instead of 500 (it makes one request with no verdict). Decision 3's wording fix also covers the matching comment in `audit-core.ts`.
