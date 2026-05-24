# Planning Plan: Section Markdown Piping

## User Intent Snapshot

- **Requested change**: Make every Astro-related blueprint's component-generation step default to piping writer-authored prose through the framework's `md()` / `mdInline()` helpers, and add a deterministic verification gate that fails the build when markdown emphasis tokens leak into rendered HTML.
- **Outcome sought**: A framework consumer who runs any Astro-emitting blueprint end-to-end with writer-authored `**bold**` / `*italic*` / `[link](/x)` tokens sees `<strong>` / `<em>` / `<a>` in the final HTML across every section component that surfaces writer text, not literal `**` characters.
- **Why this matters now**: A single local-business-website project shipped 137 stray `**` tokens distributed across 26 rendered pages and 9 distinct section components (sla-list, scope-checklist, services-list-prose, legal-body, review-card-verbatim, vertical-pain-points, prose-body, city-anchor, jobsite-card). The same patch was needed in 9 components, confirming the defect lives in the component-generation contract, not in any one component. Any future project that walks `design-create-components` → `dev-build-astro`, the satellite-network path through `dev-build-astro`, or the pitch path through `dev-create-pitch` will reproduce the same regression.
- **Constraints and exclusions**:
  - Writer-side markdown emission is already correct and out of scope.
  - Consumer-project per-component patches are remediation symptoms, not the framework fix.
  - Do not add a heavier markdown processor; the existing `md()` / `mdInline()` helpers in `dev-build-astro/libraries/content-separation-patterns.md` are sufficient.
  - The fix must be blueprint-agnostic: it applies to `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, and `client-pitch-presentation`, plus any future blueprint that emits Astro from writer-authored markdown.
- **Decision trigger**: Both consultant files contain a substantive independent planning position and a substantive rebuttal addendum.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` carries an advisory row for `development-render-verify` / build validation with `reason_blocking_not_owned: owner created by issue P-draft-section-markdown-piping. Promotion criterion: Runtime owner lands when markdown-typed fields pipe through the renderer and the built-HTML markdown-leak gate is wired into the build verification lane.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

- `dev-build-astro/subroutines/phases/component-build.md`: defaults for prose-shaped props, naming-agnostic detection of markdown-typed fields, and the `md()` / `mdInline()` selection rule for inline-vs-block contexts.
- `dev-build-astro/subroutines/phases/page-assembly.md`: per-page paragraph-array iteration patterns (`paragraphs.map(p => <p set:html={mdInline(p)} />)`) and template-page render surfaces.
- `dev-build-astro/subroutines/phases/content-extraction.md`: markdown-typed field annotations so downstream generation can pipe deterministically (writer contract surfacing).
- `dev-build-astro/subroutines/phases/verification-gates.md` and `dev-build-astro/scripts/verify-astro-architecture.js`: replace the fixed 5-name allowlist in Check 13 with a type-driven gate, and add a built-HTML emphasis-leak gate that fails on `\*\*\w` adjacent to a word character outside `<script>` JSON-LD blocks.
- `dev-build-astro/libraries/content-separation-patterns.md` and `dev-build-astro/libraries/astro-syntax-quickref.md`: the writer-to-component markdown-piping contract recorded as a first-class rule, not just a tabular guideline.
- `design-create-components/subroutines/build/component-construction.md` and `design-create-components/kit/contracts.md`: `contentArea.proseClasses` must be emitted for every section component whose component map entry has any markdown-typed prop, not only when an obvious heuristic notes prose presence.
- `dev-create-pitch/` (pitch Astro assembly): mirror the same markdown-piping contract and verification gate on the pitch render surfaces, since `client-pitch-presentation` does not use `dev-build-astro`.
- `_principles/principles-dev.md`: codify the markdown-piping contract as a category-level standard so future skill authors do not regress it.
- `.claude/docs/reference-index.md`: record the writer-to-component markdown-piping contract pointer in the appropriate row so it surfaces during merge-time documentation maintenance.

- Phase Contracts refresh: `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` owns the advisory Phase Contracts row for `development-render-verify` / build validation; promotion waits on `owner created by issue P-draft-section-markdown-piping` with `Promotion criterion: Runtime owner lands when markdown-typed fields pipe through the renderer and the built-HTML markdown-leak gate is wired into the build verification lane.`

## Non-goals

- Rewriting `md()` or `mdInline()` themselves.
- Changing the writer-side markdown emission surfaces (`write-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-pbn-content`).
- Introducing a separate sanitizer or markdown engine beyond what `content-separation-patterns.md` already prescribes.
- Touching the design-system, mockup, or wireframing skills.

## Deliverables

- A documented framework contract: "writer prose is markdown; every Astro component prose surface renders it through `md()` or `mdInline()`."
- A type-driven (not name-driven) generator-side default in `dev-build-astro/phases/component-build` that emits `set:html={md(field)}` or `set:html={mdInline(field)}` for every markdown-typed prose prop.
- A blocking verification gate that scans rendered `dist/**/*.html` for `\*\*\w` (and equivalent markdown leak patterns) outside `<script>` blocks and halts on any match.
- A blocking source-side gate that replaces Check 13's fixed prop-name allowlist with markdown-type-driven detection sourced from the data schema and the component map's `contentArea`.
- A pitch-path mirror of the same generator default and verification gate in `dev-create-pitch`.
- Updated `_principles/principles-dev.md` recording the contract.
- Updated `.claude/docs/reference-index.md` pointer for the contract.

## Inputs Reviewed

- `issues/P-draft-section-markdown-piping.md` (seed report, imported as the source artifact for this issue).
- `.claude/docs/reference-index.md` (Skills, Principles, Documentation, Workflow, Schemas, Hooks, Root Artifacts sections).
- `.claude/skills/dev-build-astro/SKILL.md`.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (Check 13 bare-prose-interpolation logic, Check 8 nested-`<p>`, Check 12 prose-class wrapping).
- `.claude/skills/dev-build-astro/verification-gates.json` (active blocking gates: composition-coverage, data-granularity, architecture-compliance).
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` (hard rules for `set:html` + `md()`, `contentAreaClasses`, paragraph-array iteration).
- `.claude/skills/design-create-components/SKILL.md`.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` (component map `contentArea.proseClasses` emission rule).
- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- `.claude/workspaces/seo/blueprints/satellite-network.md` (write-pbn-content → dev-build-astro chain).
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` (dev-create-pitch path).

