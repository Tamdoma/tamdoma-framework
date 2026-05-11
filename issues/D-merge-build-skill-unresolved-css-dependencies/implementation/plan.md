# Implementation Plan — Build Skill Unresolved CSS Dependencies

> Synthesized execution-grade brief. Both consultant files contributed substantive independent positions plus substantive rebuttal addendums. Codex won four of four real implementation forks on evidence; Claude's seven-stage ordering survives as the recommended execution sequence and Claude's locked decisions D1 and D2 survive as catalogue-wide invariants. No unresolved forks remain. Approval-ready.

## Inherited Intent Snapshot

**Requested change.** Implement the merged planning decision: add a shared plugin-class catalogue under `_shared/constants/`, add one new single-writer `phases/plugin-dependency-setup` subroutine inside `dev-build-astro`, harden the existing Check 15 in `verify-astro-architecture.js` in place (catalogue-driven detection plus AND-fold acceptance), add one new `verify/css-output-coverage` subroutine inside `test-verify` with a sibling postcss-backed CSS extractor script, and realign the three documentation surfaces named by the planning brief.

**Execution outcome sought.** A component map declaring `prose` class prefixes triggers automatic install + registration of `@tailwindcss/typography` between parallel component build (5.2) and parallel page assembly (5.3); the architecture verifier refuses to advance unless the package is in `package.json` **and** registered in `app.css` (v4) or `tailwind.config.*` (v3); the new verify subroutine fails the phase when any catalogue-matched class is referenced in templates but absent from compiled CSS. Re-runs are idempotent. v3 and v4 Tailwind projects both work.

**Why this implementation matters now.** Every blueprint that wires `dev-build-astro` then `test-verify` against a component map containing plugin-dependent utility classes is currently exposed to a silent-rendering failure. Build exits 0; both verifiers pass; pages render unstyled. The seed report documents the live consumer instance.

**Constraints and exclusions.**
- Do not change Tailwind behavior. Mitigate inside the framework's build and verify surfaces.
- Do not expand into general CSS linting. Catalogue-matched classes only.
- Do not require consumer-side audits. The build-time install path is the user-facing remediation.
- Do not add new framework dependencies. `postcss@^8.4.49` and `postcss-selector-parser@^7.0.0` are already declared in the framework `package.json` and are the parsing tools for the new CSS extractor script.
- Do not extend `phases/component-build` with install/registration logic. It is `parallelizable: true` with `parallel_mode: internal`.
- Do not refactor the architecture verifier's other checks. Check 15 only. Checks 12, 13, 14, 16, 18, 20, 22 must emit byte-identical PASS/FAIL output against existing fixtures.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The catalogue must remain plugin-set-extensible but ship with `@tailwindcss/typography` only.

**Execution trigger.** Operator approves this synthesized brief; issue advances from `I-synth` to `I-ready`.

## Implementation Scope

The implementation touches seven files plus one new sibling script:

1. **New** — `.claude/skills/_shared/constants/plugin-class-catalogue.json`
2. **New** — `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md`
3. **Edit** — `.claude/skills/dev-build-astro/SKILL.md` (subroutine table row + universal-rules row)
4. **Edit** — `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (DAG diagram + linear walkthrough + Phase Exit Criteria table)
5. **Edit** — `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` (Step 5B catalogue-class delta signal for parent sequencing)
6. **Edit** — `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (Check 15 lines 858-928 hardening in place)
7. **Edit** — `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` (lines 610-613 advisory-to-citation replacement)
8. **Edit** — `.claude/docs/reference-index.md` (file-level row in `## Shared` for the new catalogue)
9. **Edit** — `.claude/docs/phase-lifecycle.md` (`## Common Placements` extension)
10. **New** — `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`
11. **New** — `.claude/skills/test-verify/scripts/extract-css-classes.js`
12. **Edit** — `.claude/skills/test-verify/SKILL.md` (subroutine table row)

## Non-Goals

- No new framework dependencies. `postcss` and `postcss-selector-parser` already exist in `package.json` and are the only CSS-parsing tools the implementation may reach for.
- No general CSS linter. The verifier only fails catalogue-matched dead classes.
- No new dev-build-astro phase numbering scheme. The new subroutine maps onto existing DAG node `5.2.5` (between 5.2 and 5.3) and onto a new `Phase 7C` section in the linear walkthrough.
- No silent narrowing of v3 scope. The planning brief includes v3 registration via `tailwind.config.*` and the catalogue's `v3_plugins_entry` field exists precisely for this. No `NOT_IMPLEMENTED` halt code.
- No mandatory commit-per-stage cadence. The seven-stage ordering below is the recommended execution sequence; the implementer may collapse stages if confident, provided the post-implementation regression checklist is run intact.
- No `checkTypographyPluginSetup` function rename. The function's behavior changes; the rename is optional and at implementer discretion. The Check 15 header comment must be updated to reflect catalogue-driven + AND-fold semantics regardless.

## Deliverables

- `plugin-class-catalogue.json` with one row for `@tailwindcss/typography`:

  ```json
  {
    "@tailwindcss/typography": {
      "class_prefixes": ["prose", "prose-sm", "prose-base", "prose-lg", "prose-xl", "prose-2xl", "prose-slate", "prose-gray", "prose-zinc", "prose-neutral", "prose-stone"],
      "dependency_kind": "devDependencies",
      "v4_registration": "@plugin \"@tailwindcss/typography\";",
      "v3_plugins_entry": "require('@tailwindcss/typography')"
    }
  }
  ```

  Shape matches existing `_shared/constants/` siblings (`section-markers.json`, `metadata-boundary.json`): flat JSON object, no `$schema` field, no comments.

