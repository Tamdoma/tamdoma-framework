# Position

The planning brief is locked. Execution risk is no longer about *what* to build — it is about *the order in which the files land*, *idempotency under re-invocation*, and *which existing surfaces stay byte-identical*. Three execution-level facts pin the implementation shape:

1. **The catalogue is a leaf in the dependency graph.** Both `plugin-dependency-setup.md` and the refactored Check 15 read `plugin-class-catalogue.json`. Land the catalogue first; consumers next. Reversing this introduces a window where the consumers reference a non-existent shared constant, and the validators (`bun run framework:verify`) will fail until the catalogue is committed.

2. **Check 15 is the only edit that touches running JavaScript instead of markdown.** Lines 858-928 of `verify-astro-architecture.js` are the precise edit target. The current function returns `{ok, message}`; the catalogue refactor changes its iteration shape (one plugin → N plugins) but must preserve that return shape, the message format conventions used by adjacent checks 14 and 16, and the function's call site in the `runChecks` orchestrator. This is the highest-regression-risk edit and the only one with no markdown-shape safety net.

3. **`whole-skill-default.md` uses two parallel numbering schemes simultaneously.** The DAG diagram at lines 65-80 uses 5.0/5.1a/5.1b/5.2/5.3/5.4 (matching `parallel_notes` in `dev-build-astro/SKILL.md`). The linear walkthrough below uses Phase 0 through Phase 18. The new `phases/plugin-dependency-setup` subroutine maps onto **the barrier between 5.2 and 5.3** in DAG terms and onto **the existing CHECKPOINT GATE block immediately before Phase 10** in linear terms. The implementation must update both views, not just one, or the document drifts internally.

I recommend a strictly ordered seven-stage execution sequence. Each stage is independently committable and leaves the framework in a passing state at every checkpoint. The order minimizes the time the codebase spends in a half-edited state under `bun run framework:verify` and `bun run hooks:typecheck`.

# Recommended Direction

## Execution Sequence

### Stage 1 — Land the catalogue (no consumers yet)

Single file: `.claude/skills/_shared/constants/plugin-class-catalogue.json`. Shape per the planning brief §1:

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

Verify shape parity with existing siblings — `.claude/skills/_shared/constants/section-markers.json` and `.claude/skills/_shared/constants/metadata-boundary.json` — by inspection. Both are flat JSON objects with no `$schema` declaration, no comments, no nested arrays beyond what the data demands. Match that house style; do not invent a `$schema` field or a `$comment` block (`.claude/skills/_shared/constants/section-markers.json`).

After commit: `bun run framework:verify` must remain green. The catalogue is unreferenced at this point, so no consumer code or markdown reads it.

### Stage 2 — Add the new subroutine document (no wire-up yet)

Single file: `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md`. Shape matches the existing subroutine convention (frontmatter + `# Subroutine: phases/plugin-dependency-setup` + `## Purpose` + `## Process` with numbered steps + `## Constraints` + `## Quality Bar`), modeled directly on `subroutines/targeted/apply-change.md` because that is the closest sibling by complexity (`.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`).

Frontmatter `inputs` must declare:

- `required.output_path` (path; project root for install/registration writes)
- `required.project_name` (string)
- `optional.component_map` (object; the same component map the parent skill threads through `phases/component-build`)

Frontmatter `outputs` must declare:

- `affected_files` (array; for downstream verification consistency with `targeted/apply-change`)

Process steps (the seven the planning brief §Decision step 2 lays out, sharpened to executable form):

1. **Read catalogue.** Load `/.claude/skills/_shared/constants/plugin-class-catalogue.json`. HALT with `HALT: MISSING_INPUT: plugin-class-catalogue.json` on read failure.
2. **Derive needed plugins.** Build the set of catalogue keys whose `class_prefixes` are referenced by any value in `component_map.*.contentArea.proseClasses` (the same scan target Check 15 already uses at `verify-astro-architecture.js:873`). If the result is empty, return PASS with `affected_files: []` immediately. No further work.
3. **Detect package manager.** Resolve from lockfile presence at `output_path`, in this precedence order: `bun.lock` → `bun add`, `pnpm-lock.yaml` → `pnpm add`, `package-lock.json` → `npm install`, `yarn.lock` → `yarn add`. If none present, HALT with `HALT: MISSING_INPUT: lockfile`.
4. **Detect Tailwind major version.** Read `<output_path>/src/styles/app.css`. Presence of literal substring `@import "tailwindcss"` → v4. Absence with `tailwind.config.{mjs,js,ts}` present at `<output_path>` → v3. Neither → HALT with `HALT: MISSING_INPUT: tailwind-config`.
5. **Install missing packages (idempotent).** For each needed plugin, read `<output_path>/package.json` `dependencies` ∪ `devDependencies`. If absent, run the package-manager install command with the catalogue's `dependency_kind` flag (`devDependencies` → `--dev` / `--save-dev` / `-D` per manager). If present, no-op. HALT with `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:<package>` on non-zero exit.
6. **Register plugins (idempotent).** For v4: read `<output_path>/src/styles/app.css`; if catalogue's `v4_registration` literal substring already present (exact match), no-op; otherwise insert that line on its own line immediately after the line containing `@import "tailwindcss"`. For v3: read `<output_path>/tailwind.config.{mjs,js,ts}`; if catalogue's `v3_plugins_entry` substring already present, no-op; otherwise append to the `plugins` array using a `.unshift` / `.push` semantic appropriate to the config shape. HALT with `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>` on parse/write failure.
7. **Return.** Standard `Affected Files` execution-log section per the `targeted/apply-change` convention (`subroutines/targeted/apply-change.md:60-70`).

