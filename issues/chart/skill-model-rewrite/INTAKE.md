# Intake: skill-model-rewrite

## Scope
Rewrite the skills, libraries and everything inject-context injects so each is relevant for Opus 5.5 and Sonnet 5.5, charted skill by skill, each rewritten skill passing all existing tests. Separate chart from fork-context-size (#122) by operator direction. No GitHub source yet.

## Provenance
- Operator: 2026-10-04 session messages below (while charting #122)

## Source: operator 2026-10-04
"Also we need to chart out rewriting the skills and libraries and everything that is being injected because I need all of that to be relevant for the new Opus five point five and sonet five point five era."

"But that could be its own chart as is it is mentioned in the issue we probably have to go skill by skill in the chart, and each one should pass all of the existing tests"

## Source: operator 2026-10-04 (prototype)
"Can you test one skill how it would be rewritten according to the new rules without sacrificing any information inside of the skill but keeping it with maximum information density but also making it fit the new modern models like Opus 5.5 and Sonnet 5.5 without actually changing the skill process?"

"ok, so make sure you file all of its learnings into the future chart that will be all about rewriting and optimizing the existing skills, ok? the one that we talked about in the beginning."

## Source: operator 2026-10-04 (prototype verdict)
"ok, so for the rewrite tests, make sure the chart also contains that part with contradictions. Everything needs to be fixed. 20-30% without information loss and making it a more modern version for Opus 5.5 and Sonnet 5.5 is good and acceptable"

## Agent findings
- (A) Prototype on arch-create-ia: slots/proto-arch-create-ia/report.md. A no-loss dense rewrite cut 20-30% per route and 22% for the whole skill with all tests unchanged. Only 1 of 4 routes fell under 30,000 characters, so rewriting does not replace fork-context-size paging. Route libraries are most of the remaining size. It found 8 source contradictions that need an owner decision, parsed tables and output templates that must stay byte-stable, and one dedupe that depends on SKILL.md always being injected. Its guidance list with sources (G1-G10) is a candidate rule set for this chart. Information-loss audit by B is still owed.
- (A) From fork-context-size: blueprint phases with no `route:` load whole-skill defaults (dev-build-astro component-build 208K). Route fixes belong to fork-context-size/forks/routeless-phases.md, not to this chart.
- (A) Related: fork-context-size (#122) measures injected size per route (212 routes, 87 over 30KB). Its fix must hold at any size, so this chart does not block it.
