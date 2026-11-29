# Plan: seo-schema-required

Slot A, plan.synthesis, 2026-11-28. Worktree `/home/ivan/.akrogon/worktrees/framework/seo-schema-required`, base `7197f08c06`. Synthesized from `brief.md` and the locked `design.md`; no brief/design conflict found. Both "Open for the plan" lines are answered under D1/D2; the array-type line is D10.

## Read-first paths

- `docs/reference-index.md` → `.claude/skills/AREA.md` (fixture tests live beside the skill; lane wiring in `package.json`).
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` — walker functions `jsonLdNodes` (type-attribute match), `parseJsonLd` (`<\/script>` unescape, `SCHEMA_JSONLD_PARSE` finding), `arrayFromType`, `collectObjects` (array and object-value recursion), `canonicalRouteKey`/`emittedRouteKey` (URL-policy route-key projection), and the `readRouteRecords`/`inspectRoutes` consumers.
- `.claude/skills/_shared/libraries/meta-slice/index.js` + `meta-slice.md` — `walkHtmlFiles`/`MetaSliceDistError`; `meta-mapping.js` is the sibling-file precedent for the new `jsonld-walker.js`.
- `.claude/skills/_shared/libraries/file-route/index.js` + `index.d.ts` — `fileRoute`/`fileUrl`/`readUrlPolicy`; the route-key authority the design names.
- `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` — `readRules`, `propertyListKey`, `businessTypeSets`, the `import.meta.main` guard (importing it runs nothing).
- `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml` — read-only: `business_types`, `incomplete_entity` (`required` per group, `empty_value`, `nested` note). sha256-pinned by `test/schema-values.test.ts`.
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — INTEGRITY CHECK stage ordering: build → form-delivery → sampling; the new step lands between form-delivery and sampling.
- `.claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` — the fixture-runner idiom (case files under `kit/fixtures/`, `[PASS]`/`[FAIL]` lines, exit by failure count).
- `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` — the `createRequire` typed seam for consuming CJS libraries from TS.
- `issues/config.yaml` — leaf check `cheap`, merge `verify`; `test:invariant-adherence` lane membership in `framework:verify:rest-d` is the wiring precedent.

## Interface inventory

- `readRules()` / `propertyListKey(entityTypes: string[], rules)` — `extract-schema-values.ts` gains `export` on both; `propertyListKey` becomes the type-list form: `(entityTypes: string[], rules: RuleFile)` deriving `businessTypeSets` internally, so the type-to-group rule (local before organization) keeps one home. Its one internal caller updates to `propertyListKey(main.occurrences[0].entity.types, rules)`. `businessTypeSets` and `isEmptyValue` stay unexported (the nested-entity-shaped `isEmptyValue` does not transfer to raw JSON-LD).
- `jsonld-walker.js` exports `jsonLdNodes`, `parseJsonLd`, `arrayFromType`, `collectObjects` — byte-verbatim moves from the conformance script (verified byte-identical at planning).
- `file-route` exports `canonicalRouteKey`, `emittedRouteKey` — verbatim moves, `.d.ts` typed.
- `readUrlPolicy(distRoot)` — the script reuses its `SITEMAP_ORIGIN_MISSING`/`MALFORMED` errors as findings; no local policy validation.
- `node-html-parser` `parse` — already a dependency.
- New script CLI: `bun verify-schema-required.ts <dist> <route>...` — positional dist, positional routes; findings one per line on stderr, summary on stdout, exit 1 on any finding, 2 on usage error. Modeled on the `verify-form-delivery.ts` invocation the same subroutine already prints.

## Credentials

`akrogon status seo-schema-required` prints no `Missing:` lines; `env_names` is empty. The design names no credential. No grants, no paid operations: every proof is a local fixture spawn or the existing suites. No operator blocker.

## Decisions

- **D1 (design open line, answered): the walker lives in `_shared/libraries/meta-slice/jsonld-walker.js`.** New sibling file beside `index.js`/`meta-mapping.js` (the established multi-module pattern in that library), holding `jsonLdNodes`, `parseJsonLd`, `arrayFromType`, `collectObjects`. Both consumers import it directly: the conformance script by `require`, the new script through the `createRequire` typed seam (`check-seo-plan.ts` precedent). `arrayFromType` moves because the new script needs the same normalization and it is a JSON-LD node fact — leaving it would fork the fact; `isBoundGraphBlock`, `collectIds`, `graphTypes` stay (plan-verification utilities the new script never uses).
- **D2 (design open line, answered): route keys project through `_shared/libraries/file-route`; `canonicalRouteKey`/`emittedRouteKey` move there.** The library is the documented route-key authority and owns the URL-policy vocabulary already. The script never inverts file routes: it walks dist, keys every HTML file with `emittedRouteKey`, normalizes named routes with `canonicalRouteKey`, and joins the two — identical projection on both sides, so a slashed remediation-derived route meets a `trailing_slash: never` file. No inversion helper is invented.
- **D3 (locked 3a): one single-purpose script, no mode flag.** `.claude/skills/test-verify/scripts/verify-schema-required.ts`, TypeScript under the repo's `skills:typecheck` coverage, run with `bun` exactly as the form-delivery step runs. No binding/plan mode, no schema-recommendations input: the yaml is the only rule source.
- **D4 (locked 3a+C): same-page `@id` merge before checking.** Nodes sharing an `@id` on one page form one group; types union in first-appearance order; a property is present when any merged node carries it non-empty. Nodes without `@id` are singleton groups. The `@id`-only reference (`{"@id": ...}` with no `@type`) contributes nothing and fires nothing. Merging is per page only; nothing crosses routes.
- **D5: finding lines.** Missing required property: `SCHEMA_INCOMPLETE_ENTITY:<route>:<type>.<property>`, one per (route, node, property), where `<type>` is the first business-list member of the node's types in first-appearance order (`Physician`, never the group key `LocalBusiness` — the brief says the finding names the type). Parse failure: `SCHEMA_JSONLD_PARSE:<route>:<parser message>` — the conformance script's own line, one consumer grammar for both gates. Missing named route: `SCHEMA_REQUIRED_ROUTE_MISSING:<route>`. Origin errors: the `readUrlPolicy` `<code>: <detail>` line.
- **D6: a named route with no built file is a non-zero finding.** Fail-closed: INTEGRITY CHECK derives the route list itself, so a misderived or stale list must fail verification rather than silently skip the gate. Skip-instead would be invisible exactly where the gate matters. No criterion mentions it; this is the planner's resolution, open to review.
- **D7: `.build-origin.json` required.** Real remediation runs rebuild with `npm run build` first, and the record is always present in kit-built projects; `walkHtmlFiles` covers missing/empty dist. No record-less fallback mode — same class of refusal as D6, and one less path. The conformance script's plan-free `fileRoute` shape keys are irrelevant here because the record is guaranteed.
- **D8: recommended properties produce nothing.** The binding decision states the script fails only on missing `required`; a warning stream is unproven scope. `recommended` stays the audit path's job (`extract-schema-values` `incomplete-entity` flag, review-needed).
- **D9: per-node checking, not per-page or per-entity-identity.** The yaml `nested` note applies per node: a nested node is checked as its own node; the parent's own predicates are never inherited, and a present `address` object is never descended into. No identity grouping across nodes of the same logical business on one page (that merge exists only in the audit extractor; here it would hide a second incomplete node).
- **D10 (design open line, answered): array types list on any member.** `["Physician","LocalBusiness"]` is checked; the reported type is the first listed member in first-appearance order. Proven discriminating by `array-type-missing` whose first member is unlisted (`["MedicalWebPage","Physician"]`).
- **D11: `empty_value` implemented locally as raw-JSON-LD emptiness.** Empty string, empty array, empty object count as missing. The extractor's `isEmptyValue` is nested-entity-shaped (its object branch can never fire on raw JSON-LD) and is not exported — the rule text is simple enough that exporting it would export the wrong shape.
- **D12: exports-only edit of `extract-schema-values.ts`.** `export` on `readRules`, the type-list form of `propertyListKey` per the interface inventory, and the one internal call-site update. No other byte changes: `schema-values.test.ts` green is the proof, and its sha256 pin keeps the yaml untouched.
- **D13: INTEGRITY CHECK gains one bullet after the form-delivery step, plus the FAIL threshold clause.** Exact text the implementer inserts:
  - `` - Run `bun .claude/skills/test-verify/scripts/verify-schema-required.ts <dist> <affected-route>...` over the affected routes; a non-zero exit FAILs with the script's output. ``
  - FAIL threshold gains `, or the schema-required check exits non-zero` after `any affected route fails content checks`. (Final wording may compress but must name the script, the dist, the affected routes, the non-zero exit and the FAIL.)
- **D14: fixture runner shape.** `.claude/skills/test-verify/scripts/verify-schema-required-fixtures.ts` spawns the real script with `spawnSync("bun", ...)` over `kit/fixtures/schema-required/<case>/dist/`, driven by per-case `case.json` (`routes`, `expect_exit`, `expect_findings` as prefix entries matched as a multiset, `expect_finding_count`, `expect_empty_stderr`, `why`). The real-boundary runner (subprocess, never an in-process import) per the testing guide. `package.json` gains `test:schema-required` and the `rest-d` lane membership beside `test:invariant-adherence` — committed already in `3b5034989f`.

## Waves

Implement mode: **serial-solo**. Every wave holds exactly one unit, so implement-issue's rule applies: A implements the plan itself with no workers.

### Wave 1 — `u1`: library moves and exports (criterion 3 mechanism)

Owned paths:
- `.claude/skills/_shared/libraries/meta-slice/jsonld-walker.js` — new, verbatim move (D1).
- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` — one paragraph on the walker module in the contract style of the meta-mapping paragraph.
- `.claude/skills/_shared/libraries/file-route/index.js`, `index.d.ts` — moved route-key functions (D2).
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` — delete the moved definitions, import them back (rewiring verified at planning).
- `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` — exports-only (D12).

Depends on: nothing. Shared test resource: none.

### Wave 2 — `u2`: the script, the subroutine step, the docs (criteria 1-2 mechanism)

Owned paths:
- `.claude/skills/test-verify/scripts/verify-schema-required.ts` — the script (D3-D11). Interface-validated reference implementation existed at planning; the mutation evidence below pins its shape.
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — INTEGRITY CHECK step (D13).
- `package.json` — already committed in `3b5034989f` (`test:schema-required` + rest-d lane); no further edit.

Depends on: wave 1 (the script imports the moved walker, the moved route keys and the new exports). Shared test resource: none.

### Test files

Already committed in `3b5034989f` before any product code: the fixture runner, 12 fixture cases, the lane wiring. No further test edits are planned; all paths are additions, so no `Test-Change:` trailers are required (the trailer rule cites only M/D/T test paths).

## Criteria, observations and proof

| # | Criterion | Proof command (from worktree root) | Proof test | Boundary, before → after, failure caught | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | script exits non-zero naming route/type/property over fixture dists, zero on pass; merge, nested, parse, unnamed-unchecked semantics | `bun .claude/skills/test-verify/scripts/verify-schema-required-fixtures.ts` (alias `bun run test:schema-required`) | the runner over 12 committed cases | real boundary: the script as a subprocess over built-HTML trees. before: no check exists, a Physician with identity fields only passes verify and Google rejects post-deploy (#928). after: every violation shape exits 1 with the exact line. catches: missing required properties shipping, mis-scoped checking breaking unaffected-route protections | seconds (~8 s measured over the reference) | any change to the script, the walker, file-route, extract-schema-values exports, or the yaml data file |
| 2 | remediation-coverage INTEGRITY CHECK runs the script over affected routes after the build; non-zero exit is a FAIL with output | none — the reviewing seat reads the subroutine step | — | the doc step itself is the product; no mechanical observation exists per the criterion's own proof clause | — | — |
| 3 | conformance verdicts unchanged with the walker imported | `bun run test:schema-conformance` and `bun test --isolate --timeout=30000 ./.claude/hooks/tests/gate-route-binding-replay.test.ts ./.claude/hooks/tests/schema-spine.test.ts` | the unchanged suites | real boundary: the conformance script end-to-end over its fixtures plus the spine's real build. before/after: identical verdict strings. catches: any transcription or import error in the move | seconds (conformance ~1 s; hooks pair 3.4 s measured) | any change to the walker, file-route or the conformance script |
| support | exports-only edit keeps behavior | `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` | the unchanged test file incl. the yaml sha256 pin | the extractor end-to-end over controlled CSV fixtures | seconds | any change to extract-schema-values.ts |
| support | file-route move keeps behavior | `bun run test:file-route` | the unchanged library test | the library unit surface | seconds | any change to file-route |

No paid runs exist in this leaf; no recordings, no model stages, no restart boundaries (every command is a bounded foreground run). The brief names no whole-suite requirement; the merge gate runs `framework:verify` itself, which now includes `test:schema-required` through the rest-d lane.

## Evidence at planning

Test commit `3b5034989f` on the leaf branch, ahead of all product code.

Natural red (the missing behavior, run-check logs under `implementation/`):

- `check plan-red-natural2: 1` — all 12 cases fail: `Module not found ".../verify-schema-required.ts"`; the failing-expectation half shows `missing finding SCHEMA_INCOMPLETE_ENTITY:/:Physician.address`, the passing half shows non-zero exit and non-empty stderr. This is the intended red of every criterion-1 case.

Reference green over a full implementation staged at planning and discarded before the test commit (interface validation; at plan.synthesis a planned test's green is never a comparison result):

- `check plan-ref-green2: 0` — 12/12 pass. Confirms the yaml exports, walker import seam, file-route projection and every fixture expectation cohere; typecheck of the whole `tsconfig.skills.json` surface passes with the staged product files (0 errors).

Violation demonstrations (temporary edits to the staged reference, each discarded; the violating line is named):

- `check plan-red-m1-nomerge: 1` — merging disabled → `id-merge-pass` red (stub fires where the full node carries the property) and `id-merge-fail` red (finding count inflates: the unmerged stub and the full node fire separately, so the exact-count assertion catches merge absence from both sides).
- `check plan-red-m2-allfiles: 1` — route scoping dropped → `unnamed-unchecked` red: exit 1 with `SCHEMA_JSONLD_PARSE:/hidden/...` where the unnamed route must stay invisible.
- `check plan-red-m3-norecursion: 1` — nested walk dropped → `nested-employee-missing` passes vacuously (exit 0, expected 1) and `id-merge-fail` red. Proves the nested-employee case sees the recursion violation.
- `check plan-red-m4-noparsefail: 1` — parse findings dropped → `malformed-ldjson` red (exit 0 where 1 expected).
- `check plan-red-m5-emptypasses: 1` — empties count as present → `empty-values` red.
- `check plan-red-m6-firsttypeonly2: 1` — only the first array element read → `array-type-missing` red (first member unlisted). The first version of the fixture (`["Physician","LocalBusiness"]`, listed type first) did not discriminate this violation — `plan-red-m6-firsttypeonly` exit 0 — so the fixture's type order was fixed at planning, which is exactly what the demonstration exists for.
- `check plan-red-m7-routeskip: 1` — missing named routes silently skipped → `route-missing` red.
- `check plan-red-m8-noslashnorm: 1` — named routes not normalized through the URL policy → `slash-normalization` red: `SCHEMA_REQUIRED_ROUTE_MISSING:/about/` appears instead of the property finding.

Walker-move discrimination on the real conformance script (criterion 3; temporary in-place mutations, all reverted):

- `check plan-red-w1-walkparse: 1` — `parseJsonLd` swallowing parse errors → `fixture malformed-jsonld expected finding SCHEMA_JSONLD_PARSE:/`.
- `check plan-red-w3-noarraywalk: 1` — `collectObjects` array recursion dropped → 8 fixture expectations red.
- `check plan-red-w4-noldjson: 1` — `jsonLdNodes` blinded → 11 fixture expectations red.
- `check plan-red-w2-nonrecursive: 0` — object-value recursion dropped stays **green**: the conformance self-test never observes object-value recursion. Recorded as a suite gap the brief's locked proof does not cover; the new script's own fixtures (`nested-employee-*`) cover that recursion for the consumer that depends on it, and B should read this line when judging criterion 3.

Moved-state greens (full move staged: conformance rewired to the libraries, exports live):

- `check plan-moved-conformance: 0`, `check plan-moved-hooks-tests: 0` (43 pass), `check plan-moved-schema-values: 0` (17 pass), `check plan-moved-file-route: 0` (22 pass) — the exact proof suites green on the moved state. Head-of-leaf implementation repeats them; these runs validate the plan, they are not the criterion evidence.

Baselines at unmodified base, all green: `check plan-baseline-conformance: 0`, `check plan-baseline-hooks-tests: 0` (43 pass, 3.45 s), `check plan-baseline-schema-values: 0` (17 pass), `check plan-baseline-file-route: 0` (22 pass).

## Condition checks

| Decision | Condition (from done-criterion) | Case or traced reason | Red evidence |
|---|---|---|---|
| D4 merge | exit zero when the full node with the property sits elsewhere on the page under the same `@id` | `id-merge-pass` + `id-merge-fail` pair: discrimination of the merge itself, not just the outcome | `plan-red-m1-nomerge` |
| D3 scope | routes not named are not checked | `unnamed-unchecked`: the unnamed route holds both violation shapes; exit 0 with empty stderr | `plan-red-m2-allfiles` |
| walker recursion | a nested `employee` node without `address` fails | `nested-employee-missing`/`nested-employee-present` | `plan-red-m3-norecursion` |
| parse handling | an unparseable block on a named route exits non-zero naming the route | `malformed-ldjson` (prefix match, count 1) | `plan-red-m4-noparsefail` |
| D11 empty values | empty string/object/array count as missing | `empty-values` pins all three forms in one run | `plan-red-m5-emptypasses` |
| D10 array types | any listed member lists the node | `array-type-missing` (first member unlisted) + `present-required` | `plan-red-m6-firsttypeonly2` |
| D6 fail-closed missing route | a named route with no built file cannot silently skip the gate | `route-missing`: existing route still checked, absent one reported | `plan-red-m7-routeskip` |
| D2 policy projection | slashed remediation input meets a `trailing_slash: never` build | `slash-normalization` | `plan-red-m8-noslashnorm` |
| D9 per-node | the parent's predicates never satisfy the child and vice versa | traced plus case shape: `nested-employee-present` carries the address only on the employee — a parent-inheriting implementation moves the finding, and `empty-values`' three distinct-type nodes pin per-node enumeration; a per-page-merge violation collapses distinct-node findings and fails the count assertions | count assertions in `empty-values`/`id-merge-fail` catch merging inflation; no separate mutation run because every realistic per-node violation is a merge violation already covered by M1 |
| criterion 3 verdicts kept | walker move preserves every verdict | unchanged suites are the locked proof; sensitivity demonstrated per function | `plan-red-w1/w3/w4` (+ the w2 non-discrimination note) |
| D8 recommended inert | recommended properties never fail | traced: the script reads only `list.required`; the `recommended` key is never accessed — no case needed because the finding loop iterates `required` only | — |

## Docs checklist

- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` — gains the walker-module paragraph (agent-facing library contract).
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — the INTEGRITY CHECK step (criterion 2, behavior itself).
- No other doc: `verification-gates.json` descriptions stay true (the gate behavior is unchanged); `test-verify/SKILL.md` names no scripts; grep over `docs/`, `.claude/README.md`, `.claude/guides/`, `.claude/skills/AREA.md` finds no inventory of test-verify scripts or of the walker functions. `file-route` has no markdown doc. No human doc is affected.

