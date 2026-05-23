# Position

Codex supports implementing the synthesized planning decision, but with one sequencing correction: `implementation/plan.md` is still a provisional placeholder that says planning synthesis is pending, while `planning/plan.md` now contains the approved execution contract. The implementation synthesis pass must rewrite `implementation/plan.md` from that inherited planning decision before `tamdoma-implement-issue` runs, because `plan.md` is the canonical judge file for the phase and implementation should not execute from stale placeholders.

The concrete implementation should stay additive and use the framework's existing hierarchy: `test-verify` remains the skill, `verify/meta-content-coverage` is a new subroutine under its advertised catalog, and blueprint phases select it through the plural `subroutines:` array. Blueprint-selected subroutine arrays are exact ordered targets carried into the handoff, and `SKILL.md` owns the advertised catalog for local planning (`.claude/workflow/skill-shape-contract.md`). This keeps the change inside the existing Workspace > Blueprint > Phase > Skill > Subroutine model (`.claude/docs/llm-context.md`).

The implementation should not create a new runtime verifier framework. Existing `test-verify` coverage files are markdown execution procedures with `Read`, `Cross-reference`, `PASS threshold`, and `FAIL threshold` sections, and `test-verify/SKILL.md` dispatches the loaded procedure inline (`.claude/workflow/skill-shape-contract.md`). The new meta subroutine should match that shape, while the smoke under `.claude/skills/test-verify/scripts/` should be a small deterministic fixture check for the named extraction and comparison rules, not a parallel productized verifier.

# Recommended Direction

1. Rewrite `implementation/plan.md` during implementation synthesis before execution. The current implementation brief still says "Pending planning synthesis"; the inherited planning brief is the current contract and should be copied into an execution-grade plan with the same scope, deliverables, risks, verification steps, framework anchors, and technical-seo-audit exclusion.

2. Add `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` as one markdown subroutine. Use the existing subroutine structure: `Read`, `Cross-reference`, `PASS threshold`, and `FAIL threshold`. Put `Render-layer slice: meta` directly under the title. Include the indexable-route filter, accepted `meta-mapping.md` table shape, route-key normalization, exact-string uniqueness checks, plan-correspondence checks, H1 checks, length caps, and 404 noindex default inside the procedure text.

3. Register the subroutine in `.claude/skills/test-verify/SKILL.md` and keep the parent skill tool surface unchanged. The parent skill already declares `Read, Glob, Grep, Bash`, and subroutines should stay leaf procedures rather than dispatching sibling subroutines or spawning other agents (`.claude/workflow/skill-shape-contract.md`).

4. Extend `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` with the writer-side title-vs-primary-keyword assertion. The source order should be unit spec first, then `meta-mapping.md`, because `write-content` unit specs are designed to carry SEO title, description, and keyword inputs extracted from `meta-mapping.md` before unit execution.

5. Update only the touched vocabulary and cadence docs. Add `Render-layer slice` to `.claude/docs/concepts.md`, update the `test-verify` inventory blurb in `.claude/docs/llm-context.md`, and add the Verifier Allocation Rule to `.claude/workflow/orchestrator/verification.md`. Do not do a catalog-wide slice-header migration; add slice headers only to the new subroutine, `render-coverage`, and `content-writing-coverage`.

