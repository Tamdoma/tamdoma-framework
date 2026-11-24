# Brief: review-findings-by-cause

## What

Change `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` Steps 2 to 4 and `.claude/skills/_shared/scripts/gate-repairs.ts` `emit`, which becomes the rendered review's sanction consumer through `.claude/skills/_shared/libraries/sanctions-register/index.js`, so the model judges only looked-at pages from their tiles, writes one finding per cause with its route list, reads `sanctions.yaml` before judging, and an open operator decision is printed once per cause with a paste-ready sanction entry. `batch-lane.ts` is unchanged: each repair item names its cause and routes, so its existing merge keeps them. Consumes from review-capture-by-unit: the manifest's looked-at pages, tiles, carried pages and their prior findings, and its exported evidence field list.

## Why

Review 6 of the Buffalo walk wrote 92 of 106 findings for 3 operator decisions answered once in chat, because findings are per route, operator findings stay listed every run, and no file the review reads records an answer (#828). Lock #804 also needs looked-at pages judged beyond the first screen, and the walk's first-screen breaks on service pages fell outside the product-only `product-first-screen` judgment.

## Done-criteria

1. For `kind: rendered_review`, `gate-repairs.ts emit` accepts per-unit `findings.json` entries that also carry `cause`, a `judgment` from the one exported judgment list, and non-empty `routes[]`, and refuses an entry missing `cause`, with an empty `routes[]` or with a judgment outside the list, naming the entry; entries of every other kind are validated as before.
2. A cause whose routes bind to two assembly units, emitted and passed to `batch-lane.ts repair`, gives exactly two repair units, each with items naming the cause and its own routes; two causes on one unit give one repair unit whose items name both causes and their routes.
3. With a `sanctions.yaml` entry whose `rule_id` is the review's id and whose `scope` is a cause id, `emit` prints one WARN line for that cause and writes no `operator_dispositions` entry for it; an unsanctioned operator cause keeps its per-unit dispositions, each carrying the cause, and `emit` prints once per cause its page count and a commented entry holding `rule_id`, `scope`, `authority`, `justification` and `date` placeholders; the register with that comment pasted unfilled still loads; a sanction no finding refers to is printed as unused.
4. `finished-site-review.md` states: judge only looked-at pages, from tiles and the evidence fields named by review-capture-by-unit's exported list; a first-screen judgment on every looked-at page with a main action; runtime judgment names closed to the exported list, which framework leaves still extend; the reviewer's cause list is the previous review's causes plus every sanctioned cause id; a cosmetic defect the reviewer judges not worth a repair round may go to `producer: operator` with its reason; carried pages keep their carried findings; accepted misses (a defect inside one section on an unlooked member, rhythm seams on unlooked members) are written into `unproven`.
