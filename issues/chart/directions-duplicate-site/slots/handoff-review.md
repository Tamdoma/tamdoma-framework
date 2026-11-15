# Handoff review: directions-duplicate-site

Written by A (door t3k) 2026-11-13 under full autopilot and answered by A. Approvals stay the operator's; this chart needs none.

This review settles whether the one leaf goes to the build line as written. The leaf makes the homepage plan check refuse a plan file that lists one site twice. You already chose that on 2026-11-13 (`directions 1a`).

Tree, in the registered repo `framework` (/home/ivan/Work/infra/tamdoma/framework):

```text
issues/open/directions-duplicate-site/
  ISSUE.md
  directions-repeat-refusal/   brief.md design.md readiness.yaml state.yaml
```

Scope: one leaf, no prerequisite, no `blocked-by`. Source Tamdoma/tamdoma-framework#596 in `sources`; it closes when the leaf's issue completes.

What the leaf does: the plan check adds one refusal line per extra row for a configured site, naming the site and saying to delete the extra row so one complete row remains. Design prep already sends a refused plan back to the plan writer, so nothing else changes. The gate description gains one sentence on what this prevents.

Your choices it carries: `directions 1a` (refuse, name the site, say delete one row). A's picks: the "why" sentence lives in the gate description (D agrees), and only configured sites get the repeat line (D agrees). Reviewers B, C and D read the drafts as builders; every correction was taken (forks/duplicate-row.md F9, slots/leaf-review-B.md, -C.md, -D.md).

Grants: none. No paid call, no live change, no key. Needs rows: none.

Seats: no `slots:` block. Nothing in the work depends on a particular model, so the repo defaults apply.

Route: lifecycle. The direct route is not offered under autopilot.

Live runs: none. Every criterion is proven by local tests.

Pre-existing parts per criterion:
1. the check command's exit 1 on any violation, existing `main`; no proof needed beyond the leaf's own test.
2. prep's plan-only handoff carrying violations into `directions_violations` and the plan spec's `violations`: proof "design-prep plan-only handoff" (87 tests pass at `7f6b9be9a4`).
3. the chain plan passes the real check with its own config and sites: proof "the directions check command over the committed chain fixture plan" (exit 0) and the spine case that already runs it.
4. none.
Cut: nothing.

Usage (chart-usage.ts): `chart directions-duplicate-site - operator wait 28.9 min, operator turns 2; A=74531, B=31031, C=11599, D=13550 output`. Outcome: done.

Checks: `akrogon pull` ok; seed match: #596 is this chart's own source (full match, A confirms), no other seed matches; presence check `[]`; `akrogon preflight` exit 0; no folder collision, slug unique.

### 1 · Hand off this one leaf as written?

- **1a (recommended)** Yes. Write the leaf; the build line picks it up when your watcher runs. Reason: your choice is settled, all free proofs passed and three reviewers found nothing left to fix.
- **1b** Hold the chart. Nothing is written.

Pitfalls avoided: a fix that only counts rows would miss a repeat next to a missing site, so criterion 4 checks both together. A test that pins the whole sentence would break on wording, so tests check only the site name and the "delete" advice.

Reply `1a`.

Challenge check
No consultant disagreement is left. A practitioner could still say this guards a gap with no recorded incident; you accepted that cost when you chose 1a.

## Taken

A's pick, 2026-11-13, under full autopilot, not operator words: 1a. Reason: the operator's `directions 1a`, signposts 1a (remove the repeat class) and 3a (no new part: one more line in the existing coverage block). Rejected 1b: nothing waits.