## Verification at implement end

1. `akrogon run-check --name impl-schema-required -- bun .claude/skills/test-verify/scripts/verify-schema-required-fixtures.ts` green — criterion 1.
2. `akrogon run-check --name impl-conformance -- bun run test:schema-conformance` green — criterion 3 first half.
3. `akrogon run-check --name impl-hooks-tests -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/gate-route-binding-replay.test.ts ./.claude/hooks/tests/schema-spine.test.ts` green — criterion 3 second half.
4. `akrogon run-check --name impl-schema-values -- bun test --isolate ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` green — D12 proof.
5. `akrogon run-check --name impl-file-route -- bun run test:file-route` green — D2 move proof.
6. `akrogon verify` (leaf check `cheap`, which carries `skills:typecheck` over the new TS and `lint` over the new files) green; the merge gate runs `framework:verify` itself.
7. Diff review: `verify-schema-conformance.js` diff shows only the moved definitions deleted and imports added; `extract-schema-values.ts` shows only the two exports and one call-site update; the yaml untouched.

## Existing-run receipt

`akrogon verify` at test-commit head: `verify leaf 3b5034989ffa3c9643a2cbc006b028a4b4dc7ac6: green` — cheap check passed over the committed test side.

## Limits

- The conformance self-test does not observe object-value recursion in `collectObjects` (w2 stayed green); the new script's fixtures cover it for the consumer that needs it, but criterion 3's locked proof has that hole. Accepted: the proof set is locked by the brief.
- Parse-error message text is Bun-version-dependent; the fixture matches the `SCHEMA_JSONLD_PARSE:/` prefix only, so the route-naming half is pinned but the message tail is not.
- A stub whose `@id` has no full node on the page is checked as its own incomplete node — correct per the design's "same-page" scope; a cross-page resolution is explicitly out.

