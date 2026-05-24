# Implementation Plan: Section Markdown Piping

## Inherited Intent Snapshot

- **Requested change**: Make every Astro-emitting blueprint default to piping writer-authored prose through `md()` / `mdInline()`, replace the source-side bare-prose check's fixed prop-name allowlist with type-driven detection sourced from the component map, and register a blocking built-HTML leak gate on each Astro-emitting skill so writer markdown emphasis tokens cannot ship as literal `**` / `*` / `[..](/..)` / `#` / `` ` `` in rendered output.
- **Execution outcome sought**: A framework consumer who runs any of the six Astro-emitting blueprints (`local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, `client-pitch-presentation`) end-to-end with writer-authored `**bold**` in any prose-shaped surface sees `<strong>` in the final HTML for every section component that surfaces writer text. `framework:verify` is green with the new blocking rows in place. Six blueprint Phase Contracts rows are advisory pre-runtime-owner and blocking once the runtime owner lands.
- **Why this implementation matters now**: The seed report's local-business project shipped 137 stray `**` tokens across 26 rendered pages and 9 distinct section components. The same patch was needed in 9 components, which is the framework signal that the defect lives in the component-generation contract, not in any one component. Any future project that walks `design-create-components` → `dev-build-astro`, the satellite-network path through `dev-build-astro`, or the pitch path through `dev-create-pitch` will reproduce the regression unless the contract and its enforcement land at the framework layer.
- **Constraints and exclusions**:
  - Writer-side markdown emission is already correct and out of scope.
  - Consumer-project per-component patches are remediation symptoms, not the framework fix.
  - Do not add a heavier markdown processor; the existing `md()` / `mdInline()` helpers in `dev-build-astro/libraries/content-separation-patterns.md` are sufficient.
  - Do not overload `contentArea` as the markdown-render marker; preserve its prose-container styling and overflow role.
  - Do not introduce a `_shared/utils/` lane; `_shared/libraries/` is the established shared-runtime convention.
  - Do not add a bidirectional file-local escape (`// markdown`); single source of truth is the component map.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Each new blocking verifier lands with its own minimal positive-and-negative fixture at the point it becomes enforceable; no new parallel authority surfaces.
- **Execution trigger**: Planning synthesis produced an approved `## Decision` and this implementation synthesis has resolved every tactical fork. Operator approval of this `plan.md` advances the issue to `I-ready-...` and authorizes implementation execution.

## Implementation Scope

Seven workstreams cover the framework change. Surfaces enumerated below; row promotion (G.2) lands in the same change as the runtime owner (B.2) so every intermediate commit is `contracts:verify`-green.

- **Workstream G — Phase Contracts rows** (implementation step one, plus same-change promotion later): authoring the six advisory Phase Contracts rows on the Astro-emitting blueprint files, then promoting them to blocking alongside the runtime owner.
- **Workstream C — `design-create-components` markdown-field declaration**: introducing `markdownFields: string[]` as a top-level component-map entry field, documenting the slot, and adding the validation rule for writer-content rendering coverage.
- **Workstream A — Generator-side defaults in `dev-build-astro`**: updating `component-build.md`, `page-assembly.md`, and the canonical component template to consume `markdownFields` and pick `md()` for block contexts / `mdInline()` for inline contexts.
- **Workstream B — Verification gate hardening in `dev-build-astro`**: replacing Check 13's fixed allowlist with component-map-driven detection (B.1), and adding a new blocking `markdown-leak-dist` gate plus its shared walker library (B.2). Each gate ships with its minimal fixture pair (positive + negative) at the point it becomes enforceable.
- **Workstream D — Pitch path mirror in `dev-create-pitch`**: adopting the markdown-piping contract in the pitch skill, creating `dev-create-pitch/verification-gates.json` with its own `markdown-leak-dist-pitch` gate scoped to the pitch blueprint's actual phase names, and lifting the existing `verify-pitch-motion-mount.js` into the registry. Pitch source-side adoption (`md()` / `mdInline()` usage and writer-side declaration surface) lands in the same change as the pitch gate registration; the issue does not pass to check with pitch source-side adoption deferred.
- **Workstream E — Principles and reference-index**: adding the markdown-piping rule to `principles-dev.md` and updating `reference-index.md` rows for the three affected skills.
- **Workstream F — Aggregate regression coverage**: the final regression pass that runs the framework's verification harness against the originally-failing scenario from the seed report; per-gate fixtures already exist from B and D commits, F aggregates and runs them end to end.

## Non-goals

- Rewriting `md()` or `mdInline()` themselves.
- Changing writer-side markdown emission surfaces (`write-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-pbn-content`) except where the pitch writer is the only declaration surface for `dev-create-pitch` to consume.
- Introducing a separate sanitizer or markdown engine beyond `md()` / `mdInline()`.
- Touching design-system, mockup, or wireframing skills.
- Introducing a `_shared/utils/` lane; the framework's shared-runtime convention is `_shared/libraries/`.
- Adding a file-local `// markdown` escape annotation; the component map is the single declarative authority.
- Declaring `markdownFields: []` (empty array) on container components that do not render markdown-bearing props themselves; optional fields are absent when not applicable, matching the existing `contentArea` posture.

## Deliverables

- A documented framework contract codified as a category-level rule in `_principles/principles-dev.md`: writer prose is markdown; every Astro component prose surface renders it through `md()` (block) or `mdInline()` (inline); component generation is type-driven from the component map.
- `markdownFields: string[]` as a new top-level field on each `_component-map.json` component entry, documented in `design-create-components/kit/contracts.md` alongside (but never under) `contentArea`.
- Type-driven Check 13 replacement in `verify-astro-architecture.js` that reads `markdownFields` from the parsed component map and asserts every listed field renders through `set:html={md(...)}` or `set:html={mdInline(...)}`. The file-local `// plain-text` escape comment is preserved; no inverse escape is added.
- A new blocking gate `markdown-leak-dist` registered in `.claude/skills/dev-build-astro/verification-gates.json`, scoped to `phases: ["development"]`, sharing `${project_path}` substitution with the existing three gates.
- A new blocking gate `markdown-leak-dist-pitch` registered in `.claude/skills/dev-create-pitch/verification-gates.json`, scoped to the pitch blueprint's actual phase names (the implementer reads the pitch blueprint to lock the exact phase identifier; expectation is `assemble` rather than `development`), alongside a lifted `pitch-motion-mount` entry referencing the existing `verify-pitch-motion-mount.js`.
- Shared HTML-walker logic at `.claude/skills/_shared/libraries/markdown-leak-walker/` (documentation `markdown-leak-walker.md` plus runtime helper file matching the existing `humanizer-validator/` and `mockup-paragraph-coverage/` shape), consumed by both `dev-build-astro/scripts/verify-markdown-leak.js` and `dev-create-pitch/scripts/verify-markdown-leak.js`.
- A new framework-declared writer-content attribute manifest at `.claude/skills/_shared/constants/writer-content-attributes.json` listing `alt`, `title`, `aria-label` plus any framework-declared writer-content-bearing `data-*` attributes the implementer identifies during the live audit.
- Pitch source-side adoption: `dev-create-pitch/SKILL.md` (or the relevant subroutine) documents the markdown-piping contract; the pitch composition / finalize subroutines route writer-typed values through `md()` / `mdInline()`; the writer-side declaration surface (`write-draft-pitch-copy` or an equivalent pitch composition map) emits the `markdownFields` annotations the pitch generator consumes.
- Six advisory Phase Contracts rows on the Astro-emitting blueprints, promoted to blocking in the same change that lands `verify-markdown-leak.js` and the runtime owner.
- Per-gate fixtures: `dev-build-astro/scripts/fixtures/markdown-leak/` and the pitch equivalent each carry positive (correctly piped → gate passes) and negative (bare `{prop}` → gate fails) cases plus the named false-positive cases (JSON-LD in `<script>`, code examples in `<code>` and `<pre>`, entity-encoded leaks, section-container vs block-component split). A `design-create-components/kit/fixtures/markdown-piping/` fixture exercises the `markdownFields` validation rule end to end.
- Updated `reference-index.md` rows for `dev-build-astro/`, `design-create-components/`, and `dev-create-pitch/` plus the appropriate `principles-dev.md` cross-links.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely for this issue:

- One declarative surface, not two: `markdownFields` lives on the component map only; no parallel `_markdown-fields.json`, no TypeScript-interface-comment parsing.
- One escape annotation, not two: the existing `// plain-text` escape stays; no `// markdown` inverse escape.
- One shared walker, not two divergent copies: `_shared/libraries/markdown-leak-walker/` houses the HTML walker, entity decoder, and regex set; both gate scripts import it.
- One gate registry per skill, not one cross-skill registry: `dev-build-astro/verification-gates.json` registers `markdown-leak-dist` for the website / landing-page / satellite paths; `dev-create-pitch/verification-gates.json` registers `markdown-leak-dist-pitch` for the pitch path.
- Fixtures land with their gate, not bundled into a single final commit: each new blocking verifier ships its minimal positive-and-negative fixture pair when the gate becomes enforceable.

## Risks

- **R1 — `markdownFields` placement at top-level may stress `contracts.md` discovery.** Adding a second top-level "how to render" field alongside `contentArea` can confuse first-time skill authors. Mitigation: the `contracts.md` row description for `markdownFields` explicitly contrasts it against `contentArea` ("`markdownFields` declares the markdown-typed props on this component's interface; `contentArea` declares the prose-container styling for the long-form-prose exception path. They are independent and may both be present, both absent, or one present without the other.")
- **R2 — Section-container `markdownFields` semantics.** For container components that render `blocks[]`, `markdownFields` declares only the props rendered in that component's own file. Containers without markdown-bearing props of their own omit the field entirely (no empty array); the rule is "if a component renders writer-authored markdown-bearing props, it must declare a non-empty `markdownFields`". The Check 13 replacement walks each component's `markdownFields` against the props rendered in that component file, not across child components.
- **R3 — Existing components render bare `{prop}` for plain-text fields.** The file-local `// plain-text` escape comment in Check 13 (current `verify-astro-architecture.js` line 805) must be preserved so migration does not force every existing component file to adopt new annotations. No inverse `// markdown` escape is added; new markdown intent is expressed by extending `markdownFields`, not by file-local comments.
- **R4 — Shared walker library coupling between two skills.** Putting the HTML-walker logic in `_shared/libraries/markdown-leak-walker/` means both `dev-build-astro` and `dev-create-pitch` import from the same file. Mitigation: the shared library exports a configurable predicate (`shouldStripBlock(tagName, attributes)`) so each skill can pass its own block-stripping rule without forking the regex set.
- **R5 — Pitch path source-side adoption is a precondition, not a follow-up.** Wiring only the pitch dist scanner without pitch source-side adoption would catch leaks late but would not make the pitch source-side contract real. Workstream D therefore lands the source-side adoption (`md()` / `mdInline()` usage in pitch subroutines, writer-side declaration surface emitting `markdownFields` annotations) alongside the pitch gate registration; the issue does not pass to check with pitch source-side deferred.
- **R6 — Pitch gate phase name mismatch would silently disable the gate.** Verification gates run when the matching phase completes; a gate registered for a phase the pitch blueprint does not declare will never fire. Mitigation: Workstream D step one reads the pitch blueprint's actual phase declarations and locks the gate's `phases:` value against them before registering. Expected value is the pitch blueprint's `assemble` phase, but the implementer verifies against the live blueprint file rather than assuming.
- **R7 — `contracts:verify` greenness across intermediate commits.** Adding the advisory row without the issue-slug reference, adding the blocking-row promotion before the runtime owner, or shipping a row with malformed literals would all break `framework:verify`. Mitigation: the planning brief locks the literals; this plan's `## Regression Checklist` carries the per-commit verification gate (`unknown-enforced-by`, `unknown-blocks-at-kind`, `enforced-by-mismatch`, `evidence-not-on-disk`, `evidence-predicate-fail`, `sibling-advisory-missing-issue-slug`, `sibling-advisory-missing-promotion-criterion`); the row promotion lands in the same change as the runtime owner.
- **R8 — Fixture surface size.** A trivial happy/sad fixture pair would miss the noisy-failure surface the implementation must defend against. Mitigation: per-gate fixtures must cover the named false-positive cases (JSON-LD inside `<script>`, code examples inside `<code>` and `<pre>`, entity-encoded leaks like `&#42;&#42;`, intentional `**` inside `<style>` blocks), plus the section-container-vs-block-component split (container with no `markdownFields`, child block with populated `markdownFields`).

## Tactical Choices

The implementation plan resolves five tactical questions the planning brief explicitly deferred. The answers below are locked; the execution structure below them inherits these decisions.

### TC1. `markdownFields` placement — top-level entry key

The component-map entry already carries top-level keys with semantic meaning that drive downstream behavior: `astroComponent` (file binding), `status` (build authority), `category` (taxonomy), `source` (origin), `contentArea` (prose-container styling). `markdownFields: string[]` belongs in that same dimension because, like `contentArea`, it tells the dev skill *how to render* the component's props.

Concretely, the new shape per component-map entry:

```json
"comp-block-sla-list": {
  "astroComponent": "blocks/BlockSlaList.astro",
  "status": "matched",
  "category": "content-blocks",
  "source": "content",
  "markdownFields": ["statement"]
}
```

Rejected alternatives: nesting under a new envelope key (`render`, `dataTypes`) duplicates the discovery dimension `contentArea` already occupies and forces every consumer to walk an extra level. Deferring the declaration to a sibling `*.types.ts` emitted by `content-extraction.md` inverts the producer/consumer relationship — `design-create-components` owns the component shape; `dev-build-astro` reads it.

Container components without markdown-bearing props of their own omit `markdownFields` entirely (no empty array). The validation rule in Workstream C enforces presence keyed on writer-content rendering, not on `contentArea` presence.

### TC2. Check 13 source of truth — component-map only

`verify-astro-architecture.js` Check 13 reads `_component-map.json` from the resolved `componentLibraryPath` (already passed in via the existing `--component-library-path` flag in `verification-gates.json`). For each `.astro` file under `src/components/`, the verifier resolves the corresponding component-map entry by `astroComponent` path, reads its `markdownFields`, and asserts every listed field appears as `set:html={md(field)}` or `set:html={mdInline(field)}` in the component body. The existing `// plain-text` escape comment is honored for genuine plain-text overrides; no inverse `// markdown` escape is added — new markdown intent extends `markdownFields` instead.

No new data-file annotation is required. The component map is the single static contract; the per-block composition entries already produced by `content-extraction.md` Mode A remain the runtime payload only. The "or via per-prop annotations from `content-extraction.md`" disjunction from earlier planning drafts is removed; one canonical source of truth.

Rejected alternatives: a parallel `_markdown-fields.json` registry (duplicates the component map without adding information), parsing per-prop TypeScript-interface comments (couples the verifier to a TypeScript parser and inverts the authority direction).

### TC3. Pitch path — own `verification-gates.json` plus shared walker library at `_shared/libraries/`

`dev-create-pitch` has no `verification-gates.json` today; the existing `verify-pitch-motion-mount.js` is invoked directly from `subroutines/finalize/assemble-pitch-page.md` rather than through the gate-registry primitive.

The implementation:

1. Creates `.claude/skills/dev-create-pitch/verification-gates.json` with two registered gates: `markdown-leak-dist-pitch` (new) and `pitch-motion-mount` (lifting the existing `verify-pitch-motion-mount.js` into registry form so the pitch skill conforms to the framework's one-skill-one-gate-registry convention).
2. Locks each pitch gate's `phases:` value against the pitch blueprint's actual phase declarations. The implementer reads `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` first and uses the live phase identifier (expected: `assemble`, not `development`).
3. Creates `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js` as a thin entry point that imports the shared walker.
4. Creates the shared walker as `.claude/skills/_shared/libraries/markdown-leak-walker/` — a documentation file `markdown-leak-walker.md` plus a runtime helper file matching the existing `_shared/libraries/` shape (e.g., `humanizer-validator/`, `mockup-paragraph-coverage/`, `motion-vocabulary/`). Both `dev-build-astro/scripts/verify-markdown-leak.js` and `dev-create-pitch/scripts/verify-markdown-leak.js` import the same helper.

Rejected alternative: extending `dev-build-astro/verification-gates.json` with a second `markdown-leak-dist` entry that scans the pitch output directory would make `dev-build-astro` own pitch-side enforcement, violating the skill-ownership boundary the framework's blueprint-to-skill routing assumes.

`_shared/libraries/` (not `_shared/utils/`) is the established convention: the reference index already lists `_shared/libraries/humanizer-contract/`, `_shared/libraries/humanizer-validator/`, `_shared/libraries/mockup-paragraph-coverage/`, `_shared/libraries/motion-vocabulary/`. No new lane is introduced.

### TC4. `design-create-components` validation — keyed on writer-content rendering, not on `contentArea`

A new validation rule lives in `design-create-components/subroutines/validation/markdown-field-coverage.md` (a new file sibling to `visual-validation.md`):

For each component-map entry whose `source` is `content` or `ia` *and* whose corresponding library HTML renders writer-content paragraphs (signals: presence of a `data-section` attribute paired with a `.prose-*` class, presence of `<p>` elements without literal-text-only children, presence of a slot the composition map's `content_source` or `content_mapping` points at), assert `markdownFields` is populated.

The signal set is deliberately broader than "has `contentArea`" because the seed report's affected components (`sla-list`, `scope-checklist`, `vertical-pain-points`) are *block* components without `contentArea` and the validation must catch them. The block-first model for custom pages stays intact: blocks declare their markdown-typed leaf props; `contentArea` keeps its existing prose-container styling role.

HALT condition on validation failure: `MARKDOWN_FIELD_COVERAGE_FAILED: [comp_id] renders writer-content but markdownFields is absent or empty`.

### TC5. Workstream ordering and atomicity

The execution sequence is **G.1 → C → A → B.1 → B.2 → D → E → F → G.2**, where G.2 lands in the same change as B.2 (and the pitch-side equivalent in D), keeping every intermediate `framework:verify` invocation green.

- **G.1 first**: Advisory Phase Contracts rows must exist before any blocking-gate work so `contracts:verify` does not fire `sibling-advisory-missing-issue-slug` or `sibling-advisory-missing-promotion-criterion` during intermediate states.
- **C before A**: Component-map `markdownFields` slot must exist and be documented before `component-build.md` can describe consuming it.
- **A before B.1**: The Check 13 replacement reads what the generator emits, so the generator-side rule lands first.
- **B.1 before B.2**: Source-side enforcement of the component-map contract precedes the dist-side leak gate so the source-side gate proves the generator honored markdown-field metadata before the dist gate proves no downstream path leaked.
- **B.2 before D**: The shared walker library extracted as part of B.2 must exist before D wires it into the pitch gate.
- **D before E**: Principles update records the contract as a category-level standard; that update is most accurate after both Astro-emitting skills have adopted the contract.
- **E before F**: Aggregate regression coverage runs against the now-codified contract end to end.
- **G.2 alongside the runtime owner**: Promotion-to-blocking lands in the same change as B.2 (for the five website / landing-page / satellite blueprint rows) and alongside D (for the pitch blueprint row), keeping `contracts:verify`-green atomicity.

Per-gate fixtures land with their gate (not bundled into F). B.2 ships with `dev-build-astro/scripts/fixtures/markdown-leak/`. D ships with the pitch fixture (location determined by implementation reading the existing pitch test convention). C ships with `design-create-components/kit/fixtures/markdown-piping/`. F is the aggregate regression run, not the place fixtures first appear.

The plan specifies ordered workstreams and atomic promotion constraints, not commit counts. The implementer may stack any number of commits within a workstream; the contract is that G.2's promotion lands in the same change as the runtime owner, and per-gate fixtures land with their gate.

## Ordered Execution Structure

### Workstream G.1 — Advisory Phase Contracts rows

- Add the missing advisory row to `.claude/workspaces/website/blueprints/local-business-website.md` `### Advisory` table.
- Add the matching advisory row to `.claude/workspaces/website/blueprints/national-brand-website.md`.
- Add the matching advisory row to `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- Add the matching advisory row to `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- Add the matching advisory row to `.claude/workspaces/seo/blueprints/satellite-network.md`.
- Add the matching advisory row to `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`.
- Each advisory row carries `reason_blocking_not_owned: owner created by issue P-draft-section-markdown-piping. Promotion criterion: Runtime owner lands when markdown-typed fields pipe through the renderer and the built-HTML markdown-leak gate is wired into the build verification lane.`
- Run `bun run framework:verify` and confirm zero `contracts:verify` findings against the six rows. Expected absence: `unknown-enforced-by`, `unknown-blocks-at-kind`, `enforced-by-mismatch`, `evidence-not-on-disk`, `evidence-predicate-fail`, `sibling-advisory-missing-issue-slug`, `sibling-advisory-missing-promotion-criterion`.

### Workstream C — `design-create-components` markdown-field declaration

- In `.claude/skills/design-create-components/kit/contracts.md`, add a new top-level field row for `markdownFields: string[]` in the component-map entry table. The description contrasts against `contentArea` per R1 mitigation.
- In the same `contracts.md` file, add a new subsection `### Markdown Field Declaration` after `### Content Area Schema` documenting the rule, including a populated example for `comp-block-sla-list` with `markdownFields: ["statement"]` and a section-container example that omits `markdownFields` entirely.
- In `.claude/skills/design-create-components/subroutines/build/component-construction.md` Step 4, update the example JSON block to include `markdownFields` on block components that render writer-content props; explain when to populate it (writer-content paragraph rendering, regardless of `contentArea` presence) and when to omit (container components without markdown-bearing props of their own).
- Create `.claude/skills/design-create-components/subroutines/validation/markdown-field-coverage.md` with the validation rule from TC4 and the HALT code `MARKDOWN_FIELD_COVERAGE_FAILED`.
- Create `.claude/skills/design-create-components/kit/fixtures/markdown-piping/` exercising the `markdownFields` validation rule end to end. Include at least: one block component with populated `markdownFields`, one container component that correctly omits `markdownFields`, one negative case where a writer-content-rendering component is missing `markdownFields`.
- Update `verify-mockup-fidelity.js` (the existing component-map validator) to treat `markdownFields` as silently accepted until Workstream B's downstream consumer arrives, then re-evaluate whether `verify-mockup-fidelity.js` should enforce it directly or defer to the new `markdown-field-coverage.md` subroutine.

### Workstream A — Generator-side defaults in `dev-build-astro`

- In `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` Step 3, replace the "Block components render individual content units with `md()` / `mdInline()` helpers" bullet with: every prop declared in the component-map's `markdownFields` renders as `set:html={md(prop)}` for block contexts and `set:html={mdInline(prop)}` for inline contexts; helper choice is context-driven; bare `{prop}` is reserved for plain-text props with a `// plain-text` escape comment.
- In the same file's `## Validation` block, add: "Every markdown-typed prop (per component-map `markdownFields`) renders through `md()` (block) or `mdInline()` (inline); no markdown-typed prop renders as bare `{prop}` without a `// plain-text` escape."
- In `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`, document the paragraph-array iteration pattern `paragraphs.map(p => <p set:html={mdInline(p)} />)` for template pages and prose-body sections; forbid bare `{p}` iteration.
- In `.claude/skills/dev-build-astro/kit/pattern-component-template.astro` (or equivalent canonical template), add the canonical block-prose render shape with `md()` + `contentAreaClasses`.

### Workstream B.1 — Source-side gate hardening

- Replace `verify-astro-architecture.js` Check 13's fixed prose-prop allowlist (current `const proseProps = ['body', 'text', 'description', 'answer', 'content'];`) with component-map-driven detection per TC2: read each component's `markdownFields` from the parsed `_component-map.json`, resolve each `.astro` file to its map entry via `astroComponent` path, and check that every listed markdown field renders through `set:html={md(...)}` or `set:html={mdInline(...)}`.
- Preserve the existing `// plain-text` escape-comment behavior for plain-text fields. Do not add a `// markdown` inverse escape; new markdown intent extends `markdownFields` instead.
- Expand Check 8 (existing nested-`<p>` check) to also catch nested `<p set:html={mdInline(...)}>` when `mdInline()` is misused at block scope.
- Update Check 13's emitted message format to reference the component-map's authoritative declaration: `"Found N bare prose interpolation(s) for markdown-typed props (per component-map markdownFields) — use set:html={md()} or set:html={mdInline()}, or add a // plain-text escape comment if the prop is genuinely not markdown."`
- Ship a minimal positive-and-negative source-side fixture exercising the Check 13 replacement. Location follows the existing `dev-build-astro/test/canonical-data-source-fixtures/` convention.

### Workstream B.2 — Dist-side leak gate

- Create `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` documenting the walker contract (entity decoder, block-strip rules, regex set, attribute-surface allowlist semantics).
- Create the runtime helper file under `.claude/skills/_shared/libraries/markdown-leak-walker/` matching the surrounding shape of `_shared/libraries/humanizer-validator/` and `_shared/libraries/mockup-paragraph-coverage/` (the implementer locks the precise filename and `.js` vs `.ts` choice against the live shape of those siblings).
- Create the writer-content attribute manifest at `.claude/skills/_shared/constants/writer-content-attributes.json` listing the allowlisted attribute surfaces (`alt`, `title`, `aria-label`, plus any framework-declared writer-content-bearing `data-*` attributes the implementer identifies during the live audit of existing framework attribute usage).
- Create `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` as a thin entry point that imports the shared walker and applies it to `<project_path>/dist/**/*.html`. Required behavior (delegated to the shared walker):
  1. Walk `<project_path>/dist/**/*.html`.
  2. Strip `<script>`, `<style>`, `<pre>`, `<code>` element bodies entirely before matching (intentional machine-payload / example-payload).
  3. Decode HTML entities (`&amp;`, `&#42;`, `&quot;`, `&#x2A;`, etc.) on the remaining text before regex matching.
  4. Apply the leak regex set: `\*\*[^\s*]|[^\s*]\*\*` (bold markers adjacent to non-whitespace, excluding empty bold), `\[[^\]]+\]\(/[^)]+\)` (markdown link syntax), `^\s*#{1,4}\s+\S` (heading markers at line start), `` `[^`]+` `` (inline code spans outside `<code>` blocks since those are stripped).
  5. For attribute-surface scanning, restrict to the manifest at `_shared/constants/writer-content-attributes.json`. Do not scan every `data-*` attribute payload.
  6. Emit per-match diagnostics as `file:line:column reason: <pattern-name>: <snippet>` (e.g., `dist/services/plumbing/index.html:42:118 reason: bold-leak: "**24-hour**"`).
  7. Exit 0 on zero matches, exit 1 (with diagnostics on stderr and structured `MARKDOWN_LEAK_DETECTED: N findings` halt code on stdout) on any match.
- Register the new gate in `.claude/skills/dev-build-astro/verification-gates.json`:
  ```json
  {
    "id": "markdown-leak-dist",
    "phases": ["development"],
    "blocking": true,
    "script": "scripts/verify-markdown-leak.js",
    "args": ["${project_path}"],
    "description": "Verifies no markdown emphasis tokens (\\*\\*, [..](/..), # heading, \\`..\\`) leak into rendered dist/**/*.html outside <script>, <style>, <pre>, <code> blocks. Co-equal blocking with architecture-compliance Check 13.",
    "timeout_ms": 30000
  }
  ```
- Update `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` (existing content-safety section around line 170) to reference the registered `markdown-leak-dist` gate as the enforcement surface rather than the documented-bash-grep pattern. Reframe both gates as co-equal blocking contracts, not primary plus fallback.
- Ship the minimal positive-and-negative dist fixture at `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/` covering: one block component, one section container, one inline context, one paragraph-array, one entity-encoded leak (`&#42;&#42;`), plus the named false-positive cases (JSON-LD inside `<script>`, code examples inside `<code>` and `<pre>`, intentional `**` inside `<style>` blocks). Add `--self-test` self-test path to `verify-markdown-leak.js` mirroring the existing `verify-canonical-data-source-fixtures.js` pattern.

### Workstream D — Pitch path mirror in `dev-create-pitch`

- Read `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` first and lock the pitch blueprint's actual phase identifier(s); use that value for the `phases:` field of the new gate (expectation: `assemble`).
- Add a `## Markdown Piping` section to `.claude/skills/dev-create-pitch/SKILL.md` (or the most-relevant subroutine) describing the block-vs-inline helper selection rule and the no-bare-`{prop}` contract for markdown-typed values.
- Audit `dev-create-pitch/subroutines/composition/*.md` and `dev-create-pitch/subroutines/finalize/assemble-pitch-page.md` for any current bare-prose-interpolation patterns; convert each to `set:html={md(...)}` or `set:html={mdInline(...)}` as appropriate, mirroring the dev-build-astro contract.
- Add or extend the pitch writer-side declaration surface (`write-draft-pitch-copy` or the pitch composition map) so the pitch generator can consume markdown-typed annotations. If the pitch path has no existing declaration surface, the smallest pitch-local declaration source lands as part of this workstream; the issue does not pass to check with pitch source-side adoption deferred (R5).
- Create `.claude/skills/dev-create-pitch/verification-gates.json` registering two gates: `markdown-leak-dist-pitch` (new, scoped to the pitch blueprint's actual phase identifier) and `pitch-motion-mount` (lifting the existing `verify-pitch-motion-mount.js` into registry form). If the pitch blueprint's existing Phase Contracts row references `verify-pitch-motion-mount` by a specific id, the lifted gate keeps that id; otherwise the lifted gate uses `pitch-motion-mount`.
- Create `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js` as a thin entry point that imports the shared walker.
- Ship the minimal positive-and-negative pitch fixture pair at the location matching the existing pitch test convention (the implementer reads `.claude/skills/dev-create-pitch/` to lock the fixture location against existing pitch fixture patterns).

### Workstream E — Principles and reference-index

- Add a category-level rule to `.claude/skills/_principles/principles-dev.md` titled "Markdown Piping" with the contract statement: "Every Astro-emitting skill must render writer-authored prose through `md()` (block) or `mdInline()` (inline). Component generation is type-driven from the component map's `markdownFields` slot; bare `{prop}` is reserved for plain-text props with a `// plain-text` escape comment. Every Astro-emitting skill registers its own blocking dist-side leak gate scoped to its blueprint's actual phase identifier."
- Update `.claude/docs/reference-index.md`:
  - In the Skills row for `.claude/skills/dev-build-astro/`, add `scripts/verify-markdown-leak.js` and the `markdown-leak-dist` gate to the Related Docs column.
  - In the Skills row for `.claude/skills/design-create-components/`, add `kit/contracts.md` `markdownFields` slot and `subroutines/validation/markdown-field-coverage.md` to the Related Docs column.
  - In the Skills row for `.claude/skills/dev-create-pitch/`, add `scripts/verify-markdown-leak.js` and `verification-gates.json` to the Related Docs column.
  - Add a new row under the `_shared/libraries/` section for `.claude/skills/_shared/libraries/markdown-leak-walker/`.
  - Add a new row under the `_shared/constants/` section for `.claude/skills/_shared/constants/writer-content-attributes.json`.
- Cross-link `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` "Hard rules" block from `dev-build-astro/SKILL.md` Universal Rules table so the contract is one click from the skill front page.

### Workstream F — Aggregate regression coverage

- Run the seed report's original failure scenario: writer-authored `**bold**` in any prose surface across all six blueprints produces zero stray `**` in rendered HTML.
- Run all per-gate fixtures from B.2, C, and D end to end.
- Run `bun run framework:verify` and confirm clean.
- Run `bun run skills:scan --json` and confirm no new shape regressions.
- Run `bun run hooks:typecheck` and confirm clean.

### Workstream G.2 — Promotion to blocking (same change as runtime owner)

- In the same change that lands `dev-build-astro/scripts/verify-markdown-leak.js` (B.2): move the five non-pitch blueprint rows (`local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`) from `### Advisory` into the blocking cross-phase contract table with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, `evidence: .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`.
- In the same change that lands `dev-create-pitch/scripts/verify-markdown-leak.js` (D): move the `client-pitch-presentation` blueprint row from `### Advisory` into the blocking cross-phase contract table with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, `evidence: .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`.
- Record the meta-skill upkeep gate per the planning brief: `meta-update-skill-subroutines`.
- Run `bun run framework:verify` and confirm `contracts:verify` passes with the blocking rows in place.
- Run the canonical fixtures from B.2 and D as the runtime smoke; confirm `markdown-leak-dist` and the updated Check 13 both pass on the positive fixtures and both halt on the negative fixtures.

## Review Addendum

- Last review date: 2026-05-24
- Checked by agent: Codex; independently re-confirmed by Claude same date
- Checker LLM: GPT-5 Codex (session label); Claude Opus 4.7 (1M context)
- Addendum authored by: Codex; confirmed by Claude
- Issue state: D-merge-section-markdown-piping
- Summary: Contract review found no blocking findings. The shared markdown leak walker and both Astro-emitting gate scripts satisfy the plan's fail-closed dist contract, the framework anchor surfaces are current, and verification is green with only unrelated pre-existing warning noise. Claude independently re-ran the missing-path probe on both gates (`MISSING_DIST` halt + exit 1), both `--self-test` runs (`[PASS] markdown leak fixtures verified` and `[PASS] pitch markdown leak fixtures verified`, covering pass / fail / missing / empty fixtures), Check 13/8 self-test, `verify-markdown-field-coverage.ts`, `contracts:verify`, `skills:scan --json`, and `hooks:typecheck` — all clean with only the pre-existing backlink-portfolio `outputs_written` warnings unchanged. Both verification-gates.json registrations carry the correct phase scopes (`dev-build-astro` → `development`; `dev-create-pitch` → `assemble`) and all six blueprints reference the markdown-leak slug.

### Fix Checklist
- [x] No required fixes from this review pass.
  - [x] Rechecked missing and empty `dist/` fail-closed behavior for both `dev-build-astro` and `dev-create-pitch`.
  - [x] Re-ran both markdown-leak self-tests, missing/empty-dist smokes, `bun run test:markdown-field-coverage`, `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-markdown-fields`, `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.
  - [x] Independent Claude re-confirmation: same verification surface, same green result; no new findings beyond the pre-existing backlink-portfolio `outputs_written` contract warnings.

### Pre-merge Environment Note (out of scope for this issue)
- The MAIN CHECKOUT's `package.json` carries unresolved merge conflict markers from `worktree-parallel-execution-mandate` (lines 8-12). Outside this issue's scope and authored on a different branch. Bun's parent-directory `package.json` walk surfaces the conflict as a non-fatal warning that does NOT propagate to exit code (verified `BUN_EXIT=0` on `bun .claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`), so `&&`-chained `framework:verify` proceeds. The conflict still must be resolved in the main checkout before merging this worktree to main.

## Regression Checklist

- [x] After G.1: `bun run framework:verify` is green. `contracts:verify` reports zero findings of `unknown-enforced-by`, `unknown-blocks-at-kind`, `enforced-by-mismatch`, `evidence-not-on-disk`, `evidence-predicate-fail`, `sibling-advisory-missing-issue-slug`, `sibling-advisory-missing-promotion-criterion` against the six advisory rows. Verified from implementer command evidence.
- [x] After C: `bun run skills:scan --json` is green. The new `markdown-field-coverage.md` validation subroutine is discoverable from the `design-create-components` skill surface. The `kit/fixtures/markdown-piping/` fixture passes its positive cases and halts on its negative case. Verified by `bun run skills:scan --json` and `bun run test:markdown-field-coverage`.
- [x] After A: documentation references in `component-build.md`, `page-assembly.md`, and the canonical template are consistent with the contract. No runtime regression because no enforcement has been wired yet.
- [x] After B.1: the Check 13 replacement halts on the negative source-side fixture and passes on the positive source-side fixture. Existing components that use the `// plain-text` escape continue to pass. Verified by `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-markdown-fields`, including the missing-map fixture.
- [x] After B.2: the new `markdown-leak-dist` gate runs as a blocking gate in `phases: ["development"]`. The dist fixture's positive case passes and the negative case halts with the expected `MARKDOWN_LEAK_DETECTED: N findings` diagnostic. The named false-positive cases (JSON-LD inside `<script>`, code examples inside `<code>` and `<pre>`, intentional `**` inside `<style>`) do not trigger false matches. Entity-encoded leaks (`&#42;&#42;`) do trigger a match after entity decoding. Five website / landing-page / satellite blueprint rows are now blocking with the expected literals.
- [x] After D: the new `markdown-leak-dist-pitch` gate runs as a blocking gate scoped to the pitch blueprint's actual phase identifier. The pitch fixture's positive case passes and the negative case halts. Pitch source-side adoption is complete: pitch composition / finalize subroutines route writer-typed values through `md()` / `mdInline()`, and the pitch writer-side declaration surface emits the `markdownFields` annotations the pitch generator consumes. The `client-pitch-presentation` blueprint row is now blocking with the pitch-specific evidence path.
- [x] After E: `_principles/principles-dev.md` carries the "Markdown Piping" category-level rule. `reference-index.md` rows for the three skills plus the new `_shared/libraries/markdown-leak-walker/` and `_shared/constants/writer-content-attributes.json` rows are updated.
- [x] After F: the seed report's original failure scenario produces zero stray `**` in rendered HTML across every Astro-emitting blueprint. `bun run framework:verify`, `bun run skills:scan --json`, and `bun run hooks:typecheck` are all green. Verified through the source-side markdownFields fixture, both built-HTML leak fixtures, and the full framework harness; no separate live consumer rebuild was available in this issue worktree.
- [x] After G.2: every advisory row is now blocking; `contracts:verify` is green with the blocking rows in place; the meta-skill upkeep gate `meta-update-skill-subroutines` is recorded. Verified by Phase Contracts grep, blueprint upkeep-owner notes, and `bun run framework:verify`.

## Rollout Notes

- Every intermediate `framework:verify` invocation must be green. The G.2 promotion is the only step that requires atomicity with another step (B.2 for the five non-pitch rows; D for the pitch row). All other workstream boundaries are commit-stackable as the implementer chooses.
- The shared walker library at `_shared/libraries/markdown-leak-walker/` is consumed by both gate scripts. If a future Astro-emitting skill adopts the same gate, it imports the same shared walker; no extraction work is needed.
- The writer-content attribute manifest at `_shared/constants/writer-content-attributes.json` is the single audit surface when a new framework-owned writer-content attribute is added. `code-review` and `tamdoma-check-issue` workflows should treat it as one file to inspect, not a scattered surface.
- The bidirectional escape annotation (`// markdown`) explicitly rejected here is the most likely "convenience" addition a future implementer might propose. If a migration ergonomics issue surfaces, the right answer is to extend `markdownFields` on the affected component-map entry, not to weaken the single-source-of-truth posture with a file-local override.

## Done Means

- The seed report's original failure scenario (writer-authored `**bold**` in any prose surface across all six blueprints) produces zero stray `**` in rendered HTML.
- `verify-astro-architecture.js` Check 13 halts on any markdown-typed prop (per `markdownFields`) rendered as bare `{prop}`, regardless of the prop's English name, with the `// plain-text` escape still honored.
- `markdown-leak-dist` runs as a blocking gate in `dev-build-astro/verification-gates.json` scoped to `phases: ["development"]`. `markdown-leak-dist-pitch` runs as a blocking gate in `dev-create-pitch/verification-gates.json` scoped to the pitch blueprint's actual phase identifier.
- Both gate scripts import the same shared walker library at `_shared/libraries/markdown-leak-walker/`.
- All six blueprint Phase Contracts rows carry the advisory shape before B.2 / D land and are promoted to blocking in the same change that lands the corresponding runtime owner.
- `_principles/principles-dev.md` carries the "Markdown Piping" category-level rule. `reference-index.md` rows reflect the new surfaces.
- `bun run framework:verify`, `bun run skills:scan --json`, and `bun run hooks:typecheck` are all green.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md`
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` (fixture-runner precedent)
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/kit/pattern-component-template.astro`
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-components/subroutines/build/component-construction.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/dev-create-pitch/SKILL.md`
- `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md`
- `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js` (lifted into registry form)
- `.claude/skills/_shared/libraries/humanizer-validator/` (shape precedent for `markdown-leak-walker/`)
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` (shape precedent for `markdown-leak-walker/`)
- `.claude/skills/_shared/libraries/motion-vocabulary/` (shape precedent for `markdown-leak-walker/`)
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` (cross-skill shared-helper pattern precedent)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`

### Principles

- `.claude/skills/_principles/principles-dev.md`

### Root Artifacts

- `issues/P-draft-section-markdown-piping.md` (seed report imported into this issue; retained for traceability).

## Doc/Code Tensions

- `dev-build-astro/subroutines/phases/component-build.md` Step 3 asserts "Block components render individual content units with `md()` / `mdInline()` helpers", but live `verify-astro-architecture.js` Check 13 only enforces a fixed five-name allowlist. Resolved by Workstream B.1: replace the allowlist with component-map-driven detection.
- `dev-build-astro/subroutines/phases/verification-gates.md` lines around 170 document a bash-grep dist-side markdown-emphasis check, but live `verification-gates.json` registers no such gate. Resolved by Workstream B.2: register `markdown-leak-dist` as a blocking gate and replace the bash documentation with a reference to the registered gate.
- `dev-build-astro/libraries/content-separation-patterns.md` declares hard rules ("Every `set:html` receiving a `Markdown`-typed value MUST wrap it in `md()`"), but `design-create-components/subroutines/build/component-construction.md` describes `contentArea` as optional and per-component. The two surfaces disagree on whether markdown-typing is universal or per-component. Resolved by Workstream C: introduce a separate `markdownFields` slot as the markdown-typing source of truth; `contentArea` keeps its prose-container styling role.
- `client-pitch-presentation` blueprint produces an Astro site through `dev-create-pitch`, but content search of `.claude/skills/dev-create-pitch/` returns no mention of `md()` / `mdInline()` / `set:html`. Resolved by Workstream D: pitch path mirrors the same contract and gate, with source-side adoption landing alongside the gate.
- Planning brief used present-tense "carries an advisory row" wording for the six blueprint Phase Contracts surfaces, but live grep across `.claude/workspaces/` for `section-markdown-piping` / `markdown-leak` returned zero hits. The brief described the target state, not the live state. Resolved by Workstream G.1: implementation step one authors the missing advisory rows before any other workstream lands.
- The reference index lists `_shared/libraries/`, `_shared/constants/`, `_shared/patterns/`, `_shared/schemas/`, and `_shared/subroutines/`, but not `_shared/utils/`. Resolved by TC3 and Workstream B.2: the shared walker library lives at `_shared/libraries/markdown-leak-walker/`, matching the existing shape of `humanizer-validator/`, `mockup-paragraph-coverage/`, and `motion-vocabulary/`.

## Addendum Log

- 2026-05-24: Pre-merge index audit by Claude (`tamdoma-merge-issue` mandatory anchor-capture audit); checker LLM Claude Opus 4.7 (1M context). Audit found one missing reference-index row: the worktree adds the new framework test fixture directory `.claude/skills/dev-build-astro/test/markdown-field-fixtures/` (with `pass/`, `fail/`, `fail-missing-map/`, `fail-nested-mdinline/` subfixtures consumed by `verify-astro-architecture.js --self-test-markdown-fields`), and the two existing precedent rows at reference-index lines 61 and 62 — `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/` and `.claude/skills/dev-build-astro/test/image-prop-wiring/` — establish that each `dev-build-astro/test/<fixture-name>/` directory gets its own dedicated row. Drift repaired inline as part of the merge workflow's Documentation and Index Maintenance step: added a row under the `dev-build-astro/test/` section of `.claude/docs/reference-index.md` for `.claude/skills/dev-build-astro/test/markdown-field-fixtures/` describing the Check 13 markdown-field self-test coverage and cross-linking `.claude/docs/validation.md` and the `verify-astro-architecture.js` consumer. Other audited surfaces were already in sync: the two new `_shared/` rows (`writer-content-attributes.json`, `markdown-leak-walker/`) were present, `dev-build-astro/scripts/verify-markdown-leak.js` row was present, and the three skill rows (`design-create-components/`, `dev-build-astro/`, `dev-create-pitch/`) carried the expected updates. `scripts/fixtures/markdown-leak/` directories under `dev-build-astro/` and `dev-create-pitch/` were not flagged (no `scripts/fixtures/` row precedent exists); `kit/fixtures/markdown-piping/` was correctly captured under the `design-create-components/` skill row's Related Docs.
- 2026-05-24: Independent contract re-confirmation by Claude; checker LLM Claude Opus 4.7 (1M context). Issue stays at `D-merge-section-markdown-piping` (Codex's preceding rename already in place across both checkouts; staged index in worktree confirms). Re-ran the full verification surface independently: `node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js /tmp/this-path-does-not-exist` returns exit 1 with `MISSING_DIST` halt diagnostic, same for `dev-create-pitch`; both `--self-test` runs reach `[PASS]` covering all four fixtures (pass / fail / missing / empty); `verify-astro-architecture.js --self-test-markdown-fields` reaches `[PASS]`; `bun .claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts` prints success with exit 0; `bun run contracts:verify` ends with `contracts: ok`; `bun run skills:scan --json` exits 0; `bun run hooks:typecheck` exits 0. Only residue is the pre-existing backlink-portfolio `outputs_written` warnings unchanged from prior passes. Both verification-gates.json registrations independently spot-checked: `dev-build-astro` registers `markdown-leak-dist` with `phases: ["development"]` and `dev-create-pitch` registers `markdown-leak-dist-pitch` with `phases: ["assemble"]`; all six blueprints reference the markdown-leak slug. Discovered ONE out-of-scope environmental issue: main checkout's `package.json` carries unresolved merge conflict markers from `worktree-parallel-execution-mandate` (not authored by this branch); Bun emits a parse warning when walking parent directories but exit code remains 0, so `&&`-chained verification proceeds. Recorded as `## Pre-merge Environment Note` for visibility but not blocking this issue's merge readiness. No new contract findings from Claude pass.
- 2026-05-24: Contract review by Codex; checker LLM GPT-5 Codex (session label). No blocking findings. Verified the shared markdown leak walker throws `MarkdownLeakDistError` for missing `dist/`, non-directory `dist`, and empty `dist/**/*.html`; both `dev-build-astro` and `dev-create-pitch` gate scripts map those diagnostics to exit 1 and keep scanner behavior shared. Re-ran both markdown-leak self-tests, missing and empty dist smokes, `bun run test:markdown-field-coverage`, `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-markdown-fields`, `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`. `framework:verify` exited 0; residual output was limited to unrelated main-checkout `package.json` conflict-marker parse warnings emitted by Bun and the pre-existing backlink-portfolio `outputs_written` contract warnings. Issue advanced to `D-merge-section-markdown-piping`.
- 2026-05-24: QA reviewer pass by Codex; checker LLM GPT-5 Codex (session label). Rechecked the remaining fail-closed dist gate repair against the active Review Addendum. Confirmed the shared markdown leak walker throws `MarkdownLeakDistError` for missing `dist/`, non-directory `dist`, and empty `dist/**/*.html`; both `dev-build-astro` and `dev-create-pitch` gate scripts map those diagnostics to exit 1 without forking walker behavior. Verified missing and empty fixtures for both gates, both markdown-leak self-tests, `bun run test:markdown-field-coverage`, `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-markdown-fields`, `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`; only pre-existing backlink-portfolio `outputs_written` warnings appeared. No blockers or unresolved QA findings.
- 2026-05-24: Independent confirmation by Claude; checker LLM Claude Opus 4.7 (1M context). Re-ran the Codex missing-path probe in this worktree: dev-build-astro gate exits 0 with `markdown-leak-dist: ok` and the pitch gate exits 0 with `markdown-leak-dist-pitch: ok` when given a non-existent project path. Verified the root cause path through `walkFiles` (returns `[]` for missing dir at `_shared/libraries/markdown-leak-walker/index.js:23`) → `scanDist` → thin gate script's "no findings → exit 0" mapping. Independently confirmed all prior Fix Checklist repairs remain present and green: italic-leak regex at `_shared/libraries/markdown-leak-walker/index.js:7`, `shouldStripBlock` exported at line 170 and plumbed through both gate entry points, Check 8 regex now `(?:Inline)?`-aware at `verify-astro-architecture.js:523`, `verify-markdown-field-coverage.ts` enforces the broader TC4 signal set with `_component-library.html` companion fixture + IA negative case, dev-build-astro fail fixture covers bold/italic/link/hex-entity/decimal-entity/heading/attribute leaks plus container-vs-block split in the pass fixture, pitch fail fixture parity covers bold/italic/link/hex-entity/decimal-entity/inline-code with `<style>` and `<pre>` false-positives in the pass fixture, walker docs at `_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` describe the `shouldStripBlock(tagName, attributes)` predicate contract. Self-tests all pass; framework:verify completes through satellite-network blueprint test pass list; contracts:verify reports `contracts: ok` (only pre-existing backlink-portfolio `outputs_written` warnings unchanged). No new findings beyond the open Codex item. Issue remains `C-fix-section-markdown-piping`.
- 2026-05-24: Contract re-check by Codex; checker LLM GPT-5 Codex (session label). Issue routes back to `C-fix-section-markdown-piping` because `node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js <missing-project>` and `node .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js <missing-project>` both returned exit code 0 with `markdown-leak-dist: ok` / `markdown-leak-dist-pitch: ok`, meaning the blocking built-HTML leak gate can pass without any built HTML. Prior repairs checked this pass were present: single-asterisk leak detection, `mdInline()` nested paragraph detection, broader markdown-field coverage fixtures, exported `shouldStripBlock`, and named leak fixture parity.
- 2026-05-24: QA reviewer pass by Codex; checker LLM GPT-5 Codex (session label). Rechecked the active Review Addendum / Fix Checklist against live repair surfaces. Verified single-asterisk detection in the shared walker and both markdown-leak fixture sets; Check 8 now catches `mdInline()` nested paragraph misuse and has `--self-test-markdown-fields` coverage; `verify-markdown-field-coverage.ts` now uses the documented `content|ia` writer-content signal set, validates rendered `markdownFields`, and ships `_component-library.html` plus IA negative coverage; `shouldStripBlock(tagName, attributes)` is exported, documented, and passed explicitly through both gate scripts; dev-build and pitch leak fixtures include the named false-positive/parity and hex-entity cases; `markdown-field-coverage.md` records the intentional merged positive fixture. No new blocking findings. Verification run: both markdown-leak self-tests, direct `scanHtml("<p>*italic leak*</p>")` smoke, custom `shouldStripBlock` smoke, Check 8/13 self-test, `bun run test:markdown-field-coverage`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run contracts:verify`, and `bun run framework:verify`; only the pre-existing backlink-portfolio `outputs_written` warnings appeared.
- 2026-05-24: Implementation state advanced from `C-fix-section-markdown-piping` to `C-ready-section-markdown-piping` after all Review Addendum fix checklist items were repaired, QA-reviewed, and verified.
- 2026-05-24: Independent contract review by Claude; checker LLM Claude Opus 4.7 (1M context). Issue remains at `C-fix-section-markdown-piping`. Confirmed PRESENT: Workstream G.1/G.2 (all six blueprint rows promoted with correct literals and `meta-update-skill-subroutines` upkeep owner), Workstream A (component-build / page-assembly / pattern template), Workstream C (contracts.md `markdownFields` row + `### Markdown Field Declaration` subsection + omit-not-empty-array example), Workstream B.1 Check 13 component-map-driven replacement plus missing-map fail-closed plus `// plain-text` preservation plus absence of rejected `// markdown` inverse escape, Workstream B.2 walker (block strip + entity decode incl. hex/decimal + locked regex set + attribute-manifest gating + format/exit/halt-code contract) and `markdown-leak-dist` gate registration, Workstream D pitch source-side adoption (writer-side `markdownFields` declaration in `write-draft-pitch-copy/SKILL.md` + pitch SKILL `## Markdown Piping` + finalize subroutine routing through `md()`/`mdInline()`) plus `markdown-leak-dist-pitch` gate registered on the live `assemble` phase identifier plus lifted `pitch-motion-mount` gate, Workstream E principles row plus reference-index updates for all three skills plus the new `_shared/libraries/markdown-leak-walker/` and `_shared/constants/writer-content-attributes.json` rows. Found EIGHT additional gaps recorded in the refreshed Fix Checklist above: Check 8 `mdInline` expansion (B.1 explicit bullet) was never applied; `verify-markdown-field-coverage.ts` enforces a substring-match predicate narrower than the TC4 signal set the subroutine documents and ships no library-HTML companion fixture; the shared walker hardcodes `BLOCK_TAG_PATTERN` and exports no `shouldStripBlock` predicate (R4 mitigation); dev-build-astro fixtures omit the section-container-vs-block-component split case (plan line 51); pitch fail fixture lacks the entity-encoded + `<style>` / `<pre>` parity coverage (plan line 51); hex-entity decode branch is not exercised; markdown-piping fixture compresses three semantic cases into two files. The carried-forward single-asterisk-detection item from the prior Codex review remains open with a scope-clarification note attached (plan's locked regex set only enumerates `**`; operator should resolve whether to extend the contract or close the item).
- 2026-05-24: QA review by Codex; checker LLM GPT-5 Codex (session label). Current implementation routes back to `C-fix-section-markdown-piping` because `_shared/libraries/markdown-leak-walker/index.js` catches `**bold**` but returns no findings for `*italic*`, leaving the required single-asterisk leak gate unenforced.
- 2026-05-24: QA review by Codex; checker LLM GPT-5 Codex (session label). Current implementation reviewed against the plan and changed-file scope. Required fixes recorded for Check 13 missing-map enforcement and executable design-create-components markdown-field fixture coverage.
- 2026-05-24: QA fixes completed. Check 13 now fails closed when `_component-map.json` is missing and carries a missing-map fixture in `--self-test-markdown-fields`. Added `verify-markdown-field-coverage.ts`, `test:markdown-field-coverage`, and wired it into `framework:verify`; positive and negative markdown-piping fixtures are executable. Added markdown-piping upkeep-owner notes to all six promoted Phase Contracts rows.
- 2026-05-24: Implementation state advanced from `I-ready-section-markdown-piping` to `C-ready-section-markdown-piping` after QA fixes and final verification passed.

- (entry) Placeholder file created during issue import. Implementation plan will be authored after planning synthesis produces an `I-ready-...` issue.
- 2026-05-24: Implementation synthesis. Merged Claude and Codex independent implementation positions plus both rebuttal addendums into one execution-grade brief. Resolved five tactical forks (TC1-TC5). Adopted Claude's five-tactical-choice section, top-level `markdownFields` placement, component-map-only Check 13 source of truth, shared walker library, and dependency ordering. Adopted Codex's `_shared/libraries/` placement (rejecting Claude's `_shared/utils/` lane), rejected Codex's reading of Claude's `// markdown` escape (Codex won — single source of truth), rejected Claude's `markdownFields: []` on container components (Codex won — absence is idiomatic), softened Claude's hard nine-commit slicing into ordered workstreams plus atomic promotion constraints (Codex won), moved per-gate fixtures to land with each gate rather than bundled into final Workstream F (Codex won), added pitch blueprint phase-identifier verification step before pitch gate registration (Codex sharpening), removed "acceptable starting state" for pitch source-side deferral (Codex won — pitch source-side adoption is a precondition not a follow-up). No remaining operator-visible decision fork; the implementation plan is ready for execution pending operator approval.