6. Wire exactly the three website blueprints named by the planning decision: local business, national brand, and ecommerce. Append `verify/meta-content-coverage` after `verify/render-coverage` in each `development-render-verify` phase. Add one `## Phase Contracts` blocking row per blueprint with `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, and evidence `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`. The Phase Contracts scanner requires evidence paths to exist and checks duplicate failure codes, so choose unused codes rather than reusing nearby handoff codes (`.claude/docs/concepts.md`).

7. Leave `.claude/workspaces/seo/blueprints/technical-seo-audit.md` unchanged. That blueprint is an external crawl and audit workflow, not a website build with a preceding `development-render-verify` phase or owned rendered-build artifact.

8. Update `.claude/docs/reference-index.md` in the same edit pass. Keep the `test-verify` row at parent-skill granularity and add the new related docs there; do not add per-subroutine index rows unless the existing index already has that convention.

9. Add one fixture-driven smoke under `.claude/skills/test-verify/scripts/`. The smallest useful version can create temporary rendered HTML and a temporary `meta-mapping.md`, then assert duplicate description, plan mismatch, missing H1, over-cap title, and indexable 404 produce the planned citation codes. This follows the testing principle that findings should be reproducible and specific (`.claude/skills/_principles/principles-test.md`).

# Risks

1. The stale implementation plan is the main workflow risk. If execution starts from the placeholder brief, it can miss the sharpened planning decisions on three-blueprint scope, parser shape, indexable-route filtering, and no invented error-page override.

2. The smoke script can accidentally become a second verifier implementation. Keep it narrowly fixture-oriented and aligned to the markdown subroutine contract, with no blueprint/runtime integration path.

3. Phase Contracts rows are brittle by design. The scanner checks known `enforced_by` values, evidence predicates, on-disk evidence, phase names, and duplicate failure codes, so the blueprint rows should be added only after the new subroutine file exists.

4. The writer-side keyword check depends on discoverable per-route keyword data. It should be an additive assertion gated on unit spec or `meta-mapping.md` presence, not a new required input for arbitrary Direct Mode `test-verify` runs.

5. The issue should not drift into SEO audit policy. The downstream technical SEO audit still owns judgment-bound crawl findings and remediation triage; this issue only moves deterministic first-detection earlier (`.claude/docs/validation.md`).

# Simpler Alternative

The only acceptable simplification is sequencing, not scope: first rewrite `implementation/plan.md` into a current execution brief, then let both implementation consultants respond to that exact brief. Dropping the docs update, blueprint Phase Contracts rows, or fixture smoke would fail the planning acceptance criteria and would leave the framework's documented catch-early intent ahead of its executable verifier catalog.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized `planning/plan.md` before execution approval.
- [ ] Add `verify/meta-content-coverage` as a markdown subroutine matching existing `test-verify` procedure shape.
- [ ] Register the new id in `.claude/skills/test-verify/SKILL.md`.
- [ ] Extend `verify/content-writing-coverage` with unit-spec-preferred primary keyword matching and `meta-mapping.md` fallback.
- [ ] Add slice headers only to `meta-content-coverage`, `render-coverage`, and `content-writing-coverage`.
- [ ] Update `concepts.md`, `llm-context.md`, and `workflow/orchestrator/verification.md`.
- [ ] Wire local-business, national-brand, and ecommerce website blueprints only.
- [ ] Add one new Phase Contracts row per wired blueprint with unique failure codes and evidence pointing at the new subroutine.
- [ ] Leave `technical-seo-audit.md` unchanged.
- [ ] Update `reference-index.md` at parent-skill granularity.
- [ ] Add one narrow smoke script under `.claude/skills/test-verify/scripts/`.
- [ ] Verify with `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, and `bun run skills:scan`.

## Rebuttal Addendum

Claude's implementation position usefully sharpens two execution details: a small helper script modeled on `extract-css-classes.js` is a good fit for the existing `test-verify/scripts/` seam, and `node-html-parser` is already present in `package.json`, so an HTML extraction helper does not require a new dependency. That fits the parent skill's existing Bash-invoked helper pattern and keeps the subroutine itself as a markdown procedure rather than a new verifier framework (`.claude/workflow/skill-shape-contract.md`).

I would not adopt Claude's proposed YAML-fenced `routes:` contract for `meta-mapping.md` as written. The live planning template and planning subroutines describe a markdown meta mapping: a Quick Reference table plus page-by-page mapping tables, and the national/ecommerce subroutines also say they return markdown tables. I found no existing YAML-fenced `routes:` shape in the live `test-audit-technical-seo` planning surfaces. Changing the emitter to produce that new shape would expand this implementation into the downstream audit/planning skill, while the planning decision explicitly leaves `test-audit-technical-seo` unchanged except as a relieved downstream detector. The implementation should parse the existing markdown table/page-by-page shape, or the synthesis should explicitly record a new scope decision before touching the emitter.