## Implementation notes

Repair correction round 1 (check.fix, 2026-11-28, handed F1/F2): the route-to-file join in D2/D7 was replaced. The original design projected both sides through the build record's URL policy; review proved non-root `base` deployments key emitted URLs with the base prefix while remediation-derived routes never carry it, and legacy projects whose copied build-origin writer predates the `format`/`trailing_slash` record fields failed closed before any page was read. The join resolved each named route directly to built file candidates independent of the record.

Repair correction round 2 (check.fix, 2026-11-28, handed F4/F5): the round-1 candidacy still picked one file by shape order and treated URL text as filename text. Review proved two failure classes: where flat and nested files coexist (`about.html` from the source page, `about/index.html` copied raw from `public/`), a slash-ordered preference can read the wrong page and pass an incomplete one; and explicit public targets in base-prefixed or percent-encoded form (`/docs/about`, `/caf%C3%A9`) never matched raw filenames. The corrected resolver: percent-decode the input (raw inputs decode to themselves, malformed sequences stay raw), generate both file shapes for the stem (`x.html` and `x/index.html`), additionally regenerate from the input with its leading segment dropped (covering any single-segment base prefix), and check every file that exists across the union rather than preferring one. Union checking is fail-closed for collisions: a violation in any coexisting file fails the route, so the wrong-file escape cannot exist and no format or policy fact is needed. Inputs that resolve nothing still fail `SCHEMA_REQUIRED_ROUTE_MISSING`; findings report the route verbatim. Red evidence: check-fix2-red. Green evidence: check-fix2-schema-required and the verify receipt on the round-2 head.