## Findings

### F1 — The bare-prose-interpolation gate already exists but its allowlist is too narrow to enforce the documented contract.

`verify-astro-architecture.js` Check 13 (`checkBareProseInterpolation`) at line 781 catches `{body}`, `{text}`, `{description}`, `{answer}`, `{content}` and halts when any of those appear unwrapped. The documented contract in `phases/component-build.md` Step 3 ("Block components render individual content units with `md()` / `mdInline()` helpers") and `content-separation-patterns.md` lines 602–605 ("Every `set:html` receiving a `Markdown`-typed value MUST wrap it in `md()`. No exceptions.") is broader than five field names. The seed report's affected components — sla-list, scope-checklist, services-list-prose, legal-body, review-card-verbatim, vertical-pain-points, prose-body, city-anchor, jobsite-card — name prose surfaces with semantic field names like `lead`, `quote`, `verbatim`, `point`, `anchor`, `statement`, `paragraph`. Those names are not in the allowlist, so the gate passes despite the contract violation.

### F2 — The dist-HTML emphasis-leak grep is documented but not executed.

`verification-gates.md` line 170 documents `grep -rPl '\[.+?\]\(/.+?\)|\*\*.+?\*\*|^\#{1,4}\s|` `[^`]+`' dist/ --include='*.html'` as a content-safety check. It is documented as a bash command in the markdown subroutine, but `verification-gates.json` registers only three blocking gates (`composition-coverage`, `data-granularity`, `architecture-compliance`), none of which scan `dist/**/*.html` for emphasis tokens. The grep is therefore advisory text that the LLM is expected to execute manually; it is not a hook-enforced gate. The seed report's 137 stray `**` across 26 rendered pages is exactly the symptom this grep would detect if it ran as a blocking gate.

### F3 — The defect generalises beyond `dev-build-astro`.

`client-pitch-presentation` does not use `dev-build-astro`; it uses `dev-create-pitch` (`composition/*`, `finalize/assemble-pitch-page`). A grep for `md(|set:html|mdInline` inside `.claude/skills/dev-create-pitch/` returned no hits — the pitch path has no mention of the markdown-piping contract at all. The pitch blueprint consumes `write-draft-pitch-copy` output, which is also documented as a markdown producer. Any pitch section that renders writer prose has the same regression surface and no documented contract or gate.

