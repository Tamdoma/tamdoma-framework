# Implementation Brief — meta-mapping-extraction

Inherited from synthesized `planning/plan.md`. This is the execution contract for the implementation phase; it supersedes the prior scaffold.

## Inherited Intent Snapshot

- **Requested change:** Make the `dev-build-astro` content-extraction subroutine consume the `seo-planning` meta-mapping deliverable so `meta.title`/`meta.description` written into `src/data/` JSON match the SEO-authoritative plan instead of drifting from it.
- **Execution outcome sought:** Eliminate the "data-file meta tags silently diverge from meta-mapping" defect class at the data-production step, with render-verify demoted from sole gate to backstop.
- **Why this implementation matters now:** A real `local-business-website` run shipped 48 of 53 pages with "Good Gene" instead of "Good Gene Medical" plus two de-optimized journey-step titles, because the only enforcement point (`verify/meta-content-coverage`) was operationally bypassed.
- **Constraints and exclusions:** Markdown/prose contract work only — no `.ts` change is expected. Do not modify `verify/meta-content-coverage`, the meta-mapping format, or `test-audit-technical-seo`. Scope is exactly the two fields `meta.title` and `meta.description`; not body copy. No speculative `validate-handoff-schema.ts` edit. No new HALT path.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse the existing pre-pass→batch→finalize shared-artifact pattern (`navigation.json`, canonical datasets) rather than introducing a parallel mechanism.
- **Execution trigger:** Execute once the operator approves this brief (`I-synth` → `I-ready`).

## Implementation Scope

Four surfaces, in dependency order:

1. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — declare the input, add the single-writer pre-pass (Step 2.7) that writes `src/data/shared/meta-lookup.json`, and state the absolute-authority override in Step 2.
2. `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md` — read the shared lookup read-only and reference the Step 2 override.
3. `.claude/skills/dev-build-astro/SKILL.md` — add `meta_mapping_path` to the top-level `inputs.optional` manifest and the `phases/content-extraction` catalog row (doc/fallback accuracy, not the acceptance gate).
4. `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` — wire `meta_mapping_path` as a keyed handoff input.

## Non-Goals

- No change to `verify/meta-content-coverage` (remains the second layer; assertions 9/10 `META_PLAN_MISMATCH` unchanged).
- No change to `test-audit-technical-seo` or the meta-mapping markdown format / Quick Reference Table schema.
- No body-copy brand-consistency work.
- No brand-new verification gate, no new HALT path.
- No edit to `validate-handoff-schema.ts` unless a concrete verification failure surfaces after the edits.
- No hand-authored `verified_inputs` array in blueprint markdown (the orchestrator builds it — see Doc/Code Tension 1).

## Deliverables

1. `content-extraction.md`: `meta_mapping_path` (`type: path`, optional) declared in both the frontmatter `inputs.optional` block and the `## Input` table.
2. `content-extraction.md`: new **Step 2.7** "Meta-Mapping Lookup Generation" in the single-writer pre-pass window, named in `## Execution Model: Three-Phase Split` with the "page workers MUST NOT rewrite shared artifacts" concurrency note.
3. `src/data/shared/meta-lookup.json` — a route-keyed `{title, description}` map written by Step 2.7 (build-time intermediate; no-op when the input is absent).
4. `content-extraction.md`: absolute-authority override of `meta.title`/`meta.description` stated in **Step 2**, with per-overridden-field `WARN: META_PLAN_OVERRIDE:<route>`.
5. `content-extraction-batch.md`: read-only consumption of `src/data/shared/meta-lookup.json` plus a reference to the Step 2 override and the shared route-normalization rule.
6. `SKILL.md`: `meta_mapping_path` in the top-level `inputs.optional` manifest and the `phases/content-extraction` catalog input row.
7. All three blueprint handoffs carry a keyed `meta_mapping_path` Context-to-pass entry so the generated handoff JSON includes `inputs.meta_mapping_path` and (orchestrator-built) `verified_inputs: [..., "meta_mapping_path"]`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The lookup artifact slots into the existing pre-pass→batch shared-artifact convention; no new abstraction type or placement convention is introduced.