Repair correction round 3 (check.fix, 2026-11-28, handed F6/F7): round 2's union checking collapsed distinct pages into one answer. B proved the actual contract in both directions: inputs name the page, not every file that shares the stem, so selection must discriminate. The corrected contract, verified empirically against Astro (`src/pages/about/index.astro` emits flat `about.html` under `format: file`; `public/` copies verbatim): the input percent-decodes, then the record base strips exactly when the input is the base itself or carries it as a prefix — a strict public-path interpretation with no literal fallback, so `/docs/team` and `/docs/docs/team` resolve independently under base `/docs`, and the exact-base input strips to the root homepage (`/docs` names `index.html`, fixing F7). File selection within a stem is format-discriminated: source pages emit flat under `format: file` while nested files can only be `public/` copies, so a collision selects the flat file and an incomplete unlisted nested copy cannot fail a complete named page (nor the inverse read the wrong file); `format: directory` inverts the preference; a missing `format` (legacy records) checks only the flat file, the kit shape those projects build with. Non-colliding single files resolve as before. Red evidence: check-fix3-red. Green evidence: check-fix3-schema-required and the verify receipt on the round-3 head.

Repair correction round 4 (check.fix, 2026-11-28, handed F8/F9): rounds 2-3 assumed the input string alone determines the page. B proved the same spelling (`/docs/team/` under base `/docs`) legitimately names two different pages depending on whether it was derived from an affected source file or given as an explicit public target — unresolvable inside the CLI regardless of resolver cleverness. The contract changes at the remediation boundary: provenance is preserved instead of erased. The subroutine now passes affected source page files (`src/pages/docs/team.astro`) to the CLI as they appear in `affected_files`, while explicit operator targets remain public URL paths. The CLI distinguishes the two forms: inputs starting `src/pages/` and ending `.astro`/`.md`/`.html` are source form and resolve through Astro's emission rule (verified empirically on all three formats: `file` emits every page flat; `directory` emits every page nested; `preserve` mirrors the source shape) so `src/pages/docs/team.astro` checks `docs/team.html` while the identically-spelled public `/docs/team` still checks only `team.html`. Collision selection keeps the format discrimination from round 3 and gains the preserve case (nested wins under preserve, since index-shaped sources emit nested there). Legacy records without format keep the flat-first behavior (the kit shape). Red evidence: check-fix4-red. Green evidence: check-fix4-schema-required and the verify receipt on the round-4 head.

