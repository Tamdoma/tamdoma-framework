# Owner and fix side of the live-replay rank-placement blocker

## Question
Who owns the audit failing correctly placed rank-placement client links, and where is it fixed?

### Carries
- live-replay design.md: "Fixing any defect the run finds. The run fails, and the owning leaf reopens."
- live-replay implementation/report.md, blocker #9: owner is the one-client-link surface, audit-core payload check.

## Findings
- `firstRankedListItem` (`audit-core.ts:826`) matches the literal key `ranked-list` against h2 text.
- The renderer humanizes section keys into headings such as `Ranked list`.
- Audit fixtures use synthetic `<h2>ranked-list</h2>`, so the defect passes tests by construction.

## Taken
Operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: one new leaf under satellite-render, since one-client-link is closed. The audit locates the ranked section as the renderer actually marks it, proven on real renderer output. Foreclosed: changing renderer headings, loosening the rank rule, a live-replay workaround.
