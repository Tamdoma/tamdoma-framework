# Brief 3 (U2): the SEO planning check script

## 1. Goal

Write `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts`. It checks one SEO planning output against the page plan, the wireframes and the business records, and names every fault with its page. Plan decisions: D6, D7, IN2.

CLI: `bun check-seo-plan.ts --plan <page-plan.yaml> --wireframes <W> --business <B> --deliverables <dir>`.
- Reads `<dir>/meta-mapping.md` through `parseMetaMapping` (it returns `Map<normalizedRoute, {route,title,description,h1,primary_keyword}>`, keyed by `normalizeRouteKey`).
- Reads `<dir>/schema-recommendations.md` through `parseSchemaPlan` (`_shared/libraries/schema-plan/index.js`, returns `{plan}` or `{error:{code,message}}`), plus a second block:
  ````
  <!-- schema-sources:v1 -->
  ```json
  { "routes": { "<route>": { "<entity @id as in template graph>": { "section": "<id>" } | { "fact": "<business-relative file>[#key.path]" } } } }
  ```
  ````
- Iterates the page plan's routes (`readPagePlan` in `.claude/skills/arch-create-ia/scripts/ia-plan.ts`), never the mapping rows. All route comparisons go through `normalizeRouteKey`.
- For each plan route, in plan order:
  - No mapping row: `SEO_PLAN_PAGE_MISSING`. Otherwise a blank (trimmed) title, description or h1 gives `SEO_PLAN_TITLE_MISSING`, `SEO_PLAN_META_MISSING` or `SEO_PLAN_H1_MISSING`.
  - The schema-plan `routes` entry gives its template. For each top-level entity of that template's `graph`:
    - If its `@type` (string or list) includes `FAQPage`: `SEO_PLAN_FAQPAGE`.
    - No sources entry under that route for that `@id`: `SEO_PLAN_SOURCE_MISSING`.
    - `{section}` not in `joinRoute(readWireframes(W), route).sections` (the route's own stem, not any stem): `SEO_PLAN_SECTION_MISSING`.
    - `{fact}`: split at the first `#`. If the file is missing under `B`, the path leaves `B`, or the `key.path` does not resolve to a non-blank value: `SEO_PLAN_FACT_MISSING`. Split the key path on `.`, and a numeric segment indexes a list. Non-blank means a trimmed non-empty string, a number, a boolean, or a non-empty list or mapping. A fact with no `#` only needs the file to exist and be non-empty. Use `factsFileExists`/`readFactsYaml` from `.claude/skills/admin-add-business-records/scripts/business-facts.ts` where they fit (YAML files). A non-YAML file such as `business/info.md` cannot take a `#key`, so treat a key on it as `SEO_PLAN_FACT_MISSING`.
  - A plan route with no schema-plan binding prints nothing for schema (the schema subroutines decide which routes get schema).
- Output: one stdout line per fault, `<CODE> <route> <detail>`. `<route>` is the page-plan route string exactly as written in the plan (tests grep for it). Report every fault and do not stop at the first. Any fault exits 1. A clean pass prints `SEO_PLAN_OK pages=<n>` (n = plan routes) and exits 0.
- Unreadable input exits 2 with the message on stderr. That covers a missing file, a schema-plan parse error, a missing or unparsable sources block, a `MetaMappingError`, `WireframeError`, and a page-plan shape error. Use one typed error class for the script's own refusals, and catch only the named error classes at the CLI edge. A missing flag exits 2 with usage.

## 2. Numbered acceptance criteria

1. The four route shapes compare equal through `normalizeRouteKey` (`/`, `/services/drain-cleaning/`, `/services/drain-cleaning`, and a backticked cell is already stripped by the parser).
2. On a hand-made deliverable pair you build in `$TMPDIR` against the real ia-spine Buffalo replay inputs, each code fires for its fault and names the route. The pair is not committed. Inputs: page plan `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/inputs/scope.yaml`, wireframes `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/run/deliverables/architecture/wireframes/buffalo/`, and business = a copy of `.claude/hooks/tests/fixtures/ia-spine/buffalo/business` with `wireframes/buffalo/inputs/gbp-profiles.yaml` over `facts/gbp-profiles.yaml`. Two faults on two routes both print (T6).
3. The planned criterion tests `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "seo-c"` cannot pass yet because the recordings come in a later wave. They fail with ENOENT on `fixtures/ia-spine/seo-planning/<case>/...`, never on the script. Report that.
4. `bun run hooks:typecheck` passes, and `bunx tsc --noEmit -p .claude/skills` passes if the repo has that config. Check `package.json` scripts for the skills typecheck name.

## 3. Read-first list

- `.claude/hooks/tests/ia-spine.test.ts` lines 4343-4500 (stage 7 helpers and the `[seo-c1]`/`[seo-c2]` tests, the exact consumer of your output)
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` (after U1 it returns `h1` and throws `MetaMappingError`)
- `.claude/skills/_shared/libraries/schema-plan/index.js` (`parseSchemaPlan`, its block regex)
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (`readWireframes`, `joinRoute`, `WireframeError`)
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (`readPagePlan`)
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts`
- Pattern for a skill CLI with typed exits: `.claude/skills/_shared/scripts/read-wireframes.ts`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts`. TypeScript, strict types, `node:util` `parseArgs` with `strict: true`. Load the JS libraries with `createRequire(import.meta.url)` and a typed cast, as `ia-spine.test.ts` does.
- `type SchemaSources = { routes: Record<string, Record<string, { section: string } | { fact: string }>> }`. Validate the parsed block's shape once at the boundary. A wrong shape is unreadable input (exit 2).
- Prerequisite: U1 landed (`h1` in `parseMetaMapping`). It is on your starting commit. Owned path: this one file. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture or recording. Tests are locked, and recordings come later.
- Do not edit meta-mapping.js, schema-plan, wireframe.ts, ia-plan.ts or business-facts.ts. Other units or leaves own them. If one lacks an export you need, return a mismatch.
- No text-matching or count checks on model-written titles, descriptions or H1s beyond "not blank" (L1).
- No fallback defaults. Unreadable input exits 2.

Reasons restated: locked tests, unit ownership, L1, refuse-not-default. Exception: a revised brief from A.

## 6. Ordered steps

1. Write the script.
2. Build the temp deliverable pair and show each code firing (criterion 2), plus a clean pass printing `SEO_PLAN_OK`.
3. Typecheck (criterion 4). Run the stage 7 tests and confirm they fail only on the missing recordings (criterion 3).
4. Delete the temp pair. Commit as `feat: check SEO planning output against the page plan, wireframes and records` with no trailer.

Advisory size: 1 file and under 15 turns.

## 7. Commands

Install first: `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u2-handmade -- <your temp-pair invocations>`
- `akrogon run-check --name u2-stage7 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "seo-c"`

## 8. Done-when, evidence and report

Done when criteria 1, 2 and 4 hold and criterion 3 fails only on ENOENT for recordings, each with its `check` line cited. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
