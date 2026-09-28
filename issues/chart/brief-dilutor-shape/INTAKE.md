# Intake: brief-dilutor-shape

## Scope
One leaf under satellite-network-simplify/satellite-content: `prepare-briefs.ts` writes dilutors as `{url, title}` and validates briefs against `page-brief.schema.json` at prep. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
reopen it yourself according to the plan and keep it moving. Why didn0t you do that?
Restart them, don't ask me. If something's not working, you should be doing those things. Seed the issue to akrogon if the skill doesn't tell you to do that. The intent is for me not to be here at all. You are my complete replacement.

## Agent findings
live-replay failed blocked@implement: "live run blocked at content-writing by pre-existing dilutor-provenance-vs-brief-schema defect; content-batch must strip provenance to {url,title} in prepare-briefs; see implementation/report.md blocker #2". Run 8 log:

    [run-satellite-live-replay] FAILED: Error: advance-phase content-writing failed (exit 1): advance-phase: refused: manifest coverage incomplete for phase content-writing: missing unit outputs: site-1/home, site-1/valve-maintenance, ...

Confirmed in code: `prepare-briefs.ts:646` sets `dilutors: inputs.dilutorsBySlug.get(fields.slug) ?? []` from `dilutors.pages[].dilutors` unchanged, and only `assemble-page.ts:54` loads `page-brief.schema.json`.
