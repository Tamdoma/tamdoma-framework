# Position

The planning synthesis (`planning/plan.md` `## Decision`) is fully resolved on the six policy questions; the implementation phase must now lock in five tactical choices the planning brief explicitly deferred, sequence the seven workstreams against the live host codebase, and produce an `implementation/plan.md` that reads as an ordered execution contract rather than a re-statement of planning intent.

Independent implementation position summary (consumed without reading `implementation/codex.md`):

- The `markdownFields` slot belongs as a **top-level key on each component-map entry**, sibling to `astroComponent`, `status`, `category`, `contentArea`. It is not nested under a new `render` or `dataTypes` envelope, and it is not deferred to a sibling `*.types.ts` file emitted by `content-extraction.md`. Reasoning grounded below in (`.claude/skills/design-create-components/kit/contracts.md`).
- The Check 13 replacement reads `markdownFields` directly from the parsed component-map and from the per-block composition entries already materialized by `dev-build-astro/subroutines/phases/content-extraction.md`. No new schema is added to the data files; the existing component-map authority is the single source of truth (`.claude/skills/dev-build-astro/subroutines/phases/component-build.md`).
- The dist-side leak verifier is registered as a fourth blocking gate in the existing `verification-gates.json`, scoped to `phases: ["development"]`, sharing the same `${project_path}` substitution the three existing gates already use. No new gate-registry primitive is introduced (`.claude/skills/dev-build-astro/verification-gates.json`).
- The pitch path gets its **own** `dev-create-pitch/verification-gates.json` plus a sibling `scripts/verify-markdown-leak.js` rather than an extension of the `dev-build-astro` registry to scan pitch output. This preserves the framework's one-skill-one-gate-registry convention (`.claude/workflow/skill-shape-contract.md`) and avoids cross-skill ownership leakage; the shared regex and HTML-walker logic lives in a new shared library at `.claude/skills/_shared/utils/markdown-leak-walker.{js,ts}` consumed by both gate scripts.
- The seven workstreams execute in the dependency order **G → C → A → B → D → E → F**, with explicit gate-promotion atomicity: Workstream G's advisory rows land as commit one, then Workstreams C-F land before the Workstream G promotion-to-blocking commit. This keeps every intermediate commit `contracts:verify`-green (`.claude/workflow/scripts/contracts-verify.ts`).

# Recommended Direction

## Five tactical choices (independent answers)

### TC1. `markdownFields` placement — top-level entry key

The component-map entry already carries three top-level keys with semantic meaning that drive downstream behavior: `astroComponent` (file binding), `status` (build authority), `contentArea` (prose-container styling). `markdownFields: string[]` belongs in that same dimension because, like `contentArea`, it tells the dev skill *how to render* the component's props (`.claude/skills/design-create-components/kit/contracts.md`).

The live `contracts.md` lines 195–206 already advertise that the entry table is the authoritative discoverable surface for component-level metadata fields. Nesting `markdownFields` under a new envelope key (`render`, `dataTypes`) would (a) duplicate the discovery dimension `contentArea` already occupies at the top level and (b) force every consumer (`dev-build-astro`, the Check 13 replacement, `design-create-components` validation) to walk an extra level for what is conceptually one declarative bit per prop.

Deferring the declaration to a sibling `*.types.ts` file emitted by `content-extraction.md` was the third option on the table. It is rejected because the writer-to-component contract is owned by `design-create-components` (the authoring surface for the component shape), not by `dev-build-astro` (the consumer that reads the shape). Placing the slot in the type-emission path inverts the producer/consumer relationship the live skill split already encodes (`.claude/skills/design-create-components/SKILL.md`).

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

For section containers that hold `blocks[]`, `markdownFields` lists the markdown-typed keys on each block's shape (because the section iterates and renders each block's prop), not on the section itself. The validation rule in `design-create-components/subroutines/validation/visual-validation.md` (or a new validation subroutine — see TC4) enforces presence keyed on writer-content rendering, not on `contentArea` presence (`.claude/skills/design-create-components/subroutines/build/component-construction.md`).

### TC2. Check 13 source of truth — component-map only

`dev-build-astro/scripts/verify-astro-architecture.js` Check 13 reads `_component-map.json` from the resolved `componentLibraryPath` (already passed in via the existing `--component-library-path` flag at `verify-astro-architecture` line 28 of `verification-gates.json`). For each `.astro` file under `src/components/`, the verifier resolves the corresponding component-map entry by `astroComponent` path, reads its `markdownFields`, and asserts that every listed field appears as `set:html={md(field)}` or `set:html={mdInline(field)}` in the component body (with `// plain-text` escape-comment still honored for genuine plain-text overrides).

No new data-file annotation is required. The per-block composition entries already produced by `content-extraction.md` Mode A are the runtime payload; the component-map's `markdownFields` is the static contract the verifier reads to know which payload keys must be piped (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`).

Rejected sub-option: emitting a parallel `_markdown-fields.json` registry. That duplicates the component-map without adding information and requires a second discovery pass. Rejected sub-option: parsing per-prop TypeScript interface comments. That couples the verifier to a TypeScript parser and inverts the authority direction (component-map is the contract; data files are derived).