Claude's workspace-root glob for `meta-mapping.md` is better than an unbounded multi-hop search, but it should not replace the planning brief's dual contract. For arbitrary Direct Mode `test-verify`, a missing mapping can skip plan-correspondence. For the three website blueprints, the upstream `seo-planning` artifact is part of the phase contract, so absence should be treated as a handoff/contract failure rather than a quiet skip. The implementation plan should preserve that difference because blueprint `subroutines:` are exact selected targets and Phase Contracts rows are scanned as the documented enforcement surface (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/concepts.md`).

I also disagree with a few downgrade paths in Claude's proposal. Demoting duplicate H1 to info if a witness trips it conflicts with the planning acceptance criterion that a missing single non-empty H1 must fail upstream. Splitting PR 1 to omit plan-correspondence and the writer-side title-vs-primary-keyword extension would likewise fail the current acceptance criteria unless the implementation synthesis deliberately changes the issue contract. The better fallback is not a scope split; it is to keep plan-correspondence optional at the subroutine level while preserving the blueprint-level contract.

Two smaller corrections should go into synthesis. First, `verify/render-coverage` should declare `Render-layer slice: body + meta-presence-only`, not plain `body`, because its current procedure already samples expected strings and can include head/meta presence without doing semantic meta comparison. Second, `verify/content-writing-coverage` should source the primary keyword from the writer unit spec first and fall back to `meta-mapping.md`; Claude's version skips the unit-spec-preferred source that the planning brief chose from the write-content contract.

Finally, I would avoid a new dependency guard in `extract-meta-slice.js`. The existing helper does not wrap `require()` in a custom dependency check, and `node-html-parser` is already a declared project dependency. Let the process fail directly if the dependency is removed; adding a bespoke `MISSING_DEPENDENCY` layer is extra runtime behavior without a repo-local precedent in this seam.

## Implementation Check Pass

Last review date: 2026-05-23
Reviewer: Codex (independent check pass on `C-fix-meta-verification-coverage`)
Plan source: `issues/C-fix-meta-verification-coverage/implementation/plan.md`
Implementation surface: ten framework files modified plus three new files under `.claude/skills/test-verify/` (subroutine, helper, smoke), per the worktree's diff against HEAD.
Verdict: Findings outstanding. Recommend the issue stays at `C-fix-` pending repair of F1; F2 is a one-line clarity fix.

### Findings

**F1 — [HIGH] Helper exports a parallel-verifier surface that the markdown subroutine does not invoke at runtime.**

The synthesis decision recorded in `implementation/plan.md` Workstream G.2 is explicit: "The smoke must drive the markdown subroutine's procedure, not reimplement assertion logic in TypeScript. The markdown subroutine remains the single execution procedure; the smoke is a fixture-driven exercise of that procedure."

`.claude/skills/test-verify/scripts/extract-meta-slice.js` exports four functions: `extractMetaSlice`, `evaluateMetaSlice`, `parseMetaMappingMarkdown`, and `discoverMetaMappingPath`. The CLI entrypoint (lines 217-225) dispatches only `extractMetaSlice` when the script is invoked as `node extract-meta-slice.js <dist_path>` — that one-argument shape is the sole invocation the markdown subroutine documents (`.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` Cross-reference step 2). The other three exports are unreachable from the LLM dispatch path.

The smoke at `.claude/skills/test-verify/scripts/test-meta-content-coverage.ts` drives `helper.parseMetaMappingMarkdown` (line 94), `helper.extractMetaSlice` (line 95), `helper.evaluateMetaSlice` (line 95), and `helper.discoverMetaMappingPath` (lines 127, 134, 141, 151) directly rather than the markdown procedure. The assertion suite the LLM follows at runtime (subroutine Cross-reference steps 3-12) is code-duplicated as `evaluateMetaSlice` (lines 195-214) plus its helpers `assertPresence`, `assertUniqueness`, and `assertPlanCorrespondence`. The discovery walk and the markdown parser the procedure narrates (subroutine lines 12-22) are code-duplicated as `discoverMetaMappingPath` (helper lines 125-160) and `parseMetaMappingMarkdown` (helper lines 67-123).

Two truth sources now exist for the same contract:

- The markdown procedure the LLM follows at runtime.
- The helper functions the smoke tests against.

A future markdown-procedure change (new assertion, new citation code, route-key normalization tweak) is not caught by the smoke unless `evaluateMetaSlice` / `parseMetaMappingMarkdown` / `discoverMetaMappingPath` are updated in lockstep, and vice versa. The smoke currently confirms the helper is internally consistent — not that the markdown subroutine and the helper agree. That is precisely the parallel-verifier pattern Risk #2 of this file's original position named and the synthesis pass explicitly accepted as Concession #4 in Claude's rebuttal.

Smallest safe fix: keep only `extractMetaSlice` plus the extraction-only primitives (`walkHtmlFiles`, `normalizeText`, `routeFromFile`) in `extract-meta-slice.js`. Delete `evaluateMetaSlice`, `assertPresence`, `assertUniqueness`, `assertPlanCorrespondence`, `parseMetaMappingMarkdown`, `parseQuickReferenceTable`, `parsePageMappingTables`, `cleanFieldName`, `splitMarkdownRow`, `workspaceRootFromLogPath`, `findMetaMappings`, `discoverMetaMappingPath`, `isIndexable`, and `normalizeRouteKey` from the module exports. Rewrite `test-meta-content-coverage.ts` to spawn the helper CLI via `node:child_process.spawnSync`, parse the JSONL stdout, then execute the markdown subroutine's procedure inline in TypeScript against the fixtures (the smoke's TypeScript expression of the procedure is the legitimate quarantined parallel — it is test code, not a runtime path, and it is what the synthesis pass authorized). The LLM remains the canonical executor of the markdown procedure; the smoke remains the only place the assertion suite has a second expression, and that second expression is scoped to test fixtures rather than exposed as a helper export.

Files implicated:

- `.claude/skills/test-verify/scripts/extract-meta-slice.js` lines 59-160, 162-213, 227-233.
- `.claude/skills/test-verify/scripts/test-meta-content-coverage.ts` lines 34, 87-108, 110-158.

**F2 — [MEDIUM] `discoverMetaMappingPath` emits a misleading INFO string for the zero-matches case, and the subroutine markdown inherits the same string.**

`.claude/skills/test-verify/scripts/extract-meta-slice.js` lines 148 and 154 both emit `'INFO: meta_mapping_path unresolved (workspace root not found)'`. Line 148 fires when `workspaceRootFromLogPath` returned null (walk-up genuinely failed). Line 154 fires when the walk-up succeeded but `findMetaMappings(seoPlanningRoot)` returned zero entries — workspace root is present, the `seo-planning` artifact is absent. The shared message will mislead an operator chasing the silent skip: they will inspect workspace-root resolution when the real cause is a missing `seo-planning` deliverable.

`.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` line 15 narrates the same string for the zero-matches case, so the markdown procedure and the helper are aligned on the wrong text. Fix lands in both places.

Smallest safe fix:

- `extract-meta-slice.js` line 154: change to `'INFO: meta_mapping_path unresolved (no seo-planning meta-mapping.md in workspace deliverables)'`.
- `meta-content-coverage.md` line 15: split the zero-matches branch text from the workspace-root-not-found branch text.

Verdict polarity is unchanged either way; this is a diagnostic-clarity repair.

### Open Questions or Assumptions

- The Review Addendum on `plan.md` reports `bun run hooks:verify` and `bun run framework:verify` halt at a `dev-build-astro` legacy library-injection snapshot mismatch outside this issue's changed files, plus pre-existing `backlink-portfolio` `outputs_written` warnings from `contracts:verify`. Spot-checked by re-running `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts` — the smoke emits `PASS meta-content-coverage smoke`. That confirms the helper's reimplementation is self-consistent, which is F1's structural concern rather than a runtime bug.
- Did not re-run `bun run hooks:typecheck` or `bun run framework:verify`; relying on the Review Addendum's prior-pass claim. If F1 is repaired by deleting helper exports, both should be re-run.
- Did not read `implementation/claude.md` to preserve Codex's independent reading of the implementation surface.

### Coverage Summary

- Subroutine shape: PASS. `Read`, `Meta mapping discovery`, `Meta mapping parser shape`, `Indexable route filter`, `Cross-reference`, `PASS threshold`, `FAIL threshold` blocks all present. Slice header `Render-layer slice: meta` on the first content line. Citation codes match `implementation/plan.md` FAIL block.
- Subroutine registration: PASS. `verify/meta-content-coverage` row present in `.claude/skills/test-verify/SKILL.md` `## Subroutines` table. Parent skill frontmatter tools (`Read, Glob, Grep, Bash`) unchanged.
- Writer-side extension: PASS. `inputs.seo.keywords.primary` unit-spec source preferred with `meta-mapping.md` fallback. Slice header `Render-layer slice: body` present. Assertion gated on artifact discoverability. Citation `WRITE_TITLE_KEYWORD_MISSING:<route>:<primary_keyword>` matches plan.
- Slice-vocabulary scope: PASS. Slice headers added only on `meta-content-coverage`, `render-coverage` (`body + meta-presence-only`), and `content-writing-coverage` (`body`). Other four existing subroutines untouched per planning brief Q2.
- `concepts.md`: PASS. Render-layer slice row added with five named slices.
- `llm-context.md`: PASS. `test-verify` Skill Inventory entry names new subroutine and slice vocabulary.
- `verification.md`: PASS. Verifier Allocation Rule section added after `## Explicit Verification Phases`. Body matches plan text. `verify/meta-content-coverage` appended to the recommended-subroutine list.
- Blueprint wirings: PASS. `verify/meta-content-coverage` appended to `development-render-verify.subroutines` in all three blueprints. `*-meta-slice-omission-example` Phase Contracts rows added with `PCC-LBW-907`, `PCC-NBW-030`, `PCC-ECOM-030`. Confirmed `PCC-LBW-904` and `PCC-LBW-905` are already used by `local-business-data-foundation-barrier` and `local-business-component-foundation-barrier`, so `907` is genuinely next-free past `906`. Evidence paths point at the on-disk subroutine file (satisfies `contracts-verify.ts` evidence-path-exists predicate).
- `technical-seo-audit.md`: PASS. Unchanged.
- `reference-index.md`: PASS. `test-verify` row's Related Docs gains `.claude/workflow/orchestrator/verification.md`. Granularity stays at parent-skill.
- Helper script: FAIL. F1, F2.
- Smoke script: FAIL. F1.

Issue state: stays `C-fix-meta-verification-coverage` pending F1 repair. F2 is a one-line fix in two places. No other findings from this independent pass.

## Addendum Log

- 2026-05-23: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, framework docs, and live framework surfaces only; Claude's implementation position was not read.
- 2026-05-23: Codex implementation rebuttal written after syncing Claude's independent implementation position from the primary checkout into the active worktree; rebuttal targeted Claude's independent position only.
- 2026-05-23: Codex independent implementation check pass written against `C-fix-meta-verification-coverage`. Read `implementation/plan.md`, sibling `planning/plan.md`, the new subroutine, the helper `extract-meta-slice.js`, the smoke `test-meta-content-coverage.ts`, the modified `SKILL.md`, the modified `verify/content-writing-coverage.md` and `verify/render-coverage.md`, `.claude/workflow/orchestrator/verification.md`, and diffs of the three website blueprints plus `concepts.md`, `llm-context.md`, and `reference-index.md`. Did not read `implementation/claude.md` to preserve independence. Re-ran the smoke once; reported PASS. Two findings (F1 HIGH, F2 MEDIUM). Recommend the issue stays at `C-fix-` pending Claude's parallel check pass and synthesis.