- `phases/plugin-dependency-setup.md` with frontmatter declaring `required.output_path`, `required.project_name`, `optional.component_map`, and `outputs.affected_files`. Process body owns the seven-step procedure documented in the Ordered Execution Structure section below.

- `SKILL.md` subroutine-table row for `phases/plugin-dependency-setup` inserted between `phases/page-assembly` and `phases/team-data-integration` (alphabetical order on `phases/p*`). Six-column shape matches the table at `SKILL.md:194-216`.

- `SKILL.md` universal-rules row "Plugin-class dependency resolution | Plugin-dependent utility classes declared in the component map have their plugin installed and registered before page assembly. | `phases/plugin-dependency-setup`, `phases/verification-gates`".

- `whole-skill-default.md` DAG diagram update (insert `5.2.5 Plugin dependency setup (single-writer)` between `5.2 Component build` and the barrier line at lines 65-80) and linear walkthrough update (insert `### Phase 7C: Plugin Dependency Setup (BLOCKING, DAG node 5.2.5)` between Phase 7B Mockup Fidelity Check at around line 716 and the existing `CHECKPOINT GATE: Pre-Page Assembly (BLOCKING)` block). Phase Exit Criteria table row `| **plugin_dependency_setup** | **All catalogued plugins installed and registered (BLOCKING)** |` inserted between `component_fidelity` and `checkpoint_gate`.

- `targeted/apply-change.md` Step 5B (inserted after the existing Step 5 "Apply the Targeted Change" at lines 53-55): if the targeted change adds or modifies a value under `contentArea.proseClasses` in the component map, or introduces a literal class string matching any catalogue prefix in a `.astro` or `.svelte` template, record `plugin_dependency_setup_needed: true` and any matched literal template classes as `matched_template_classes` in the execution log Handoff Notes. Do not dispatch a sibling subroutine from `targeted/apply-change`; the parent `SKILL.md` local-planning surface owns the ordered `targeted/apply-change` then `phases/plugin-dependency-setup` plan and combines the final `affected_files`.

- `verify-astro-architecture.js` Check 15 (lines 858-928) hardened in place:
  - Header comment at line 858 updated to `Check 15: Catalogued plugins installed AND registered when map specifies matching class prefixes (BLOCKING)`.
  - Catalogue load at function head via `path.resolve(__dirname, '..', '..', '_shared', 'constants', 'plugin-class-catalogue.json')`.
  - Hardcoded `/\bprose\b/` matcher replaced with catalogue-driven word-boundary prefix matchers (decision D1 below).
  - Hardcoded `'@tailwindcss/typography'` package and content scans replaced with per-plugin iteration.
  - OR-fold at line 922 replaced with per-plugin AND accumulating into a `failures[]` list; `ok = failures.length === 0`.
  - Failure message format: `'HALT: MISSING_PLUGIN_DEPENDENCY:' + failures.map(f => f.pkg + (f.missingInPackage && f.missingInConfig ? ' (missing from package.json AND not registered in CSS/config)' : f.missingInPackage ? ' (missing from package.json)' : ' (not registered in CSS/config)')).join('; ')`.
  - Function rename to `checkPluginDependencySetup` is optional and at implementer discretion. If renamed, the call site in `runChecks` updates with it.

- `tailwind-integration.md:610-613` advisory "Rule:" paragraph replaced with: *"This rule is enforced at three layers: `phases/plugin-dependency-setup` (install + registration during build), Check 15 in `scripts/verify-astro-architecture.js` (post-state architecture gate; package presence AND CSS/config registration), and `test-verify`'s `verify/css-output-coverage` subroutine (compiled-CSS rule-set coverage)."*

- `reference-index.md` new file-level row inserted in `## Shared` (following the existing file-level row precedent at line 96 for `jaccard-threshold.json`):

  ```
  | `.claude/skills/_shared/constants/plugin-class-catalogue.json` | Plugin-class catalogue. Cross-skill contract consumed by `dev-build-astro` (install + registration; Check 15 hardening) and `test-verify` (CSS output coverage). | `.claude/skills/dev-build-astro/`; `.claude/skills/test-verify/` |
  ```

  Folder-level row at line 91 may receive a parenthetical add ("such as section markers, metadata boundaries, and plugin-class catalogues") at implementer discretion; it is not load-bearing.

- `phase-lifecycle.md` `## Common Placements` list extended with one entry matching the existing item phrasing style — recommended wording: "after rendered page assembly when component map declares plugin-dependent classes (dispatches `test-verify`'s `verify/css-output-coverage`)".

- `verify/css-output-coverage.md` with the structure modeled on `subroutines/verify/render-coverage.md`. The seven-cross-reference body, PASS/FAIL contract, halt code (`FAIL: CSS_OUTPUT_MISSING_RULE:<class>`), dist-reuse contract, and class-extraction rules all per the Ordered Execution Structure §Stage 7 below.

- `extract-css-classes.js` sibling script under `.claude/skills/test-verify/scripts/`. Uses the framework's already-declared `postcss@^8.4.49` and `postcss-selector-parser@^7.0.0` dependencies (verified present in `package.json`). Invoked via Bash from the verify subroutine. Reads `dist/_astro/*.css` paths from argv; emits one class selector per line on stdout.