### TC3. Pitch path — own `verification-gates.json`, shared walker library

`dev-create-pitch` has no `verification-gates.json` today (live `Glob` confirms zero `verification-gates*` matches under `dev-create-pitch/`). The pitch skill has exactly one verifier script today (`scripts/verify-pitch-motion-mount.js`), invoked directly from `subroutines/finalize/assemble-pitch-page.md` rather than through the gate-registry primitive.

The implementation plan should:

1. Create `dev-create-pitch/verification-gates.json` with two registered gates: `markdown-leak-dist-pitch` (new) plus `pitch-motion-mount` (lifting the existing `verify-pitch-motion-mount.js` into the registry so the pitch skill conforms to the framework's gate-registry convention).
2. Create `dev-create-pitch/scripts/verify-markdown-leak.js` that imports the shared HTML-walker logic from a new shared library and applies it to the pitch output directory (`<project_path>/dist` for the pitch Astro build).
3. Create the shared library at `.claude/skills/_shared/libraries/markdown-leak-walker.md` plus a runtime helper at `.claude/skills/_shared/utils/markdown-leak-walker.js` (or `.ts`) carrying the HTML walker, entity decoder, and regex set. Both `dev-build-astro/scripts/verify-markdown-leak.js` and `dev-create-pitch/scripts/verify-markdown-leak.js` import the same helper, eliminating logic drift between the two gates.

This honors the planning decision question 5 resolution ("per-skill enforcement for now, not a shared library") at the *gate-registration* layer while still sharing the *walker logic* through the framework's existing `_shared/` convention — exactly the pattern `_shared/subroutines/targeted/apply-change.md` already establishes (`.claude/docs/reference-index.md`).

Rejected sub-option: extending `dev-build-astro/verification-gates.json` to scan an additional pitch output directory via a second `markdown-leak-dist` entry. That would make `dev-build-astro` own pitch-side enforcement, violating the skill-ownership boundary the framework's blueprint-to-skill routing assumes (`.claude/workflow/skill-shape-contract.md`).

### TC4. `design-create-components` validation — keyed on writer-content rendering, not on `contentArea`

A new validation rule belongs in `design-create-components/subroutines/validation/visual-validation.md` (or a sibling `validation/markdown-field-coverage.md` if `visual-validation.md` is too narrowly scoped). The rule:

For each component-map entry whose `source` is `content` or `ia` *and* whose corresponding library HTML renders writer-content paragraphs (signals: presence of a `data-section` attribute paired with a `.prose-*` class, presence of `<p>` elements without literal-text-only children, presence of a slot that the composition map's `content_source` or `content_mapping` points at), assert `markdownFields` is populated.

The signal set is deliberately broader than "has `contentArea`" because the planning brief's affected components (`sla-list`, `scope-checklist`, `vertical-pain-points`) are *block* components without `contentArea`, and the validation must catch them. The block-first model for custom pages stays intact: blocks declare their markdown-typed leaf props in `markdownFields`; `contentArea` keeps its existing intentional-prose-section role (`.claude/skills/design-create-components/kit/contracts.md` lines 285–314).

HALT condition on validation failure: `MARKDOWN_FIELD_COVERAGE_FAILED: [comp_id] renders writer-content but markdownFields is absent or empty`.

### TC5. Workstream sequencing — G → C → A → B → D → E → F

The planning brief lists workstreams alphabetically (A–G) but does not lock execution order. The dependency analysis:

- **G first**: Advisory Phase Contracts rows must land before any blocking-gate work so `contracts:verify` does not fire `sibling-advisory-missing-issue-slug` or `sibling-advisory-missing-promotion-criterion` on the six blueprints during intermediate commits.
- **C before A**: Component-map `markdownFields` slot must exist before `component-build.md` can read it; `design-create-components/kit/contracts.md` and `subroutines/build/component-construction.md` are the upstream authoring surface.
- **A before B**: The Check 13 replacement (B) reads what the generator (A) wrote, so the generator-side contract lands first.
- **B before D**: Pitch path mirrors the markdown-leak verifier, but the shared walker library (extracted as part of B) must exist before D wires it into the pitch gate.
- **D before E**: Principles update (E) records the contract as a category-level standard; that update is most accurate after both Astro-emitting skills (`dev-build-astro` and `dev-create-pitch`) have adopted the contract.
- **E before F**: Regression fixtures (F) cover the now-codified contract end to end.
- **F before G's promotion-to-blocking**: The blocking-row promotion in the same commit as the runtime owner requires the fixtures to be green first so the commit lands `contracts:verify`-green and `framework:verify`-green.

The implementation plan's `## Ordered Execution Structure` section should encode this dependency graph, not the alphabetical workstream labels.

## Verifier behaviour contract (Workstream B implementation detail)

The leak verifier (`dev-build-astro/scripts/verify-markdown-leak.js`) MUST:

1. Walk `<project_path>/dist/**/*.html` (resolved with the existing `walkFiles` pattern from `verify-astro-architecture.js`).
2. For each HTML file, parse with the existing DOM tooling if `dev-build-astro`'s npm closure already provides one; if absent, prefer a lightweight regex-based block-stripper to avoid adding a new dependency.
3. Strip `<script>`, `<style>`, `<pre>`, `<code>` element bodies entirely before matching (their content is intentionally machine-payload or example-payload).
4. Decode HTML entities (`&amp;`, `&#42;`, `&quot;`, `&#x2A;`, etc.) on the remaining text using the standard entity table before regex matching, so encoded forms of `**` don't slip past `\*\*\w`.
5. Apply the leak regex set: `\*\*[^\s*]|[^\s*]\*\*` (bold markers adjacent to non-whitespace, excluding empty bold), `\[[^\]]+\]\(/[^)]+\)` (markdown link syntax), `^\s*#{1,4}\s+\S` (heading markers at line start), `` `[^`]+` `` (inline code spans — but only outside `<code>` blocks since those are stripped).
6. For attribute-surface scanning, restrict to framework-declared writer-content attributes only (per the planning rebuttal sharpening): `alt`, `title`, `aria-label`, plus a manifest of `data-*` attributes declared in `.claude/skills/_shared/constants/writer-content-attributes.json` (new file). Do not scan every `data-*` attribute payload (`.claude/docs/validation.md`).
7. Emit per-match diagnostics as `file:line:column reason: <pattern-name>: <snippet>` (e.g., `dist/services/plumbing/index.html:42:118 reason: bold-leak: "**24-hour**"`).
8. Exit 0 on zero matches, exit 1 (with the diagnostics on stderr and a structured `MARKDOWN_LEAK_DETECTED: N findings` halt code on stdout) on any match.

## Phase Contracts row literals

Workstream G's six advisory rows MUST carry the exact literals the planning synthesis locked in (`planning/plan.md` `## Decision` and `## Acceptance Criteria`). Per `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`:

- `enforced_by: skill-gate-script`
- `blocks_at_kind: skill-gate-script`
- `evidence: .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`

The advisory-row stage (before runtime owner lands) populates the row in the blueprint's `### Advisory` table with `reason_blocking_not_owned: owner created by issue P-draft-section-markdown-piping. Promotion criterion: Runtime owner lands when markdown-typed fields pipe through the renderer and the built-HTML markdown-leak gate is wired into the build verification lane.` The promotion-to-blocking stage (same commit as the runtime owner) moves the row into the blueprint's blocking cross-phase contract table with the above literals.

The `evidencePredicate` for `skill-gate-script` at `contracts-verify.ts` line 224 requires the evidence path to match `^\.claude\/skills\/[a-z][a-z0-9-]+\/(scripts|test)\//` — `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` satisfies that. For the pitch-side blueprint row, the evidence path would be `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`, which also satisfies the predicate (`.claude/workflow/scripts/contracts-verify.ts`).

# Risks

## R1 — `markdownFields` placement at top-level may stress `contracts.md` ordering / discovery

`contracts.md` already lists `contentArea` as a top-level optional field on every component-map entry. Adding `markdownFields` as a second top-level rendering-typed field is correct conceptually but means the `contracts.md` entry table now carries two top-level "how to render" fields, which can confuse first-time skill authors into wondering whether `markdownFields` belongs inside `contentArea`. Mitigation: the `contracts.md` table row description for `markdownFields` explicitly contrasts it against `contentArea` ("`markdownFields` declares the markdown-typed props on this component's interface; `contentArea` declares the prose-container styling for the long-form-prose exception path. They are independent and may both be present, both absent, or one present without the other.") (`.claude/skills/design-create-components/kit/contracts.md`).

## R2 — Section-container `markdownFields` semantics ambiguity

For container components that render `blocks[]`, the question is whether `markdownFields` lists the section's own props (none, typically) or the block-shape props (one or more). My position: section containers declare `markdownFields: []` (empty array) and the block components carry the real declarations on their own entries. The Check 13 replacement walks each component's `markdownFields` against the props rendered *in that component file*, not across child components. Mitigation: an explicit example in `contracts.md` showing a section container with empty `markdownFields` and a sibling block component with a populated one.

## R3 — Existing components already render bare `{prop}` for plain-text fields

Check 13's existing `// plain-text` escape-comment honoring (`verify-astro-architecture.js` line 805) is the safety valve for components that intentionally render plain-text props. The Check 13 replacement must preserve this escape so the migration does not force every existing component file to adopt new comment annotations. Mitigation: the replacement keeps the `// plain-text` escape and adds a new `// markdown` annotation for the inverse case (a prop not listed in `markdownFields` that the author wants to render through `md()` anyway — rare, but possible during migration). Both annotations are file-local overrides on top of the component-map's authoritative declaration.

## R4 — Shared walker library coupling between two skills

Putting the HTML-walker logic in `_shared/utils/markdown-leak-walker.{js,ts}` means both `dev-build-astro` and `dev-create-pitch` import from the same file. If one skill's regex needs evolve (e.g., the pitch skill wants to allow `**` inside intentional pitch-emphasis blocks that a future writer skill produces), the change has to be coordinated. Mitigation: the shared library exports a configurable predicate (`shouldStripBlock(tagName, attributes)`) so each skill can pass its own block-stripping rule without forking the regex set.

## R5 — Pitch path adoption sequence risk

Workstream D wires the pitch leak verifier, but `dev-create-pitch` has no current `md()` / `mdInline()` adoption. The leak verifier will catch literal `**` tokens in pitch output even before the pitch source-side contract is adopted, which is the planning brief's stated intent — but it means the pitch path may show as failing in the first commit that wires the gate, before Workstream D's source-side adoption lands. Mitigation: Workstream D's source-side adoption (`dev-create-pitch` subroutine updates) lands in the same commit as the pitch gate registration, so the pitch path goes from "no contract" directly to "both source-side contract and dist-side gate, both passing on the canonical fixture."

## R6 — Implementation commit order vs `contracts:verify` greenness

Every intermediate commit during the implementation must keep `contracts:verify` green. The risk is a commit that adds the advisory row without the issue-slug reference (G) or that adds the blocking-row promotion before the runtime owner exists. Mitigation: the planning brief already locks the literals; the implementation plan's checklist explicitly carries the `## Acceptance Criteria` `contracts:verify` finding list (`unknown-enforced-by`, `unknown-blocks-at-kind`, `enforced-by-mismatch`, `evidence-not-on-disk`, `evidence-predicate-fail`, `sibling-advisory-missing-issue-slug`, `sibling-advisory-missing-promotion-criterion`) as the per-commit verification gate (`.claude/workflow/scripts/contracts-verify.ts`).

## R7 — Fixture surface size

Workstream F's fixtures must exercise both positive (correctly piped → gate passes) and negative (bare `{prop}` → gate fails) paths for at least one block component, one section container, one inline context, one paragraph-array, and one entity-encoded leak. The fixture set should also include the false-positive cases the planning synthesis called out (JSON-LD in `<script>`, code examples in `<code>` and `<pre>`, intentional `**` inside `<style>` blocks). Mitigation: the fixture directory `dev-build-astro/scripts/fixtures/markdown-leak/` mirrors the existing `dev-build-astro/test/canonical-data-source-fixtures/` convention so the fixture-runner pattern is already established (`.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`).

# Simpler Alternative

A simpler implementation path exists if the framework is willing to relax the dependency ordering and accept a less-clean intermediate state: collapse the seven workstreams into two:

- **Simpler Pass One**: land G (advisory rows) + C (`markdownFields` slot in `contracts.md`) + B (Check 13 replacement + new dist-side gate in `dev-build-astro` only) + F (fixtures) as one stacked change, skipping A's documentation-only updates to `component-build.md` (the verifier enforces the contract; the documentation update can lag).
- **Simpler Pass Two**: land D (pitch path) + E (principles + reference-index) + the promotion-to-blocking commit for G.

The cost: intermediate commits between Pass One and Pass Two carry an asymmetric contract (`dev-build-astro` enforces it, `dev-create-pitch` doesn't), and the `_principles/principles-dev.md` codification lags the live enforcement. The advantage: half the commits, half the review surface.

I do not recommend the simpler path because the asymmetric-contract intermediate state is exactly the failure mode the planning brief's `## Decision` answer to question 6 ("blueprint coverage → skill-local gates plus Phase Contracts row promotion") was authored to prevent. The G → C → A → B → D → E → F sequence is longer but keeps every intermediate commit fully consistent.

# Checklist

The implementation plan must encode all items below in its `## Detailed Checklist` or `## Ordered Execution Structure`. Each item lists the concrete target surface, the change type, and the verification step.

### Workstream G.1 — Advisory Phase Contracts rows (commit 1)

- [ ] Add the missing advisory row to `.claude/workspaces/website/blueprints/local-business-website.md` `### Advisory` table (currently empty per live read at line 1137).
- [ ] Add the matching advisory row to `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [ ] Add the matching advisory row to `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- [ ] Add the matching advisory row to `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- [ ] Add the matching advisory row to `.claude/workspaces/seo/blueprints/satellite-network.md`.
- [ ] Add the matching advisory row to `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`.
- [ ] Each advisory row carries `reason_blocking_not_owned: owner created by issue P-draft-section-markdown-piping. Promotion criterion: Runtime owner lands when markdown-typed fields pipe through the renderer and the built-HTML markdown-leak gate is wired into the build verification lane.`
- [ ] Run `bun run framework:verify` and confirm zero `contracts:verify` findings against the six rows. Expected absence: `unknown-enforced-by`, `unknown-blocks-at-kind`, `enforced-by-mismatch`, `evidence-not-on-disk`, `evidence-predicate-fail`, `sibling-advisory-missing-issue-slug`, `sibling-advisory-missing-promotion-criterion`.

### Workstream C — `design-create-components` markdown-field declaration (commit 2)

- [ ] In `.claude/skills/design-create-components/kit/contracts.md`, add a new top-level field row for `markdownFields: string[]` in the component-map entry table (current entry table at lines 195–206). The description contrasts against `contentArea` per R1 mitigation.
- [ ] In the same `contracts.md` file, add a new subsection `### Markdown Field Declaration` after `### Content Area Schema` documenting the rule, including a populated example for `comp-block-sla-list` with `markdownFields: ["statement"]` and a section-container example with `markdownFields: []`.
- [ ] In `.claude/skills/design-create-components/subroutines/build/component-construction.md` Step 4, update the example JSON block (currently lines 102–124) to include `markdownFields` and add prose that explains when to populate it (writer-content paragraph rendering, regardless of `contentArea` presence).
- [ ] Create or update `.claude/skills/design-create-components/subroutines/validation/markdown-field-coverage.md` with the validation rule from TC4 and the HALT code `MARKDOWN_FIELD_COVERAGE_FAILED`.
- [ ] Update `verify-mockup-fidelity.js` (the existing component-map validator) to treat `markdownFields` as silently accepted (matching the existing `contentArea` posture per `contracts.md` line 257) until Workstream B's downstream consumer arrives, then re-evaluate whether `verify-mockup-fidelity.js` should enforce it directly or defer to the new `markdown-field-coverage.md` subroutine.

### Workstream A — Generator-side defaults in `dev-build-astro` (commit 3)

- [ ] In `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` Step 3, replace bullet 4 ("Block components render individual content units with `md()` / `mdInline()` helpers") with the numbered rule from the planning brief's Workstream A: every prop declared in the component-map's `markdownFields` renders as `set:html={md(prop)}` for block contexts and `set:html={mdInline(prop)}` for inline contexts; helper choice is context-driven; bare `{prop}` is reserved for plain-text props with a `// plain-text` escape comment.
- [ ] In the same file's `## Validation` block (lines 137–146), add: "Every markdown-typed prop (per component-map `markdownFields`) renders through `md()` (block) or `mdInline()` (inline); no markdown-typed prop renders as bare `{prop}` without a `// plain-text` escape."
- [ ] In `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`, document the paragraph-array iteration pattern `paragraphs.map(p => <p set:html={mdInline(p)} />)` for template pages and prose-body sections; forbid bare `{p}` iteration.
- [ ] In `.claude/skills/dev-build-astro/kit/pattern-component-template.astro` (or equivalent canonical template), add the canonical block-prose render shape with `md()` + `contentAreaClasses`.

### Workstream B.1 — Source-side gate hardening (commit 4)

- [ ] Replace `verify-astro-architecture.js` Check 13's fixed prose-prop allowlist (current line 792: `const proseProps = ['body', 'text', 'description', 'answer', 'content'];`) with type-driven detection per TC2: read each component's `markdownFields` from the parsed `_component-map.json`, resolve each `.astro` file to its map entry via `astroComponent` path, and check that every listed markdown field renders through `set:html={md(...)}` or `set:html={mdInline(...)}`.
- [ ] Preserve the existing `// plain-text` escape-comment behavior (line 805) for plain-text fields. Add a `// markdown` escape-comment for the inverse case (file-local override that pipes a prop not listed in `markdownFields`).
- [ ] Expand Check 8 (existing nested-`<p>` check) to also catch nested `<p set:html={mdInline(...)}>` when `mdInline()` is misused at block scope.
- [ ] Update Check 13's emitted message format to reference the component-map's authoritative declaration: `"Found N bare prose interpolation(s) for markdown-typed props (per component-map markdownFields) — use set:html={md()} or set:html={mdInline()}, or add a // plain-text escape comment if the prop is genuinely not markdown."`

### Workstream B.2 — Dist-side leak gate (commit 5)

- [ ] Create `.claude/skills/_shared/libraries/markdown-leak-walker.md` documenting the walker contract.
- [ ] Create `.claude/skills/_shared/utils/markdown-leak-walker.js` (or `.ts` matching the surrounding skill's runtime convention) implementing the strip-and-decode-and-match pipeline from `# Recommended Direction` "Verifier behaviour contract".
- [ ] Create `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` as a thin entry point that imports the shared walker and applies it to `<project_path>/dist/**/*.html`.
- [ ] Create the writer-content attribute manifest at `.claude/skills/_shared/constants/writer-content-attributes.json` listing the allowlisted attribute surfaces (`alt`, `title`, `aria-label`, plus any `data-*` attributes the framework declares writer-content-bearing).
- [ ] Register the new gate in `.claude/skills/dev-build-astro/verification-gates.json`:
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
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` (existing line 170 content-safety section) to reference the registered `markdown-leak-dist` gate as the enforcement surface rather than the documented-bash-grep pattern. Reframe as a co-equal blocking gate, not a fallback.

### Workstream D — Pitch path mirror in `dev-create-pitch` (commit 6)

- [ ] Add a `## Markdown Piping` section to `.claude/skills/dev-create-pitch/SKILL.md` (or the most-relevant subroutine) describing the block-vs-inline helper selection rule and the no-bare-`{prop}` contract for markdown-typed values.
- [ ] Audit `dev-create-pitch/subroutines/composition/*.md` and `dev-create-pitch/subroutines/finalize/assemble-pitch-page.md` for any current bare-prose-interpolation patterns; convert each to `set:html={md(...)}` or `set:html={mdInline(...)}` as appropriate, mirroring the dev-build-astro contract.
- [ ] Create `.claude/skills/dev-create-pitch/verification-gates.json` registering two gates: `markdown-leak-dist-pitch` (new) and `pitch-motion-mount` (lifting the existing `verify-pitch-motion-mount.js` into registry form).
- [ ] Create `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js` as a thin entry point that imports the shared walker.
- [ ] Confirm `write-draft-pitch-copy` emits markdown-typed annotations the pitch generator can consume; if it does not, the consumer-side gate becomes the only enforcement for now (which is acceptable as a starting state; full source-side adoption is a follow-up).

### Workstream E — Principles and reference-index (commit 7)

- [ ] Add a category-level rule to `.claude/skills/_principles/principles-dev.md` titled "Markdown Piping" with the contract statement from the planning brief.
- [ ] Update `.claude/docs/reference-index.md`:
  - In the Skills row for `.claude/skills/dev-build-astro/` (line 51), add `scripts/verify-markdown-leak.js` and the `markdown-leak-dist` gate to the Related Docs column.
  - In the Skills row for `.claude/skills/design-create-components/` (line 42), add `kit/contracts.md` `markdownFields` slot and `subroutines/validation/markdown-field-coverage.md` to the Related Docs column.
  - In the Skills row for `.claude/skills/dev-create-pitch/` (line 64), add `scripts/verify-markdown-leak.js` and `verification-gates.json` to the Related Docs column.
  - In the Principles section row for `principles-dev.md` (line 97), confirm it remains discoverable from each affected Astro-emitting skill row.
- [ ] Cross-link `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` "Hard rules" block from `dev-build-astro/SKILL.md` Universal Rules table so the contract is one click from the skill front page.

### Workstream F — Regression coverage (commit 8)

- [ ] Create `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/` with one canonical Astro project whose data files contain `**bold**`, `*italic*`, `[link](/x)`, `# heading`, `` `code` `` in markdown-typed fields. Include both a positive subdirectory (correctly piped → gate passes) and a negative subdirectory (bare `{prop}` → gate fails).
- [ ] Add a self-test path to `verify-markdown-leak.js` that the framework's verification harness can invoke (`--self-test` flag, mirroring the existing `verify-canonical-data-source-fixtures.js` pattern).
- [ ] Create `.claude/skills/design-create-components/kit/fixtures/markdown-piping/` exercising the `markdownFields` emission rule end-to-end against `markdown-field-coverage.md`.
- [ ] Add `bun run skills:scan --json` and `bun run hooks:typecheck` as postcondition verification steps in the implementation plan's `## Regression Checklist`.

### Workstream G.2 — Promotion to blocking (commit 9, same commit as B.2 deployment)

- [ ] Re-visit each of the six blueprint files updated in G.1. Move the row from `### Advisory` into the blocking cross-phase contract table with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, `evidence: .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` (or `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js` for the pitch blueprint).
- [ ] Record the meta-skill upkeep gate per the planning brief: `meta-update-skill-subroutines`.
- [ ] Run `bun run framework:verify` and confirm `contracts:verify` passes with the blocking rows in place.
- [ ] Run the canonical fixture from Workstream F as the runtime smoke; confirm `markdown-leak-dist` and the updated Check 13 both pass on the positive fixture and both halt on the negative fixture.

### Final verification (post-commit-9)

- [ ] `bun run framework:verify` passes cleanly.
- [ ] `bun run skills:scan --json` reports no new shape regressions.
- [ ] `bun run hooks:typecheck` passes.
- [ ] Re-running the seed report's original failure scenario (writer-authored `**bold**` in any prose surface across all six blueprints) produces zero stray `**` in rendered HTML.
- [ ] The implementation plan's `## Done Means` section is satisfied per the planning brief.

## Rebuttal Addendum

Codex's independent implementation position converges with my own on every load-bearing structural answer: implementation `plan.md` must be re-authored from the synthesized planning brief before code lands; `markdownFields: string[]` lives on the component-map entry as the single source of truth; `contentArea` stays prose-container styling; source-side Check 13 replacement and new dist-side `verify-markdown-leak.js` are co-equal blocking gates; `dev-create-pitch` is in scope from day one; Workstream G's advisory rows land before runtime code, with blocking promotion alongside the runtime owner. The convergence is wide enough that synthesis can finalize `## Decision` without operator escalation. The substantive points below sort the residual tensions in priority order (`.claude/docs/llm-context.md`).

**Concede - Codex closes the data-typings fork harder, and that closure is correct.** My Workstream B.1 checklist still carries a dual-source escape hatch: it reads `markdownFields` from the component map "or via the per-prop type annotation emitted by `content-extraction.md`". Codex's recommended direction step 4 names "component-map-driven markdown-field enforcement" with no fallback, and the position explicitly says "remove 'component map or generated data typings' as an execution fork. Generated typings can carry helpful JSDoc, but the blocking source-side verifier should read one canonical field: component-map `markdownFields`." That is the cleaner contract. Two sources mean two divergent truths under drift; one source means `_component-map.json` is the only file an implementer or future skill author has to keep correct. Synthesis should adopt the single-source posture and strip the "or via per-prop annotations" disjunction from my TC2 / Workstream B.1 prose (`.claude/skills/design-create-components/kit/contracts.md`).

**Push back - pitch gate registration shape: own `verification-gates.json` plus shared walker library, not registry extension.** Codex's recommendation 6 leaves the pitch enforcement registration shape open: "a pitch-local output scan or a shared scanner invocation that is explicitly wired into pitch assembly verification." That open framing risks the implementer choosing the wrong primitive - specifically, extending `dev-build-astro/verification-gates.json` to add a second `markdown-leak-dist` entry that scans the pitch output directory. My TC3 rejects that path explicitly because it would make `dev-build-astro` own pitch-side enforcement and violate the one-skill-one-gate-registry convention the framework's skill-shape contract assumes (`.claude/workflow/skill-shape-contract.md`). The correct shape is `dev-create-pitch/verification-gates.json` registering its own `markdown-leak-dist-pitch` gate (and lifting `verify-pitch-motion-mount.js` into registry form alongside it, since the pitch skill has zero registered gates today per a live `Glob` confirming no `verification-gates*` matches under `dev-create-pitch/`), with the shared HTML-walker logic extracted to `.claude/skills/_shared/utils/markdown-leak-walker.{js,ts}` so both gate scripts import one canonical regex set. This honors the planning decision question 5 resolution ("per-skill enforcement for now") at the registration layer while still preventing logic drift at the implementation layer - exactly the pattern `_shared/subroutines/targeted/apply-change.md` already establishes (`.claude/docs/reference-index.md`). Synthesis should lock the shape, not leave it open.

**Sharpen - the ordered execution structure must include regression fixtures (Workstream F) as a separately tracked step, not folded into Codex's eight numbered steps.** Codex's checklist mentions fixture coverage as bullet 9, but the position's eight-step ordered direction omits fixtures as a distinct workstream. The omission matters because Workstream G.2 (promotion to blocking) requires a runtime smoke that proves both gates halt on the negative fixture and pass on the positive fixture before the blueprint rows can promote. Without the fixtures landing as their own commit before G.2, the promotion-to-blocking commit cannot be `framework:verify`-green. My G → C → A → B → D → E → F → G.2 sequence encodes this dependency; Codex's G → C(`contracts.md`) → A(`dev-build-astro` docs) → Check 13 → `verify-markdown-leak.js` → D(pitch) → E(principles + reference-index) → G.2 sequence flattens F into a single bullet under the simpler-alternative section. Synthesis should adopt the eight-commit ordering with F as commit 8 (immediately before G.2 as commit 9), and the implementation plan's `## Ordered Execution Structure` should reflect that nine-commit shape (`.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` is the existing fixture-runner precedent).

**Sharpen - the implementation plan owes five tactical-choice resolutions, not just an eight-step execution sequence.** Codex frames the implementation phase as "synthesize an execution-grade `implementation/plan.md` from the planning decision before any code changes are run." That is correct but understates the work. The planning brief's `## Decision` explicitly defers an "open implementation choice (not a planning fork): the exact placement of the `markdownFields` slot inside the component-map JSON (top-level entry key vs nested under a `render` or `dataTypes` metadata key vs sibling `*.types.ts` emission from `content-extraction.md`)." That is one of five tactical choices the implementation plan must resolve - my TC1-TC5 enumerate them: (1) `markdownFields` placement, (2) Check 13 source of truth, (3) pitch gate registration shape, (4) `design-create-components` validation rule keying, (5) workstream sequencing. Codex's position resolves TC1, TC2, and TC5 implicitly through its eight-step ordering but does not name them as separate decision surfaces for the implementation plan to carry. Synthesis should adopt the explicit five-tactical-choice section so the implementation plan's reader can audit which choices were locked and why, rather than reverse-engineering them from the execution sequence (`.claude/workflow/skill-shape-contract.md`).

**Sharpen - writer-content attribute manifest needs a concrete on-disk location.** Codex's risk #4 names the broad HTML attribute scan as a noisy-failure concern, and its recommended-direction step 5 says the new gate must use "script, style, pre, and code exclusion plus entity decoding" plus visible text plus "declared writer-content-bearing attributes only" - but does not specify where the writer-content attribute declaration lives. My TC2 / Workstream B.2 proposes `.claude/skills/_shared/constants/writer-content-attributes.json` (new file) listing `alt`, `title`, `aria-label`, plus any framework-declared writer-content-bearing `data-*` attributes. That gives both gate scripts (and any future Astro-emitting skill that adopts the same gate) one canonical manifest to read, and it gives `code-review` / `tamdoma-check-issue` a single file to audit when a new framework-owned writer-content attribute is added. Synthesis should adopt the concrete manifest path; Codex's prose-level guidance is consistent with the proposal but does not lock the file location (`.claude/docs/validation.md`).

**Sharpen - fixture surface size must cover named false-positive cases, not just positive-vs-negative.** Codex's risk #5 says "the implementation needs positive and negative fixtures for both component-map enforcement and rendered-output leak detection," but the checklist bullet on fixtures says only "Add fixture coverage for a passing piped render and a failing bare render." My Workstream F lists named false-positive cases the fixtures must exercise: JSON-LD inside `<script>` blocks (must pass - intentional payload), code examples inside `<code>` and `<pre>` (must pass - intentional examples), entity-encoded leaks like `&#42;&#42;` (must fail - decoder responsibility), and section-container vs block-component split (`markdownFields: []` on container, populated array on the child block). Without the named cases, the fixture set can ship as two trivial happy/sad paths and miss the same noisy-failure surface Codex's risk #4 calls out. Synthesis should adopt the named-cases fixture spec; the underlying fixture-runner pattern is already established (`.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`).

**Sharpen - file-local escape annotations are bidirectional, not just `// plain-text`.** Codex's checklist preserves "the file-local `// plain-text` escape" implicitly by referring to Check 13's existing behavior, but does not explicitly name the inverse escape. My TC2 / Workstream B.1 calls out both: `// plain-text` (a prop listed in `markdownFields` that the author intentionally renders as bare `{prop}` - rare migration case) and `// markdown` (a prop not listed in `markdownFields` that the author intentionally renders through `md()` - also rare). Both annotations are file-local overrides on top of the component-map's authoritative declaration. The bidirectional escape preserves migration ergonomics without weakening the component-map's authority. Synthesis should encode both annotations in the Check 13 replacement contract (`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`).

**Concede - Codex's framing of the simpler-alternative rejection is the correct rationale.** Codex's simpler alternative ("only `verify-markdown-leak.js`, wire it into `dev-build-astro`, document `md()` / `mdInline()` more prominently") rejects itself for the right reason: "It catches the already-built symptom but leaves component generation and pitch assembly able to repeat the same mistake." My own simpler-alternative section reaches the same rejection but routes through the "asymmetric-contract intermediate state" framing from the planning brief's question 6. Both rejections converge; the synthesized prose should keep Codex's reason as the primary framing because it is rooted in the seed report's defect description ("the same patch was needed in 9 components, confirming the defect lives in the component-generation contract, not in any one component") and is more accessible to a future reader than the asymmetric-contract framing.

**Bottom line for synthesis.** No remaining substantive fork between Claude and Codex on the broader contract. The implementation plan synthesis should: (1) adopt my five-tactical-choice section (TC1-TC5) verbatim as the implementation plan's resolution surface; (2) lock the pitch gate shape to own `dev-create-pitch/verification-gates.json` plus shared `_shared/utils/markdown-leak-walker.{js,ts}`; (3) encode the nine-commit ordered execution sequence with regression fixtures (F) as a distinct commit before promotion-to-blocking (G.2); (4) remove the "or via per-prop annotations from content-extraction.md" disjunction from Workstream B.1 and lock the source of truth to component-map `markdownFields` only; (5) name the writer-content attribute manifest path `.claude/skills/_shared/constants/writer-content-attributes.json`; (6) specify the named false-positive cases the fixtures must exercise; (7) document the bidirectional file-local escape annotations (`// plain-text` and `// markdown`) on the Check 13 replacement. No operator-visible decision fork remains; the implementation plan can be synthesized directly into an `I-ready-...` state.

## Addendum Log

- 2026-05-24: Claude independent implementation position authored. Read `implementation/plan.md` (placeholder stub), `planning/plan.md` (synthesized brief with `## Decision` resolved on all six policy forks), `planning/claude.md` (Claude planning position + rebuttal addendum + deeper-debate response). Did not read `implementation/codex.md` per Initial Claude pass rule. Grounded in the framework reference index, live `dev-build-astro/verification-gates.json`, live `verify-astro-architecture.js` Check 13 implementation (lines 782–825), live `design-create-components/kit/contracts.md` component-map entry table (lines 195–206) and `### Content Area Schema` (lines 285–314), live `dev-build-astro/subroutines/phases/component-build.md` Step 3 (lines 95–104), live `dev-build-astro/subroutines/phases/content-extraction.md` Mode A composition-driven extraction (lines 251–278), live `dev-build-astro/libraries/content-separation-patterns.md` hard rules (lines 611–615), live `dev-create-pitch/subroutines/finalize/assemble-pitch-page.md` (15-line pitch assembler with no markdown-piping mention), live `dev-create-pitch/scripts/` (single existing script: `verify-pitch-motion-mount.js`), live `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX` for `skill-gate-script` predicate, and a live read of `.claude/workspaces/website/blueprints/local-business-website.md` `### Advisory` table (currently empty, confirming the Workstream G drift finding).
- 2026-05-24: Claude implementation rebuttal addendum authored. Read `implementation/plan.md` (placeholder), `planning/plan.md` (inherited decision context with `## Decision` resolved), `implementation/claude.md` (own independent position), `implementation/codex.md` independent position only - did not read Codex's pending rebuttal addendum per the rebuttal-pass rule. Did not invent new framework anchors; the rebuttal references the same anchors already enumerated in `planning/plan.md` `## Framework Anchors`. Convergence is wide enough that synthesis can finalize `## Decision` without operator escalation; the rebuttal sharpens placement of five locked details (single source of truth for markdown-field metadata, pitch gate registration shape, fixture-commit ordering, writer-content attribute manifest path, bidirectional file-local escape annotations) rather than opening new forks.
