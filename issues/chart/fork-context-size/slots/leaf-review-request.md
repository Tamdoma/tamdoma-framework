# Leaf review request (fork-context-size handoff)

The operator authorized the handoff as charted, debate no ("37a", 2026-10-05). All forks are taken. Before anything is written to `issues/open/`, review the drafted leaves as the implementer who will build them.

Drafts: `issues/chart/fork-context-size/slots/leaf-draft/<leaf>/{brief.md,design.md,readiness.yaml,state.yaml.pending}` and `leaf-draft/ISSUE.md`. Fork records: `issues/chart/fork-context-size/forks/*.md`, CHART.md. Rules: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` (Leaf files, Preflight and validation) and `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Check each leaf:
1. Each done-criterion can be met inside the leaf's owned surfaces and its blocked-by prerequisites, and is an observable result (not a test file, assertion or count).
2. Every cross-leaf claim names an owner whose own brief accepts it. No binding decision is lost: each has a home leaf or an explicit exclusion.
3. blocked-by lists only real prerequisites, and the dependent's brief names what it consumes. Nothing missing, nothing circular.
4. Anything in the drafts that contradicts the fork answers or the live code (cite file:line).

A asks for your view on three specific points:
- P1 host-version-floor criterion 3: a parent transcript with no version stamp is refused. 19a does not say this. Keep, change, or drop?
- P2 component-build-split criterion 6: the ownership record cites one existing real component-build run log, and the fresh-project live run sits in context-acceptance. Is that a fair reading of 7a's "one real run log as evidence"?
- P3 analytics-early-install names no external operation: the execute subroutines' Google calls keep their shape, only the URL value and the route list change. A therefore records no new operation proof. Agree, or does the Take operation-proof rule require a real GA4 call first?

Return disagreements only, each with evidence and a concrete fix, grouped by leaf. If a leaf has none, say "no change". Write only your output file, nothing else.