- `test-verify/SKILL.md` subroutine table row for `verify/css-output-coverage` inserted alphabetically into the table at lines 92-99 with `phase_handoff_path` populated under `key inputs` and `verdict` under `key outputs`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Specific posture rulings for the implementation:
- Function rename in `verify-astro-architecture.js` is optional. The behavior change is required; the rename is not.
- Commit cadence is the implementer's choice. The seven-stage ordering is the recommended sequence for keeping `framework:verify` green at intermediate states, not a contract requirement.
- v3 registration uses regex-anchored insertion before the closing `]` of the `plugins:` array. AST manipulation is rejected as over-engineering for one shipping catalogue row.

## Risks

1. **Check 15 refactor scope creep.** The function shares helpers (e.g., `walkFiles`) with checks 14, 16, 20, 22. The refactor must not mutate any helper used by adjacent checks. Verification: `git --no-pager diff` after the Check 15 stage must show edits inside one function definition (and optionally one call-site) only.
2. **v3 registration regex fragility.** Idempotent append into a `plugins: [ ... ]` array via regex is fragile when the config has interleaved comments or non-trivial formatting. Mitigation: require `plugins:` array on a single source range; HALT with the approved `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>` on parse failure (no new halt code). The framework's own `dev-build-astro` blueprint convention uses simple `plugins: []` shape, so the regex covers the realistic surface.
3. **Idempotency anchor in `app.css`.** v4 registration inserts the `@plugin` directive immediately after the line containing `@import "tailwindcss"`. If a consumer project reformats that import (wrapped in a comment, moved into a layer), the substring presence check still works for already-present detection but the insertion anchor fails. Mitigation: HALT with `HALT: INVALID_INPUT: app.css` if `@import "tailwindcss"` is not on its own line at top-of-file. The library doc at `libraries/tailwind-integration.md:36-69` documents this exact pattern, so realistic consumer projects already conform.
4. **`affected_files` granularity.** The setup subroutine modifies up to four file types (`package.json`, lockfile, `src/styles/app.css`, `tailwind.config.*`). All four are included in `affected_files` per the `targeted/apply-change.md` convention. No opt-out.
5. **Postcss script invocation.** The verify subroutine is markdown executed under `test-verify`'s allowed-tools list `[Read, Glob, Grep, Bash]`. The CSS extractor script runs via `bun .claude/skills/test-verify/scripts/extract-css-classes.js <dist_css_glob>` invoked from Bash inside the subroutine. The script uses `postcss` + `postcss-selector-parser` (framework deps, verified). No `bunx` and no new dependency.
6. **`skills:scan` schema rejection.** The new subroutine frontmatter must satisfy `/.claude/workflow/skill-shape-contract.md`. Verify by inspecting `subroutines/targeted/apply-change.md:1-20` and matching key shapes byte-for-byte at the top level. Pre-commit verification: run `bun run skills:scan --json` after Stage 2 and after Stage 7.
7. **DAG diagram dual-numbering drift.** `whole-skill-default.md` carries `5.0/5.1a/5.1b/5.2/5.3/5.4` in the DAG (lines 65-80) and `Phase 0` through `Phase 18` in the linear walkthrough. Both views must be updated. The new section header cites both: `### Phase 7C: Plugin Dependency Setup (BLOCKING, DAG node 5.2.5)` so future readers can map the names.
8. **Regression-fixture absence.** The framework has no integration fixture for the seed-report scenario. Mitigation: run the implemented framework changes against the originating consumer project (which has the `prose` components and where the manual remediation is parallel to the framework fix). This is an out-of-tree verification step, not part of the framework PR.

## Ordered Execution Structure

Seven recommended stages. The implementer may collapse stages into fewer commits if confident; the framework contract concerns deliverables, dispatch correctness, and deterministic verification — not commit cadence. Inter-stage verification commands stay the same regardless of how the work is grouped.

### Stage 1 — Catalogue

Single new file: `.claude/skills/_shared/constants/plugin-class-catalogue.json`. Shape per `## Deliverables` deliverable 1.

Verification after Stage 1:
- `bun run framework:verify` green
- `bun run hooks:typecheck` green

### Stage 2 — New subroutine document

Single new file: `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md`. Frontmatter shape and inputs/outputs per `## Deliverables` deliverable 2.