## Risks

1. **Route-key normalization drift (highest).** The normalization rule is restated inline in three places — the Step 2.7 writer, the batch reader, and (already present) `verify/meta-content-coverage`. If any diverges, the override misses or verify disagrees with extraction and the brand-name drift returns silently. Mitigation: copy the rule verbatim from the normalization step in `verify/meta-content-coverage.md` (lowercase, strip fragment, keep leading slash, trim trailing slash except `/`), add a one-line cross-reference note, and run the explicit drift check in the Regression Checklist.
2. **Override placement that misses the <3-page inline path.** Writing the override only into the batch worker would let single-agent runs (<3 pages) skip it. Mitigation: the rule lives in **Step 2** of `content-extraction.md`, which both the inline (<3) path and the batch path execute; the batch file only references it.
3. **Accidentally authoring `verified_inputs` into a blueprint.** An implementer following the planning brief's "list it in `verified_inputs`" literally could try to add an array that does not exist in blueprint markdown. Mitigation: blueprint wiring is a keyed Context-to-pass entry; `verified_inputs` is orchestrator-built and verified on the generated handoff (Doc/Code Tension 1).
4. **Mapping route present but no matching produced page (or vice versa).** Posture is fallback-on-miss, no HALT, render-verify backstop — correct. A mapping entry that matches nothing is invisible, but the pre-pass cannot detect this (pages are not emitted until Step 2). Treated as an optional finalize-time observability follow-up, not part of the mandatory contract (see Ordered Execution Structure, Step A4 note).
5. **Step numbering collision.** "Step 2.7" must not collide with future canonical-dataset steps and must be reflected in the Three-Phase-Split prose. Low risk; mechanical.

## Ordered Execution Structure

Execute A → B → C → D → E so no surface is committed inert and each step is independently checkable. Docs/markdown only.

**A — `content-extraction.md` (declare + pre-pass + override).** Do A before B (B references the Step 2 rule and the shared artifact A defines).

- **A1.** Add `meta_mapping_path` (`type: path`, optional) to the frontmatter `inputs.optional` block, description "Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)". This frontmatter is the effective validation manifest for the handoff (`validate-handoff-schema.ts` lines 1062–1077).
- **A2.** Add the matching `meta_mapping_path` row to the `## Input` table so the two stay in sync.
- **A3.** Add **Step 2.7 "Meta-Mapping Lookup Generation"** at the end of the single-writer pre-pass window (after Step 2.6, before page-parallel Step 2). Behavior: input absent → no-op + `INFO: meta_mapping_path absent — skipping meta-lookup generation`, write no file. Input present → parse the Quick Reference Table (columns `Page URL`, `Title Tag`, `Meta Description`; fall back to the Page-by-Page Mapping tables exactly as `verify/meta-content-coverage.md` describes), normalize each route key with the inline-restated rule, and write `src/data/shared/meta-lookup.json` as a route-keyed `{title, description}` map.
- **A3b.** Update `## Execution Model: Three-Phase Split` to name Step 2.7 in the sequential pre-pass list and add the "page workers MUST NOT rewrite shared artifacts" concurrency note that 1.6/2.6 already carry.
- **A3c.** Inline-restate the normalization rule verbatim and add a one-line cross-reference to the normalization step in `verify/meta-content-coverage.md` so the prose coupling is visible to future editors. Add a one-line note that `meta-lookup.json` is a build-time intermediate.
- **A4.** In **Step 2**, state the absolute-authority rule: when a normalized route match exists in `src/data/shared/meta-lookup.json`, set `data.meta.title`/`data.meta.description` verbatim from the lookup, overriding any value writer content, the mockup, or composition would otherwise yield, regardless of the Step 1 content-authority model. No route match or absent lookup → current ad-hoc behavior is the fallback. Emit `WARN: META_PLAN_OVERRIDE:<route>` per overridden field, only when the mapping value differs from what extraction would otherwise have written; run continues, no HALT.
  - *Optional follow-up (not mandatory):* a finalize-time `INFO` listing mapping routes that matched no produced page may be added for observability. It is explicitly out of the mandatory contract: both consultants agree it is not required, and it cannot live in Step 2.7 (pages are not emitted until Step 2). Add only if the implementation owner deliberately accepts the extra observable behavior.

