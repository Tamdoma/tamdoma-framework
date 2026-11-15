# Plan: build-routes

Slot A, plan.synthesis, 2026-11-14. Worktree `/home/ivan/.akrogon/worktrees/framework/build-routes`, base `7ec1d6f78d`. Criterion tests committed at `671d97467a` (trailer for the stage-11 bindings fixture at `29d7e51aad`) before any product code.

## Read first

- Leaf `brief.md`, `design.md`, `readiness.yaml` (grant and readiness proofs).
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` lines 130-150 (Page File Strategy Gate), 233-332 (Named Template Types, worked example).
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` lines 157-162 (Membership branching), 380-392 (manifest example), 915-1080 (Service Page Template, Render Coverage Audit).
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` lines 80-100, 160-175 (`service-family-routes` projection shape).
- `.claude/skills/_shared/scripts/family-membership.ts` lines 194-226 (`loadCompositions` family key, `loadWriterManifest` route).
- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs`, `scripts/lib/architecture/composition-checks.js` lines 42-200, `composition-page-map-resolver.js` `routeFileFor`.
- `.claude/skills/write-content/scripts/map-unit-types.ts` (`parseIaRows`, `mapRows`).
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` `stage10()`, `family/assembly/`, `composition-spine.test.ts` stage 10 and `spineBuild()`.
- `learnings/LESSONS.md` lines 199 (re-recorded files change hook-registry hashes) and 206 (capture child reads the replay test; history `learnings/history/2026-10-08-capture-child-reads-replay-test.md`).

Grounding gap: `akrogon config` names no `grounding.index` and the repo has no AREA files. `docs/reference-index.md` exists and has no build-route entry.

## Notes for review

- N1 (brief vs design): Taken Q1 says the param keeps case (`SERVICE_LOCATION`). Brief criterion 1 and design LR-5 say the family key is lowercased (`service_location`). The design's LR-5 wins, and the brief agrees.
- N2: `stage11-site/.page-bindings.json` is composition-spine fixture data outside the design's owned list. Its `sources` named `src/pages/services/[...slug].astro`, and stage 12 reads those bindings. I changed only the file path, keeping routes, in the test commit, because it is the same outdated expectation as the two hardcoded stage-11 reads the design lets change.

## Decisions

- D1 Route file name. Page-assembly step 2 and the Gate row name `src/pages/[...<param>].astro`. `<param>` is the `family-membership.ts check` family key (lowercased `templateType`) with `[^A-Za-z0-9]` replaced by `_`. Params are assigned over the family keys in sorted order. A param already taken gets the first free numeric suffix starting at 2 (`service_location2`). One family per file.
- D2 `getStaticPaths`. It inlines the family's resolved members (template composition `pages[]`) as `{ unit_id, route }` pairs. `route` is that unit's writer-manifest `route` (`loadWriterManifest`). It returns `params: { <param>: route without leading and trailing slashes }`. Data loads by `unit_id` from `src/data/_approved/<family>/`. Imports are relative to `src/pages/` (`../components/...`, `../data/...`). The worked example in page-assembly changes to this shape.
- D3 Step 8 records `route` as the member's writer-manifest route verbatim. `sources` holds the root rest file, the data file and the template (non-null, sorted).
- D4 Page-assembly gets one line after step 3: collection names and `src/data/<family>/` folder names are data names and say nothing about routes.
- D5 whole-skill-default. The Membership branching named-family bullet points to page-assembly Named Template Types step 2. The Render Coverage Audit's dynamic-route file list names `[...<param>].astro`.
- D6 Service Page Template. The file is `src/pages/[...service].astro`. `getStaticPaths` reads registry `{ slug, route }` pairs taken from the writer manifest and emits `params: { service: route without outer slashes }`. Related Services import `src/data/shared/service-family-routes.json` and render the entries whose `slug` is in `service.relatedServices`, using each entry's `href` and `label`. No href is built from a slug.
- D7 Q4 examples, all 11 files listed in `build-routes.test.ts` `Q4_FILES`:
  - Route placeholders become root placeholders: `/services/[service-slug]` -> `/[service-slug]`, `/services/[slug]` -> `/[slug]`, `/services/[related]` -> `/[related]`.
  - Concrete routes and hrefs become root slugs: `/services/plumbing` -> `/plumbing`, `/services/electrical` -> `/electrical`, `/services/exhaust-fan-installation` -> `/exhaust-fan-installation`, `/services/hvac/` -> `/hvac/`. A town example is `/bed-bugs/amherst-ny`.
  - The hub stays `/services`.
  - The shared-data-prepass slug example becomes `/bed-bugs/amherst-ny` -> `bed-bugs-amherst-ny`.
  - content-separation-patterns line 36 reads "dynamic route families (members at their IA routes)".
  - No URL rule prose is added.
- D8 `map-unit-types.ts`:
  - `IaRow` gains `prefix: string`, the leading `/^[\s│├└─-]*/` match. The body is the rest of the line.
  - Tree mode is on when any parsed row's prefix contains `[│├└─]`. The hyphen does not count, because inventory bullets are `- `.
  - In tree mode a row's `has_child_pages` is true exactly when the next parsed row's prefix is longer than its own.
  - Otherwise today's `strictDescendant` URL descent applies.
  - `classify` and `unit_id` logic stay as they are. `check-keyword-duplicates.ts` uses only the `IaRow` type, and the new field is additive.
  - A candidate implementation is shown green (log below). Its core:
    ```ts
    const TREE_MARK = /[│├└─]/;
    const childFlags = (rows: readonly IaRow[]): boolean[] => rows.some((row) => TREE_MARK.test(row.prefix))
      ? rows.map((row, index) => index + 1 < rows.length && rows[index + 1].prefix.length > row.prefix.length)
      : rows.map((row) => rows.some((other) => other !== row && strictDescendant(row.route, other.route)));
    ```
- D9 Stage-10 capture data:
  - The fixture members keep the routes `/services/plumbing` and `/services/drain-cleaning`. This keeps the stage 11 and 12 dist paths and checked routes unchanged. The root shape is proven by criterion 3.
  - `family/assembly/manifest.yaml` unit `path` becomes `src/pages/[...service].astro`.
  - `unit-specs/service-template.yaml` replaces `route: /services/<slug>/` with `members: [{unit_id: plumbing, route: /services/plumbing}, {unit_id: drain-cleaning, route: /services/drain-cleaning}]`, the writer-manifest routes.
  - `capture.ts` `stage10()` changes:
    - `outPageRel` becomes `SPINE_TMP/site/src/pages/[...service].astro`.
    - The objective's import depths become `../data/_approved/services/<slug>.json`, `../layouts/BaseLayout.astro` and `../components/sections/`.
    - The objective adds one sentence: emit each member at its route from the spec's `members` list.
    - The output copy and the console path become `output/site/src/pages/[...service].astro`.
    - Before launch it deletes `.claude/hooks/tests/composition-spine.test.ts` and `.claude/hooks/tests/build-routes.test.ts` from the consumer (lesson 2026-10-08).
  - `stage10Inputs` stages the same file list, so `recording-driver-inputs.test.ts` is unchanged.
- D10 Re-record procedure, slot A only:
  1. Commit U2 and U4's fixture and driver edits. The consumer archives committed HEAD and refuses a dirty tree.
  2. Write the count line.
  3. Run `akrogon run-check --name stage10-capture-1 -- bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 10`.
  4. Accept only when the route file exists, `checkChildTier` passed, and the child transcript has no read of `composition-spine.test.ts` or `build-routes.test.ts` (`grep -c` on `recordings/stage-10/transcript-child.jsonl`).
  5. Run the criterion 4 proof, then commit the recording. Never hand-patch it.
  6. A second invocation is allowed only inside the bound. At the bound criterion 4 is cut and recorded (signpost 5a).
- D11 The design's open questions are all answered in the design (Q1-Q4, BR-1, LR-2 to LR-14). No `Open for the plan:` item remains. The leaf claims static `dist` output only. The dev server is unobserved.

## Units and waves

| Wave | Unit | Owns | Shared test resource | Needs first |
|---|---|---|---|---|
| 1 | U1 tree `has_child_pages` (D8) | `.claude/skills/write-content/scripts/map-unit-types.ts` | none | none |
| 1 | U2 dev-build-astro instructions (D1-D7) | `dev-build-astro/subroutines/phases/page-assembly.md`, `phases/whole-skill-default.md`, `libraries/content-separation-patterns.md`, `subroutines/prep/shared-data-prepass.md` | none | none |
| 1 | U3 example routes (D7) | `write-content/kit/templates.md`, `kit/quickref.md`, `subroutines/prep/init-manifest.md`, `subroutines/prep/extract-unit-specs.md`; `design-create-compositions/SKILL.md`, `kit/contracts.md`, `subroutines/prep/page-planner.md` | none | none |
| 2 | U4 stage-10 re-record (D9, D10) | `composition-spine/scripts/capture.ts` stage-10 block, `family/assembly/manifest.yaml`, `family/assembly/unit-specs/service-template.yaml`, `recordings/stage-10/` | paid capture consumer `.temp/proof-34b/consumer-action`, grant below | U2 committed (the session loads page-assembly.md from HEAD) |

Not serial-solo: wave 1 holds three disjoint units.

Docs: the affected agent docs are the 11 Q4 instruction files above. No human doc (`docs/`, README) is affected.

## Criteria and observations

### C1 page-assembly step 2, gate row, step 8, data-name line, Membership branching pointer

- Boundary: owned instruction text read by dev-assemble-batch sessions.
- Before: step 2 is `src/pages/[collection]/[...slug].astro`, the gate row is `src/pages/<collection>/[...slug].astro`, and step 8 derives the route from the collection prefix. After: D1-D5.
- Failure caught: a model following the instructions writes a prefix route file and a built route that differs from the IA route.
- Proof: `akrogon run-check --name c1-3-6 -- bun test --timeout=300000 ./.claude/hooks/tests/build-routes.test.ts`. Cases "page-assembly step 2 and the Page File Strategy Gate name src/pages/[...<param>].astro" and "no owned file names a collection-prefix family route file". Step 8 wording, the data-name line and the Membership pointer are judged by reading the diff. Size: seconds (text cases), about 1 s (build). Rerun trigger: any edit to the owned folders.
- Red at plan: `check c1-3-6-red: 1 implementation/check-c1-3-6-red-1794624859580-725639.log`. The fails show `page-assembly.md:140 … <collection>/[...slug].astro`, `:240 … [collection]/[...slug].astro`, and the step-2 line lacking `[...<param>]`.
- Conditions checked:
  - "a later family whose param clashes gets a numeric suffix" (D1). It lives in instruction text. No product code computes it. The criterion 3 test derives params the same way over the resolved keys. A clash cannot occur among `service`, `service-location` and `product`. The traced reason is that the suffix is instruction text a reviewer reads, with no code state to break.
  - "param value is the route without outer slashes" (D2) is proven by C3's build: a slug-only param breaks it (below).

### C2 no owned static producer or link surface builds an href or route from collection prefix plus slug

- Proof: the same command, case "no owned file builds a /services/ href from a slug", plus the collection-prefix case. The walk covers `dev-build-astro`, `write-content` and `design-create-compositions`, minus `kit/emdash/` and `test/route-source-fixtures/fail-template-href-from-slug/` (LR-6). Service Page Template links using projection hrefs (D6) are judged by reading.
- Red at plan: same log, `whole-skill-default.md:1048: <a href={`/services/${slug}`}`.

### C3 real astro build over three one-family root rest files

- Boundary: Astro build, kit page-map writer CLI, `checkCompositionParity`, `family-membership.ts check`.
- The test writes the scratch site: compositions SERVICE, SERVICE-LOCATION and PRODUCT; a writer manifest with routes `/bed-bugs`, `/ants`, `/bed-bugs/amherst-ny`, `/services/termites/amherst-ny`, `/products/skillet`; static `/`, `/about`, `/services`; and step-2 route files `[...service]`, `[...service_location]`, `[...product]`.
- Failure caught: a member built at a route other than its IA route, a page-map binding to the wrong file, or a family file losing its order check.
- Proof: the same command, the five "criterion 3" cases. Size: about 1 s. Rerun trigger: Astro version, page-map writer, composition-checks or resolver change.
- The build behavior already holds at base (readiness proofs 1 and P1), so the planned red is a deliberate break, shown by temporary test edits discarded before commit:
  - Two families in one route file (design's break): product bindings pointed at `[...service].astro`. Result: `check c3-break-two-families: 1 implementation/check-c3-break-two-families-1794624873320-726117.log`. The page-map, no-WARN parity and swap cases fail.
  - Slug-only param (a prefix-plus-slug style derivation): `params: { [param]: route.split('/').pop() }`. Result: `check c3-break-slug-only: 1 implementation/check-c3-break-slug-only-1794624873930-726410.log`, with "missing built page for /bed-bugs/amherst-ny".
- Swapped section order fails parity with `Order mismatch`, which is the in-test case.

### C4 composition-spine stage-10 re-recorded on the leaf head

- Boundary: one real `claude -p` session (parent `claude-sonnet-5-5` medium, Skill dispatch only) whose dev-assemble-batch child (`claude-opus-5-5` medium, `skillPin`) writes the route file. The stage-11 real astro build follows.
- Before: the recording holds `output/site/src/pages/services/[...slug].astro`. After: `output/site/src/pages/[...service].astro`, emitting `services/plumbing` and `services/drain-cleaning` under param `service`, with imports from `../data/_approved/services/`.
- Failure caught: the model, given the new step 2, still writes a collection-prefix file or derives routes from a prefix, or the stage-11 build misses a planned route.
- Proof: `akrogon run-check --name c4-spine -- bun test --timeout=300000 ./.claude/hooks/tests/composition-spine.test.ts`. Cases: stage 10 "handoff names the root rest route file…", "staged spec carries per-member writer routes", "output route file emits the writer-manifest routes under the service param", plus the existing stage-10 cases. Stage 11 "real astro build emits both service pages" and stage 12. Size: minutes for replay. The capture is about 10-20 min and paid.
- Rerun trigger for the recording (standing-design recorded-output rule):
  - Model-facing inputs: `dev-assemble-batch/SKILL.md` and its loaded subroutines, including `dev-build-astro/subroutines/phases/page-assembly.md`, the stage-10 handoff objective in `capture.ts`, and staged inputs (`composition.json`, page-data, `manifest.yaml`, `_batch-assignments.yaml`, `service-template.spec.yaml`).
  - Recording: `recordings/stage-10/`.
  - Real consumers that replay it: `composition-spine.test.ts` stage 10 assertions and the stage 11 and 12 build and coverage.
- Red at plan: `check c4-spine-red: 1 implementation/check-c4-spine-red-1794624902441-727322.log`. The stage 10 describe throws ENOENT on `recordings/stage-10/output/site/src/pages/[...service].astro`, and 12 stage 11 and 12 cases fail on the same copy.
- Restart boundaries: (a) after the U2 and U4 commits, before capture; (b) after a capture, the recording on disk is judged before any second launch; (c) after the recording commit, the replay test runs unpaid as often as needed.
- Limitation: fixture routes keep the `/services/` prefix (D9), so this recording alone cannot tell a manifest-derived route from prefix plus slug. Criterion 3 carries the root and mixed-prefix proof.

### C5 tree `has_child_pages`

- Boundary: the real CLI `bun .claude/skills/write-content/scripts/map-unit-types.ts <ia> LOCAL`.
- Before: URL descent for every IA (`/services` false, `/bed-bugs` true over the tree fixture). After: D8.
- Failure caught: a hub over root services loses its Overview, and a root service gets a false child flag.
- Proof: `akrogon run-check --name c5 -- bun test ./.claude/hooks/tests/map-unit-types.test.ts`. The describe is "tree IA: has_child_pages follows tree nesting (build-routes criterion 5)", and the existing inventory hub test covers the no-tree case. Size: seconds. Rerun trigger: any edit to `map-unit-types.ts`.
- Red at plan: `check c5-tree-red: 1 implementation/check-c5-tree-red-1794624760355-718819.log`. Three tree cases fail with `/services`, `/bed-bugs` and `/about` flipped. The classify case passes.
- Candidate green: `check c5-candidate-green: 0 implementation/check-c5-candidate-green-1794624777686-719328.log`, 23 pass including `keyword-duplicates.test.ts`.
- Conditions, each shown red by a temporary edit of the candidate and discarded:
  - "exactly when the next tree row is deeper" vs "any later deeper row". Case: `/bed-bugs/amherst-ny` (followed by same-depth `/about`, with deeper `/team` later) must be false. `check c5-v1-any-later: implementation/check-c5-v1-any-later-1794624787919-719826.log`, three tree cases fail with `"/bed-bugs/amherst-ny": true`.
  - "never a fixed width". Case: the narrow tree (`├─ `, `│ ├─ `). `check c5-v2-fixed-width: 1 implementation/check-c5-v2-fixed-width-1794624788280-720099.log`, `"/": false`.
  - "an IA with no tree keeps URL descent", where tree detection must not count `-`. Case: the existing inventory hub test. `check c5-v3-hyphen-tree: 1 implementation/check-c5-v3-hyphen-tree-1794624788650-720367.log`, hub `Expected: true Received: false`.
  - "tree nesting decides for a tree IA, never URL descent" (design's break). `check c5-v4-url-descent: 1 implementation/check-c5-v4-url-descent-1794624789015-720632.log`, three tree cases fail.
  - "under any heading". Case: `## Site Tree Diagram`, which reaches the whole-text branch. Shown red at base in the c5-tree-red log.
  - The root row `/` has no prefix. Traced: in tree mode it compares its length 0 with the next row's. URL descent also gives true for `/` whenever any other row exists, so no implementation choice makes them differ observably. No case.
  - A duplicate `(route, type)` row is dropped in `parseIaRows` before flags are computed. "Next tree row" means the next parsed row. Traced: no later call reads the dropped row. No case.
