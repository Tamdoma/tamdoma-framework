# Gate token lifetime (#901)

## Question

The gate's service token expires after 24 h because the browser session constant doubles as its lifetime. What fixes it?

Research: better-than-training · `dev-cf-workers-deploy/scripts/libraries/access-gate.ts` `SESSION_DURATION = "24h"` passed to app `session_duration` and token `duration`; `closeGate` deletes the token; charting proofs P2 (field sets lifetime; doc default 8760h).

- 2a (recommended) A separate token duration `"8760h"` passed explicitly; the app session stays 24 h.
- 2b Keep 24 h and call `POST /access/service_tokens/{id}/refresh` in `recoverGateClose` (C).

Pitfalls avoided: recovery failing after 24 h (both); a second client method and recovery step (2a).

Reply `2a`.

Challenge check: C: a token left by a crashed gate stays valid up to a year, and 2b is about 10 lines. Answer: the token passes only that gate's Access apps, the credentials file is 0600 and close deletes it; 2b keeps the short life as a cause and adds a step for it.

## Findings

map-merged.md S2; map-rebuttal-C.md S2 #901; charting-proofs.md P2.

## Taken

A's pick under full autopilot, not operator words: 2a. Reason: operator instruction (fewer moving parts) and signpost 1a (remove the cause instead of guarding it). Gates already open on 24 h tokens are consumer state (signpost 4a). Standing dissent: C (2b).
