# Repair brief 1 — check.fix: F1 renderable plan graphs + F3 real finalize stage (leaf schema-machine-plan)

Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/schema-machine-plan-r1` (created at lane HEAD `a3a228523`, carries every landed unit + B's F2 repair). Run `bun install` there first; edit and commit ONLY there.

Findings being repaired (from `issues/open/verifier-boundaries/schema-machine-plan/review-B.md`, Handed to A):

- **F1**: plan `templates` carry only descriptors (`@type`, `ids`, `required_entities`, `required_properties`, `required_relationships`) — no entity bodies. `schema_facts.graph` is therefore requirement metadata, not a renderable graph, and `schema-graph-rendering.md` tells the worker "the emitted @graph IS schema_facts.graph", which a compliant worker cannot do. Proof: injecting the real recorded HOME facts as instructed produces a page that fails the live verifier (`SCHEMA_PLANNED_CONTENT_MISSING:/:Plumber.name`, missing ids, missing mainEntity).
- **F3**: finalize Step 9's verifier instruction runs before the build in the live route and skips when `dist_root` is absent; the spine test uses an ad-hoc CLI call + a prose-substring check instead of the live stage.

## 1. Goal

Make the plan's template graph the single renderable+checkable authority (no dual descriptor/graph drift), make the worker instruction literally true, and move built-output verification to the real post-build stage with the spine driving the configured gate.

## 2. Acceptance criteria

1. **Plan schema**: `templates.<NAME>` = `{ "graph": [<entity objects>] }` where each entity carries `@type` (string|array) and `@id` (string, may contain bracket tokens). The graph's entity array is exactly what the subroutine's prose example shows for that template.
2. **Reader** (`schema-plan/index.js`): `parseTemplate` requires `graph` (array of objects each with `@type`+`@id`); derives and returns on the template: `ids` = `{ <fragment after '#'>: entity['@id'] }` (collision → SCHEMA_PLAN_INVALID), `required_entities` = unique `@type` values of graph entities, `required_properties` = per entity `{ <type>: [own keys minus @type/@id] }` unioned per type, `required_relationships` = for each entity property whose value is `{ "@id": <pattern> }` or array containing one, where `<pattern>` equals another entity's `@id` → `{from: entity['@id'], via: prop, to: pattern}`; plus `graph` passed through (deep-copied). Keep every existing error code/shape; `{plan}|{error}` contract unchanged. Old descriptor fields in input are ignored-or-rejected — pick reject (`SCHEMA_PLAN_INVALID:templates.<name>` unknown keys) so old-shape plans fail loudly, and say so in schema-plan.md.
3. **Injector** (`inject-schema-facts.ts`): `schema_facts.graph` = the bound template's `graph` array with token substitution applied (existing `substitute`); `required_relationships` = derived relationships substituted the same way; other keys unchanged.
4. **Verifier** (`verify-schema-conformance.js`): relationships' `from`/`to` are now `@id` patterns — update `resolveRef` to `resolveTokens(pattern, routeTokens)`; `ids` values are `@id` patterns — `SCHEMA_MISSING_ID` semantics unchanged; `allowedTypes` = all `@type` values appearing on the template's graph entities (top-level objects). No other check changes. Fixture `.md` plans rewritten to graph-form (every `fixtures/schema-conformance/*/schema-recommendations.md`).
5. **Producer docs** (`kit/schema-recommendations-template.md` + three planning subroutines): the `Machine Plan` spec now says each `templates` entry is `{ "graph": [...] }` carrying the template's entity array verbatim from the doc's own example (with bracket tokens); requirements (ids/entities/properties/relationships) derive from it — the graph is the only authored form. Bump versions again (subroutines 1.0.1→1.0.2, template 2.1.0→2.2.0).
6. **Worker docs**: `schema-graph-rendering.md` Selection text now literally true — emit `schema_facts.graph` as the one bound `@graph` (add: wrap in `{"@context":"https://schema.org","@graph": [...]}`; the facts' `required_relationships` is what the emitted edges must satisfy). `dev-assemble-batch/SKILL.md` line stays accurate (check it still is).
7. **F3 docs**: `page-assembly-finalize.md` — Step 9 rewritten: schema conformance on built route output is verified by the `schema-conformance` blocking gate in `phases/post-build-gate` after `build-verify` publishes `dist_root`; finalize's role ends at writing/verifying source artifacts and never writes a graph; remove the inline `node verify-schema-conformance.js` command and the `dist_root` input you added earlier (frontmatter + table + checklist), fix the stale "`SCHEMA_SPEC_UNCONSUMED` halt is unchanged" claim (the missing-marker code is `SCHEMA_PLAN_MISSING`). Also fix the stale `schema-conformance` description in `dev-build-astro/verification-gates.json` (it claims "one @graph per indexable route" — now: plan-bound routes checked including noindex; packaging findings are review-only).
8. **F3 spine**: `schema-spine.test.ts` — replace the ad-hoc `verify()` CLI call with driving the gate as configured: read `fixture-site`'s (or repo's) `verification-gates.json` `schema-conformance` entry, resolve `${project_path}`/`${schema_recommendations_path}`/`${dist_root}` placeholders, run it, assert exit 0/expected. Remove the prose-substring Step-9 test (`:444-451`) — replaced by asserting the verifier failure path feeds `gate-repairs emit` → `batch-lane repair` (existing stage 10 keeps this). Keep the negative matrix green.
9. **Re-record** all four captures per the design's re-record rule (shape+prompts changed): run `bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage <producer-local|producer-national|producer-ecommerce|worker>` (sequential; up to ~30 min each; real `claude -p`, consumer rebuilt from YOUR worktree's `.claude` — verify capture.ts does `cp -a .claude` from cwd, so your uncommitted-then-committed state is captured; recordings must reflect the FINAL committed code, so commit code/docs first, then capture, then commit recordings+spine updates). Update each `meta.json` (new session_id/date/revision). Refresh fixture-site `src/pages` from the new worker output if the test consumes recorded pages.
10. Green: `bun test` on touched test files, verifier `--self-test` under bun AND node, `hooks:parity`, `contracts:verify`, full `hooks:selftest`.

## 3. Read-first list

- `review-B.md` F1/F3 (evidence + exact failing commands), `plan.md` D2/D7/D8/D10 + implementation notes.
- `.claude/skills/_shared/libraries/schema-plan/{index.js,schema-plan.md,schema-plan.test.ts}`.
- `.claude/skills/_shared/scripts/inject-schema-facts.ts`; `.claude/skills/_shared/scripts/batch-lane.ts` (B's `schema_unit_ids` join at ~:240 — keep it; it validates manifest rows, orthogonal to graph shape).
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (`verifyPlannedContent`, `resolveRef`, `idMatcher`).
- Producer docs' `## Machine Plan` sections (schema-recommendation.md ~:396-422).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` :200 (gate command), `verification-gates.json` :122-131, `dev-build-astro/SKILL.md` :280-300 (route order: finalize → build-verify → post-build-gate).
- `fixtures/schema-spine/scripts/capture.ts` (drives all four captures; B edited it — read before running), `stages.json`, `family/`, `fixture-site/`.
- `implement-issue/ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

Owns: `schema-plan/*` (reader+doc+test), `inject-schema-facts.ts` + its test, `verify-schema-conformance.js` + all `fixtures/schema-conformance/**`, the four producer/template docs, `schema-graph-rendering.md`, `dev-assemble-batch/SKILL.md` (touch only if the read-stage line needs it), `page-assembly-finalize.md`, `verification-gates.json`, `schema-spine.test.ts`, `fixtures/schema-spine/**` (recordings, fixture pages, capture.ts only if it needs a fix), `batch-lane-fixtures.test.ts`/`inject-schema-facts.test.ts` if shapes changed.

## 5. Do-not, reasons, exceptions

- Do not reopen locked design scope: marker syntax, `.md` single artifact, noindex rule, `SCHEMA_REVIEW:*` split, `dist_root` mechanics — all stay.
- Do not weaken criteria: the emitted-page check still covers entities/ids/properties/relationships/tokens; removal of the prose-substring test must be replaced by the gate-driven check, not dropped coverage.
- Do not hand-patch recordings — re-record via capture.ts only (design contract).
- Do not commit the consumer dir or anything under `.temp/`; check recordings carry no secrets.
- Commits that touch existing test/fixture paths need `Test-Change: <exact path> <source and reason>` trailers — one per changed existing fixture/test file, in the final trailer block (a separate trailer-only commit is allowed).
- A conflict with this contract is a mismatch return with evidence; exception: a revised brief from A.

## 6. Ordered steps

1. `bun install`. Read reader/injector/verifier + one fixture `.md` + capture.ts fully.
2. New reader shape + tests red-first; injector; verifier; fixtures rewrite.
3. Producer/template docs + worker/finalize docs + gates description.
4. Update `schema-spine.test.ts` for new `graph` shape + gate-driven stage; update `family/`/`fixture-site` if needed.
5. Commit code+docs (commit A). Verify `git status` clean, then run the four captures sequentially (recordings land in your worktree fixture dirs).
6. Update spine for new recordings (paths/meta refresh); run full Commands; fix until green.
7. Commit recordings+test updates (commit B) with required Test-Change trailers.

Advisory size: ~25 files, under ~50 turns; captures dominate wall time.

## 7. Commands

```bash
bun test ./.claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts ./.claude/hooks/tests/inject-schema-facts.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/schema-spine.test.ts
bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test
node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test
bun run hooks:selftest
export AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence, report

All criteria green, real captures committed with refreshed meta, commits listed. End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
