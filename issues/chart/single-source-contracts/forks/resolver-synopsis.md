# Resolver synopsis (#653)

## Question

1. Where does the resolver command line live in docs?
   - 1a (recommended) One synopsis in `handoff-drafting.md` `## Resolver Command` with `<json-file>`; the two other runbooks point to it; delete the three-runbook pin test.
   - 1b One synopsis in `invoke-contract.md`. Cost: two merge-queue leaves edit that file; `handoff-drafting.md` exists for this.
   - 1c Also add an inline-JSON error to the resolver (C). Cost: a new error path for a mistake the fixed docs stop teaching.

### Carries

Signposts 2a, 3a, 4a, 6a, 7a (forks/signposts.md). Session message 4 (system check). Head d96cde15e4.

## Findings

Full notes: slots/map-{A..E}.md, slots/map-merged.md, slots/map-rebuttal-{B..E}.md, slots/final-shape.md, slots/final-shape-check-{B..E}.md.

- better-than-training · three identical synopses say `<json>`; `handoff-resolver.ts` usage says `<json-file>` and reads files (A,B,C,D,E) · #653.
- better-than-training · `handoff-resolver.test.ts` pins `[--project <name>]` in all three runbooks (C) · literal pin, 4a.
- measured · O2 in slots/final-shape.md.

## Taken

A's pick under full autopilot, not operator words: 1a, as final-shape P5 (D joined in rebuttal). Rejected 1b, 1c (C dissent stands).

Final-shape check corrections adopted: see slots/final-shape.md `## Final-shape check corrections` K1-K9 (B,C,D,E).

Leaf review corrections adopted: see slots/final-shape.md `## Leaf review corrections` (B,C,D,E).

## Charting observations
- resolver accepts an overlay file (leaf resolver-synopsis): command `bun .claude/hooks/infrastructure/handoff-resolver.ts draft test-audit-technical-seo --mode blueprint --blueprint technical-seo-audit --phase seo-spider-crawl --scope crawl --workspace seo --overlay <scratch json file>`; identity door A local shell (t1xr); target framework main checkout; version d96cde15e4; date 2026-11-18; result exit 0, draft carries `inputs.target_url`; inline JSON gives ENOENT (slots B,C,E); cleanup scratch file only; limits one flag (`--overlay`).
- the no-argument CLI check passes at head (leaf resolver-synopsis): command `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t "documented command surfaces"`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result 1 pass 0 fail; cleanup none; limits runs the doc loop and the spawn half together.