- `classify` unchanged: case "classify is unchanged on a tree IA" (green at base and on the candidate).

### C6 Q4 route and href examples

- Proof: same command as C1, case "Q4 example files show no main service under /services/<service>". Regex `(?<![\w.-])/services/[\w[<{$]` over the 11 files. Data folder paths are excluded by the lookbehind. "Hub at /services", concrete root slugs, and no URL rule prose outside arch-create-ia `kit/contracts.md` are judged by reading the diff.
- Red at plan: same c1-3-6 log, with 20+ hits (for example `write-content/kit/templates.md:17: route: /services/[service-slug]`).

## Paid stage: grant and count lines

Grant: readiness.yaml `grants[0]` (operator 2026-11-12, N1, bound "at most 2 capture.ts --stage 10 invocations … inside the N1 session cap", expires at merge or 2026-11-21). Prior use, from the leaf's earlier artifacts: no launch is recorded in readiness proofs or other leaf artifacts, so 0. This seat launched nothing.

| # | Grant | Bound | Count before | Unit | Outcome |
|---|---|---|---|---|---|
| (none yet) | grants[0] | 2 invocations | 0 | capture.ts --stage 10 invocation | written by the U4 implementer before launch |

Credentials: the design names no variable. `akrogon status build-routes` prints no `Missing:` line. The capture uses the operator's local Claude Code login, which is not an env value.

## Checks

The configured `checks.cheap` runs at implement end. The new test is excluded from `tsconfig.hooks.json`. `biome lint` on the three test files exits 0, with warnings in the repo's existing style. After the recording commit, re-run `cheap`, because re-recorded files can change hook-registry hashes (lesson 2026-10-07).