**B — `content-extraction-batch.md` (read-only consumer).**

- **B1.** Add `src/data/shared/meta-lookup.json` (read-only) to "Step 2: Load Shared Context (Once)".
- **B2.** Add Scope Restriction rows: Read `meta-lookup.json` = Yes (read-only shared context); Write `meta-lookup.json` = **NO** (pre-pass only).
- **B3.** In the Step 3 inline block, reference the Step 2 absolute-authority rule and require normalizing the page route with the identical rule before lookup. Duplicate no override logic here beyond the read + the route-normalization call.
- **B4.** Confirm `prep/compute-content-batch-assignments` needs no change (shared file, not a per-batch assignment).

**C — parent `SKILL.md` (doc/fallback only).**

- **C1.** Add `meta_mapping_path` (`type: path`, optional) to the top-level `inputs.optional` manifest.
- **C2.** Add `meta_mapping_path` to the `phases/content-extraction` catalog input row so the documented list does not go stale.
- **C3.** These are doc/fallback edits (recorded here, not in the skill): the subroutine frontmatter from A1 is the acceptance gate.

**D — blueprint wiring, one blueprint at a time, verify after each.**

- **D1. `local-business-website.md`:** add a keyed `meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md` entry to the data-extraction handoff's **Context to pass** block (Phase 4e → Phase 5a/5b), formatted exactly like the sibling `composition_maps_path`/`analytics_config_path` entries. **Source: Phase 2c.** Confirm the existing "meta-mapping.md accessible" validation criterion stays.
- **D2. `national-brand-website.md`:** same keyed Context-to-pass wiring on its data-extraction handoff. **Source: Phase 2c.** Confirm or add the "meta-mapping.md accessible" criterion.
- **D3. `ecommerce-website.md`:** wire the keyed `meta_mapping_path` entry on ecommerce's own `development-data-extraction` handoff (Phase 4h → Phase 5). **Source: Phase 2b.** Do not copy the local/national `Phase 5a/5b` prose. Confirm or add the accessibility criterion.
- **D4.** After each blueprint edit, verify the **generated handoff** carries both `inputs.meta_mapping_path` and `verified_inputs: [..., "meta_mapping_path"]` (orchestrator-built from the `type: path` manifest entry). Do not author a `verified_inputs` array into blueprint markdown.
- **D5.** Confirm orchestrator Step 1.5 / invoke-contract verifies `meta-mapping.md` exists for each blueprint before the handoff is written.
- **D6.** Run the handoff-schema verification pass per blueprint; touch `validate-handoff-schema.ts` only on a concrete failure.

**E — verification & regression.** See Regression Checklist.

## Review Addendum

QA reviewer pass: no source findings against the six implementation files. Targeted verification passed for `bun run hooks:typecheck`, `bun run contracts:verify`, `bun .claude/hooks/tests/test-handoff-schema-verified-inputs.ts`, and `bun run docs:audit-drift`.

Residual verification note: no concrete generated handoff artifacts for the three website blueprints were present in this worktree, so the generated-handoff checklist item remains unchecked. The implemented blueprint wiring, manifest path input, invoke-contract handoff rules, and verified-inputs validator behavior were confirmed.

Main implementer verification: `bun run framework:verify` passed end to end after the source edits and QA pass. The generated-handoff item remains a live-run artifact check, not a source-code repair item, because the resolver intentionally does not write `verified_inputs`; invoke-contract Step 3 writes it only after verifying real workspace paths.

## Regression Checklist

