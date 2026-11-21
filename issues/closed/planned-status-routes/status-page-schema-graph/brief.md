# Brief: status-page-schema-graph

## What

Port #752 items 1 and 3 from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) commit 61909e327, with contracts pick 4, under `.claude/skills/dev-build-astro/`:

- `subroutines/prep/compute-batch-assignments.md` Step 2.2 does not halt `SCHEMA_FACTS_MISSING` on a planned route the status-page generator targets for the run's form-keys.yaml rows: `/404` always; when rows exist, `/form-error`, `/thank-you` for an owner `site` row and `/<slug>/thank-you` for each owner `offer/<slug>` row; it names them in the log. Any other planned route with no unit still halts.
- `scripts/generate-status-pages.mjs` takes `--schema-facts <inject-schema-facts.ts output>`; a generated page at a planned route inlines that route's graph verbatim as its one `application/ld+json` script, escaped like page-assembly pages; a preserved page at a planned route without one reports `STATUS_PAGE_REPAIR:<page>:application/ld+json:<owner>`; self-test fixture S covers both plus an unplanned 404 with no graph.
- `subroutines/finalize/page-assembly-finalize.md` Step 8 runs the injector (facts.json as in prep Step 2.2) and passes its output; Step 9 says finalize never authors a graph and status pages inline the injector's graph.
- `subroutines/phases/post-build-gate.md`: only the "per planned route (noindex included) and per indexable unplanned route" wording.
- `subroutines/finalize/page-assembly-finalize.md` Validation Checklist: the "no JSON-LD graph write happened in finalize" line matches Step 9 (status pages inline the injector's graph; finalize authors none) (slots/leaf-review-B.md F4).
- `scripts/verify-schema-conformance.js` (`emittedRouteKey`, `canonicalRouteKey`): a planned noindex `/404` and the emitted flat `404.html` key to the same route under `trailing_slash: always` and directory format (slots/final-check-B.md F4).

Observable outcome: prep with a plan binding the status routes reaches batch assignment, and finalize's status pages pass `schema-conformance`.

## Why

#752: prep halted on planned status routes no page unit covers, and once past it, finalize's status pages failed `schema-conformance` because nothing rendered their planned graph (Buffalo: 14 findings on `/thank-you` and `/form-error`). The gate checks every planned route, noindex included (schema-machine plan D12).

## Done-criteria

1. #752 Done when, clause 1 ("prep with a schema plan that binds `/thank-you` and `/form-error` reaches batch assignment"): Step 2.2 names exactly the exempt set above and keeps the halt for any other unit-less planned route, and for a planned `/thank-you` on an offer-only map, while `/<slug>/thank-you` passes. Proof: the reviewing seat reads Step 2.2 against the generator's `targets`. The halt is agent prose with no script, so this is a read, not an executed prep run (contracts pick 4 correction 2026-11-20).
2. #752 Done when, clause 2 ("finalize's generated status pages pass `schema-conformance`"): status pages generated with `--schema-facts` at planned routes carry that route's graph and pass the gate; a preserved planned page without a graph reports `STATUS_PAGE_REPAIR:<page>:application/ld+json:<owner>`; an unplanned 404 gets no graph. Proof: `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` and `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts`.
3. A planned noindex `/404` with its graph passes `verify-schema-conformance.js` under `trailing_slash: always` and directory format, and a planned noindex route with no built page still fails `SCHEMA_PLANNED_ROUTE_MISSING`. Proof: `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts`.
