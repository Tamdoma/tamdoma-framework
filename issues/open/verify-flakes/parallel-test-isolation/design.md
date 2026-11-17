# Design: parallel-test-isolation

## Binding decisions, verbatim

### Fix shape (issues/chart/verify-flakes/forks/fix-shape.md)

A's pick (autopilot, 2026-11-17): O1, fix the three tests. Request-counting asserts count only the paths under test, and the network-plan unit gets a per-test timeout like its peers. Reason: it removes the mechanism in each test and keeps every guarantee. A liveness request or WebSocket contact still hits the path under test and still fails. Rejected: O2, an akrogon known-red per-test rule (lifecycle-wide, operator only). Rejected: O3, serial verify (cost, mechanism kept).

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: test-only change. No auth, backend or product behavior is touched. The standing lines that apply are: no mocks of auth (none are involved), and every guarantee is kept as it is.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`. In criterion 5, the empty-hits assert becomes a count of the dilutor path written for that case (`/challenge`), using the existing `hitsFor`. The other cases already use `hitsFor`.
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`. The c3 WebSocket case counts only requests whose pathname is the probe path (`/probe`).
- `package.json` script `test:satellite-network-plan`. Add `--timeout=30000`.

Exclusions:
- No product script changes.
- No change to akrogon or to the known-red rule.
- No hunt for the stray caller. It is outside ownership, and the asserts no longer depend on it.
- No other test files.

Open for the plan: whether any other case in these two files counts all requests on the same servers and would fail the same way. Fix only the cases that do, inside the two owned files.