Constraints section:

- Single-writer; never invoke from inside a parallel-fan-out subroutine. This subroutine is the barrier point between 5.2 and 5.3 in the parallel DAG.
- Idempotent across re-runs; reading project state must drive all writes.
- Do not modify any file outside `output_path/package.json`, `output_path/<lockfile>`, `output_path/src/styles/app.css`, and `output_path/tailwind.config.{mjs,js,ts}`.

After commit: the new subroutine file exists but no caller dispatches it. `bun run skills:scan --json` must remain green. The new file participates in the skill scan and must satisfy the skill-shape contract (`/.claude/workflow/skill-shape-contract.md`).

### Stage 3 — Advertise the subroutine in `SKILL.md`

Two edits in `.claude/skills/dev-build-astro/SKILL.md`:

1. **Subroutine table entry.** Insert a row in the table between `phases/page-assembly` and `phases/team-data-integration` (alphabetic order on `phases/p*`) using the existing six-column shape (`SKILL.md:194-216`):

   ```
   | `phases/plugin-dependency-setup` | Install and register catalogued Tailwind plugins when component map declares matching utility-class prefixes. Single-writer barrier between parallel component build (5.2) and parallel page assembly (5.3). | The local plan needs the phases/plugin-dependency-setup phase or a `targeted/apply-change` dispatch detects a catalogue-class delta. | yes | output_path, project_name, component_map | affected_files |
   ```

2. **Universal-rules row.** Insert under the universal-rules table (`SKILL.md:253-264`):

   ```
   | Plugin-class dependency resolution | Plugin-dependent utility classes declared in the component map have their plugin installed and registered before page assembly. | `phases/plugin-dependency-setup`, `phases/verification-gates` |
   ```

After commit: `bun run skills:scan --json` continues to pass because the subroutine is now both advertised in `SKILL.md` and exists as a file on disk.

### Stage 4 — Wire `whole-skill-default` and `targeted/apply-change`

`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` edits:

1. **DAG diagram** (`whole-skill-default.md:65-80`). Insert a node between `5.2 Component build` and the barrier line so the diagram reads:

   ```
   5.2 Component build
     |
     v (barrier)
   5.2.5 Plugin dependency setup (single-writer)
     |
     v
   5.3 Page assembly
   ```

2. **Linear walkthrough.** Insert a new section `### Phase 7C: Plugin Dependency Setup (BLOCKING)` between Phase 7B (Mockup Fidelity Check, around line 716) and the `CHECKPOINT GATE: Pre-Page Assembly (BLOCKING)` block. Body: "Dispatch `subroutines/phases/plugin-dependency-setup.md` to resolve catalogued plugin dependencies before pages are assembled. HALT on `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:*` or `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:*`." Keep the section short; the subroutine document carries the detail.

3. **Phase Exit Criteria table** (`whole-skill-default.md:1401-1424`). Insert a row between `component_fidelity` and `checkpoint_gate`:

   ```
   | **`plugin_dependency_setup`** | **All catalogued plugins installed and registered (BLOCKING)** |
   ```

`.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` edits:

1. **Step 5 augmentation.** After the existing Step 5 ("Apply the Targeted Change"), insert a new Step 5B (`apply-change.md:53-55`): "If the targeted change adds or modifies a value under `contentArea.proseClasses` in the component map, or introduces a literal class string matching any catalogue prefix in a `.astro` or `.svelte` template, dispatch `phases/plugin-dependency-setup` before collecting the modified file list. The catalogue dispatch result extends `affected_files`."

2. **Constraints section.** No edit. The catalogue dispatch is a focused-change side effect, not a full-DAG run.

After commit: `bun run framework:verify` runs the full DAG path with the new subroutine wired. The consumer-fixture reproduction (component map declares `prose`, no plugin installed) should now halt cleanly with the right halt code.