### F4 — `design-create-components` emits `contentArea.proseClasses` only when a section is detected as a prose region.

`design-create-components/subroutines/build/component-construction.md` Step 4 describes `contentArea` as "optional — include it only on section-level components whose canonical HTML contains a prose content region (body paragraphs, long-form descriptions, or any area where the dev skill will render writer-provided markdown)". This per-component heuristic is the upstream root of why `dev-build-astro` cannot uniformly default to `md()`-piped renders: when the component map does not declare `contentArea`, the dev skill has no per-prop annotation to drive a uniform default. The fix must align the component map's prose-prop declarations with the dev-side generator and the verification gate so the three surfaces share one source of truth.

### F5 — The writer-to-component markdown contract is not recorded in any `_principles/*` file.

A grep across `.claude/skills/_principles/principles-dev.md` and `principles-write.md` returned no codified markdown-piping rule. The contract lives only inside `dev-build-astro/libraries/content-separation-patterns.md`. Skill authors creating new Astro-emitting paths (a future blueprint or a new pitch render surface) have no category-level standard to inherit. This is exactly the "framework-owned" property the seed report calls out: the next blueprint will reproduce the bug.

### F6 — The seed report's "swap `{text}` for `set:html={md(text)}`" patch oversimplifies inline vs block.

`content-separation-patterns.md` lines 604–605 prohibit `<p set:html={md(...)}>` because `md()` itself produces `<p>` tags. Inline contexts (`<li>`, `<span>`, `<td>`, inside existing `<p>`) must use `mdInline()`. The fix cannot be a single global default; it must distinguish inline vs block by call site. The generator must decide which helper to use based on the surrounding tag, and the verification gate must enforce both that block contexts use `md()` and that inline contexts use `mdInline()` without producing nested `<p>`.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` carries an advisory row for `development-render-verify` / build validation with `reason_blocking_not_owned: owner created by issue P-draft-section-markdown-piping. Promotion criterion: Runtime owner lands when markdown-typed fields pipe through the renderer and the built-HTML markdown-leak gate is wired into the build verification lane.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Decision Framing

The merged plan was judged on six questions. All six are resolved without operator escalation; see `## Decision` below for the resolved answers.

1. **Default vs annotate**: Should the generator default every string prop to `md()`-piped and require an explicit opt-out for plain-text fields, or annotate which fields are markdown-typed and pipe only those?
2. **Source-side vs output-side enforcement**: Should the framework block the violation at the source (component `.astro` files) or at the output (rendered `dist/**/*.html`)?
3. **Type system vs prop-name allowlist**: Should the verification gate use the data schema's markdown-type annotation, the component map's `contentArea` declaration, or a name-based prop allowlist?
4. **Single helper vs split helper**: Should `md()` always be used and the gate guard against nesting, or should the generator route block vs inline contexts to `md()` vs `mdInline()` automatically?
5. **Per-skill vs shared library**: Should each Astro-emitting skill ship its own copy of the contract and gate, or should they share a single library under `.claude/skills/_shared/`?
6. **Blueprint coverage**: Should the verification gate be wired only into `dev-build-astro` and `dev-create-pitch`, or should the verification-gates contract be enforced via a hook lane regardless of which skill produced the output?

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Decision

The implementation plan owes three top-level obligations, in this order:

1. **Phase Contracts advisory rows authored first.** Add the missing advisory `development-render-verify` / build-validation row to all six blueprints (`local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, `client-pitch-presentation`) as implementation step one. Both consultants confirm a live worktree grep for `section-markdown-piping` / `markdown-leak` across `.claude/workspaces/` returns zero hits, so the existing plan body's "carries an advisory row" wording describes the target state, not the live state. Promote to blocking (`enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`) in the same change that lands the runtime owner.
2. **Field-level markdown contract consumed by Astro-emitting skills.** Add a separate component-map slot (working name `markdownFields: string[]` per component-map entry, with exact placement deferred to implementation phase) that `dev-build-astro` and `dev-create-pitch` read to drive helper selection. Keep `contentArea.proseClasses` reserved for prose-container styling and overflow exactly as the live `design-create-components/subroutines/build/component-construction.md` Step 4 line 126 describes it. The framework's block-first model for custom pages must not be inverted by overloading `contentArea` as a universal render-type marker.
3. **Both verification gates blocking from day one, co-equal, not primary-and-fallback.** Source-side detection (Check 13 contract-driven, replacing the five-name allowlist) proves the generator honored markdown-field metadata. Built-output scanning (`markdown-leak-dist`) proves no downstream assembly path leaked writer tokens into user-visible HTML. Both gates are required because they enforce different contracts: pitch path coverage in particular cannot rely on source-side checks alone until `dev-create-pitch` adopts the contract end to end.

Resolved answers to the six decision-framing questions:

1. **Default vs annotate** → **Annotate**. The generator pipes only fields declared markdown in the component-map slot or the generated data typings. Default-everything would force opt-outs on a long tail of plain-text props the live data layer carries.
2. **Source-side vs output-side enforcement** → **Both, blocking, co-equal**. The two gates enforce different contracts (generator correctness vs rendered-artifact correctness) and neither dominates.
3. **Type system vs prop-name allowlist** → **Type-driven, contract-sourced**. Check 13 reads markdown-field metadata from the component map (and / or the generated data typings emitted by `dev-build-astro/subroutines/phases/content-extraction.md`), never from the prop's English name. Semantic field names like `lead`, `quote`, `verbatim`, `point`, `anchor`, `statement` are exactly what the allowlist misses today.
4. **Single helper vs split helper** → **Split, context-aware**. `md()` for block containers on non-`p` elements; `mdInline()` for inline contexts (`<li>`, `<span>`, `<td>`, inside `<p>`); paragraph arrays use the existing `paragraphs.map(p => <p set:html={mdInline(p)} />)` pattern. The split is already mandated by `content-separation-patterns.md` lines 602-605 and must be enforced, not bypassed by a single-helper rule.
5. **Per-skill vs shared library** → **Per-skill for now**. `dev-build-astro` and `dev-create-pitch` each register their own gate. Promotion to a shared `_shared/` library can be considered after a third Astro-emitting skill needs the same contract; YAGNI prevents premature extraction.
6. **Blueprint coverage** → **Skill-local gates plus Phase Contracts row promotion**. Wire the gates into `dev-build-astro/verification-gates.json` and the equivalent pitch surface; do not introduce a hook lane scanning arbitrary output. The Phase Contracts rows make the boundary visible to `framework:verify` per the existing skill-shape contract.

Open implementation choice (not a planning fork): the exact placement of the `markdownFields` slot inside the component-map JSON (top-level entry key vs nested under a `render` or `dataTypes` metadata key vs sibling `*.types.ts` emission from `content-extraction.md`). Both consultants endorse deferring this to the implementation phase.

## Detailed Checklist

### Workstream G — Phase Contracts advisory rows (implementation step one)

- [ ] Add the missing advisory `development-render-verify` / build-validation row to all six blueprint files: `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/workspaces/seo/blueprints/satellite-network.md`, `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`. Each advisory row must carry `reason_blocking_not_owned: owner created by issue P-draft-section-markdown-piping. Promotion criterion: Runtime owner lands when markdown-typed fields pipe through the renderer and the built-HTML markdown-leak gate is wired into the build verification lane.`
- [ ] Run `bun run framework:verify` (or the `contracts:verify` equivalent) and confirm none of these `contracts:verify` findings fire against the six rows: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.
- [ ] In the same implementation change that lands the runtime owner (`scripts/verify-markdown-leak.js` plus registered gate), promote each of the six rows to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`, and meta-skill upkeep gate `meta-update-skill-subroutines`.

### Workstream A — Generator-side defaults in `dev-build-astro`

- [ ] In `dev-build-astro/subroutines/phases/component-build.md` Step 3, replace "Block components render individual content units with `md()` / `mdInline()` helpers" with a numbered rule: every prop declared markdown (via the component-map `markdownFields` slot from Workstream C, or via the per-prop type annotation emitted by `content-extraction.md`) emits `set:html={md(prop)}` for block contexts and `set:html={mdInline(prop)}` for inline contexts (`<li>`, `<span>`, `<td>`, inside `<p>`). Helper choice is context-driven, never default-everything and never single-helper-only.
- [ ] Update the Validation block to include: "Every markdown-typed prop renders through `md()` (block) or `mdInline()` (inline); no markdown-typed prop renders as bare `{prop}`."
- [ ] In `dev-build-astro/subroutines/phases/content-extraction.md`, emit per-prop markdown-type annotations in the generated data files (e.g., a TypeScript interface comment block or a sibling `*.types.ts` file) so the component-build subroutine can read the type information deterministically.
- [ ] In `dev-build-astro/subroutines/phases/page-assembly.md`, document the paragraph-array iteration pattern `paragraphs.map(p => <p set:html={mdInline(p)} />)` for template pages and prose-body sections, and forbid bare `{p}` iteration.
- [ ] Add a kit example to `dev-build-astro/kit/pattern-component-template.astro` showing the canonical block-prose render shape with `md()` + `contentAreaClasses`.

### Workstream B — Verification gate hardening in `dev-build-astro`

- [ ] Replace `verify-astro-architecture.js` Check 13's fixed allowlist (`['body', 'text', 'description', 'answer', 'content']`) with type-driven detection: read each component's markdown-field declaration (the component map's `markdownFields` slot from Workstream C, or the per-prop annotations from `content-extraction.md`) and check that every markdown-typed prop renders through `set:html={md(...)}` or `set:html={mdInline(...)}`. Never infer markdown intent from the prop's English name.
- [ ] Add a new gate, `markdown-leak-dist`, to `dev-build-astro/verification-gates.json`. Scope: scan `dist/**/*.html`. Match: regex `\*\*\w|\w\*\*|\[[^\]]+\]\(/[^)]+\)|^#{1,4}\s|`[^`]+`` outside excluded blocks. Behaviour: blocking from day one (co-equal with the source-side Check 13 replacement, not a fallback). Phase: `development`. Script: `scripts/verify-markdown-leak.js` (new file).
- [ ] Implement `dev-build-astro/scripts/verify-markdown-leak.js` as a deterministic HTML walker. Required behaviour, in order:
  - Strip `<script>`, `<style>`, `<pre>`, and `<code>` blocks before matching (their contents are intentional examples or machine payloads).
  - Decode HTML entities (`&amp;`, `&#42;`, `&quot;`, etc.) before matching so encoded forms of `**` are not silently bypassed.
  - Match the leak regex against the remaining user-visible text plus framework-owned attribute surfaces that intentionally carry rendered writer text. Do not scan every `data-*` attribute payload (per Codex's rebuttal-of-rebuttal); restrict to attributes the framework declares writer-content-bearing.
  - Emit per-match `file:line:column` diagnostics. Exit non-zero on any match.
- [ ] Update `verification-gates.md` content-safety section so the grep commands become references to the registered gates, not raw bash documentation. Phrase the two gates as required co-equal contracts, not as primary plus backup.
- [ ] Expand `verify-astro-architecture.js` Check 8 (nested `<p set:html={md(...)}>`) to also catch nested `<p set:html={mdInline(...)}>` when `mdInline()` is misused at block scope.

### Workstream C — `design-create-components` markdown-field declaration

- [ ] In `design-create-components/subroutines/build/component-construction.md` Step 4, leave the existing `contentArea` description intact (prose-region styling and overflow only — see live line 126). Do not promote `contentArea` to the universal markdown-render marker; that would invert the live block-first model for custom pages.
- [ ] Add a new component-map slot, `markdownFields: string[]`, to `design-create-components/kit/contracts.md`. Exact JSON placement (top-level entry key, nested under a `render` or `dataTypes` metadata key, or sibling typings file emitted by `dev-build-astro/subroutines/phases/content-extraction.md`) is the open tactical choice for the implementation phase; the planning decision is only that the slot is separate from `contentArea`.
- [ ] Update Step 4's component-map example block to show a populated `markdownFields` array on a block component (e.g., `comp-block-sla-list` with `markdownFields: ["statement"]`) so the contract is visible at the component map's authoring surface.
- [ ] Add a validation rule in `design-create-components/subroutines/validation/visual-validation.md` (or a new validation subroutine) that fails the design-components phase if any component renders writer-content paragraphs without `markdownFields` populated. The rule keys on writer-content rendering, not on the presence of `contentArea`.

### Workstream D — Pitch path mirror in `dev-create-pitch`

- [ ] Add a `## Markdown Piping` section to `dev-create-pitch/SKILL.md` or the relevant subroutine that mirrors the dev-build-astro contract (block vs inline helper selection, no bare `{prop}` for markdown-typed values).
- [ ] Wire a pitch-specific markdown-leak verification into `dev-create-pitch`'s final-output check. The pitch path may not have a `verification-gates.json` today; this workstream determines whether to introduce one for pitch or to extend `dev-build-astro`'s gate registry to scan the pitch output directory.
- [ ] Confirm `write-draft-pitch-copy` emits markdown-typed annotations the pitch generator can consume.

### Workstream E — Principles and reference-index

- [ ] Add a category-level rule to `.claude/skills/_principles/principles-dev.md` titled "Markdown Piping" stating: "Every Astro-emitting skill must render writer-authored prose through `md()` or `mdInline()`; component generation defaults to type-driven piping; every render surface has a blocking gate that scans the built output for markdown emphasis leaks."
- [ ] Update `.claude/docs/reference-index.md`:
  - In the Skills row for `dev-build-astro/`, add the new `verify-markdown-leak.js` script and `phases/verification-gates.md` markdown-leak gate to the Related Docs column.
  - In the Skills row for `design-create-components/`, add `kit/contracts.md` `contentArea.proseFields` to the Related Docs column.
  - In the Skills row for `dev-create-pitch/`, add the new markdown-piping contract section to the Related Docs column.
  - In the Principles section, ensure `principles-dev.md` is linked from each affected Astro-emitting skill row.
- [ ] Cross-link `dev-build-astro/libraries/content-separation-patterns.md` "Hard rules" block from `dev-build-astro/SKILL.md` Universal Rules table so the contract is one click from the skill front page.

### Workstream F — Regression coverage

- [ ] Add a fixture under `dev-build-astro/scripts/fixtures/markdown-leak/` containing one Astro project whose data files include `**bold**`, `*italic*`, `[link](/x)`, `# heading`, and `` `code` `` in markdown-typed fields. The fixture's expected `dist/` output must render `<strong>`, `<em>`, `<a>`, etc. Wire the fixture into `verify-markdown-leak.js`'s self-test path so the verifier exercises both the positive (correctly piped → gate passes) and negative (bare `{prop}` → gate fails) cases.
- [ ] Add a corresponding fixture under `design-create-components/kit/fixtures/markdown-piping/` exercising the `contentArea.proseFields` emission rule end-to-end.
- [ ] Add a `bun run skills:scan --json` and `bun run hooks:typecheck` postcondition to the implementation plan's verification block.

## Acceptance Criteria

- Any Astro-related blueprint built end-to-end with writer-authored `**bold**` in any prose-shaped surface renders `<strong>bold</strong>` in the corresponding rendered HTML across every section component, regardless of which writer skill produced the content.
- `bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js dist/` halts with a non-zero exit and structured `file:line:column` diagnostics when any rendered file contains markdown emphasis tokens (`**\w`, `\w**`, `[..](/..)`, `^#{1,4}\s`, `` `..` ``) in user-visible HTML. The scanner strips `<script>`, `<style>`, `<pre>`, and `<code>` blocks and decodes HTML entities before matching.
- `verify-astro-architecture.js` Check 13 halts when a component renders any markdown-typed prop (per the component map's `markdownFields` slot or the typings emitted by `content-extraction.md`) as bare `{prop}`, regardless of the prop's English name.
- `verification-gates.json` registers `markdown-leak-dist` as a blocking gate scoped to `phases: ["development"]`. The two gates (source-side Check 13 replacement and built-output `markdown-leak-dist`) are co-equal blocking contracts.
- `design-create-components` emits `markdownFields` for every section-level component whose consumed content includes markdown-typed props. `contentArea.proseClasses` retains its existing prose-container styling and overflow semantics and is not overloaded as the markdown-render marker.
- `dev-create-pitch` documents and enforces the same markdown-piping contract on its render surfaces, with its own skill-local verification (either a pitch-specific `verification-gates.json` or an extension of the `dev-build-astro` registry to scan the pitch output directory — implementation-phase choice).
- `principles-dev.md` records the markdown-piping contract as a category-level standard.
- `.claude/docs/reference-index.md` rows for `dev-build-astro`, `design-create-components`, and `dev-create-pitch` reference the new contract surfaces.
- All six blueprint files carry the advisory Phase Contracts row from Workstream G before any other workstream lands, and the row is promoted to blocking in the same change that lands the runtime owner.
- `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` pass cleanly after the changes.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Done Means

- All acceptance criteria pass.
- A re-run of the original failure scenario (writer-authored `**bold**` in any prose surface) produces zero stray `**` in rendered HTML across every Astro-emitting blueprint.
- Skill authors creating a new Astro-emitting blueprint inherit the contract from `_principles/principles-dev.md` and the reference index without needing to read the entire `dev-build-astro` skill.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`, `development-render-verify` / build validation, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md`
- `.claude/skills/dev-build-astro/libraries/astro-syntax-quickref.md`
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-components/subroutines/build/component-construction.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/dev-create-pitch/` (entire subroutine surface for the pitch Astro path)
- `.claude/skills/write-content/` (writer side, contract producer)
- `.claude/skills/write-draft-landing-copy/` (writer side, contract producer)
- `.claude/skills/write-draft-pitch-copy/` (writer side, contract producer)
- `.claude/skills/write-pbn-content/` (writer side, contract producer)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`

### Principles

- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-write.md`
- `.claude/skills/_principles/principles-test.md`

### Root Artifacts

- `issues/P-draft-section-markdown-piping.md` (seed report imported into this issue).

## Doc/Code Tensions

- `dev-build-astro/subroutines/phases/component-build.md` Step 3 asserts "Block components render individual content units with `md()` / `mdInline()` helpers", but the live `verify-astro-architecture.js` Check 13 only enforces a fixed 5-name allowlist (`body|text|description|answer|content`). The doc claims a universal contract; the code enforces a narrow subset. Resolved here as Workstream B: replace the allowlist with contract-driven detection that reads the `markdownFields` slot, not the prop's English name.
- `dev-build-astro/subroutines/phases/verification-gates.md` lines 168–189 list six bash-command "content safety" greps, including the markdown-emphasis dist scan on line 170. The live `verification-gates.json` registers none of these as blocking gates. The doc reads as a checklist; the code does not enforce it. Resolved here as Workstream B: register `markdown-leak-dist` as a blocking gate and convert the bash documentation into references to that gate.
- `dev-build-astro/libraries/content-separation-patterns.md` lines 602–605 declare hard rules ("Every `set:html` receiving a `Markdown`-typed value MUST wrap it in `md()`. No exceptions."), but `design-create-components/subroutines/build/component-construction.md` line 126 declares `contentArea` "optional — include it only on section-level components whose canonical HTML contains a prose content region". The two surfaces disagree on whether the markdown-typing contract is universal or per-component. Resolved here as Workstream C: a separate `markdownFields` slot is added for markdown-render typing; `contentArea` keeps its existing optional prose-container styling role, so the block-first model for custom pages is preserved.
- `client-pitch-presentation` blueprint produces an Astro-shaped site through `dev-create-pitch`, but a content search of `.claude/skills/dev-create-pitch/` returns no mention of `md()` / `mdInline()` / `set:html`. The doc says pitch is an Astro renderer; the code carries none of the markdown-piping contract. Resolved here as Workstream D: pitch path mirrors the same contract and gate.
- The planning brief's `## User Intent Snapshot` and `## Findings` use present-tense "carries an advisory row" wording for the six blueprint Phase Contracts surfaces, but a live grep across `.claude/workspaces/` for `section-markdown-piping` / `markdown-leak` returns zero hits. The brief described the target state, not the live state. Resolved here as Workstream G: the implementation plan's step one authors the missing advisory rows before any other workstream lands, then promotes them to blocking with the runtime owner.

## Addendum Log

- (entry) Imported from `issues/P-draft-section-markdown-piping.md` (portable seed report). Source artifact preserved at that path for traceability.
- (entry) Initial planning brief authored from the seed report. Scope explicitly broadened beyond `local-business-website` to all Astro-emitting blueprints (`national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, `client-pitch-presentation`).

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-24: Planning synthesis. Merged Claude and Codex independent positions plus both rebuttal addendums and the operator-invoked rebuttal-of-rebuttal round. Added `## Decision`, added Workstream G (Phase Contracts advisory rows as implementation step one), rewrote Workstream C to use a separate `markdownFields` slot instead of overloading `contentArea.proseFields`, tightened Workstream B scanner requirements (strip `<script>`/`<style>`/`<pre>`/`<code>`, decode HTML entities, restrict attribute scanning to declared writer-content surfaces), reframed both gates as co-equal blocking contracts rather than primary plus fallback, and updated Acceptance Criteria and Doc/Code Tensions to match. No remaining decision fork; the only open tactical choice (exact JSON placement of `markdownFields`) is explicitly deferred to the implementation phase.

