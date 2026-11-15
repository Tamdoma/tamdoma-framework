# Handoff review: form-delivery-other-deploys

Written by A (door t3k) 2026-11-13 under full autopilot and answered by A. Approvals stay the operator's; this chart needs none.

This review decides whether three leaves go to the build line as written. Together they stop every deploy kind in the Workers lane from shipping a form that cannot submit, and they show when a Formspark workspace runs low.

Tree, in the registered repo `framework` (/home/ivan/Work/infra/tamdoma/framework):

```text
issues/open/form-delivery-other-deploys/
  ISSUE.md
  landing-form-gate/          brief.md design.md readiness.yaml state.yaml
  join-form-gate/             brief.md design.md readiness.yaml state.yaml
  formspark-allowance-floor/  brief.md design.md readiness.yaml state.yaml
```

Scope: three parallel leaves with no `blocked-by`, since none uses another's output. No GitHub source (the work came from the signposts needs sheet), so `sources` is empty.

What each leaf does:

- landing-form-gate: the deploy form check stops depending on the workspace, so landing-pages deploys get it too. The landing blueprint gains the phase that compiles the CSP before the build that ships.
- join-form-gate: when a landing offer joins an existing site, join prep checks every form in the candidate build before the operator pushes. A failure names the offer that owns the page.
- formspark-allowance-floor: doctor lists every Formspark workspace with its balance and form count, and adds a note when one has 1 to 4,999 submissions left or 90+ forms. Provision adds the same notes for its own workspace. Nothing new blocks.

Choices it carries: A's picks under your full autopilot. landing-gate 1a, 2a, 3a. join-gate 1a, 2a, 3a, with Correction 1 and the leaf-review correction (route-prefix owner naming). allowance-watch 1a, 2a, with Correction 1 and the `info` channel pick. B still dissents on leaving EmDash offers out. B and D note that a warning nobody reads is not a watch, which is why who runs doctor on a schedule stays your N9 row. Reviewers B, C and D read the drafts as builders. Every correction was taken except D's quickref line, which already lists the code (slots/leaf-review-B.md, -C.md, -D.md).

Grants: none. No paid call, no live change, no key. Needs rows: none for these leaves. N9 (schedule and reader) stays pending and blocks nothing.

Seats: no `slots:` block. Nothing here depends on a particular model.

Route: lifecycle. The direct route is not offered under autopilot.

Live runs: none. Every criterion is proven by local tests.

Pre-existing parts per criterion:

- landing-form-gate. 1 and 2: the create-route seam and halts (proof "existing form-delivery gate", 96 pass at 8fcfb0dfcf). The real check passes on the one live landing consumer (proof "Buffalo landing dist"). 3: none. 4: the website `development-build-verify` shape is admitted by the handoff-schema dispatch (proof "handoff-schema dispatch", 298 pass).
- join-form-gate. 1 to 5: the join prep build, compare, discard and receipt halts (proof "existing join prep", 96 pass). The candidate carries a committed `_headers` (proof "committed public/_headers"). The real check over a real landing dist (proof "Buffalo"). 6: none.
- formspark-allowance-floor. 1 to 3: `GET /workspaces` plan and balance (recorded P2), `GET /forms?workspaceId` count (recorded P3), today's doctor reads (proof "existing doctor and provision", 50 pass). 4: provision's `info` channel and reads (same proof). 5: none.

Cut: nothing.

Usage (chart-usage.ts): `chart form-delivery-other-deploys - operator wait 28.5 min, operator turns 1; A=108560, B=21404, C=33153, D=42442 output`. Outcome: done.

Checks: `akrogon pull` ok, 16 open, no seed matches this work. Presence check `[]` for all three. `akrogon preflight` exit 0, origin/main 8798ff9aaa (D found no change in the touched paths since 8fcfb0dfcf). No folder collision, slugs unique.

### 1 · Hand off these three leaves as written?

- **1a (recommended)** Yes. Write the leaves; the build line picks them up when your watcher runs. Reason: every fork is settled, all free proofs passed, and three reviewers' fixes are in.
- **1b** Hold the chart. Nothing is written.

Pitfalls avoided: go-live keeps its DNS preview read first, so nothing is reordered. A join failure names the owning offer, including offer subpages. The low-balance note never fires at zero, where the existing problem already speaks. A FREE workspace gets no forms call, which the API would refuse.

Reply `1a`.

Challenge check
B's EmDash dissent stands: an EmDash-rendered offer's hub CSP is never submit-checked (Off route). A practitioner could say an `info` note nobody reads watches nothing. That is true until you settle N9.

## Taken

A's pick, 2026-11-13, under full autopilot, not operator words: 1a. Reason: signposts 1a (remove the class), 3a (no new part), 7a (first cheap point). Rejected 1b: nothing waits.
