Blind drain map, framework repo (/home/ivan/Work/infra/tamdoma/framework), 2026-09-28. Read only. Do not edit anything except your output file.

Input: the 17 uncharted seeds issues/seeds/{87..103}-*.md (Tamdoma/tamdoma-framework#87 to #103, all posted today). Context: issues/open/** leaves (brief.md, state.yaml phase) and issues/chart/*/CHART.md, especially legacy-route-retirement (retires the legacy Astro route, anonymizer and per-site audit), satellite-network-simplify, satellite-update-loop, renderer-nav-chrome, publisher-identity-contact.

For each seed:
1. Already fixed? Check main: git log since the issue time (git log --since=2026-09-28T00:00 and older if relevant), the cited code today, and tests. Give the commit or file:line evidence. "Fixed" needs proof the reported failure cannot happen now.
2. Otherwise classify: retired by a legacy-route-retirement leaf (name it and the criterion), covered by another open or merged leaf (name it and the criterion), duplicate of another seed, or needs charting.
3. For "needs charting", give the root cause in one line with file:line.

Then consolidate: group the needs-charting seeds into destinations by shared root cause or shared surface (one destination can own several seeds). For each destination give a slug, a one-line destination, the seeds it owns, and its material forks (questions the operator must answer), or "no fork" when the fix is plain. Name any destination that is a v1/legacy surface the operator may prefer to retire rather than fix.

Plain short sentences. No semicolons. Use a table for the per-seed pass. Under 120 lines. Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/_drain-2026-09-28b/map-<SLOT>.md and reply only with the path.