### Stage 5 — Refactor Check 15 in `verify-astro-architecture.js`

Single file: `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. Edit anchor: lines 858-928 (`checkTypographyPluginSetup`). Rename the function to `checkPluginDependencySetup` for accuracy; update both the function declaration and its call site in `runChecks`.

Edit shape:

1. **Header comment** (line 858). Replace `Check 15: Typography plugin installed when map specifies proseClasses (BLOCKING)` with `Check 15: Catalogued plugins installed AND registered when map specifies matching class prefixes (BLOCKING)`.

2. **Catalogue load.** At the top of the function, load `/.claude/skills/_shared/constants/plugin-class-catalogue.json` relative to `projectPath` resolution conventions used elsewhere in the script (line ~20-40 for the existing module discovery). Halt the check (return `{ok: false, message: 'plugin-class-catalogue.json missing'}`) if the file is unreadable — the verifier is allowed to fail loud here because the catalogue is a framework asset, not a consumer asset.

3. **Replace the hardcoded `/\bprose\b/` matcher** (line 873). Iterate catalogue entries; build a `Map<string, Set<string>>` of `pluginName → triggeringClasses[]` based on prefix matches across all `entry.contentArea.proseClasses` values in the component map.

4. **Replace the hardcoded `'@tailwindcss/typography'` package lookup** (line 894). For each plugin in the map, check both `dependencies` and `devDependencies`.

5. **Replace the hardcoded `'@tailwindcss/typography'` content scan** (lines 910 and 917). For each plugin in the map, scan the same CSS files and config candidates for the catalogue's `v4_registration` literal (CSS files) or `v3_plugins_entry` literal (config candidates).

6. **Replace the OR-fold** (line 922). Replace `const found = inPackageJson || inConfig;` with per-plugin AND: `failures.push({pkg, missingInPackage: !inPackageJson, missingInConfig: !inConfig})` accumulated across the plugin map, then `ok = failures.length === 0`.

7. **Message construction.** When `ok` is true: `'All catalogued plugins installed and registered for map-driven class prefixes'`. When false: `'HALT: MISSING_PLUGIN_DEPENDENCY:' + failures.map(f => f.pkg + (f.missingInPackage && f.missingInConfig ? ' (missing from package.json AND not registered in CSS/config)' : f.missingInPackage ? ' (missing from package.json)' : ' (not registered in CSS/config)')).join('; ')`.

After commit: re-run the existing test-architecture fixtures (the script's existing `--strict` invocations across blueprint fixtures) and confirm checks 12, 13, 14, 16, 18, 20, 22 emit byte-identical PASS/FAIL output. Only Check 15's emitted message changes — and only for the cases that previously passed under OR-fold but now fail under AND-fold (precisely the scenario the issue is fixing).

### Stage 6 — Documentation realignment

Three documents, in order:

1. **`libraries/tailwind-integration.md:610-613`**. Replace the existing "Rule:" paragraph with:

   > This rule is enforced at three layers: `phases/plugin-dependency-setup` (install + registration during build), Check 15 in `scripts/verify-astro-architecture.js` (post-state architecture gate; package presence AND CSS/config registration), and `test-verify`'s `verify/css-output-coverage` subroutine (compiled-CSS rule-set coverage).

2. **`.claude/docs/reference-index.md`**. The existing `## Shared` table already contains a folder-level row for `.claude/skills/_shared/constants/` at line 91 with description "Shared JSON constants such as section markers and metadata boundaries." Append `, and plugin-class catalogues` to that description so the row reads:

   ```
   | `.claude/skills/_shared/constants/` | Shared JSON constants such as section markers, metadata boundaries, and plugin-class catalogues. | `---` |
   ```

   The planning brief calls for "a new row under `## Shared`". I push back here: the existing folder-level row already covers the new file; adding a file-level row introduces a granularity precedent (`section-markers.json` and `metadata-boundary.json` are *not* separately indexed) that the surrounding rows do not honor. The cleaner change is to extend the existing description. **This is the only execution-level decision where I diverge from the planning brief's literal wording. Synthesis can override.**

3. **`.claude/docs/phase-lifecycle.md`**. Extend `## Common Placements` per the planning brief. Exact wording deferred to the implementer who inspects the surrounding list — match the existing item phrasing style.

### Stage 7 — `test-verify/verify/css-output-coverage`