- [x] Drift check: normalization rule identical across the Step 2.7 writer, the batch reader, and `verify/meta-content-coverage.md`.
- [x] `verify/meta-content-coverage` unchanged; assertions 9/10 (`META_PLAN_MISMATCH`) still fire as the second layer.
- [x] No new HALT path; happy-path pipeline flow unchanged.
- [x] `meta-lookup.json` no-op path: input absent → INFO + no file written; no batch worker reads a missing file as an error.
- [x] Override fires on both the <3-page inline path and the batch path (Step 2 placement verified).
- [ ] Generated handoff for each blueprint carries `inputs.meta_mapping_path` + orchestrator-built `verified_inputs` entry; no `verified_inputs` array authored into blueprint markdown.
- [x] `bun run hooks:typecheck` / `bun run hooks:verify` clean if any `.ts` was touched (expected: none).
- [x] Search-verify every new `meta_mapping_path` mention lands only on the intended surfaces; no unrelated SEO verifier behavior changed.

## Rollout Notes

- All edits are framework instruction/prose; no runtime code path changes, so there is no migration or data backfill.
- Wire and verify blueprints one at a time (D1→D2→D3) so a handoff-schema regression is isolated to the blueprint that introduced it.
- `validate-handoff-schema.ts` is touched only if a concrete verification failure surfaces; record any such failure before editing.

## Done Means

The content-extraction subroutine treats the meta-mapping as the authoritative source for `meta.title`/`meta.description`, the parent skill and subroutine both declare the input, Step 2.7 writes the shared lookup in the single-writer window, batch workers honor it read-only, the operator sees a per-field `WARN` when an override fires, all three blueprints wire and verify the path through the generated handoff, and a real blueprint run produces matching meta tags before page assembly — with render-verify demoted from sole gate to backstop.

## Addendum Log

- Scaffold created during seed import.
- Both consultants wrote independent implementation positions and one rebuttal round each against the synthesized planning brief.
- Implementation synthesis: rewrote this scaffold into the execution brief. Positions converged on the four-surface patch, inline-mirrored normalization, untouched validator, ecommerce's distinct `development-data-extraction` handoff, WARN+apply, and national=2c. Adopted the grounded refinements both surfaced: concrete **Step 2.7** named in the Three-Phase-Split window; override anchored in **Step 2** to cover the <3-page inline path; blueprint wiring as a keyed Context-to-pass entry with `verified_inputs` verified on the generated handoff (not authored into blueprint markdown). Resolved the one open fork (Claude's optional unmatched-route INFO): excluded from the mandatory contract — both agree it is not required, and it cannot live in Step 2.7 because pages are not emitted until Step 2; recorded as an optional finalize-time follow-up.
- QA reviewer pass: no source findings; marked verified regression checklist items and left the generated-handoff artifact check open because no concrete generated handoff artifacts were present in the worktree.

## Grounding Anchors

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md`
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/schemas/blueprint.schema.yaml`
- `issues/config.yaml`

## Doc/Code Tensions

1. **Planning brief says "list it in `verified_inputs`"; blueprints carry no such array.** `verified_inputs` has zero occurrences in any blueprint and is a runtime handoff-JSON field the orchestrator builds from manifest `type: path` inputs (`handoff-schema.md` lines 71, 168–170). Resolved: blueprint wiring is a keyed `meta_mapping_path` Context-to-pass entry + the existing accessibility criterion; `verified_inputs` materializes at handoff-build time and is verified on the generated handoff. (Both consultants converged on this in rebuttal.)
2. **"After Step 2.6, before Step 2" is a logical window, not a document position.** The file is ordered 1 → 2.5 → 1.6 → 2.6 → 2 → 3 → 4 → 5 → 6. Resolved: add Step 2.7 at the end of the single-writer pre-pass and name it in the Three-Phase-Split prose.
3. **Override must live in Step 2, not only the batch worker.** Both the <3-page inline path and the batch worker execute "content-extraction Steps 1–4". Resolved: state the rule once in Step 2; the batch file references it.
4. **Unmatched-route observability cannot live in the pre-pass.** Step 2.7 runs before pages are emitted, so it cannot know which mapping routes match no produced page. Resolved: the optional INFO, if added at all, belongs at finalize, and is excluded from the mandatory contract.