Process body steps (the subroutine's own seven-step procedure):

1. **Read catalogue.** Load `/.claude/skills/_shared/constants/plugin-class-catalogue.json`. HALT with `HALT: MISSING_INPUT: plugin-class-catalogue.json` on read failure.
2. **Derive needed plugins.** Build the set of catalogue keys whose `class_prefixes` are referenced by any value in `component_map.*.contentArea.proseClasses`. Use the word-boundary prefix matcher (decision D1 below). If the result is empty, return PASS with `affected_files: []` immediately.
3. **Detect package manager.** Resolve from lockfile presence at `output_path`, in this precedence order: `bun.lock` → `bun add`, `pnpm-lock.yaml` → `pnpm add`, `package-lock.json` → `npm install`, `yarn.lock` → `yarn add`. If none present, HALT with `HALT: MISSING_INPUT: lockfile`.
4. **Detect Tailwind major version.** Read `<output_path>/src/styles/app.css`. Presence of literal substring `@import "tailwindcss"` → v4. Absence with `tailwind.config.{mjs,js,ts}` present at `<output_path>` → v3. Neither → HALT with `HALT: MISSING_INPUT: tailwind-config`.
5. **Install missing packages (idempotent).** For each needed plugin, read `<output_path>/package.json` `dependencies` ∪ `devDependencies`. If absent, run the package-manager install command with the catalogue's `dependency_kind` flag (`devDependencies` → `--dev` / `--save-dev` / `-D` per manager). If present, no-op. HALT with `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:<package>` on non-zero exit.
6. **Register plugins (idempotent).** For v4: read `<output_path>/src/styles/app.css`; if catalogue's `v4_registration` literal substring already present (exact match), no-op; otherwise insert that line on its own line immediately after the line containing `@import "tailwindcss"`. For v3: read `<output_path>/tailwind.config.{mjs,js,ts}`; if catalogue's `v3_plugins_entry` substring already present, no-op; otherwise insert the entry before the closing `]` of the `plugins:` array. HALT with `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>` on parse / write failure (covers both v4 anchor failure and v3 array-shape failure).
7. **Return.** Standard `## Affected Files` execution-log section per the `targeted/apply-change` convention. List all files touched (`package.json`, lockfile, `src/styles/app.css`, `tailwind.config.*`) one relative path per line.

Constraints section in the subroutine document:
- Single-writer. Never invoke from inside a parallel-fan-out subroutine. This subroutine is the barrier point between DAG node 5.2 (component build) and 5.3 (page assembly).
- Idempotent across re-runs. Reading project state must drive all writes.
- Do not modify any file outside `output_path/package.json`, the lockfile, `output_path/src/styles/app.css`, and `output_path/tailwind.config.{mjs,js,ts}`.

Verification after Stage 2:
- `bun run skills:scan --json` green
- `bun run hooks:typecheck` green

### Stage 3 — Advertise the subroutine in `SKILL.md`

Two edits in `.claude/skills/dev-build-astro/SKILL.md`:
1. Subroutine-table row (between `phases/page-assembly` and `phases/team-data-integration`).
2. Universal-rules row.

Per `## Deliverables` deliverables 3 and 4.

Verification after Stage 3:
- `bun run skills:scan --json` green

### Stage 4 — Wire `whole-skill-default` and `targeted/apply-change`

Four edits, all in `.claude/skills/dev-build-astro/subroutines/`:

1. `phases/whole-skill-default.md` DAG diagram at lines 65-80 — insert `5.2.5 Plugin dependency setup (single-writer)` between `5.2 Component build` and the barrier line.
2. `phases/whole-skill-default.md` linear walkthrough — insert `### Phase 7C: Plugin Dependency Setup (BLOCKING, DAG node 5.2.5)` between Phase 7B Mockup Fidelity Check and the `CHECKPOINT GATE: Pre-Page Assembly (BLOCKING)` block.
3. `phases/whole-skill-default.md` Phase Exit Criteria table at lines 1401-1424 — insert `plugin_dependency_setup` row between `component_fidelity` and `checkpoint_gate`.
4. `targeted/apply-change.md` — insert Step 5B after the existing Step 5 per `## Deliverables` deliverable 5.

Verification after Stage 4:
- `bun run framework:verify` green
- `bun run hooks:typecheck` green

### Stage 5 — Refactor Check 15 in `verify-astro-architecture.js`

Single file: `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. Edit anchor: lines 858-928 (`checkTypographyPluginSetup`).

Edit shape:
1. Header comment at line 858 updated to `Check 15: Catalogued plugins installed AND registered when map specifies matching class prefixes (BLOCKING)`.
2. Catalogue load at function head: `const cataloguePath = path.resolve(__dirname, '..', '..', '_shared', 'constants', 'plugin-class-catalogue.json'); const catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf-8'));`. Return `{ok: false, message: 'plugin-class-catalogue.json missing'}` on read failure.
3. Replace the hardcoded `/\bprose\b/` matcher at line 873 with the word-boundary prefix matcher (decision D1 below) applied across all catalogue entries; build a `Map<string, Set<string>>` of `pluginName → triggeringClasses[]`.
4. Replace the hardcoded `'@tailwindcss/typography'` package check at line 894 with per-plugin iteration over `pkg.dependencies` ∪ `pkg.devDependencies`.
5. Replace the hardcoded `'@tailwindcss/typography'` content scans at lines 910 and 917 with per-plugin iteration searching for the catalogue's `v4_registration` literal (CSS files) and `v3_plugins_entry` literal (config files).
6. Replace the OR-fold at line 922 with per-plugin AND accumulating into a `failures[]` list. `ok = failures.length === 0`.
7. Construct the failure message per `## Deliverables` deliverable 6.

Function rename to `checkPluginDependencySetup` is optional. The behavior change is required; the rename is at implementer discretion. If renamed, update the call site in `runChecks` together.

Verification after Stage 5:
- `bun run framework:verify` green
- `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <fixture> --strict` against existing architecture-verifier fixtures: checks 12, 13, 14, 16, 18, 20, 22 emit byte-identical PASS/FAIL output. Only Check 15's emitted text changes (and only for cases that previously passed under OR-fold but now fail under AND-fold).
- `git --no-pager diff` shows edits inside one function definition only (plus call-site if renamed). No other functions show changes.

### Stage 6 — Documentation realignment

Three edits:

1. `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` lines 610-613 — replace advisory "Rule:" paragraph with the citation prose per `## Deliverables` deliverable 7.
2. `.claude/docs/reference-index.md` `## Shared` table — insert the file-level row per `## Deliverables` deliverable 8.
3. `.claude/docs/phase-lifecycle.md` `## Common Placements` list — append the new placement entry per `## Deliverables` deliverable 9.

Verification after Stage 6:
- `bun run framework:verify` green

### Stage 7 — `test-verify/verify/css-output-coverage` + extractor script

Three deliverables:

1. New file `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`. Shape modeled on `subroutines/verify/render-coverage.md`. Body:

   ```
   Read:
   - phase_handoff_path
   - previous_phase_handoff_path when needed for the component map and template directory
   - the built CSS output directory (dist/_astro/*.css) referenced by the handoff
   - /.claude/skills/_shared/constants/plugin-class-catalogue.json

   Cross-reference:
   1. Resolve dist_path. When phase_handoff_path carries a fresh dist_path from a sibling phases/build-verify run, read it directly. Otherwise run the project build command declared by the phase contract.
   2. Build template_classes: scan source templates (.astro, .svelte) under <project>/src/ for literal class attribute strings, literal class:list array string entries, and literal class={"..."} strings. Skip dynamic constructs (variable references, template literals with interpolation, helper-function returns).
   3. Build css_classes: invoke .claude/skills/test-verify/scripts/extract-css-classes.js with the dist CSS glob; collect class selector tokens from its stdout.
   4. Compute dead_classes = template_classes - css_classes.
   5. Compute catalogue_matches: intersect dead_classes against the union of all catalogue class_prefixes using the word-boundary prefix matcher.
   6. Compute residual_dead = dead_classes - catalogue_matches.

   PASS threshold:
   - PASS only if catalogue_matches is empty.

   FAIL threshold:
   - FAIL with FAIL: CSS_OUTPUT_MISSING_RULE:<class> citation per catalogue_matches entry.

   Informational:
   - residual_dead reported in the log but does not flip the verdict.
   ```

2. New file `.claude/skills/test-verify/scripts/extract-css-classes.js`. Uses `require('postcss')` and `require('postcss-selector-parser')` directly (framework deps verified present at `postcss@^8.4.49` and `postcss-selector-parser@^7.0.0`). Accepts a glob or list of CSS file paths via argv. Walks the parsed AST; for each rule, parses the selector with `postcss-selector-parser` and emits each `.classname` token on a separate stdout line. Single-purpose; no flags beyond the input file list.

3. `.claude/skills/test-verify/SKILL.md` subroutine table at lines 92-99 — insert row for `verify/css-output-coverage` alphabetically. `key inputs` cell carries `phase_handoff_path`; `key outputs` cell carries `verdict`.

Verification after Stage 7:
- `bun run skills:scan --json` green
- `bun run hooks:typecheck` green
- `bun run framework:verify` green

## Locked Implementation Decisions

These decisions are settled in synthesis. The implementer reuses them across all three execution surfaces (setup subroutine, hardened Check 15, verify subroutine) without re-litigation.

**D1 — Class-prefix match semantics.** Word-boundary prefix: a class string `c` matches catalogue prefix `p` iff `c === p` or `c.startsWith(p + '-')`. Substring matching is rejected (false positives); exact-equality matching is rejected (misses variants like `prose-lg`). The same matcher is used in `plugin-dependency-setup` (step 2), hardened Check 15 (matcher refactor), and `verify/css-output-coverage` (catalogue intersection). Synthesis rationale: every failing class from the seed report (`prose`, `prose-lg`, `prose-slate`, `prose-headings:font-syne`, `prose-headings:text-navy`, `prose-a:text-brand-700`) matches under word-boundary prefix; substring matching invites unbounded false positives; exact equality misses size and color variants.

**D2 — Catalogue path resolution in the Node verifier script.** Use `path.resolve(__dirname, '..', '..', '_shared', 'constants', 'plugin-class-catalogue.json')`. The script's `__dirname` is always inside the framework checkout regardless of where `projectPath` points, which is the only relationship the catalogue requires (framework asset, not consumer asset). Synthesis rationale: existing script resolution conventions in `verify-astro-architecture.js` use `projectPath`-relative paths for consumer assets; the catalogue is the inverse case and needs a different convention. Document this in a one-line comment at the catalogue-load site.

**D3 — Function rename in `verify-astro-architecture.js`.** Optional. `checkTypographyPluginSetup` may be renamed to `checkPluginDependencySetup` for accuracy when the implementer is already touching the call site; the rename is not required for correctness. Header comment update is required regardless.

**D4 — Commit cadence.** The seven-stage execution order is the recommended sequence for keeping `bun run framework:verify` green at intermediate states. It is not a contract requirement. The implementer may collapse stages, provided the post-implementation regression checklist runs intact and all listed verification commands return green at the end.

**D5 — Reference-index row shape.** Add a file-level row in `## Shared` for `plugin-class-catalogue.json`, following the existing file-level row precedent at line 96 (`jaccard-threshold.json`). The folder-level row at line 91 may receive a minor description tweak at implementer discretion; it is not load-bearing.

**D6 — Postcss extractor source.** Reuse the framework's existing `postcss@^8.4.49` and `postcss-selector-parser@^7.0.0` declared in `package.json`. Do not invoke `bunx`; do not add new dependencies.

**D7 — v3 plugin registration.** In scope. The catalogue's `v3_plugins_entry` field exists for this. Insert via regex-anchored search for the closing `]` of the `plugins:` array. HALT with the approved `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>` on any parse failure. No new `NOT_IMPLEMENTED` halt code.

## Review Addendum

- Last review date: 2026-05-11
- Checked by agent: Codex (tamdoma-check-issue contract reviewer; operator-acceptance pass)
- Checker LLM: Codex (GPT-5 session)
- Addendum authored by: Codex
- Issue state: D-merge-build-skill-unresolved-css-dependencies
- Summary: Both blocking findings from the prior `C-fix` pass are repaired and independently verified. `targeted/apply-change.md` remains a leaf executor, parent `SKILL.md` advertises and sequences `matched_template_classes`, and explicit handoffs use the controller-owned `NEEDS_CLARIFICATION` halt. Re-verification: `skills:scan --json` clean, `hooks:typecheck` clean. The operator explicitly accepted the remaining residual verification gaps on 2026-05-11, so the implementation is merge-ready.

### Fix Checklist

- [x] Move plugin setup sequencing out of sibling-subroutine dispatch. (re-verified in post-repair re-check)
  - [x] `targeted/apply-change.md` records `plugin_dependency_setup_needed` / `matched_template_classes` and explicitly says not to dispatch a sibling subroutine.
  - [x] `.claude/skills/dev-build-astro/SKILL.md` owns the ordered local plan `["targeted/apply-change", "phases/plugin-dependency-setup"]`.
  - [x] Parent-level wording preserves combined `affected_files` behavior after the two subroutines run.
- [x] Advertise the targeted-flow input in the parent subroutine catalog. (re-verified in post-repair re-check)
  - [x] `.claude/skills/dev-build-astro/SKILL.md` includes `matched_template_classes` in the `phases/plugin-dependency-setup` key inputs and in the `targeted/apply-change` outputs.
- [x] Use the framework-native explicit-handoff halt code. (verified consistent with `.claude/workflow/skill-shape-contract.md` dispatch contract)
  - [x] Explicit handoffs that select `targeted/apply-change` while omitting required plugin setup halt before execution with `NEEDS_CLARIFICATION`; no plugin-specific halt code was introduced.
- [x] Residual verification gaps accepted by operator (documented; not blocking merge).
  - [x] Check 15 OR-vs-AND regression smoke: PASSED in re-check. With `@tailwindcss/typography` in `package.json` but no `@plugin` directive in `app.css`, Check 15 now emits `[FAIL] HALT: MISSING_PLUGIN_DEPENDENCY:@tailwindcss/typography (not registered in CSS/config)`. The precise behavior gap the seed report named is closed.
  - [x] Check 15 PASS smoke: PASSED in re-check (package + registration both present → PASS with new message).
  - [x] Check 15 AND-fold full-miss smoke: PASSED in re-check (no package + no registration → FAIL with `(missing from package.json AND not registered in CSS/config)`).
  - [x] `extract-css-classes.js` smoke: PASSED in Codex repair QA (sample CSS emitted class selector tokens to stdout).
  - [x] `bun run skills:scan --json`: PASS in Codex repair QA; `dev-build-astro` and `test-verify` are compliant with `leaf_static: ok`, no violations, no regressions.
  - [x] `bun run hooks:typecheck`: PASS in Codex repair QA.
  - [x] `bun .claude/hooks/tests/test-library-injection.ts`: PASS 17/17 in Codex repair QA.
  - [x] `bun run framework:verify`: accepted residual environment gap. The command is blocked at final `test:satellite-network-blueprint` with `ENOENT` for missing `issues/satellite-network/06-integration`; earlier stages pass.
  - [x] Architecture-verifier byte-identical fixture comparison for checks 12, 13, 14, 16, 18, 20, 22: accepted residual evidence gap. The Check 15 diff remains contained to the intended Check 15 function plus printed label/failure-summary text, but byte-identical fixture evidence is absent.
  - [x] End-to-end `dev-build-astro` idempotency rerun: accepted residual evidence gap. The implementation design is idempotent and the targeted smokes pass, but a full rerun was not performed in Codex repair QA.

### Non-Blocking Observations

- Reference-index file-level catalogue row was inserted between `_shared/subroutines/` and `test-audit-pbn-network/data/jaccard-threshold.json`. Adjacent to the file-level precedent named by D5 but slightly out of strict alphabetic order within the `_shared/` cluster. Cosmetic.
- `tailwind-integration.md:609-613` rewrite kept the prior "Add `prose` class..." advisory paragraph alongside the new citation, with the citation moved to the top. Deliverable 7 only required removing the "Rule:" paragraph (done); the residual advisory is now redundant with the citation but does not violate the contract.
- The `NEEDS_CLARIFICATION` refinement is consistent with `.claude/workflow/skill-shape-contract.md`: explicit `handoff.subroutines` arrays are mandatory and controller-owned, so the skill halts rather than substituting or appending targets.

## Regression Checklist

- [x] `bun run framework:verify` residual environment gap accepted by operator. Current status: partial/environment gap; command reaches final `test:satellite-network-blueprint`, then fails because `issues/satellite-network/06-integration` is absent in this checkout.
- [x] `bun run hooks:typecheck` green at end of implementation. Re-run in Codex repair QA.
- [x] `bun run skills:scan --json` green at end of implementation. Re-run in Codex repair QA; `dev-build-astro` and `test-verify` are compliant and the new subroutines (`phases/plugin-dependency-setup`, `verify/css-output-coverage`) are catalogued.
- [x] Architecture-verifier byte-identical fixture comparison residual evidence gap accepted by operator. Intended check: `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <fixture> --strict` against the existing fixture set, with checks 12, 13, 14, 16, 18, 20, 22 emitting byte-identical PASS/FAIL output relative to the pre-implementation baseline. Only Check 15's emitted text changes, and only in cases that previously passed under OR-fold but now fail under AND-fold.
- [x] `verify-astro-architecture.js` Check 15 diff is contained to one function plus the required Check 15 printed label/failure-summary text. No adjacent check logic was changed.
- [x] End-to-end `dev-build-astro` idempotency residual evidence gap accepted by operator. Intended check: re-invoking `dev-build-astro` on a project that already has `@tailwindcss/typography` installed and registered produces no churn in `package.json`, lockfile, `src/styles/app.css`, and `tailwind.config.*`.
- [x] Halt codes are stable strings, documented, and grep-able from implementation surfaces: `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:<package>`, `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>`, `HALT: MISSING_PLUGIN_DEPENDENCY:<package>`, `FAIL: CSS_OUTPUT_MISSING_RULE:<class>`, `HALT: MISSING_INPUT: plugin-class-catalogue.json`, `HALT: MISSING_INPUT: lockfile`, `HALT: MISSING_INPUT: tailwind-config`, `HALT: INVALID_INPUT: app.css`.
- [x] The new `extract-css-classes.js` script runs against a known-good sample CSS file and emits one class selector per line on stdout. Smoke test re-run in Codex repair QA.

## Rollout Notes

Ship as one framework update. Consumer projects on the next `admin-apply-framework-update` pass inherit the new enforcement automatically. No deprecation cycle is required because the implementation only adds halts on a previously silently-broken state.

**Documented fallback if the unified PR is too large for confident review** (Claude's recommended split, retained for implementer choice):
- **PR 1 (lower risk):** Stages 1, 2, 3, 4, 6, 7. Catalogue + new subroutine + wiring + docs + verify subroutine + extractor script. Check 15 stays in its current OR-fold state; the verify-time gate plus build-time install carries the contract.
- **PR 2 (higher risk):** Stage 5. Check 15 catalogue refactor + AND-fold hardening. Independently verifiable against existing architecture-verifier fixtures.
- If split: PR 1 must defer the `tailwind-integration.md:610-613` citation rewrite to PR 2 because the citation references hardened Check 15 semantics. PR 1's documentation stage covers only `reference-index.md` and `phase-lifecycle.md`.

The split is a fallback, not the default. The unified seven-stage PR is preferred when the implementer has full focus.

## Done Means

- All seven new/edited files exist on disk with the contents specified in `## Deliverables`.
- All four verification commands return green at the end of implementation: `bun run framework:verify`, `bun run hooks:typecheck`, `bun run skills:scan --json`, and the architecture-verifier `--strict` run against existing fixtures.
- Re-running the seed-report scenario (component map declares `prose` classes, no plugin installed) end-to-end via `dev-build-astro` whole-skill-default either halts at Phase 7C with `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:@tailwindcss/typography` (when install fails) or completes the install + registration silently and renders the legal pages with styled typographic hierarchy (when install succeeds).
- A subsequent re-run of `dev-build-astro` on the now-correct project produces zero file changes (byte-identical idempotency).
- `tamdoma-check-issue` finds no contract drift after implementation.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`
- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`

### Shared

- `.claude/skills/_shared/constants/` (new constant lands here; new file-level row added to reference-index `## Shared`)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/phase-lifecycle.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-test.md`

### Root Artifacts

- `package.json` (verified for existing `postcss` and `postcss-selector-parser` declarations; no edits required by implementation)

## Doc/Code Tensions

- Planning brief tensions carried forward (resolved):
  - `libraries/tailwind-integration.md:610-613` reads as absolute ("MUST be installed and registered") but live Check 15 accepts OR-fold. Resolved by Stage 5 (OR-to-AND hardening) and Stage 6 (advisory-to-citation rewrite).
  - Seed report uses "verification skills (foundation-verify and render-verify scopes)" — these map onto `verify/component-coverage` and `verify/render-coverage` in the framework. Use framework names downstream.
- Implementation-stage tension surfaced and resolved:
  - `_shared/constants/` reference-index granularity: folder-level row at line 91 vs file-level row at line 96 precedent. Resolved by D5 (add file-level row for the new catalogue; folder row optional tweak).
  - `whole-skill-default.md` dual numbering (`5.x` DAG and `Phase N` linear). Resolved by updating both views and citing both in the new section header (`### Phase 7C: ... (BLOCKING, DAG node 5.2.5)`).
  - `test-verify` subroutine-table empty cells convention vs filling in `key inputs`/`key outputs` for the new row. Resolved by filling in for the new row only; existing rows untouched.
- Implementation-stage tension surfaced and noted (informational):
  - `test-verify`'s allowed-tools list `[Read, Glob, Grep, Bash]` does not include Node-module import. The verify subroutine cannot directly `require('postcss')`; the extractor is a sibling script invoked via Bash. The pattern is consistent with how `dev-build-astro` invokes its own scripts via Bash (e.g., `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`).
- Review-stage tension surfaced and resolved:
  - `targeted/apply-change.md` no longer dispatches `phases/plugin-dependency-setup` from inside a subroutine. The parent `SKILL.md` local-planning surface owns ordered `targeted/apply-change` → `phases/plugin-dependency-setup`, preserves `matched_template_classes`, combines `affected_files`, and halts explicit handoffs with `NEEDS_CLARIFICATION` when they omit a required plugin setup follow-up.

## Addendum Log

- 2026-05-11 — Imported portable seed report from `issues/P-draft-build-skill-unresolved-css-dependencies.md` via `tamdoma-consult-issue`.
- 2026-05-11 — Initial Claude independent planning position written.
- 2026-05-11 — Initial Codex independent planning position written.
- 2026-05-11 — Claude rebuttal addendum written against Codex's independent planning position.
- 2026-05-11 — Codex rebuttal addendum written against Claude's independent planning position.
- 2026-05-11 — Planning synthesis complete; planning brief rewritten to reflect merged direction. Issue advanced `P-draft → P-synth → I-draft`.
- 2026-05-11 — Initial Codex independent implementation position written.
- 2026-05-11 — Initial Claude independent implementation position written.
- 2026-05-11 — Claude rebuttal addendum written against Codex's independent implementation position; Claude conceded the "rewrite plan.md before execution" workflow-shape concession.
- 2026-05-11 — Codex rebuttal addendum written against Claude's independent implementation position; Codex accepted Claude's seven-stage ordering as advisory, the word-boundary prefix matcher (D1), and the sibling postcss extractor script; Codex pushed back on mandatory commit cadence, v3 `NOT_IMPLEMENTED`, mandatory Check 15 rename, and the reference-index folder-only row.
- 2026-05-11 — Implementation synthesis complete; this `implementation/plan.md` rewritten as the authoritative execution-grade brief. Codex won all four real implementation forks on evidence (commit cadence advisory, v3 in scope, rename optional, file-level reference-index row). Claude's seven-stage ordering, D1, D2, sibling extractor script, DAG dual-numbering update, and PR-split fallback all survive. Empirical verification: `postcss@^8.4.49` and `postcss-selector-parser@^7.0.0` confirmed present in framework `package.json`. Issue advances `I-draft → I-synth` pending operator approval to `I-ready`.
- 2026-05-11 — Codex QA reviewer pass recorded. Findings: targeted template-only class changes do not yet feed plugin dependency resolution, and Check 15 containment drift remains unresolved. Verification recorded: `skills:scan --json`, `hooks:typecheck`, library injection, extractor smoke, and Check 15 pass/fail smokes passed; `framework:verify` remains blocked by missing `issues/satellite-network/06-integration` fixture state after earlier stages pass.
- 2026-05-11 — Codex follow-up fixed QA findings: `targeted/apply-change.md` now passes `matched_template_classes`, `plugin-dependency-setup.md` consumes those classes alongside component-map prose classes, and the Check 15 containment checklist now records the deliberate printed-label/failure-summary rationale.
- 2026-05-11 — Codex contract review routed issue to `C-fix`: targeted-flow sibling dispatch violates the skill-shape leaf-executor rule, the parent catalog omits the new `matched_template_classes` input, and required verification remains incomplete.
- 2026-05-11 — Claude `tamdoma-check-issue` re-check pass against `C-fix-...`. Confirmed Codex's Finding 1 is a hard framework contract violation against `.claude/workflow/skill-shape-contract.md:42-46` ("Subroutines must not... dispatch to a sibling subroutine") and Finding 2 is a documentation surjection gap. Both unfixed in the live worktree. Smoke-verified Check 15's intended OR-vs-AND regression fix actually fires (`HALT: MISSING_PLUGIN_DEPENDENCY:@tailwindcss/typography (not registered in CSS/config)` when package installed but unregistered); ran skills:scan, hooks:typecheck, and library-injection green. Issue stays at `C-fix`. Single blocker is the Step 5B leaf-executor violation; Fix 2 should land together.
- 2026-05-11 — Codex `tamdoma-check-issue` repair QA pass (Checked by agent: Codex; Checker LLM: Codex (GPT-5 session); Addendum authored by: Codex). No code findings remain after the repair: `targeted/apply-change.md` is leaf-static, parent `SKILL.md` advertises and threads `matched_template_classes`, and explicit handoffs use `NEEDS_CLARIFICATION` rather than a new plugin-specific halt code. Verification re-run: `skills:scan --json`, `hooks:typecheck`, library injection, extractor smoke, and `framework:verify` (blocked only by missing `issues/satellite-network/06-integration` after earlier stages pass). Issue stays at `C-fix` until unchecked verification gaps are resolved or accepted.
- 2026-05-11 — Claude `tamdoma-check-issue` post-repair re-check pass against `C-fix-...`. Independently verified: `apply-change.md:59-65` records `plugin_dependency_setup_needed`/`matched_template_classes` and forbids sibling dispatch; `SKILL.md:211` advertises `matched_template_classes` as plugin-setup key input; `SKILL.md:217` declares it as targeted/apply-change output; `SKILL.md:247-249` documents the parent's ordered local plan; `SKILL.md:258` documents the controller-owned `NEEDS_CLARIFICATION` halt. `skills:scan --json` clean (zero violations); `hooks:typecheck` clean. The two blocking findings are repaired. Remaining residual-risk items (framework:verify environment gap, byte-identical fixture comparison, idempotency rerun) are accepted as non-blocking documented gaps. Issue advances `C-fix → D-merge` and folders renamed in both worktree and main checkout.
- 2026-05-11 — Codex `tamdoma-check-issue` operator-acceptance pass (Checked by agent: Codex; Checker LLM: Codex (GPT-5 session); Addendum authored by: Codex). Operator explicitly accepted the remaining unchecked verification gaps: `framework:verify` environment gap from missing `issues/satellite-network/06-integration`, architecture-verifier byte-identical fixture comparison absence, and end-to-end idempotency rerun absence. No code findings remain. Issue advances `C-fix → D-merge`.
