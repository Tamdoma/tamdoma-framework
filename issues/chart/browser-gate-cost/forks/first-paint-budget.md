# First-paint time budget (#757)

## Question

Q2 Does #757 land as the lead agent picked, and does it wait for #776?

### Carries

Seed #757 "Decisions (lead agent, delegated)" (signpost 3a: starting recommendation, bounded by 4a). Not in scope there: other gates' timeouts. forks/lock-corrections.md C1.

## Findings

- Buffalo carries `PARALLEL_PAIRS = 4`, `checkPair` and a four-worker pool with a sentinel stop; main has nested serial loops and `timeout_ms` 110000 (A,B,D).
- 600000's source is the Bash tool's foreground maximum (Claude Code Bash tool description, read 2026-11-20); the repo records it nowhere (A,D).
- Capacity: 600 x 4 / (2.3 x 2) is about 522 routes, not the lead agent's 2,000; measured 174 s for 134 routes gives about 460 (B,D). Korvat's 195 is a projection until a cold runner PASS is observed (B rebuttal).
- The completion hook runs no gate (`skill-completion.ts`); the runner runs gates serially and resumes between gates (B,D).
- A gate killed at its timeout records FAIL with only stderr and stdout; `executeVerificationGates` never reads `result.error` (D F3); partial output can exist (B rebuttal).
- The #776 seed saw the font race "with 4 route/viewport pairs in parallel" (INTAKE.md #776 Suspected cause), so #757 consumes #776's deterministic pass A (D X4).

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 2a. Keep `PARALLEL_PAIRS = 4` and first-paint `timeout_ms` 600000; the gate description names the Bash foreground maximum as the source and the measured rate (about 1.3 s per route at 4 pairs), not "2,000 routes"; the failure branch of `executeVerificationGates` appends one line naming the timeout from `result.error.code` when the child was killed at `timeout_ms`; the #757 leaf is blocked by the #776 leaf. Done when (#757): a synthetic 195-route dist, cold, through `run-verification-gates.ts`, records first-paint PASS. Rejected 2b: main would gain the 4-pair load that showed the font race. Rejected per-route timeout scaling, sampling, more pairs, background runner (lead agent, B, D). Stated limit: a cold site above about 460 to 520 routes still times out. Standing dissent: D prefers per-route saving to remove that limit.

Correction 2026-11-20 (slots/final-check-D.md DF1): `run-verification-gates.ts` takes only `--handoff`, `--step` and `--session` and runs every gate of the route, so the Done when proof spawns `verify-first-paint.js` with the registry's args and `timeout_ms` on a generated cold 195-route dist and observes exit 0 and the ok line, the same spawn `executeVerificationGates` makes.
