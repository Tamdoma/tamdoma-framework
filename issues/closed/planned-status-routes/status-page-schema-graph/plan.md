# Plan: status-page-schema-graph

Source port: Buffalo Exterminators `61909e327` (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read-only) items 1 and 3, contracts pick 4a, adapted to main's contracts. Buffalo diff confirmed at `/tmp` inspection (hunks listed per unit below).

## Decisions

- D1 — Step 2.2 exempt set: `compute-batch-assignments.md` Step 2.2 names the status-page generator's own emission targets for the run's form-keys.yaml rows: `/404` always; when rows exist, `/form-error`, plus `/thank-you` for each owner `site` row and `/<slug>/thank-you` for each owner `offer/<slug>` row. Any other planned route with no unit still halts `SCHEMA_FACTS_MISSING`. Derivation authority on main: `declare-forms.ts` stamps `thank_you_path` as `/<slug>/thank-you` for offer owners and `formspark.md` defaults site forms to `/thank-you/`; `form-keys.yaml` (form-keys-v1) has no `thank_you_path` field, so prep names the owner-derived target routes. Buffalo's older hunk ("indexable" wording) is rejected per 4a: it defers the offer-only `/thank-you` stop to the finalize gate. Condition trace: a planned `/thank-you` with an offer-only map (no owner `site` row) is outside the exempt set → halt preserved; `/<slug>/thank-you` is inside it → passes. This is agent prose with no script: proof is a read against the generator's `targets`/`pagePathOf`, not an executed prep run (contracts pick 4 correction 2026-11-20; no recording exercises it).
- D2 — `--schema-facts` on the generator: `generate-status-pages.mjs` gains `--schema-facts <json>` carrying `inject-schema-facts.ts` output `{ "<route>": schema_facts }`. Lookup key = `routeOf(target.rel)` with plan keys slash-normalized (`routeKey`: strip trailing slashes, `/` fallback) so plan keys `/404` and `/404/` both hit. A generated page at a planned route inlines `facts.graph` as its one `application/ld+json` script, in the default (body) slot like the recorded page-assembly pages (`recordings/worker/output/site/src/pages/thank-you.astro` pattern), escaped the same way: `</script` → `<\\/script` in the serialized JSON. Buffalo's `set:html` + `slot="head"` adaptation is dropped: fixture `BaseLayout.astro` renders `<slot name="head" />` but arbitrary project layouts may not, so the body slot is the durable placement; `parseJsonLd` un-escapes `<\\/script>` before `JSON.parse`. `set:html={jsonLd}` is kept over a raw child so the escaped JSON goes through unchanged.
- D3 — Preserved-page finding: a preserved (project-authored) target at a route `--schema-facts` plans adds `application/ld+json` to the grep list, yielding `STATUS_PAGE_REPAIR:<page>:application/ld+json:<owner>`; unplanned preserved targets keep the current list. Buffalo hunk keeps the main `needed` expansion shape (`initStatusLead` conditional, `noIndex` always).
- D4 — Verifier keying: `emittedRouteKey` canonicalizes `fileUrl`'s pathname through `canonicalRouteKey` so emitted `404.html` (`/404`) and plan `/404`/`/404/` resolve to `/404/` under `trailing_slash: always` + `directory` format. Fix stays in `verify-schema-conformance.js`; `_shared/libraries/file-route` `fileUrl` is unchanged (five other gates read it; leaf-review-D LR8). `canonicalRouteKey` resolves the `fileUrl` href through `new URL(pathname, site)`, which also strips `base`.
- D5 — Doc ports: `page-assembly-finalize.md` Step 8 gains the injector run + `--schema-facts` flag and the `application/ld+json` grep line; Step 9 and its Validation Checklist line state finalize never authors a graph and status pages inline the injector's graph. `post-build-gate.md` gets only the "per planned route (noindex included) and per indexable unplanned route" wording per brief. Reviewer flag (design/brief divergence): `post-build-gate.md` line 249 holds the same stale "per indexable route" claim in the checklist; brief says only the line 140 wording, so it stays untouched and is recorded here.
- D6 — Spine proof integration: `schema-spine.test.ts` gains a stage-11 describe building a `/404`-only status-page project through the real generator + real `astro build` + the configured gate. The fixture `fixture-site` ships no `StatusPanel.astro` and no `404.astro`, so the test stages the panel (fixture-site is an owned input; the panel mirrors the generator's own self-test shape). Plan binds `/404` alone; the emitted `404.html` passes the gate only with the keying fix and the inlined graph.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` — `targets`, `pagePathOf`, `routeOf`, preserved-target grep, self-test fixtures
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` — `emittedRouteKey`, `canonicalRouteKey`, `inspectRoutes` planned-route loop
- `.claude/skills/_shared/libraries/file-route/index.js` — `fileUrl` policy projection (unchanged; read-only)
- `.claude/skills/_shared/libraries/schema-plan/index.js` — template derivation, plan route key contract
- `.claude/skills/_shared/scripts/inject-schema-facts.ts` — `{ "<route>": schema_facts }` stdout shape consumed by `--schema-facts`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — Step 2.2
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Steps 8/9, Validation Checklist
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — schema-conformance bullet
- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`, `scripts/declare-forms.ts` — `thank_you_path` = `/<slug>/thank-you` for offer owners
- `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md` — page-assembly escape convention
- `.claude/hooks/tests/schema-spine.test.ts` + `fixtures/schema-spine/` — `schemaGate`, `buildSite`, fixture-site policy (`trailingSlash: 'always'`, directory)

## Interfaces

- `generate-status-pages.mjs` CLI: `--schema-facts <path>` (JSON file, `{ "<route>": { "graph": [...], ... } }`, `graph` read verbatim).
- `schema_facts.graph`: entity array from `inject-schema-facts.ts`, tokens already resolved.
- `verify-schema-conformance.js`: `emittedRouteKey(distPath, htmlFile, policy) → canonicalRouteKey(new URL(fileUrl(rel, policy)).pathname, policy)`.

## Waves

Serial run context: U3's spine cases exercise U1's `--schema-facts` flag, so U3 lands after U1.

### Wave 1

- U1 — generator `--schema-facts` + fixture S. Owns: `scripts/generate-status-pages.mjs`. D2, D3. No shared test resource.
- U2 — doc port. Owns: `subroutines/prep/compute-batch-assignments.md`, `subroutines/finalize/page-assembly-finalize.md`, `subroutines/phases/post-build-gate.md`. D1, D5. No shared test resource.

### Wave 2

- U3 — verifier keying + spine cases. Owns: `scripts/verify-schema-conformance.js`, `.claude/hooks/tests/schema-spine.test.ts`, `fixtures/schema-spine/status-404/`. D4, D6. Depends on U1 (the generated-404 gate case runs `--schema-facts`).

## Done-criteria proof map

### Criterion 1 — Step 2.2 exempt set (read, not executed)

- Observation: the reviewing seat reads `compute-batch-assignments.md` Step 2.2's halt line against the generator's `targets` derivation: `/404` always; `entries.length > 0` → `/form-error`; an entry the shared `thank-you` covers (owner `site` row) → `/thank-you`; each `thank_you_path` target (owner `offer/<slug>` row → `/<slug>/thank-you` per `declare-forms.ts`) → `/<slug>/thank-you`. Product failure caught: a formless plan binding `/thank-you` reaching batch assignment with no producer (4a). Condition trace: exempt set cannot widen — planned routes outside it halt (`SCHEMA_FACTS_MISSING:<route-or-unit>` kept verbatim for a bound unit's missing facts too); cannot narrow — `/<slug>/thank-you` on an offer map is derived from `form-keys.yaml` `owner`, not `thank_you_path`, so no authored path is needed.
- Proof: read-only. State before/after: the halt line's before text names no exempt set; after names exactly the set above. Size: seconds. Rerun: the reviewing seat re-reads the line at check.review.

### Criterion 2 — generated status pages carry and pass the gate

- Test: fixture S appended to the `--self-test` block in `generate-status-pages.mjs` (same file, test commit first; then product hunk lands).
- Command: `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test`
- Observation: report `findings`/`written` and written page bytes in a tmp project. Checks: planned generated page carries the graph exactly once as `application/ld+json` via `set:html={jsonLd}`; a `</script>`-bearing value cannot close the script (`<\\/script` escape, no literal `</script>` inside the emitted string); preserved page at a planned route without the graph reports `STATUS_PAGE_REPAIR:src/pages/form-error.astro:application/ld+json:page-batch`; unplanned `404` emits no `application/ld+json`. Boundary: the generator's own emission targets and write path — the real code under change. Product failure caught: status pages ship with no JSON-LD, an unescaped close-tag, or a graph on unplanned routes.
- Planned red: unmodified generator ignores the map → S checks fail (`application/ld+json` never appears; no repair finding).
- Condition trace: "carry the graph" holds end-to-end — plus the built output: schema-spine stage-11 case asserts `jsonLdBlocks(dist/404.html)[0]['@graph']` deep-equals the injected `facts.graph` and the gate exits 0; "escaped" holds — the emitted `.astro` source can never contain `</script>` inside the JSON string; "one script" — `split('application/ld+json').length === 2` fails on a duplicate; "preserved reports" — the grep list only grows for planned routes so unplanned preserved pages cannot produce a JSON-LD finding.
- Proof command is the brief's literal `node` invocation. Size: seconds. Rerun trigger: any change to the generator's target or emission path.

### Criterion 3 — planned `/404` keying

- Test: `schema-spine.test.ts` stage-11 cases + fixture `fixtures/schema-spine/status-404/` (minimal `schema-recommendations.md` binding `/404` to a WebPage template with `page-url` tokens, `facts.json` with an empty route entry).
- Command: `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts`
- Case A (criterion 2+3, generated page): generator writes `src/pages/404.astro` with `--schema-facts` → `bunx astro build` → `schemaGate` on `dist` → exit 0; built `404.html` carries `noindex` and its `@graph` deep-equals `facts['/404'].graph`.
- Case B (planned unbuilt): same project with `dist/404.html` removed → gate exit 1, stderr contains `SCHEMA_PLANNED_ROUTE_MISSING:/404`. Planned routes are checked before the noindex skip because the binding lookup precedes `seenRoutes` eligibility.
- Case C (retained): `a planned noindex route is still checked` (`/thank-you/` broken graph) and `planned route removed from built output names SCHEMA_PLANNED_ROUTE_MISSING` already prove the noindex-binding and missing-route branches; kept unchanged.
- Planned red: Case A red on unmodified code twice over — `--schema-facts` ignored (no JSON-LD emitted → `SCHEMA_MISSING_ENTITY:/404:WebPage`) and `emittedRouteKey` `/404` ≠ `canonicalRouteKey('/404')` `/404/` (→ `SCHEMA_PLANNED_ROUTE_MISSING:/404`). Case B green today (correct behavior); shown red by the deliberate break: remove the planned-route loop in `inspectRoutes`, record exit, revert. Recorded beside this criterion in the red-run log.
- Product failure caught: Astro's canonical `/404/` planned route unresolvable from the emitted flat `404.html`, and a regression that stops checking unbuilt planned routes.
- Size: minutes (one `bunx astro build` per run; fixture project is 4 source files). Rerun trigger: change to `fileUrl`, `canonicalRouteKey`, `emittedRouteKey`, `inspectRoutes`, the gate registry entry, or the generator's schema path.

## Red-run log

- `plan-red-selftest` (check exit 1, log `implementation/check-plan-red-selftest-1795231924196-2312778.log`): fixture S on the unmodified generator — `S: planned graph emitted once on the generated page` FAIL (no `application/ld+json` in emitted page), `S: preserved page without the graph is a repair finding` FAIL (no `application/ld+json` finding). Two other S checks pass vacuously (no graph emitted at all).
- `plan-red-spine` (check exit 1, log `implementation/check-plan-red-spine-1795231969619-2335270.log`): `a generated 404 carries its injected graph and passes the gate` FAIL — `built 404 must carry exactly one bound @graph` got 0 (generator ignores the map; keying also unfixed). `no built page` case initially failed `EMPTY_DIST` (empty dist dies before the planned-route check); test corrected to keep an unplanned index page, next run `plan-red-spine2` exit 0 proves the criterion's expected outcome holds today.
- `plan-red-spine-break` (check exit 1, log `implementation/check-plan-red-spine-break-1795231983008-2336844.log`): deliberate break — `inspectRoutes` planned-route loop removed — gate exits 0 on the unbuilt planned route; `expect(r.status).toBe(1)` FAIL. Reverted before the test commit.

## Commit order

1. `test(status-page-schema-graph): …` — fixture S checks appended to the self-test block + the three stage-11 cases and `fixtures/schema-spine/status-404/` (each new case's intended red recorded; `Test-Change` trailer on the `schema-spine.test.ts` addition).
2. `fix(status-page-schema-graph): …` — `--schema-facts` + keying + doc port (U1+U2+U3 land together under serial order; unit boundaries stay as written above for review).

## Docs affected

- `subroutines/prep/compute-batch-assignments.md` (agent doc, edited)
- `subroutines/finalize/page-assembly-finalize.md` (agent doc, edited)
- `subroutines/phases/post-build-gate.md` (agent doc, edited)
- No human-facing doc affected.
