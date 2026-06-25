# Position

This is the first independent implementation position, written against the synthesized `planning/plan.md` as inherited decision context. The planning decisions (four surfaces; subroutine frontmatter is the validation gate; no allowlist barrier; `verified_inputs` obligation; mapping is absolute for the two fields; shared `meta-lookup.json` propagation; WARN+apply divergence; inline-mirrored normalization; all three blueprints) are settled and I do not re-open them. My job here is to turn them into an ordered, low-risk execution plan grounded in the live target surfaces, and to surface the execution-grade details the planning brief left implicit.

Grounding the execution against the live surfaces produced four refinements the implementer must respect:

1. **There is no `meta-lookup.json` insertion point at "after Step 2.6, before Step 2" as a literal document position — the document is ordered Step 1 → 2.5 → 1.6 → 2.6 → 2 → 3 → 4 → 5 → 6.** The "single-writer pre-pass" is defined by the `## Execution Model: Three-Phase Split` as Steps 2.5/1.6/2.6, and batch is Steps 2/3/4 (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` lines 54-66). So the new pre-pass step must be added as a new numbered step at the end of that pre-pass window (I propose **Step 2.7**) and the Three-Phase Split prose must be updated to name it, or the single-writer guarantee is only implied, not stated.

2. **The override has to apply on BOTH the batch path and the small-page (<3) inline path.** The batch worker delegates to "content-extraction Steps 1-4" (`batch/content-extraction-batch.md` lines 104-126), and the subroutine itself runs all steps inline for <3 pages (`content-extraction.md` line 64). Stating the absolute-authority rule inside **Step 2** of `content-extraction.md` is what makes it apply to both paths; the batch file only needs the shared-context read plus an apply reference. This is the DRY-correct placement — the rule lives once, in Step 2.

3. **`verified_inputs` is a runtime handoff-JSON field, not blueprint markdown.** Grep confirms zero `verified_inputs` occurrences in any blueprint. The orchestrator's invoke-contract builds `verified_inputs` from the manifest's `type: path` inputs and rejects a handoff that omits a required verified key (`.claude/workflow/orchestrator/handoff-schema.md` lines 71, 168-170, 176-185). So the blueprint-level lever is: add `meta_mapping_path` to the phase's prose **Context to pass** block (matching how `composition_maps_path`/`analytics_config_path` are expressed) and keep the existing "meta-mapping.md accessible" validation criterion. The `verified_inputs` entry then materializes automatically at handoff-build time. The planning brief's "list it in `verified_inputs`" is satisfied by the orchestrator, not by editing a `verified_inputs` array into the blueprint.

4. **Route-key parity is the real correctness hinge.** `meta-lookup.json` is route-keyed using the normalized form (lowercase, strip fragment, keep leading slash, trim trailing slash except `/`) per `verify/meta-content-coverage.md` lines 23-28. The batch worker keys its work by `page_id`/route, and writes `src/data/pages/<routeKey>.json` or `src/data/<family>/<slug>.ts`. The worker must normalize its own page route with the identical rule before looking it up, or the override silently misses and the drift the issue exists to stop reappears. This normalization must match the pre-pass writer AND `verify/meta-content-coverage` exactly — three copies of one rule.

# Recommended Direction

Execute in dependency order so that no surface is committed in an inert state and each step is independently checkable. Docs/markdown only — no `.ts` is expected to change.

**Order: A (subroutine: declare + parse + override rule) → B (batch reader) → C (parent SKILL.md doc/fallback) → D (blueprint wiring, one at a time) → E (verify/regression).** A before B because B references the Step 2 rule and the shared artifact A defines. C and D after A so the input key A declares is the single source of truth the others mirror. D last among the edits because it is the only step that makes the chain live end-to-end.

**Step 1 — `content-extraction.md` input declaration.**
- Add `meta_mapping_path` to the frontmatter `inputs.optional` block as `type: path`, description "Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)" (`content-extraction.md` lines 13-34). This frontmatter is the effective validation manifest for the handoff (`validate-handoff-schema.ts` lines 1062-1077).
- Add the matching row to the `## Input` table (lines 70-79) so the two stay in sync.

**Step 2 — `content-extraction.md` Step 2.7 pre-pass (new).**
- Add Step 2.7 "Meta-Mapping Lookup Generation" immediately after Step 2.6 and before Step 2, and add it to the `## Execution Model: Three-Phase Split` pre-pass list (lines 54-66) and the concurrency note pattern used by 1.6/2.6 ("Page workers MUST NOT rewrite shared artifacts").
- Behavior: when `meta_mapping_path` is absent → no-op + `INFO: meta_mapping_path absent — skipping meta-lookup generation` and write no file. When present → parse the Quick Reference Table (columns `Page URL`, `Title Tag`, `Meta Description`; fall back to the Page-by-Page Mapping tables exactly as `meta-content-coverage.md` lines 20-22 describes), normalize each route key with the inline-mirrored rule, and write `src/data/shared/meta-lookup.json` as a route-keyed `{title, description}` map.
- Inline-restate the normalization rule verbatim and add a one-line cross-reference to `verify/meta-content-coverage.md`'s normalization step so the prose coupling is visible to future editors (Decision 8 in `planning/plan.md`).

**Step 3 — `content-extraction.md` Step 2 override rule.**
- In Step 2 (lines 204-238), state the absolute-authority rule: when a normalized route match exists in `src/data/shared/meta-lookup.json`, set `data.meta.title`/`data.meta.description` verbatim from the lookup, overriding any value writer content, the mockup, or composition would otherwise yield, regardless of the Step 1 content-authority model. When no route match exists or the lookup file is absent, current behavior is the fallback.
- Specify `WARN: META_PLAN_OVERRIDE:<route>` emitted per overridden field only when the mapping value differs from what extraction would otherwise have written; run continues, no HALT.

**Step 4 — `batch/content-extraction-batch.md`.**
- Add `src/data/shared/meta-lookup.json` (read-only) to "Step 2: Load Shared Context (Once)" (lines 95-101).
- Add a row to the Scope Restriction table (lines 57-71): Read `meta-lookup.json` = Yes (read-only shared context); Write `meta-lookup.json` = **NO** (pre-pass only).
- In Step 3's inline block (lines 104-126), reference the Step 2 absolute-authority rule and require normalizing the page route with the same rule before lookup. No new logic is duplicated here beyond the read + the route-normalization call.

**Step 5 — parent `SKILL.md` (doc/fallback only).**
- Add `meta_mapping_path` (`type: path`, optional) to the top-level `inputs.optional` manifest (lines 37-64) and to the `phases/content-extraction` catalog input row (line 209). Record in this brief — not in the skill — that these are doc/fallback edits, since the subroutine frontmatter is the acceptance gate.

**Step 6 — blueprint wiring, one blueprint at a time, verify after each.**
- `local-business-website.md`: add `meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md` to the `Phase 4e → Phase 5a/5b` **Context to pass** block (lines 1083-1102), formatted exactly like `composition_maps_path`/`analytics_config_path`. The "meta-mapping.md accessible" validation criterion already exists (line 1100) — confirm it stays.
- `national-brand-website.md`: same wiring on its data-extraction handoff, **Phase 2c source** (corrected from 2b). Confirm or add the "meta-mapping.md accessible" validation criterion.
- `ecommerce-website.md`: wire `meta_mapping_path` on ecommerce's own `development-data-extraction` handoff (Phase 4h → Phase 5), **Phase 2b source**; do not copy the local/national `Phase 5a/5b` prose. Confirm its meta-mapping accessibility criterion.
- After each blueprint edit, run the handoff-schema verification pass for that blueprint; touch `validate-handoff-schema.ts` only if a concrete failure surfaces (Decision 4 in `planning/plan.md`).

**Step 7 — verify and regression.** See Checklist Workstream E.

# Risks

1. **Route-key normalization drift (highest).** Three inline copies of the normalization rule (pre-pass writer, batch reader, `verify/meta-content-coverage`). If any diverges, the override misses or verify disagrees with extraction, and the brand-name drift returns silently. Mitigation: copy the rule verbatim from `meta-content-coverage.md` lines 23-28, add the cross-reference note, and add an explicit drift-check item to Workstream E.

2. **Override placement that misses the <3-page inline path.** If the override rule is written only into the batch worker, single-agent runs (<3 pages) skip it. Mitigation: the rule lives in Step 2 of `content-extraction.md` (which both paths execute); the batch file only references it. Already baked into the recommended order.

3. **Mapping route present but no matching data page (or vice versa).** A mapping entry for a route that extraction does not produce, or a produced page whose normalized route is absent from the mapping. Decision is fallback-on-miss with no HALT, which is correct, but a mapping entry that never matches any page is invisible. Low severity given render-verify remains the backstop; I recommend an `INFO` (not WARN) listing unmatched mapping routes at the end of Step 2.7 so a gross route-shape mismatch is at least observable. Flag for rebuttal — this is one INFO line, not new enforcement.

4. **Writing `verified_inputs` into the blueprint by mistake.** An implementer following the planning brief's "list it in `verified_inputs`" literally could try to add an array to blueprint markdown where none exists. Mitigation: Step 6 above states the input is wired as prose Context-to-pass and `verified_inputs` is orchestrator-built; this is also captured in Doc/Code Tensions.

5. **Step numbering collision.** Adding "Step 2.7" must not collide with future canonical-dataset steps and must be reflected in the Three-Phase Split prose. Low risk; mechanical.

# Simpler Alternative

None that survives the planning decisions. The local-only first cut was already withdrawn in synthesis (its only rationale — schema-wiring friction — was retired). The one genuine simplification available *within* the agreed scope is to **not** add the Step 2.7 INFO-on-unmatched-routes line (Risk 3) — keep Step 2.7 to write-or-no-op only. That trims one observability line at the cost of leaving gross route-shape mismatches silent until render-verify. I lean toward keeping the INFO line, but it is the only real optional surface and I flag it for the rebuttal round rather than deciding it unilaterally.

# Checklist

**Workstream A — `content-extraction.md` (declare + parse + override)**
- [ ] Add `meta_mapping_path` (`type: path`, optional) to frontmatter `inputs.optional` (lines 13-34).
- [ ] Add matching `meta_mapping_path` row to the `## Input` table (lines 70-79).
- [ ] Add Step 2.7 "Meta-Mapping Lookup Generation" after Step 2.6, before Step 2; parse Quick Reference Table (fallback to Page-by-Page tables), normalize route keys, write `src/data/shared/meta-lookup.json` route-keyed `{title, description}`; no-op + INFO when input absent.
- [ ] Update `## Execution Model: Three-Phase Split` (lines 54-66) to name Step 2.7 in the sequential pre-pass and add the "page workers MUST NOT rewrite" concurrency note.
- [ ] Inline-restate the normalization rule verbatim + cross-reference `verify/meta-content-coverage.md`.
- [ ] In Step 2, state the absolute-authority override for `meta.title`/`meta.description` (mapping wins over writer, mockup, composition) when a normalized route match exists; current behavior is fallback on miss/absent.
- [ ] Specify per-field `WARN: META_PLAN_OVERRIDE:<route>` (only when value differs); run continues, no HALT.

**Workstream B — `batch/content-extraction-batch.md`**
- [ ] Add `src/data/shared/meta-lookup.json` (read-only) to Step 2 shared-context load (lines 95-101).
- [ ] Add Scope Restriction rows: Read `meta-lookup.json` = Yes; Write = NO (pre-pass only) (lines 57-71).
- [ ] In Step 3 inline block (lines 104-126), reference the Step 2 override rule and require identical route normalization before lookup; no duplicated override logic.
- [ ] Confirm `prep/compute-content-batch-assignments` needs no change (shared file, not per-batch assignment).

**Workstream C — parent `SKILL.md` (doc/fallback)**
- [ ] Add `meta_mapping_path` (`type: path`) to top-level `inputs.optional` manifest (lines 37-64).
- [ ] Add `meta_mapping_path` to the `phases/content-extraction` catalog input row (line 209).
- [ ] Record (in this brief, not the skill) that these are doc/fallback edits; subroutine frontmatter is the gate.

**Workstream D — blueprint wiring (all three, verify after each)**
- [ ] `local-business-website.md`: add `meta_mapping_path` (Phase 2c source) to the `Phase 4e → Phase 5a/5b` Context-to-pass block; confirm "meta-mapping.md accessible" criterion stays.
- [ ] `national-brand-website.md`: same wiring, **Phase 2c source**; confirm/add accessibility criterion.
- [ ] `ecommerce-website.md`: wire on the `development-data-extraction` handoff (Phase 4h → Phase 5), **Phase 2b source**; do not copy local/national prose; confirm/add accessibility criterion.
- [ ] Confirm orchestrator Step 1.5 / invoke-contract verifies `meta-mapping.md` exists for each blueprint before the handoff is written, and that `verified_inputs` is orchestrator-built (no `verified_inputs` array authored into blueprint markdown).
- [ ] Run handoff-schema verification per blueprint; touch `validate-handoff-schema.ts` only on a concrete failure.

**Workstream E — verification & regression**
- [ ] Drift check: normalization rule identical across Step 2.7 writer, batch reader, and `verify/meta-content-coverage.md` lines 23-28.
- [ ] `verify/meta-content-coverage` unchanged; assertions 9/10 (`META_PLAN_MISMATCH`) still fire as the second layer.
- [ ] No new HALT path; happy-path pipeline flow unchanged.
- [ ] `bun run hooks:typecheck` / `bun run hooks:verify` clean if any `.ts` was touched (expected: none).
- [ ] Search-verify every new `meta_mapping_path` mention lands on the intended surfaces and no unrelated SEO verifier behavior changed.

## Rebuttal Addendum

This answers Codex's independent implementation position only (its rebuttal addendum is still pending and is not addressed here).

**Where we converge — no fork.** Codex and I reached the same execution shape independently: the four-surface contract patch (parent `SKILL.md` doc/fallback + `content-extraction.md` + `content-extraction-batch.md` + all three blueprints), inline-mirrored normalization with no shared parser to call, `validate-handoff-schema.ts` left untouched until a concrete verification failure, ecommerce's structurally distinct `development-data-extraction` handoff kept off the local/national `Phase 5a/5b` shape, WARN+apply divergence with no new HALT, and render-verify demoted to backstop. National = Phase 2c is correct on both sides. I do not relitigate any of these; authorship is not evidence and we landed in the same place.

The rebuttal is three sharpenings and one open item. Two strengthen Codex's plan; one is a genuine correction of a step that, executed literally, produces a wrong edit.

**1. Correction — `verified_inputs` is orchestrator-built, not a blueprint edit.** Codex's recommended direction wires the blueprints to "list it in `verified_inputs`" and Codex Risk 4 frames the same obligation at the handoff-include layer. Taken literally at the blueprint surface this is wrong and would send an implementer hunting for (or authoring) an array that does not exist: `verified_inputs` has **zero** occurrences across all three blueprints, and it is a runtime handoff-JSON field the orchestrator populates during the invoke-contract verify step, not blueprint markdown (`.claude/workflow/orchestrator/handoff-schema.md` lines 71, 168-170; the field appears only in handoff-JSON examples at lines 28/346/391). The blueprint-level lever is the prose **Context to pass** `meta_mapping_path` entry — formatted like the existing `composition_maps_path`/`analytics_config_path` entries — plus the already-present "meta-mapping.md accessible" validation criterion (`.claude/workspaces/website/blueprints/local-business-website.md` lines 1083-1102). Once the subroutine frontmatter declares `meta_mapping_path` as `type: path`, the `verified_inputs` entry then materializes automatically at handoff-build time. The *obligation* Codex names is real and we agree it must hold; the *placement* of the edit is what I'm correcting. This is captured in my Doc/Code Tension 1.

**2. Strengthening — the pre-pass has no literal "after 2.6, before 2" document slot.** Codex prescribes "a single-writer pre-pass" but inherits the planning brief's logical-window phrasing without resolving it to a document position. The live file is ordered Step 1 → 2.5 → 1.6 → 2.6 → 2 → 3 → 4 → 5 → 6, and the single-writer guarantee is defined by `## Execution Model: Three-Phase Split` (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` lines 54-66), not by adjacency in the prose. So the pre-pass must land as a new numbered step (I propose **Step 2.7**) at the end of the pre-pass window *and* be named in the Three-Phase-Split list with the "page workers MUST NOT rewrite shared artifacts" concurrency note that 1.6/2.6 already carry — otherwise the single-writer property is only implied, and a batch worker could be read as eligible to write `meta-lookup.json`. Codex's plan does not break, but it leaves this implicit; my Step 2 of the recommended order makes it explicit.

**3. Strengthening — anchor the override in Step 2 because of the <3-page inline path.** Codex correctly places the override rule in `content-extraction.md` rather than the batch worker, and we agree. But Codex's rationale stops at "per-page rule"; it does not name *why* the rule must sit in Step 2 specifically. The reason is the <3-page path: the subroutine runs all steps inline in a single agent for fewer than three pages (`content-extraction.md` line 64), while ≥3 pages dispatch to `content-extraction-batch` which delegates to "content-extraction Steps 1-4" (`.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md` lines 104-126). Stating the absolute-authority rule inside Step 2 is the single placement both paths execute. If an implementer reads Codex's "batch workers apply it" bullet as license to write the override into the batch file, single-agent runs silently skip the override and the brand-name drift returns for small sites. Naming the inline-path reason in the brief closes that gap.

**4. Open item I own — observability of unmatched mapping routes.** Codex's plan is silent on the case where a mapping route never matches any produced page (or vice versa). The agreed divergence posture is fallback-on-miss with no HALT, which is right, but a mapping entry that matches nothing is invisible. I proposed one `INFO` line at the end of Step 2.7 listing unmatched mapping routes (Risk 3 / Simpler Alternative in my position). This is the only genuinely optional surface in the whole change and I deliberately did not decide it unilaterally — it is one observability line, not new enforcement, and I defer the keep/drop call to synthesis. I lean keep.

One process note, in agreement with Codex's top risk: the scaffolded `implementation/plan.md` must be rewritten into a real execution brief before any edit is executed. That rewrite is precisely the consult-issue synthesis pass that follows this rebuttal round, so the risk is handled procedurally by the next workflow step rather than by an extra action here.

## Addendum Log

- Initial independent implementation position written against synthesized `planning/plan.md`. Grounded the execution against live surfaces and surfaced four refinements: Step 2.7 insertion point + Three-Phase-Split update; Step 2 override placement covers both batch and <3-page paths; `verified_inputs` is orchestrator-built (no array in blueprint markdown); route-key normalization parity across three copies is the correctness hinge. One optional surface (INFO on unmatched mapping routes) flagged for the rebuttal round.
- Rebuttal addendum written against Codex's independent position. Converged on the four-surface shape, inline normalization, untouched validator, ecommerce handoff, WARN+apply, and national=2c. Corrected one item: `verified_inputs` is orchestrator-built (zero occurrences in blueprints; `handoff-schema.md` lines 71/168-170), not a blueprint edit. Strengthened two: pre-pass needs a concrete Step 2.7 + Three-Phase-Split slot; override must be anchored in Step 2 to cover the <3-page inline path. Left the INFO-on-unmatched-routes line as the one open item for synthesis.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md`
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/schemas/blueprint.schema.yaml`
- `issues/config.yaml`

## Doc/Code Tensions

1. **Planning brief implies blueprints carry a `verified_inputs` array; they do not.** `verified_inputs` has zero occurrences in any blueprint (grep) and is a runtime handoff-JSON field built by the orchestrator from manifest `type: path` inputs (`handoff-schema.md` lines 71, 168-170). Resolved: blueprint wiring is the prose Context-to-pass `meta_mapping_path` entry + the existing "meta-mapping.md accessible" validation criterion; `verified_inputs` materializes at handoff-build time.
2. **"After Step 2.6, before Step 2" is a logical window, not a document position.** The file is ordered 1 → 2.5 → 1.6 → 2.6 → 2 (`content-extraction.md` lines 54-66, 99-204). Resolved: add Step 2.7 at the end of the single-writer pre-pass and update the Three-Phase-Split prose to name it.
3. **Override must live in Step 2, not only the batch worker.** Both the <3-page inline path and the batch worker execute "content-extraction Steps 1-4" (`content-extraction.md` line 64; `content-extraction-batch.md` lines 104-126). Resolved: state the rule once in Step 2; batch file references it.
