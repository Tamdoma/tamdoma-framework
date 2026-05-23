# Meta Verification Coverage — Implementation Brief

## Inherited Intent Snapshot

**Requested change.** Ship `verify/meta-content-coverage` as a new `test-verify` subroutine that exhausts deterministic meta-slice defects against rendered HTML (per-route title and description uniqueness, length caps, plan-correspondence to `seo-planning`'s `meta-mapping.md`, single non-empty `<h1>` per indexable route, 404 indexability default). Extend `verify/content-writing-coverage` with a title-vs-primary-keyword cross-reference at write time (unit spec preferred, `meta-mapping.md` fallback). Add `Render-layer slice` vocabulary to `concepts.md` and a Verifier Allocation Rule to `verification.md`. Wire the new subroutine into the three named website blueprints. Leave `technical-seo-audit.md` unchanged.

**Execution outcome sought.** A blueprint run that ships a meta-layer uniqueness defect, a missing single non-empty H1, an over-cap title, or a per-route meta mapping that did not propagate from `seo-planning` into rendered HTML fails at `development-render-verify` (deterministic structural slice) or `content-writing-verify` (writer-source slice) — not at `seo-validation`.

**Why this implementation matters now.** The witness consumer-project blueprint completed body-text uniqueness across multiple cycles with green verdicts, then `seo-validation` discovered 61 of 164 routes shared one fallback meta description. The framework's catch-early posture is honored for the body slice and silently delegated for the meta slice. The next consumer-project blueprint with a `seo-validation` phase hits the same trap unless the verifier catalog gains a meta-slice reader.

**Constraints and exclusions.**

- Additive change. The existing six `verify/*-coverage` subroutines keep observable behavior (except `verify/content-writing-coverage` which gains one additive, artifact-gated assertion).
- No new tool surface on `test-verify` — the parent skill frontmatter (`model: sonnet, tools: Read, Glob, Grep, Bash`) is unchanged. The helper script is invoked via Bash.
- Do not subsume `seo-validation`. Keyword-density curves, link-graph anchor distribution, schema-quality judgments, anchor over-optimization, JSON-LD semantic validity beyond parse correctness, and route-class indexability policy remain at `seo-validation`.
- Do not rewrite `test-audit-technical-seo`'s `meta-mapping.md` emitter. Parse the live markdown-table shape the planning template at `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md` already produces.
- Do not collapse `verify/meta-content-coverage` into `verify/render-coverage`. The cadence-allocation decision must remain visible in the catalog.
- Do not invent a new error-page indexability override mechanism. Default 404 `noindex` is enforced unless an already-existing blueprint or handoff surface declares an override.
- Do not perform a catalog-wide slice-header migration. Slice declarations land on the three subroutines this issue directly touches: `meta-content-coverage`, `render-coverage`, and `content-writing-coverage`.
- Do not split the implementation into two PRs. The planning brief's optional plan-correspondence + dual blueprint contract already handles the missing-artifact case cleanly inside one PR.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The new subroutine is the only place new logic lives; every other touched file is a thin wiring or doc update.

**Execution trigger.** Operator approval of this brief. Once approved, advance the issue root from `I-synth-` to `I-ready-` in both the main checkout and the active worktree, then run `tamdoma-implement-issue` against the worktree.

## Implementation Scope

In-scope file surface:

- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (new subroutine).
- `.claude/skills/test-verify/scripts/extract-meta-slice.js` (new node helper, modeled on `extract-css-classes.js`).
- `.claude/skills/test-verify/scripts/test-meta-content-coverage.ts` (new fixture-driven smoke).
- `.claude/skills/test-verify/SKILL.md` (`## Subroutines` table row).
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` (writer-side extension + slice header).
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` (slice header only).
- `.claude/docs/concepts.md` (Render-layer slice vocabulary row).
- `.claude/docs/llm-context.md` (test-verify blurb update).
- `.claude/workflow/orchestrator/verification.md` (Verifier Allocation Rule section).
- `.claude/workspaces/website/blueprints/local-business-website.md` (subroutine wiring + Phase Contracts row).
- `.claude/workspaces/website/blueprints/national-brand-website.md` (subroutine wiring + Phase Contracts row).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` (subroutine wiring + Phase Contracts row).
- `.claude/docs/reference-index.md` (Related Docs column for `test-verify` row).

## Non-Goals

- Consumer-project template defects (title double-suffix, description fallback resolver bugs) that produced the witness symptoms. Those belong in the consumer project's own remediation backlog.
- SEO-quality validations that need broader context (keyword-targeting density, internal-link-graph anchor distribution, schema-recommendation coverage, anchor over-optimization, route-class indexability policy, JSON-LD semantic validity beyond parse correctness). They stay at `seo-validation`.
- Implementing the operator-invariant primitive in the sibling seed `P-draft-handoff-constraint-propagation.md`. This issue must leave room for that primitive to bind a future render-layer-slice declaration, but must not block on it.
- Retroactive migration that forces every existing `verify/*-coverage` subroutine to declare its slice. The other four existing subroutines are explicitly out of scope for slice-header adoption in this issue.
- Near-duplicate detection (Jaccard, embedding-pairwise). Exact-string equality is the V1 primitive; the appropriate home for similarity detection remains `test-audit-pbn-network`.
- A new error-page indexability override system. The new subroutine enforces a default; override is only honored against an already-existing surface, not a freshly-introduced one.
- Wiring `verify/meta-content-coverage` into `.claude/workspaces/seo/blueprints/technical-seo-audit.md`. That blueprint runs a Screaming-Frog external crawl and has no rendered-build artifact owned by the blueprint.
- Rewriting `test-audit-technical-seo`'s `planning/meta-tag-generation` subroutine or its `kit/planning-meta-mapping-template.md`. The new parser conforms to the live emitter, not the other way around.

## Deliverables

- One new subroutine markdown file (`verify/meta-content-coverage.md`) following the existing one-page contract shape (Read / Cross-reference / PASS threshold / FAIL threshold) with a single-line `Render-layer slice: meta` header.
- One new node helper (`extract-meta-slice.js`) parsing the built `dist/` HTML and emitting one JSON line per route.
- One new TypeScript smoke (`test-meta-content-coverage.ts`) constructing temp fixtures inline and asserting citation lines.
- One new row in `test-verify/SKILL.md`'s `## Subroutines` table.
- One additive cross-reference clause + slice header on `verify/content-writing-coverage.md`.
- One slice header on `verify/render-coverage.md`.
- One new row in `.claude/docs/concepts.md` (Render-layer slice vocabulary).
- One blurb update in `.claude/docs/llm-context.md` (test-verify Skill Inventory entry).
- One new section in `.claude/workflow/orchestrator/verification.md` (Verifier Allocation Rule).
- Three blueprint edits (one subroutine-array append + one Phase Contracts blocking row each) across `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.
- One `.claude/docs/reference-index.md` update at parent-skill granularity for `test-verify`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

**R1 — Live `meta-mapping.md` shape is a markdown table.** The synthesis pass inspected `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md` (v2.0.0, `mode: planning`) and confirmed the on-disk shape is a Quick Reference Table (`| Page URL | Title Tag | Meta Description |`) plus per-page detail tables. The parser conforms to this shape, not to a YAML-fenced `routes:` block. The audit-mode template (`kit/meta-mapping-template.md`, v1.0.0) carries a different 4-column "Current / Recommended / Notes" shape and is not the artifact the new subroutine reads — it is the post-audit report, not the upstream propagation source.

**R2 — Indexable-route detection by negation.** Treating "no `<meta name="robots" content="noindex">`" as the indexable filter means a typo'd robots value will be treated as indexable and may trigger uniqueness FAILs on legitimately noindexed routes. Mitigation: case-insensitive substring match for `noindex` inside the `content` attribute (not exact-string equality). Document the relaxation in the subroutine's Cross-reference block.

**R3 — `<h1>` count semantics.** `node-html-parser` counts every `<h1>` regardless of CSS visibility. Mitigation: count non-empty `<h1>` elements only (whitespace-normalize, skip `<h1></h1>`, `<h1> </h1>`, `<h1>&nbsp;</h1>`). Do not demote `META_H1_DUPLICATE` to an info-only emit — the planning brief's acceptance criteria require single-non-empty-H1 to fail upstream. If a witness trips after non-empty normalization, that is a real witness defect to surface, not a verifier overreach.

**R4 — Workspace-root resolution edge case.** The discovery walk-up assumes `phase_handoff_path.outputs.log_path` is rooted under `.spec/workspaces/<name>/`. If a custom workspace places handoffs under a different root, the glob returns zero matches and plan-correspondence silently skips. Mitigation: emit an explicit `INFO: meta_mapping_path unresolved (workspace root not found)` line so the operator can spot the silent skip. The verdict still passes — the operator sees the skip in the log instead of believing the check ran.

**R5 — PCC code collision.** Each blueprint's `## Phase Contracts` table uses its own monotonic PCC code sequence and `contracts-verify.ts` is strict about codes (`.claude/workflow/scripts/contracts-verify.ts`). Read each blueprint's full Phase Contracts table before assigning the new row's code. The new code must be the next-free integer in each blueprint's series — not reused from any handoff row.

**R6 — `contracts-verify.ts` evidence-path ordering.** The Phase Contracts scanner checks that evidence paths exist on disk. The three blueprint Phase Contracts row additions must land strictly after the new subroutine file is committed at the cited evidence path. The execution ordering below enforces this.

**R7 — Writer-side primary-keyword source.** The writer-side extension prefers `write-content`'s per-unit spec as the primary-keyword source, with `meta-mapping.md` as the fallback. The first execution step inspects `write-content`'s unit-spec contract to confirm `primary_keyword` (or equivalent field name) is actually populated on per-unit specs. If it is, that becomes the assertion's source. If it is not, `meta-mapping.md` is the source — but the writer-side data-flow gap surfaces in the implementation pass's `## Review Addendum`, not as a silent default.

## Ordered Execution Structure

The eight workstreams below execute sequentially. Workstream A produces the subroutine + helper as one self-contained unit (the new subroutine is functional in isolation before any consumer wires it). Workstream B extends the writer-side subroutine using the same parser primitives. Workstreams C–E land the docs and the workflow allocation rule. Workstream F lands the three blueprint wirings (which depend on A having committed the evidence path). Workstream G lands the reference index update and fixture smoke. Workstream H is verification.

### Workstream A — New subroutine, helper, and SKILL.md registration

1. **A.1 — Inspect the live `meta-mapping.md` shape.** Read `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md` and `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` to confirm the on-disk shape one more time at execution start (R1). Record the canonical parser target in the subroutine's `Read:` block (Quick Reference Table + Page-by-Page Mapping per-page tables).
2. **A.2 — Inspect `write-content`'s unit-spec contract** for the field that carries the primary keyword (R7). Record the field name in the writer-side extension's Cross-reference clause.
3. **A.3 — Author `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`** with the existing one-page contract shape:
   - First header line: `Render-layer slice: meta`.
   - `Read:` block listing `phase_handoff_path`, `previous_phase_handoff_path`, the built output directory, the `seo-planning` `meta-mapping.md` path when discoverable via workspace-root glob, and the indexable-route source.
   - Workspace-root discovery rule: derive workspace root from `phase_handoff_path.outputs.log_path` by walking up to the nearest `.spec/workspaces/<name>/` ancestor; glob `<workspace_root>/deliverables/testing/seo-planning/*/meta-mapping.md`; zero matches = optional-skip, one match = parse, two-or-more matches = FAIL with `META_PLAN_AMBIGUOUS:<count>`.
   - Indexable-route filter rule: routes whose rendered `<meta name="robots">` `content` attribute contains the case-insensitive substring `noindex` are excluded from per-route uniqueness comparisons; the 404 route is still asserted for the `noindex` default (R2).
   - `meta-mapping.md` parser-shape declaration: parse the markdown Quick Reference Table (`| Page URL | Title Tag | Meta Description |`) when present, falling back to the Page-by-Page Mapping per-page tables when the Quick Reference Table is absent; route-key normalization rule (case-insensitive, trailing slash trimmed, leading slash retained, fragments stripped) applied before comparison.
   - H1 counting rule: count non-empty `<h1>` elements only (whitespace-normalize, skip elements whose visible text is empty or `&nbsp;`-only) (R3).
   - `Cross-reference:` block enumerating the named assertions: title presence per indexable route, title length cap (default 60, override via meta-mapping cap when documented inline in the artifact), description presence per indexable route, description length cap (default 160), title exact-string uniqueness, description exact-string uniqueness, title-vs-plan correspondence (skipped when `meta_mapping_path` unset), description-vs-plan correspondence (skipped when `meta_mapping_path` unset), exactly one non-empty `<h1>` per indexable route, 404 route ships `<meta name="robots" content="noindex">`.
   - `PASS threshold:` only if every applicable assertion passes.
   - `FAIL threshold:` with stable per-assertion citation codes: `META_TITLE_MISSING:<route>`, `META_TITLE_OVERCAP:<route>:<len>`, `META_DESCRIPTION_MISSING:<route>`, `META_DESCRIPTION_OVERCAP:<route>:<len>`, `META_TITLE_DUPLICATE:<route-a>,<route-b>`, `META_DESCRIPTION_DUPLICATE:<route-a>,<route-b>`, `META_PLAN_MISMATCH:<route>:title`, `META_PLAN_MISMATCH:<route>:description`, `META_H1_EMPTY:<route>`, `META_H1_DUPLICATE:<route>:<count>`, `META_ERROR_PAGE_INDEXABLE:<route>`, `META_PLAN_AMBIGUOUS:<count>`, `META_PLAN_UNREADABLE:<path>`.
4. **A.4 — Author `.claude/skills/test-verify/scripts/extract-meta-slice.js`** modeled byte-for-byte on `.claude/skills/test-verify/scripts/extract-css-classes.js`: CommonJS, single argv-driven entry (`node extract-meta-slice.js <dist_path>`), JSONL stdout (one record per built HTML file: `{ route, title, description, h1_count, h1_first_nonempty_text, robots_content }`). Use `node-html-parser` (already in `package.json`). Do not wrap `require()` in a custom `MISSING_DEPENDENCY` check — the existing `extract-css-classes.js` precedent does not, and `node-html-parser` is a declared project dependency; let the process fail loudly if the dep is removed.
5. **A.5 — Register the subroutine** in `.claude/skills/test-verify/SKILL.md`'s `## Subroutines` table.

### Workstream B — Writer-side extension

1. **B.1 — Add `Render-layer slice: body` header** to `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`.
2. **B.2 — Add one Cross-reference clause:** when the unit spec for the route being verified carries a populated primary-keyword field (confirmed source field name from A.2), assert the writer-source title for that route contains the primary keyword (case-insensitive substring match). When the unit spec does not carry the field, fall back to `<workspace_root>/deliverables/testing/seo-planning/*/meta-mapping.md` if discoverable via the same workspace-root glob A.3 uses. When neither source resolves a primary keyword for the route, skip that route's assertion (no behavior change). Citation code: `WRITE_TITLE_KEYWORD_MISSING:<route>:<primary_keyword>`.
3. **B.3 — No `PASS threshold:` rewrite.** The new assertion participates in the existing single-verdict shape.

### Workstream C — Vocabulary and cadence docs

1. **C.1 — Add `Render-layer slice` row** to `.claude/docs/concepts.md`:
   - `Render-layer slice | A named region of rendered HTML a verifier subroutine reads. Named slices: body, meta, head, script, head-link.`
2. **C.2 — Update `.claude/docs/llm-context.md`** test-verify Skill Inventory entry to name `verify/meta-content-coverage` and the slice vocabulary.
3. **C.3 — Add `Render-layer slice: body + meta-presence-only` header** to `.claude/skills/test-verify/subroutines/verify/render-coverage.md`. (The "+ meta-presence-only" qualifier reflects the live behavior — `render-coverage` already samples expected strings and can include head/meta presence without semantic meta comparison.)

### Workstream D — Verifier Allocation Rule

1. **D.1 — Add `## Verifier Allocation Rule`** section to `.claude/workflow/orchestrator/verification.md` after the existing `## Explicit Verification Phases` section. Body:

   ```markdown
   ## Verifier Allocation Rule

   Deterministic defects detectable from an upstream artifact must be allocated to the
   earliest verification phase that holds that artifact. Downstream audit phases
   (such as `seo-validation` via `test-audit-technical-seo`) serve only judgment-bound
   checks — keyword-density curves, link-graph anchor distribution, schema-quality
   judgments, JSON-LD semantic validity beyond parse correctness, route-class
   indexability policy.

   Concretely, when an artifact is present at phase N, every cross-reference that
   can be expressed as a deterministic per-record assertion against that artifact
   belongs in the verification subroutine that runs at phase N — not at phase N+k.
   ```

### Workstream E — Light-touch updates

1. **E.1 — Update `.claude/docs/framework-overview.md`** only if the new subroutine changes a user-facing intent statement. Default: no change (the catch-early intent is already documented; the new subroutine implements it without restating it).

### Workstream F — Blueprint wirings (three websites)

Order strictly after Workstream A so the cited evidence path exists on disk for `contracts-verify.ts` (R6).

1. **F.1 — Read each blueprint's `## Phase Contracts` `### Blocking` table** and record the next-free PCC code in each series:
   - `local-business-website.md` → `PCC-LBW-` series
   - `national-brand-website.md` → `PCC-NBW-` series
   - `ecommerce-website.md` → `PCC-ECOM-` series
2. **F.2 — Apply identical edits to all three:**
   - Append `verify/meta-content-coverage` to the `development-render-verify.subroutines:` array (after `verify/render-coverage`).
   - Add one new `## Phase Contracts` `### Blocking` row modeled on the existing `*-rendered-output-omission-example` row in that blueprint, named `*-meta-slice-omission-example`, with `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, the next-free PCC code, and evidence `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`.
3. **F.3 — Leave `PCC-{LBW,NBW,ECOM}-023` rows unchanged.** Those rows enforce the `development-render-verify → seo-validation` handoff schema and stay as `handoff-schema` rows.
4. **F.4 — Do not wire `verify/meta-content-coverage` into `.claude/workspaces/seo/blueprints/technical-seo-audit.md`.** That blueprint runs a Screaming-Frog external crawl with no rendered-build artifact owned by the blueprint.

### Workstream G — Reference index and fixture smoke

1. **G.1 — Update `.claude/docs/reference-index.md`** at parent-skill granularity for `test-verify`: append `.claude/docs/concepts.md` and `.claude/workflow/orchestrator/verification.md` to the `Related Docs` column if not already present. Do not add per-subroutine rows.
2. **G.2 — Author `.claude/skills/test-verify/scripts/test-meta-content-coverage.ts`** as a single fixture-driven smoke. The smoke constructs three temporary fixture trees inline (via `node:os.tmpdir()` + `node:fs`), exercises the markdown subroutine's procedure end-to-end against each, and asserts the citation lines match expected. No new `kit/fixtures/` folder is introduced — the precedent at `.claude/skills/test-verify/scripts/extract-css-classes.js` ships no fixture seam either.
   - Case 1: duplicate description → `META_DESCRIPTION_DUPLICATE:/page-a/,/page-b/`.
   - Case 2: plan-mismatch (one built HTML title differs from `meta-mapping.md`) → `META_PLAN_MISMATCH:/about/:title`.
   - Case 3: missing H1 → `META_H1_EMPTY:/services/`.
   - Case 4: over-cap title → `META_TITLE_OVERCAP:/services/foo/:84`.
   - Case 5: indexable 404 → `META_ERROR_PAGE_INDEXABLE:/404.html`.
   - Plus one passing baseline (three routes, unique titles, unique descriptions, single non-empty H1, 404 noindex) → PASS.
   - The smoke must drive the markdown subroutine's procedure, not reimplement assertion logic in TypeScript. The markdown subroutine remains the single execution procedure; the smoke is a fixture-driven exercise of that procedure.

### Workstream H — Verification

Run in order from the worktree root:

1. **H.1** — `bun run hooks:typecheck`
2. **H.2** — `bun run hooks:verify`
3. **H.3** — `bun .claude/hooks/scripts/scan-skill-shape.ts`
4. **H.4** — `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts`
5. **H.5** — Confirm `framework:verify` still passes end-to-end (the blueprint parsers `contracts-verify.ts` and `test-satellite-network-blueprint.ts` run inside `framework:verify` and will catch any malformed Phase Contracts row).

## Review Addendum

- Last review date: 2026-05-23
- Checked by agent: Codex (initial check + repair-QA confirmation) and Claude (dual-consult parallel check confirmation)
- Checker LLM: Codex (GPT-5-based session; exact model label not exposed) plus Claude Opus 4.7 (1M context)
- Addendum authored by: Codex; Claude appended dual-consult confirmation
- Issue state: D-merge-meta-verification-coverage
- Summary: Independent check found no blocking contract findings. Targeted gates pass; the full `hooks:verify` / `framework:verify` gate remains blocked by an issue-external `dev-build-astro` library-injection snapshot failure outside this issue surface. Claude's parallel check pass against the post-repair implementation surface independently confirmed Codex's prior F1 (helper parallel-verifier surface) and F2 (misleading INFO string) are resolved, smoke re-runs PASS, and no new findings emerged; Claude's findings narrative is captured under `## Implementation Check Pass` in `implementation/claude.md`.

### Fix Checklist

- [x] No implementation fixes required for this issue.
  - [x] Verified the new meta-content subroutine, extraction-only helper CLI boundary, fixture smoke, three website blueprint wirings, reference-index row, and framework vocabulary/allocation docs.
  - [x] Re-ran targeted verification: meta-content smoke, skill-shape scan, hooks typecheck, contracts verify, and diff check.
  - [x] Classified the `hooks:verify` / `framework:verify` failure as issue-external: `test-library-injection.ts` fails `dev-build-astro legacy injection remains byte-equivalent`; this issue does not touch `dev-build-astro`, that hook test, or hook snapshot fixtures.
  - [x] Dual-consult parallel check (Claude) confirmed the same verdict: no blocking findings, repair pass resolved Codex's F1 and F2, smoke re-runs PASS. Residual non-blocking risk: smoke exercises 6 of 13 citation codes (plan G.2 does not require exhaustive coverage).

## Regression Checklist

- No behavior change in `verify/component-coverage`, `verify/content-extraction-coverage`, `verify/css-output-coverage`, `verify/remediation-coverage`. The other four existing subroutines remain unchanged.
- `verify/render-coverage` gains only a slice-header line — no behavior change.
- `verify/content-writing-coverage` gains a slice-header line plus one additive Cross-reference clause that is a no-op when no primary-keyword source resolves for a route.
- `test-audit-technical-seo` planning and validation modes unchanged. The new subroutine relieves the audit skill of deterministic first-detector duty without modifying the audit skill itself or its emitter.
- `test-verify`'s SKILL frontmatter (`model: sonnet, tools: Read, Glob, Grep, Bash`) unchanged. No new tool surface.
- Every shipped blueprint that previously parsed still parses. The three website blueprints carry one new `## Phase Contracts` row each; the three rows use stable per-blueprint PCC codes that are next-free in each series.
- `framework:verify` (which gates `contracts-verify.ts` and `scan-skill-shape.ts`) passes against the three updated blueprints and against the new subroutine file.

## Rollout Notes

Additive subroutine. Consumer-project blueprints that do not invoke `verify/meta-content-coverage` continue to behave identically. The three named website blueprints pick up the new wiring automatically through the framework-side blueprint edits. No consumer-project blueprint changes required for the catch-early behavior to take effect.

Plan-correspondence is a dual contract:

- Direct `test-verify` invocations against an arbitrary built site: missing `meta-mapping.md` → plan-correspondence assertions skip; other assertions run.
- Invocations through the three website blueprints: `seo-planning` is checkpointed upstream of `development-render-verify`, so a missing `meta-mapping.md` after `seo-planning` ran is a handoff contract failure surfaced by the existing handoff-schema hook (`.claude/hooks/validation/validate-handoff-schema.ts`) and named in each blueprint's new `## Phase Contracts` row — not a quiet pass.

## Done Means

The witness defect class (61 of 164 routes sharing one meta description, plus the template-hygiene checks named in the seed) is caught at `development-render-verify` rather than `seo-validation` in every shipped website blueprint that has both phases. The next consumer-project website blueprint with a `seo-validation` phase does not need any opt-in to gain the catch-early behavior. `.claude/workspaces/seo/blueprints/technical-seo-audit.md` is correctly left out of scope because it has no rendered-build artifact.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md` — parent skill; gains a new subroutine row.
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` — new subroutine.
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — gains slice header.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — gains slice header + one Cross-reference clause.
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` — reference for citation-code style.
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — reference for multi-stage internal assertions emitting one verdict.
- `.claude/skills/test-verify/scripts/extract-css-classes.js` — model for `extract-meta-slice.js` shape (CommonJS, argv-driven, JSONL stdout, no dependency guard).
- `.claude/skills/test-audit-technical-seo/SKILL.md` — current first detector for the four defect classes; not modified, just relieved of detection responsibility.
- `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` — live emitter for `meta-mapping.md`; not modified.
- `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md` — pins the on-disk shape the new parser conforms to (Quick Reference Table + Page-by-Page Mapping per-page tables).
- `.claude/skills/_principles/principles-test.md` — `Bugs Are Cheaper Early`, `Specificity Over Vagueness`, `Reproduce Before Report`.

### Documentation

- `.claude/docs/reference-index.md` — updated in the same edit pass at parent-skill granularity for `test-verify`.
- `.claude/docs/framework-overview.md` — verification-cadence intent surface; cross-reference only (no edit unless a user-facing intent statement changes).
- `.claude/docs/concepts.md` — gains the Render-layer slice vocabulary row.
- `.claude/docs/llm-context.md` — agent-facing quick reference; gains the new subroutine and slice vocabulary.
- `.claude/docs/validation.md` — explicit-verification-phase doctrine surface; cross-reference only.

### Workflow

- `.claude/workflow/orchestrator/verification.md` — gains the Verifier Allocation Rule section.
- `.claude/workflow/skill-shape-contract.md` — the new subroutine conforms to the parent skill's tool / model contract; cross-reference only.
- `.claude/workflow/scripts/contracts-verify.ts` — Phase Contracts scanner; enforces evidence-path-exists ordering (R6).
- `.claude/workspaces/website/blueprints/local-business-website.md` — subroutine wiring + Phase Contracts row.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — subroutine wiring + Phase Contracts row.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — subroutine wiring + Phase Contracts row.

### Principles

- `.claude/skills/_principles/principles-test.md` — Bugs Are Cheaper Early (justifies the upstream reallocation), Specificity Over Vagueness (forces the stable per-assertion citation codes), Reproduce Before Report (forces the smoke to ship alongside the subroutine).

### Root Artifacts

- `.claude/schemas/handoff-v1.schema.yaml` — the verified-input contract the new subroutine participates in; expected to remain untouched.
- `package.json` — `node-html-parser` already declared; no new dependency installs required.

## Doc/Code Tensions

- `framework-overview.md` and `verification.md` describe the cadence as catch-early. The verifier subroutine catalog under `.claude/skills/test-verify/subroutines/verify/` enumerates one subroutine per artifact class and reads meta-tag presence only at render-coverage time, leaving meta semantics unread. The new Verifier Allocation Rule resolves this by naming the policy explicitly.
- `concepts.md` enumerates `Handoff`, `Checkpoint`, `Deterministic verification`, `Verification phase`, `Shared deliverable`, and `Verification gate script`, but names no render-layer slice. The new `Render-layer slice` row resolves this for the three subroutines this issue directly touches; the other four remain ad hoc until the operator-invariant primitive lands.
- The downstream `test-audit-technical-seo` skill ships a `scope: validation` pass that today is the first detector of meta-content uniqueness, meta-vs-plan correspondence, empty headings, error-page indexability defaults, and title-length caps. The new subroutine relieves the audit skill of deterministic first-detector duty for these defect classes without modifying the audit skill itself.
- `test-audit-technical-seo`'s `subroutines/planning/meta-tag-generation.md` documents title and description format strings per template type but does not document the on-disk file format. The two kit templates (`meta-mapping-template.md` v1.0.0 and `planning-meta-mapping-template.md` v2.0.0) pin the actual shapes. The new parser conforms to the v2.0.0 planning template (Quick Reference Table + Page-by-Page Mapping). This tension is informational, not blocking — the parser does not require the subroutine to document the shape, only that the template does.

## Addendum Log

- 2026-05-23 - Check pass by Codex (checker LLM: Codex, GPT-5-based session; exact model label not exposed) found no blocking implementation findings. The issue root advanced from `C-ready-meta-verification-coverage` to `D-merge-meta-verification-coverage`; targeted verification passed, while `hooks:verify` and `framework:verify` remain blocked by the issue-external `dev-build-astro legacy injection remains byte-equivalent` selftest.
- 2026-05-23 - Dual-consult parallel check pass by Claude (checker LLM: Claude Opus 4.7, 1M context) independently confirmed the Codex verdict against the post-repair surface. Helper `extract-meta-slice.js` is extraction-only (no assertion logic, no discovery walk); smoke `test-meta-content-coverage.ts` spawns the helper CLI via `node:child_process.spawnSync` and expresses the markdown procedure as quarantined test code; subroutine markdown distinguishes the two unresolved-mapping diagnostic strings at lines 15-16. Re-ran the smoke (PASS). No new findings emerged. Residual non-blocking risk: smoke covers 6 of 13 citation codes; plan G.2 does not require exhaustive coverage. Claude's findings narrative captured in `implementation/claude.md` under `## Implementation Check Pass`.

- 2026-05-20 — Implementation brief seeded during issue import. Content remained placeholder until planning synthesis lands.
- 2026-05-23 — Implementation synthesis written. Both consultants converged on subroutine shape, three-blueprint scope (with `technical-seo-audit.md` excluded), additive change posture, slice-vocabulary scope, exact-string equality for uniqueness, citation-code style, fixture-driven smoke under `.claude/skills/test-verify/scripts/`, workspace-root glob for `meta-mapping.md` discovery, unit-spec-first writer-side source order with `meta-mapping.md` fallback, and `node-html-parser` as the HTML parser. The synthesis pass resolved five rebuttal-surfaced sharpenings: (1) implementation/plan.md rewrite is the named first sequencing step (this rewrite); (2) parse the live markdown-table shape from `kit/planning-meta-mapping-template.md` instead of inventing a YAML-fenced `routes:` block (live emitter inspection confirmed the markdown-table shape); (3) no dependency guard in `extract-meta-slice.js` (the `extract-css-classes.js` precedent does not have one); (4) no PR split fallback (the planning brief's optional plan-correspondence + dual blueprint contract handles missing-artifact case inside one PR); (5) `render-coverage` slice header reads `body + meta-presence-only` to reflect its live behavior. The H1-multi-element-demote-to-info fallback is rejected — single-non-empty-H1 is an acceptance criterion and must fail upstream. No unresolved forks remain. Awaiting operator approval to advance the issue root from `I-synth-` to `I-ready-` and run `tamdoma-implement-issue`.
- 2026-05-23 — Operator approved the synthesized execution brief. Issue root advanced from `I-synth-meta-verification-coverage` to `I-ready-meta-verification-coverage` in both the main checkout and the active worktree via `git mv`. Execution-ready; next durable step is `tamdoma-implement-issue` against the worktree.
- 2026-05-23 — Review pass by Codex (checker LLM: Codex, GPT-5-based session; exact model label not exposed) moved the issue from `C-ready-meta-verification-coverage` to `C-fix-meta-verification-coverage`. Finding: the fixture smoke exercises helper-exported assertion logic rather than the markdown subroutine procedure required by the implementation contract; full-gate verification also remains caveated by an issue-external library-injection selftest failure.
- 2026-05-23 — Repair pass by Codex removed the helper-owned parser/evaluator/discovery exports, rewrote the smoke to invoke the helper CLI and fixture-exercise the markdown procedure, split the unresolved-mapping INFO diagnostics, and reclassified the remaining `hooks:verify` / `framework:verify` failure as issue-external (`dev-build-astro legacy injection remains byte-equivalent`). QA found no blocking repair findings; issue root advanced to `C-ready-meta-verification-coverage`.
- 2026-05-23 — Repair QA pass by Codex verified the C-fix repair. `extract-meta-slice.js` is extraction-only and has no helper-owned parse/evaluate/discovery exports; `test-meta-content-coverage.ts` invokes the helper CLI and keeps procedure checks inside the smoke fixture path; `meta-content-coverage.md` distinguishes workspace-root-not-found from missing `seo-planning` mapping. Re-ran the smoke and skill-shape scan successfully. The remaining `hooks:verify` failure is classified issue-external because no active diff touches `dev-build-astro`, `test-library-injection.ts`, or hook snapshot fixtures.