Repair correction round 5 (check.fix, 2026-11-28, handed F10/F12; F11 repaired by B in the subroutine): two resolver corrections. Public inputs name a URL form rather than a file, so collision selection discriminates on the input's slash, not the format alone: the unslashed canonical form is only ever served by the flat emission (a nested file canonically answers the trailing-slash route), so unslashed inputs select flat in every format while slashed inputs keep the format discrimination — under preserve the flat emission of a page-shaped source answers `/docs/guide` even when a complete nested `public/` copy exists. Source-form resolution treats the bare filename `index` as the root homepage in every format rather than stripping it into a nested route, so `src/pages/index.astro` resolves to `dist/index.html` even when a copied `public/index/index.html` exists. Red evidence: check-fix5-red. Green evidence: check-fix5-schema-required (26/26) and the verify receipt on the round-5 head.

Repair correction round 6 (check.fix, 2026-11-28, handed F13): round 5's slash discrimination cannot hold under `format: preserve` because both source layouts emit the same canonical unslashed URL — the input string, the emitted tree and the build record carry no fact that distinguishes which coexisting file is the page's emission. B's instruction: identify the emitted page from build or source evidence. The corrected collision contract drops slash discrimination entirely and resolves by format, then by source evidence: `file` selects flat and `directory` selects nested universally (emission is uniform in those formats); `preserve` and unknown formats consult the sibling source tree at `<dist>/../src/pages/` — remediation always runs inside the project — where `<stem>.astro/.md/.html` proves the flat emission and `<stem>/index.astro/.md/.html` proves the nested one. When evidence is absent or contradictory (both files are then effectively `public/` copies of a route with no source page), every coexisting file is checked, the fail-closed answer for a genuinely undecidable serving question. Red evidence: check-fix6-red. Green evidence: check-fix6-schema-required and the verify receipt on the round-6 head.

