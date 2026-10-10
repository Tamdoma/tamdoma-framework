# Brief 4 — U4 verifier rework (leaf schema-machine-plan, wave 2)

Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/schema-machine-plan-u4` (starts from the leaf lane commit carrying the schema-plan reader). Run `bun install` first. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verifier-boundaries/schema-machine-plan/plan.md` — decisions D3, D7, D12 bind you.

## 1. Goal

`verify-schema-conformance.js` consumes the marked machine plan inside `schema-recommendations.md` through the shared reader, checks planned routes and planned content on built output, keeps ID/token checks bound to the plan, and demotes `SCHEMA_DOUBLE_JSONLD` and bound-`@graph` packaging to non-blocking review findings.

## 2. Acceptance criteria

1. `--schema-recommendations-path` points at a `.md` file. The verifier reads it with `parseSchemaPlan` from `.claude/skills/_shared/libraries/schema-plan/index.js` (require it — verifier must stay plain `node`-loadable). No marker → `SCHEMA_PLAN_MISSING` finding, exit 1, message points to migration or a new producer revision. Whole-file JSON.parse and fenced-example reading are gone.
2. Planned route missing from `dist` → `SCHEMA_PLANNED_ROUTE_MISSING:<route>` blocking. Planned route present but a required entity/relationship missing → `SCHEMA_PLANNED_CONTENT_MISSING:<route>:<entity-or-relationship>` blocking. A route the plan binds is checked even when its page is `noindex` (the robots skip at ~:208 applies only to unplanned routes).
3. ID checks bind to the plan: `SCHEMA_MISSING_ID`/`SCHEMA_DANGLING_ID` evaluated against the bound template's `ids`/`required_relationships` and page-local definitions. `SCHEMA_RESIDUAL_TOKEN` evaluated against `plan.tokens`; a required token left unresolved fails.
4. Double JSON-LD and bound-`@graph` packaging: a built page with >1 `ld+json` blocks, or content not in bound-`@graph` shape, emits `SCHEMA_REVIEW:DOUBLE_JSONLD:<route>` / `SCHEMA_REVIEW:GRAPH_PACKAGING:<route>` — printed as findings but NOT blocking (exit stays 0 when they are the only findings); the page's schema content is still verified (don't skip it).
5. `SCHEMA_JSONLD_PARSE`, `SCHEMA_MISSING_ENTITY`, `SCHEMA_WRONG_SCOPE` semantics preserved, now sourced from plan templates (required_entities = entity checks; keep `forbiddenTypes` support only if the plan schema carries it — it does not, so map wrong-scope to plan `scope` if the reader exposes it, otherwise drop and say so in the report).
6. Unbound run (no `--schema-recommendations-path`) keeps exit 0 'no schema recommendations binding'. `--dist-root`/`assertDistRoot` unchanged.
7. `--self-test` fixtures migrated: `fixtures/schema-conformance/<case>/` get `schema-recommendations.md` (with marked plan) instead of `.json`; `expected.json` descriptors are derived from the plan, not read separately — delete `expected.json` usage unless still needed as per-route overrides. Cases covered at minimum: valid local/national/ecommerce, missing planned route, missing planned content (relationship), dangling ID, residual token, double-JSONLD → exit 0 with SCHEMA_REVIEW emitted, noindex planned route still checked, no-marker doc → SCHEMA_PLAN_MISSING, malformed marked JSON → SCHEMA_PLAN_PARSE.
8. `bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test` green; `node` invocation equivalent works (run self-test under `node` too — it currently is `node`-compatible JS; keep it so).

## 3. Read-first list

- `.claude/skills/_shared/libraries/schema-plan/index.js` — landed reader (plan D2 schema; error codes SCHEMA_PLAN_MISSING/PARSE/VERSION_UNKNOWN/SCOPE_UNKNOWN/INVALID).
- `verify-schema-conformance.js` — current file: token pattern :13, spec read :50-58, ID collection :114-135, `verifyGraph` :153-193, `inspectRoutes` :205-231 (noindex :208, DOUBLE_JSONLD :218-220), `verifySchemaConformanceResult` :276-299, self-test :321-368, CLI :365-386.
- `scripts/lib/dist-dir.js` — `parseDistRoot`/`assertDistRoot` stay.
- `plan.md` D7/D12 for the finding split.
- `implement-issue/ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

Owns:
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/**` (migrate/extend cases)

Review findings (`SCHEMA_REVIEW:*`) print to stderr like findings but with the `SCHEMA_REVIEW:` prefix, and count toward neither exit status nor the "N findings" block line — print a separate `schema-conformance: N review findings` line so the report still shows them. Keep `reportResult` shape.

## 5. Do-not, reasons, exceptions

- Do not edit `post-build-gate.md`, `verification-gates.json`, other verify-* scripts, or the reader library — flag-based wiring is already correct; reader is another unit.
- Do not keep `SCHEMA_SPEC_UNCONSUMED` for the marker-missing case (criterion 4 names a distinct input failure); you may keep it for unreadable-file errors (ENOENT etc.) — same semantic as today.
- Do not change `--dist-root` handling, `routeFromFile`/`walkHtmlFiles` usage, or exit-code contract.
- Old fixtures' JSON `schema-recommendations.json` + `expected.json` descriptors are replaced by the plan — cite this in the commit (the old expectation contradicted the bound-artifact format).
- A conflict with this contract is a mismatch return with evidence; exception: a revised brief from A.

## 6. Ordered steps

1. `bun install`. Run current `--self-test` once to see green baseline.
2. Migrate one fixture (`local`) to `.md` + marked plan end-to-end by hand; wire the verifier read path (reader + descriptor derivation) until `local` passes.
3. Rewrite `inspectRoutes`/`verifyGraph` descriptor logic for plan-bound checks, review finding split, noindex rule.
4. Migrate the rest of the fixtures; add the new cases (planned-route-missing, planned-content-missing, noindex-planned, no-marker, malformed-marker).
5. Self-test green under `bun` AND `node`. Deliberate-break check: remove one planned route file from a fixture dist in a scratch copy → `SCHEMA_PLANNED_ROUTE_MISSING` red; restore.
6. Commit (verifier + fixtures; the fixture .json→.md replacement is the cited-expectation change): `feat: schema-conformance verifier consumes marked machine plan`. Trailer: `Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/** replaced JSON descriptors with marked-plan .md per leaf design (bound artifact is markdown, plan is the descriptor)`.

Advisory size: ~2 code surfaces + fixtures, under ~30 turns.

## 7. Commands

```bash
bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test
node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test
export AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence, report

Criteria 1-8 green, one commit, pasted outputs. End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