Single new file: `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`. Shape modeled on `subroutines/verify/render-coverage.md` (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`):

```text
# CSS Output Coverage

Read:
- phase_handoff_path
- previous_phase_handoff_path when needed for the component map and template directory
- the built CSS output directory (dist/_astro/*.css) referenced by the handoff
- /.claude/skills/_shared/constants/plugin-class-catalogue.json

Cross-reference:
1. Resolve dist_path. When phase_handoff_path carries a fresh dist_path from a sibling phases/build-verify run, read it directly. Otherwise run the project build command declared by the phase contract.
2. Build template_classes: scan source templates (.astro, .svelte) under <project>/src/ for literal class attribute strings, literal class:list array string entries, and literal class={"..."} strings. Skip dynamic constructs (variable references, template literals with interpolation, helper-function returns).
3. Build css_classes: parse dist/_astro/*.css with a CSS-aware parser (postcss or equivalent) and collect class selector tokens. Handle Tailwind's variant escaping (\:) and arbitrary-value brackets.
4. Compute dead_classes = template_classes - css_classes.
5. Compute catalogue_matches: intersect dead_classes against the union of all catalogue class_prefixes by prefix match.
6. Compute residual_dead = dead_classes - catalogue_matches.

PASS threshold:
- PASS only if catalogue_matches is empty.

FAIL threshold:
- FAIL with FAIL: CSS_OUTPUT_MISSING_RULE:<class> citation per catalogue_matches entry.

Informational:
- residual_dead reported in the log but does not flip the verdict.
```

Register the new subroutine in `test-verify/SKILL.md`'s subroutine table (`.claude/skills/test-verify/SKILL.md:92-99`). Use the same empty-cells pattern the sibling rows use today, but fill in `key inputs` and `key outputs` because the new row is the moment to set a better house standard if synthesis decides to. Recommend at minimum: `phase_handoff_path` (key input), `verdict` (key output).

After commit: run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`. All three must remain green.

## Stage-Ordering Rationale

The order above is the unique strictly-passing sequence:

- Stage 1 (catalogue) precedes Stages 2, 5, and 7 because they read it.
- Stage 2 (subroutine doc) precedes Stages 3 and 4 because they advertise and wire it.
- Stage 3 (SKILL.md advertisement) precedes Stage 4 (whole-skill-default wiring) because `skills:scan` validates advertisement-to-file consistency.
- Stage 4 precedes Stage 5 because Stage 5 changes the architecture verifier's failure mode in a way that can mask Stage 4 regressions if landed first.
- Stage 6 (documentation) and Stage 7 (`test-verify` subroutine) are independent but ordered last because both depend on the catalogue (Stage 1) and Stage 7 specifically references the new install/register surface that Stages 2-4 establish.

Any other ordering forces at least one intermediate commit where `bun run framework:verify` or `bun run skills:scan --json` is red. Reviewers and bisects suffer.

## Two Implementation-Time Decisions to Lock

These are too low-level for the planning brief but too significant for the implementer to silently pick:

**D1. Class-prefix matching semantics.** `class_prefixes` in the catalogue can match in three ways: (a) exact equality (`class === prefix`), (b) word-boundary prefix (`class === prefix` or `class.startsWith(prefix + '-')`), (c) substring (`class.startsWith(prefix)`). The seed report's failing classes were `prose`, `prose-lg`, `prose-slate`, `prose-headings:font-syne`, `prose-headings:text-navy`, `prose-a:text-brand-700`. Option (b) catches all of them because Tailwind's variant syntax always uses `-` after the root utility. Option (c) introduces false positives (any class starting with `prose` literal — unlikely but unbounded). Option (a) misses `prose-lg`. **Recommendation: option (b), word-boundary prefix.** Document this in the catalogue's sibling docs or inline in the subroutine document. Use the same matcher in Check 15 and in `verify/css-output-coverage`.

**D2. Where the catalogue lives at runtime for Check 15.** Check 15 runs from `verify-astro-architecture.js`, a CommonJS-ish Node script invoked via `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. The catalogue path resolution must work both from inside the framework repo (relative path: `../_shared/constants/plugin-class-catalogue.json`) and from a consumer project's checkout where the framework lives under `.claude/skills/_shared/constants/` of the *consumer's* tree. The script today resolves `projectPath` from `process.argv` and uses `path.join(projectPath, 'package.json')`. For the catalogue, resolve from `__dirname`-of-the-script (which is always inside the framework checkout regardless of where it is invoked from). **Recommendation: catalogue path = `path.resolve(__dirname, '..', '..', '_shared', 'constants', 'plugin-class-catalogue.json')`.** This is the same pattern other framework-internal resources should use; document it in the script's header comments if no convention exists yet.

# Risks

1. **Check 15 refactor scope creep.** The function shares helpers (`walkFiles` for CSS scanning) with checks 14, 16, 20, 22 etc. The refactor must not mutate `walkFiles` itself or any other shared helper. Restrict edits to lines 858-928 plus the call site in `runChecks`. Confirm via `git --no-pager diff` after Stage 5: only one function definition and one call-site invocation should appear in the diff, and no other functions in the file should show edits.

2. **Idempotency vs ordering in `app.css`.** Step 6 of the new subroutine inserts the v4 `@plugin` directive immediately after `@import "tailwindcss"`. If a consumer project later reorders their `app.css` so the import is not on a single literal line (e.g., wrapped in a comment block or moved into a layer), the idempotency check ("already present") still works (substring match) but the insertion anchor fails. Mitigation: require `@import "tailwindcss"` to be on its own line at top-of-file as a documented contract; HALT with `HALT: INVALID_INPUT: app.css` if not. The library doc at `libraries/tailwind-integration.md:36-69` already shows this exact pattern, so consumer projects already use it.

3. **v3-fallback parsing.** v3 `tailwind.config.{mjs,js,ts}` files use ES module syntax in dev-build-astro's projects (line 180 of `whole-skill-default.md` shows `tailwind.config.mjs`). Idempotent append to the `plugins` array requires either AST manipulation (heavy) or regex-based append before the closing `]` of the `plugins:` array (fragile). Mitigation: at first cut, support v4 only (the surviving plugin-dependent surface today per planning brief constraint § "Tailwind v4 absorbs `@tailwindcss/forms` natively"); HALT v3 paths with `HALT: NOT_IMPLEMENTED: v3-plugin-registration` and let synthesis decide whether v3 is a blocking implementation requirement. **Synthesis decision required.**

4. **`affected_files` granularity.** The new subroutine modifies `package.json`, the lockfile, `src/styles/app.css`, and possibly `tailwind.config.*`. Existing convention in `targeted/apply-change.md:60-70` lists files as "one relative file path per line." Confirm the lockfile is included (downstream verification may need to see it; some consumer workflows want lockfiles excluded from change reports for hygiene). Default: include all four; allow the consumer-facing config to opt out via handoff.

5. **`verify/css-output-coverage` parser choice.** A regex-based CSS parser will mis-handle Tailwind's variant escaping and arbitrary-value brackets. Postcss is the right tool. But `test-verify`'s allowed-tools list is `[Read, Glob, Grep, Bash]` (`test-verify/SKILL.md:12`) — no Node dependency import is available inside the subroutine's executable bounds. Mitigation: shell out to `bunx postcss-cli --extract-selectors` or write a tiny dedicated CSS-class-extractor script under `.claude/skills/test-verify/scripts/extract-css-classes.js` invoked via Bash. **Recommendation: write the extractor script as a sibling tool.** Adds one file to Stage 7 but keeps the parsing rigorous.

6. **DAG diagram dual-numbering drift.** `whole-skill-default.md` uses `5.0/5.1a/5.1b/5.2/5.3/5.4` in the diagram and `Phase 0/1/2.../18` in the linear text. Adding `5.2.5 Plugin dependency setup` to the diagram and `Phase 7C: Plugin Dependency Setup` to the linear walkthrough introduces a third anchor. Mitigation: in the new section header, cite both: `### Phase 7C: Plugin Dependency Setup (BLOCKING, DAG node 5.2.5)`. Future readers can map the names.

7. **`skills:scan` schema rejection.** The new subroutine's frontmatter must satisfy `.claude/workflow/skill-shape-contract.md`. The contract requires specific keys (`name`, `parent_skill`, `version`, `description`, `inputs`, `outputs`). Confirm by inspecting an existing leaf-static executable subroutine (e.g., `targeted/apply-change.md:1-20`) and matching key shapes byte-for-byte at the top level. **Pre-commit verification:** run `bun run skills:scan --json` after Stage 2 commit and before Stage 3.

8. **Regression-fixture absence.** The framework has no integration fixture that runs the full DAG against a consumer-shaped project with `prose` classes and an absent plugin. Validating that the new subroutine actually halts requires either (a) creating a minimal fixture under a test directory, or (b) running the changes against a real consumer project. Mitigation: option (b) — point the verifier scripts at the consumer project that originally surfaced the defect (which still has the prose components and now will have `@tailwindcss/typography` installed in its own remediation pass). Note: this is an out-of-tree verification step, not part of the framework PR.

# Simpler Alternative

If implementation reviewers find the seven-stage sequence too heavy for a single PR, split at Stage 4/5 boundary and ship as two PRs:

- **PR 1 (low risk):** Stages 1, 2, 3, 4, 6, 7. Catalogue + new subroutine + wiring + docs + verify subroutine. Check 15 stays in its current OR-fold state; the verify-time gate plus build-time install carries the contract.

- **PR 2 (higher risk):** Stage 5. Check 15 catalogue refactor + AND-fold hardening. Independently verifiable against existing architecture-verifier fixtures.

The framework still gains the catalogue-driven install and the dead-class verifier from PR 1 alone. PR 2 hardens the third enforcement surface and resolves the doc-vs-code tension at `libraries/tailwind-integration.md:610-613` (PR 1 must defer the citation rewrite to PR 2 if Check 15 is not yet hardened, because the citation references the hardened semantics).

This split also reduces the post-merge risk window: if Stage 5 introduces a regression in Check 15's emitted-message format, blast radius is one PR, not seven stages.

I do not recommend the split as the default — the seven-stage sequence is preferable when the implementer has full focus — but it is the right escape valve if synthesis judges the unified PR as too large for confident review.

# Checklist

### Stage 1 — Catalogue

- [ ] Add `.claude/skills/_shared/constants/plugin-class-catalogue.json` with the `@tailwindcss/typography` entry per planning brief §1.
- [ ] Confirm JSON shape parity with `.claude/skills/_shared/constants/section-markers.json` (flat object, no `$schema`).
- [ ] Run `bun run framework:verify`; expect green.
- [ ] Commit. Stage gate.

### Stage 2 — Subroutine document

- [ ] Add `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md` per §Stage 2 spec.
- [ ] Frontmatter satisfies `.claude/workflow/skill-shape-contract.md`.
- [ ] Process steps 1-7 use the halt codes from the planning brief verbatim.
- [ ] Run `bun run skills:scan --json`; expect green.
- [ ] Commit. Stage gate.

### Stage 3 — SKILL.md advertisement

- [ ] Insert subroutine table row in `.claude/skills/dev-build-astro/SKILL.md` (between `phases/page-assembly` and `phases/team-data-integration`).
- [ ] Insert universal-rules row.
- [ ] Run `bun run skills:scan --json`; expect green.
- [ ] Commit. Stage gate.

### Stage 4 — Wiring

- [ ] Edit `whole-skill-default.md` DAG diagram (insert `5.2.5 Plugin dependency setup`).
- [ ] Edit `whole-skill-default.md` linear walkthrough (insert `### Phase 7C: Plugin Dependency Setup (BLOCKING)` before `CHECKPOINT GATE: Pre-Page Assembly`).
- [ ] Edit `whole-skill-default.md` Phase Exit Criteria table (insert `plugin_dependency_setup` row).
- [ ] Edit `targeted/apply-change.md` Step 5 (insert Step 5B for catalogue-class delta dispatch).
- [ ] Run `bun run framework:verify`; expect green.
- [ ] Commit. Stage gate.

### Stage 5 — Check 15 refactor

- [ ] Rename `checkTypographyPluginSetup` to `checkPluginDependencySetup` in `scripts/verify-astro-architecture.js`.
- [ ] Update call site in `runChecks`.
- [ ] Add catalogue load at function head using `__dirname`-relative path resolution.
- [ ] Replace hardcoded `/\bprose\b/` matcher with catalogue-driven prefix matchers (decision D1: word-boundary prefix).
- [ ] Replace hardcoded `'@tailwindcss/typography'` package lookup with per-plugin iteration.
- [ ] Replace hardcoded `'@tailwindcss/typography'` content scan with per-plugin iteration using catalogue's `v4_registration` and `v3_plugins_entry` literals.
- [ ] Replace OR-fold (`inPackageJson || inConfig`) with per-plugin AND accumulating into `failures[]`.
- [ ] Construct halt message in the exact format specified in §Stage 5 step 7.
- [ ] Verify no edits leak to checks 12, 13, 14, 16, 18, 20, 22 via `git --no-pager diff` inspection.
- [ ] Commit. Stage gate.

### Stage 6 — Documentation

- [ ] Replace `libraries/tailwind-integration.md:610-613` advisory paragraph with the citation prose from §Stage 6 item 1.
- [ ] Extend `.claude/docs/reference-index.md:91` row description per §Stage 6 item 2 (extend existing folder row; do not add a new file-level row).
- [ ] Append the "after rendered page assembly" entry to `.claude/docs/phase-lifecycle.md` `## Common Placements`.
- [ ] Confirm `.claude/docs/llm-context.md` skill blurbs for `dev-build-astro` and `test-verify` still describe the skills accurately. Minor prose polish acceptable; no structural rewrite expected.
- [ ] Commit. Stage gate.

### Stage 7 — `test-verify/verify/css-output-coverage`

- [ ] Add `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` per §Stage 7 spec.
- [ ] Add `.claude/skills/test-verify/scripts/extract-css-classes.js` (postcss-based CSS-class extractor invoked via Bash from the subroutine) per Risk 5.
- [ ] Register the new subroutine in `test-verify/SKILL.md:92-99` subroutine table with `phase_handoff_path` and `verdict` filled in.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`; all expect green.
- [ ] Commit. Stage gate.

### Cross-Stage Verification

- [ ] After every stage commit: `bun run framework:verify`, `bun run hooks:typecheck`, `bun run skills:scan --json` all green.
- [ ] After Stage 5: re-run `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <fixture> --strict` against any existing architecture-verifier fixtures. Confirm checks 12, 13, 14, 16, 18, 20, 22 emit byte-identical PASS/FAIL output. Only Check 15's emitted text changes.
- [ ] After Stage 7: confirm `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` is reachable from `test-verify/SKILL.md`'s subroutine table by running `bun run skills:scan --json` and inspecting the report for the new entry.
- [ ] End-of-implementation: run the seed-report reproduction (component map with `prose`, no plugin installed) end-to-end via `dev-build-astro` whole-skill-default. Confirm the halt fires at Phase 7C with `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:@tailwindcss/typography` if the package manager install fails, or completes the install + registration silently if it succeeds.

### Synthesis Decisions To Lock Before Implementation

- [ ] **D1 confirmation:** word-boundary prefix matcher (option b) for class-prefix matching in both Check 15 and `verify/css-output-coverage`.
- [ ] **D2 confirmation:** `__dirname`-relative catalogue path resolution in `verify-astro-architecture.js`.
- [ ] **R3 decision:** v3 plugin registration is in scope (parse-and-append `tailwind.config.*`) or out of scope (HALT with `NOT_IMPLEMENTED`).
- [ ] **R5 decision:** ship the postcss-based extractor script as a sibling tool under `test-verify/scripts/` (recommendation) or stick with regex-based parsing in the subroutine document (risk-accepted).
- [ ] **§Stage 6 item 2 decision:** extend the existing `## Shared` folder-level row description (Claude's recommendation) or add a new file-level row (planning brief literal wording). Synthesis may override.

## Rebuttal Addendum

Codex's independent position and mine converge on the substantive structure: one catalogue, one single-writer setup subroutine, one in-place Check 15 hardening, one new verify subroutine, narrow doc edits. The two positions differ in framing depth and in what they make explicit. The rebuttal below adopts Codex's one structurally-cleaner move and defends four execution-level details that survive synthesis.

### Where Codex is right and I revise

**1. Rewrite `implementation/plan.md` before execution.** Codex's first recommendation is to lift the planning detail into `implementation/plan.md` so the eventual `tamdoma-implement-issue` pass has one authoritative execution brief, rather than threading detail through three documents (planning/plan.md, the two implementation consultant files, and a still-skeletal implementation/plan.md). I missed this. The consult-issue rules say `plan.md` is the canonical judge file for the phase ("Most Intuitive Mental Model" section of the skill); leaving `implementation/plan.md` as a skeleton while loading the procedural detail into `implementation/claude.md` is a workflow-level smell. I adopt Codex's framing: synthesis should rewrite `implementation/plan.md` into an execution-grade brief, and my seven-stage sequence belongs inside that brief (not as a parallel document in the consultant file). The consultant files then function as Codex describes — informing the synthesized plan, not substituting for it.

This is a workflow-shape concession only. The execution-level content I proposed is unchanged; the question is *which file* carries it after synthesis.

### Where Codex's position underspecifies and my detail should survive synthesis

**A. Stage ordering and inter-stage verification.** Codex's recommended-direction items 2-7 enumerate the work but do not pin a file-landing order. The catalogue is a dependency-graph leaf; Stages 1-2-3-4-5-6-7 in my position is the unique sequence where `bun run framework:verify`, `bun run hooks:typecheck`, and `bun run skills:scan --json` stay green at every intermediate commit. Without explicit ordering, the implementer can reasonably commit Check 15 refactor before the catalogue exists — and bisects will land on a red intermediate state. My ordering is additive to Codex's content, not redundant. Synthesis should carry it forward into the rewritten implementation plan as the execution sequence section.

**B. Two implementation-time decisions to lock (D1, D2).** Codex's position uses phrases like "catalogued plugin need" and "CSS-aware parsing" without locking semantics. Two specific decisions need framework-level locks before any implementer touches the script:

- **D1 — class-prefix match semantics:** word-boundary prefix (`class === prefix || class.startsWith(prefix + '-')`), not substring or exact-only. This handles all six failing-class examples from the seed report (`prose`, `prose-lg`, `prose-slate`, `prose-headings:font-syne`, `prose-headings:text-navy`, `prose-a:text-brand-700`) without inviting false positives from unrelated classes that happen to start with the literal `prose`.

- **D2 — catalogue path resolution in the JS verifier:** `path.resolve(__dirname, '..', '..', '_shared', 'constants', 'plugin-class-catalogue.json')`. The script today resolves `projectPath` from `process.argv` (`verify-astro-architecture.js:840-928` region), but the catalogue lives in the framework checkout regardless of where the verifier is invoked from. Without locking this, two reasonable implementers will pick differently.

Both are execution-time decisions the consultant files exist to surface. Synthesis should fold them into the rewritten plan.

**C. Postcss extractor as a sibling script.** Codex says the CSS-output verifier should "extract compiled class selectors from built CSS with CSS-aware parsing". The verifier subroutine document is markdown executed under `test-verify`'s allowed-tools list of `[Read, Glob, Grep, Bash]` (`.claude/skills/test-verify/SKILL.md:12`). Bash can invoke a sibling Node script; the markdown subroutine itself cannot import `postcss`. The implementation needs a small sibling script under `.claude/skills/test-verify/scripts/extract-css-classes.js` invoked via Bash from the subroutine. This is not visible in Codex's position. The omission is small but real — without it the implementer reaches Stage 7 and has to choose between regex (fragile per Risk 5 in my position) and a sibling tool (recommended). Synthesis should pre-resolve.

**D. DAG diagram dual-numbering update.** Codex says "place it in `phases/whole-skill-default.md` after component build and before page assembly" — the linear view only. `whole-skill-default.md` carries two numbering schemes in parallel: the DAG at lines 65-80 uses `5.0/5.1a/5.1b/5.2/5.3/5.4` (matching `parallel_notes` in `dev-build-astro/SKILL.md`); the linear walkthrough uses `Phase 0` through `Phase 18`. Both must be updated. The new subroutine maps onto DAG node `5.2.5` and onto a new `### Phase 7C: Plugin Dependency Setup (BLOCKING)` section before the existing `CHECKPOINT GATE: Pre-Page Assembly` block. Updating only the linear view leaves the diagram internally inconsistent with the parallel-execution annotations in the parent SKILL.md. Carry both edits in the synthesized plan.

### Where I push back

**E. Codex's "Simpler Alternative" is weaker than mine and Codex itself rejects it.** Codex's alternative is "harden Check 15 only" — leaves silent-failure mode intact for any non-catalogued class and ships only the post-state gate without the build-time install. Codex correctly notes the planning brief explicitly rejects this because the user asked for out-of-box rendering, not late halt. My alternative (a Stage 4/5 PR split — Stages 1-4+6-7 in PR 1, Stage 5 in PR 2) preserves the full user-facing outcome while reducing per-PR review surface. It is the right escape valve if synthesis judges the unified PR too large; Codex's alternative is the wrong one because it abandons the contract. Synthesis should adopt my split as the documented fallback, not Codex's reduction.

**F. Reference-index row shape.** Codex says "update `reference-index.md` for the new shared constant" — implicit defer to the planning brief's literal "new row under `## Shared`". My §Stage 6 item 2 argues the existing folder-level row at `.claude/docs/reference-index.md:91` already covers the new file, and that adding a file-level row introduces a granularity precedent (`section-markers.json` and `metadata-boundary.json` are not separately indexed) that the surrounding rows do not honor. Extending the existing description from "section markers and metadata boundaries" to "section markers, metadata boundaries, and plugin-class catalogues" is the cleaner change. Synthesis decision; the planning brief's wording is not load-bearing on this point.

### Net direction for synthesis

Adopt Codex's workflow-shape concession: rewrite `implementation/plan.md` into the canonical execution-grade brief during synthesis, fold the seven-stage sequence and decisions D1/D2 into that brief, and preserve the two consultant files as the inputs to that synthesis (not as parallel canonical documents). Keep my Stage 4/5 PR split as the documented fallback. Resolve the reference-index row-shape decision in synthesis prose. Land all five execution-level details (A through D plus F) inside the rewritten `implementation/plan.md` so the eventual `tamdoma-implement-issue` pass has one authoritative source.

## Addendum Log

- 2026-05-11 — Initial Claude independent implementation position written from `implementation/plan.md` skeleton and inherited `planning/plan.md` synthesis. Live framework surfaces inspected: `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`, `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` lines 840-928, `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/render-coverage.md`, `.claude/skills/_shared/constants/section-markers.json`, `.claude/docs/reference-index.md` `## Shared` section. Did not read `codex.md` per the standard review sequence.
- 2026-05-11 — Claude rebuttal addendum written against Codex's independent implementation position. Adopted Codex's "rewrite `implementation/plan.md` before execution" framing as a workflow-shape concession; defended seven-stage ordering, decisions D1/D2, sibling postcss extractor script, DAG dual-numbering update, and reference-index row-shape push-back as execution-level detail that should survive synthesis. Did not read Codex's `## Rebuttal Addendum` per the standard review sequence.