Repair correction round 7 (check.fix, 2026-11-28, handed F14): round 6's evidence-free union fallback is correct for genuinely copy-only collisions but wrong for dynamic template pages, whose literal source file never exists — the framework's `.page-map.json` at the project root (written every build by the kit integration) already records the concrete route and its `src/pages` template, the route-specific binding B pointed at. The evidence chain becomes: page-map binding first (the route's binding names the template, whose shape determines the emission under preserve), then literal source evidence in the sibling `src/pages` tree, then the union fallback for the genuinely evidence-free remainder. Route matching against the page map slash-normalizes (verified empirically: the record `routes` and map entries follow the `trailingSlash` policy, so `never` writes `about` and `always` writes `about/`). Red evidence: check-fix7-red. Green evidence: check-fix7-schema-required and the verify receipt on the round-7 head.

Repair correction round 8 (check.fix, 2026-11-28, unresolved F14): existing projects can lack the page-map integration, so round 7's binding evidence is not always present. The remaining evidence is the dynamic template file itself: verified empirically that a dynamic route's emission under `preserve` follows the template file's shape (a flat-shaped `[...region].astro` emits `regions/north.html` regardless of param slashes), and the template lives in the sibling `src/pages` tree whenever remediation runs in-project. Templates are matched conservatively: a template can emit the stem only when the stem starts with its static directory prefix (overestimation only ever produces the fail-closed union when shapes conflict, never a wrong selection). All three evidences — page-map binding, literal source, dynamic templates — now union into one shape set; a single consistent shape selects, conflict or absence checks every coexisting file. Red evidence: check-fix8-red. Green evidence: check-fix8-schema-required (31/31) and the verify receipt on the round-8 head.

Repair correction round 9 (check.fix, 2026-11-28, handed F14-part-2/F15): two corrections to dynamic template evidence. F15: route-specific evidence is authoritative — a static page or a bound route takes precedence over any dynamic template in Astro itself — so template guessing applies only when the page map and the literal source tree both stay silent; an unrelated root rest template can no longer degrade a proven route into union checking. F14 part 2: template matching reproduces Astro's segment structure (a single `[param]` consumes exactly one segment, `[...rest]` one or more) instead of a bare prefix filter, so a template requiring a trailing static segment (`groups/[service]/clinic`) can never be evidence for a stem that lacks it. Red evidence: check-fix9-red. Green evidence: check-fix9-schema-required (34/34) and the verify receipt on the round-9 head.

Repair correction round 10 (check.fix, 2026-11-28, handed F16/F14-overlap): hand-rolled matching could never track Astro's grammar. The resolver now replicates Astro's own routing implementation faithfully, read from the installed package (`core/routing/parts.js`, `pattern.js`, `priority.js`): segments parse into literal/dynamic/spread parts so mixed forms like `item-[id]` work, rest segments may consume zero segments, matching follows Astro's generated regex shape, and overlapping patterns resolve winner-takes-all through `routeComparator` (static beats dynamic beats spread; longer patterns outrank shorter except when the longer ends in rest) — so the overlapping case selects the winner template's shape rather than unioning shapes across all matches. Red evidence: check-fix10-red. Green evidence: check-fix10-schema-required (37/37) and the verify receipt on the round-10 head.

Repair correction round 11 (check.fix, 2026-11-28, handed F17): round 10 replicated the pattern generation but inverted the encoding direction — the stem was URI-encoded while pattern literals stayed raw, so non-ASCII templates never matched. Astro's actual direction (read from the installed package: `match-request.js` decodes the pathname before matching, `pattern.js` normalizes literal parts to NFC) is decoded-stem against normalized literals; the resolver now matches exactly that, replicating pattern.js's literal normalization including its bracket unescaping. Red evidence: check-fix11-red. Green evidence: check-fix11-schema-required (38/38) and the verify receipt on the round-11 head.

## Feedback

1. The first `array-type-missing` fixture (listed type first in the array) could not discriminate a first-element-only implementation — caught by running the mutation rather than trusting the case shape. Fixture type order is a proof-bearing detail, not cosmetic.
2. `readUrlPolicy`'s union is not discriminated by property presence in TS; `"error" in policyResult` narrows it. Any implementer copying `.error !== undefined` style hits a typecheck error.
3. `akrogon run-check` invocations need stdout redirected in this harness: inherited pipes hang on harness EOF waits; redirecting to a file returns promptly. Recorded for later seats in this leaf.
