# Handoff review: satellite-edge-check (A's, Full autopilot, 2026-12-03)

This review settles whether the one leaf below goes to the build queue as written. Nothing in it needs an operator approval: it has no keys, no grants and no live changes.

Tree, registered repo `framework` (/home/ivan/Work/infra/tamdoma/framework):

```text
issues/open/satellite-edge-check/
  ISSUE.md
  deploy-edge-report/
    brief.md  design.md  readiness.yaml  state.yaml
```

- Scope: every satellite site deploy that runs liveness records whether `http://<domain>/` and `https://www.<domain>/` permanently redirect to the https apex, and the run's reply names a failing edge. It never blocks the deploy. Sources: Tamdoma/tamdoma-framework#855, so landing closes it.
- Choices carried: signposts (A's), forks/edge-report.md (A's, with the means correction for the #855 comment). No seed-decision fork.
- Grants: none. Inputs, produces, retained: none. Proof: the recorded public DoH and no-follow request probe.
- Seats: no model-sensitive work, so no `slots:` block; the repo and machine defaults apply.
- Route: lifecycle (autopilot takes the lifecycle route; direct is not offered).
- Live run: none. Every criterion is proven by local tests.
- Pre-existing key parts: the pinned no-follow request over http and https and the DoH unresolved answer, reached by the readiness `proofs` entry. Nothing was cut.
- Reports closed at this review: none. The door posts the explanatory comment on #855 now; landing closes it.
- Destination check: `akrogon pull` succeeded at 2026-12-03T21:22:11Z; #855 unchanged; no other seed matches. Presence check `[]`. `akrogon preflight` exit 0.

Usage (chart-usage.ts, outcome partial):
- chart satellite-edge-check - operator wait 20.5 min, operator turns 1; A=48530, B=29182, C=unmeasured output

Decision, A's: hand off as written.
