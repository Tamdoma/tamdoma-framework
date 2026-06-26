# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/05p-national-brand-wiring/`

## User Intent Snapshot

**Requested change.** Add a `url-indexing` phase to `national-brand-website.md` as the **terminal phase**, running last — after the optional SEO excursion tail (`seo-audit-offer -> seo-audit-call -> seo-fix-call`) — hard-gated, sourcing URLs from the live canonical sitemap via the `dev-index-urls` skill.

**Outcome sought.** A gone-live national-brand site submits its canonical URLs for indexing as the final build step, so Google and other search engines receive the **best version of the site available** — the post-fix site when the SEO audit/fix path runs, or the as-launched site when the audit is declined. Indexing blocks at a checkpoint until it succeeds or the operator waives, and it runs for **every** gone-live site regardless of whether the optional SEO branch was taken.

**Why this matters now.** One of three identical wirings; runs in parallel once leaf 01 exists. Indexing last avoids submitting a pre-fix site to Google and then needing a re-crawl after technical-SEO fixes redeploy the site.

**Constraints and exclusions.** Edit only `national-brand-website.md`. No `validate-handoff-schema.ts` edit. No other blueprint. No indexer-skill edit.

**Decision trigger.** Operator approval; "done" when phase, handoffs, PCC rows, and all surfaces validate.

## Operator-Locked Decisions

From the planning grill (2026-06-25):
1. **PCC enforcement = standard handoff-schema row, no `.ts` change.**
2. **Hard gate = `checkpoint: true` + blocking PCC row + the skill's all-accepted HALT.**
3. **Waiver = phase checkpoint approval.**

From the operator placement directive (2026-06-26, supersedes the grill's "before seo-audit-offer" placement; aligned with the local-business leaf where the operator moved indexing to the end of the row):
4. **Placement = terminal/last, after the optional SEO excursion tail.** `url-indexing` runs after `seo-fix-call`, not between `deployment-go-live` and `seo-audit-offer`. Rationale: Google should index the best version available, after any technical-SEO fixes have redeployed the site.
5. **Indexing always runs (convergence).** `url-indexing` is the unconditional final phase, reached on two paths: from `seo-fix-call` when the SEO audit is accepted, and directly from `seo-audit-offer` when the audit is declined. Every gone-live site is indexed.

## Observed Symptom

`national-brand-website.md` ends at `deployment-go-live (29) -> seo-audit-offer (30) -> seo-audit-call (31) -> seo-fix-call (32)` with no URL-indexing step (live-confirmed: frontmatter phases 179/185/189/194; Phase Index rows 29-32). The blueprint uses the `PCC-NBW` namespace; the tail contracts are PCC-NBW-034 (`deployment-go-live -> seo-audit-offer`), PCC-NBW-035 (`seo-audit-offer -> seo-audit-call`), and PCC-NBW-036 (`national-brand-seo-fix-return-gate`, a `seo-fix-call` self-loop checkpoint contract). A gone-live site never submits its URLs for indexing.

## Expected Behavior

A `url-indexing` phase (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`) runs **after** `seo-fix-call` as the terminal phase, reached on both the accept path (`seo-fix-call -> url-indexing`) and the decline path (`seo-audit-offer -> url-indexing`), each carrying a blocking handoff-schema PCC row. The skill HALTs (phase parks at its checkpoint) on any rejected/invalid URL, wrong-host/missing sitemap, or transport error.

## Scope Of The Leaf

`national-brand-website.md` only:
- `phases:` frontmatter — **append** `url-indexing` at the end, after `seo-fix-call`.
- Phase Index table — add `url-indexing` as the new last row (33). No renumber of existing rows (append, not insert).
- Skill Assignments table (line 965) — add the `url-indexing` / `dev-index-urls` row.
- Required Skills table (line 1340) — add the `dev-index-urls` row, mirroring the existing `dev-build-astro` shape.
- `## Handoffs` (line 997) — additive `canonical_domain` documentation for the path(s) into `url-indexing` (the tail carries no prose handoffs today; this is new prose, not a re-point — see F5).
- Phase Contracts (Blocking) — **keep PCC-NBW-034/035/036 unchanged**; add two new blocking rows:
  - `national-brand-seo-fix-indexing-handoff` (`PCC-NBW-037`) for `seo-fix-call -> url-indexing` (accept path).
  - `national-brand-seo-offer-indexing-handoff` (`PCC-NBW-038`) for `seo-audit-offer -> url-indexing` (decline path).
- User Checkpoints (line 1307) — add the `url-indexing` checkpoint after the existing entries. No renumber of items 12/13 ("After Phase 30 / After Phase 32" stay accurate because indexing is appended after them).
- Metadata phase count (line 208, "33 phases" -> "34"); workflow diagram only if it depicts a count or the SEO tail (confirm live).

Out of scope: any other blueprint, the validator, the indexer skill, dev-build-astro, and any backfill of unrelated deployment/SEO tail prose beyond the inserted-edge documentation.

## Non-Goals

- No `validate-handoff-schema.ts` change.
- No other blueprint file.
- No change to PCC-NBW-034 (`deployment-go-live -> seo-audit-offer` stays accurate now that indexing is appended, not inserted), nor to 035/036.
- No renumber of the existing Phase Index rows or User Checkpoints.
- No broad `## Handoffs` documentation cleanup — only the additive inserted-edge `canonical_domain` prose.
- No `framework:verify` / `skills:scan` / runtime-handoff-object work — those belong to integration leaf 06s, not this blueprint-authoring leaf (F6).

## Deliverables

A `national-brand-website.md` carrying the terminal `url-indexing` phase, two new blocking handoff-schema PCC rows expressing the converging accept/decline paths, additive `canonical_domain` handoff prose for the inserted edges, and updated Phase Index, Skill Assignments, Required Skills, User Checkpoints, and metadata surfaces, validating green under `contracts:verify` and `hooks:verify`.

## Inputs Reviewed

- `.claude/workspaces/website/blueprints/national-brand-website.md` (frontmatter phases 179/185/189/194; Phase Index 29-32; Phase Contracts tail PCC-NBW-034/035/036 and full 0xx band; Skill Assignments 965; Handoffs 997; User Checkpoints 1307/1320/1321; Required Skills 1340; metadata 208 — all read this turn).
- `.claude/hooks/validation/validate-handoff-schema.ts` (generic handoff-v1 validator; no per-blueprint row data lives here).
- `.claude/workflow/scripts/contracts-verify.ts` (statically parses `## Phase Contracts`; canonical-evidence + duplicate-failure-code checks).
- `.claude/skills/dev-index-urls/SKILL.md` and `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` (the skill + subroutine this phase depends on).
- `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md` (the sibling leaf where the operator set the terminal-placement + convergence model).
- Leaf 01 planning brief (the `dev-index-urls` skill + `phases/index-from-sitemap` contract this phase depends on).

## Findings

- **F1 — The SEO tail is an optional excursion gated by a user offer.** The live tail is `deployment-go-live (29) -> seo-audit-offer (30) -> seo-audit-call (31) -> seo-fix-call (32)`. `seo-audit-offer` is `manual` / `user` / checkpoint `Yes` (Phase Index row 30) — the client accepts or declines the audit. So indexing-last requires an explicit decline-path edge or it would be skipped when the audit is declined — resolved by operator decision 5 (convergence).
- **F2 — Appending avoids the re-point and the renumber entirely.** Because `url-indexing` goes after `seo-fix-call`, `deployment-go-live -> seo-audit-offer` (PCC-NBW-034) stays accurate and unchanged, and the Phase Index/checkpoint numbers of 30-32 do not shift. This removes the prior plan's PCC-034 re-point, the id-rename, and the 30-32 -> 31-33 renumber.
- **F3 — Machine-checked vs documentation-only is the central correctness model.** `contracts:verify` statically parses only the `## Phase Contracts` section plus the frontmatter `phases:` list: every `produced_by`/`consumed_by`/`blocks_at_target` must name a real frontmatter phase, every frontmatter phase must be classified, plus row shape (canonical evidence path, no duplicate failure code). Everything else — Phase Index, Skill Assignments, Required Skills, metadata count, User Checkpoints, Handoffs prose — is documentation only: nothing parses those surfaces, so they pass verify even when wrong. The dangerous failure mode is a green verify over an internally inconsistent document; the mitigation is an explicit by-eye surface pass.
- **F4 — Convergence (two incoming edges) is verify-clean.** `url-indexing` appears as `consumed_by` in both PCC-NBW-037 and PCC-NBW-038; a phase consumed in two blocking rows is classified once as blocking. `seo-audit-offer` as `produced_by` in both PCC-NBW-035 (accept) and PCC-NBW-038 (decline) is likewise verify-clean. There is no rule against a phase having two outgoing or two incoming blocking edges.
- **F5 — No prose handoff to "re-point."** The live `## Handoffs` prose does not document the go-live/SEO tail; the tail edges live only in the Phase Contracts table. Any handoff prose for `url-indexing` is additive (to document `canonical_domain`), not a replacement, and is bounded to the inserted edges. The brief's earlier "Handoffs: re-point" verb is corrected to "add."
- **F6 — The validator and `skills:scan` need no change here.** `validate-handoff-schema.ts` reads the runtime handoff object, not blueprint rows; a standard handoff-schema PCC row needs zero `.ts` change. Runtime-handoff `subroutines` assertions and `skills:scan` belong to integration leaf 06s.
- **F7 — `canonical_domain` is schema-optional but runtime-required-by-HALT, and must now traverse the tail.** The skill manifest declares `canonical_domain`/`sitemap_url` optional, so `validate-handoff-schema` will NOT block a `url-indexing` handoff that omits `canonical_domain`. But `index-from-sitemap` HALTs without a resolvable canonical host. The canonical host originates at `deployment-go-live`; with indexing now terminal, the runtime handoff must carry `canonical_domain` through to `url-indexing` on whichever path runs. Document the obligation; it is not validation-blocked.
- **F8 — Hard gate is the checkpoint plus the skill HALT, not the PCC row.** `checkpoint: true` on `url-indexing` plus `index-from-sitemap`'s HALT-on-any-rejection is the gate; the PCC rows are necessary for lifecycle continuity, not sufficient for the gate.
- **F9 — Dependency barrier satisfied.** Leaf 01 is merged; `dev-index-urls` and `phases/index-from-sitemap` exist, so the phase's `subroutines:` reference resolves.
- **F10 — New ids 037/038 are free.** The live 0xx band runs 001-036 with no gaps in use (034/035/036 are the tail rows; 028-033 are verification/barrier rows). The next two free ids are PCC-NBW-037 and PCC-NBW-038 for the two convergence rows.

## Judge Synthesis

Both consultants independently grounded against the live national-brand blueprint and converged on a single-file edit with the agreed identity arithmetic, gate model, and surface-sync discipline. They were, however, written against the **superseded** "insert between deployment-go-live and seo-audit-offer" placement (re-pointing PCC-NBW-034, renaming its id, renumbering 30-32). The operator reversed that placement on 2026-06-26 — confirmed by the sibling local-business leaf, where indexing was moved to the end of the row so Google indexes the best version — and the same directive applies to this leaf (operator decisions 4 and 5).

Weighing the result through the six planning lenses and host-codebase fit:

- **Shape (Intent / DRY).** One single-file edit to `national-brand-website.md`, identical in structure to the local-business terminal-placement wiring, with namespace-local ids. No validator, skill, or sibling-blueprint change.
- **Placement reversal (Systems).** The reversal makes the prior fork (the PCC-034 handoff-name rename) moot — 034 is no longer re-pointed and keeps its accurate name. No Phase Index or checkpoint renumber, because indexing is appended, not inserted.
- **Convergence wiring (Systems / QA).** The new work is two blocking rows expressing the accept and decline paths into a terminal `url-indexing` (PCC-NBW-037 `seo-fix-call -> url-indexing`, PCC-NBW-038 `seo-audit-offer -> url-indexing`), which is verify-clean (F4) and guarantees every gone-live site is indexed (decision 5).
- **Verification (QA).** The real gate for this edit is `bun run contracts:verify` (parses the Phase Contracts table); `bun run hooks:verify` covers the markdown-edit sanity (typecheck/selftest/mojibake). The wider `framework:verify` / `skills:scan` / runtime-handoff assertions are the integration leaf 06 barrier, kept out of this blueprint-authoring leaf for wave uniformity (F6).
- **Gate correctness (Security / Scale).** Success gate stays `checkpoint: true` + the skill's all-accepted HALT; the PCC rows carry only handoff-JSON validity. The handoff into `url-indexing` must carry a resolvable `canonical_domain` (runtime-required though schema-optional, F7) and the exact `phases/index-from-sitemap` subroutine continuity.
- **Completeness (QA, highest series risk).** National-brand has the widest surface set of the three; the dominant defect is a partial surface update across Phase Index / Skill Assignments / Required Skills / Handoffs / User Checkpoints / metadata. Acceptance bar: every surface moves together, since `contracts:verify` will not catch a stale documentation surface.

The consultant files' placement-specific reasoning (the PCC-034 re-point/rename and the 30-32 renumber) is superseded by operator decisions 4/5; their non-placement findings (gate model, `contracts:verify` framing, `canonical_domain` runtime precision, the prose-gap-is-an-add correction, series framing) remain valid and are folded in above.

## Decision

Implement as a surgical edit to `.claude/workspaces/website/blueprints/national-brand-website.md`:

1. Append the `url-indexing` frontmatter phase after `seo-fix-call` (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`).
2. Keep PCC-NBW-034/035/036 unchanged.
3. Add `national-brand-seo-fix-indexing-handoff` as `PCC-NBW-037` for `seo-fix-call -> url-indexing` (accept path).
4. Add `national-brand-seo-offer-indexing-handoff` as `PCC-NBW-038` for `seo-audit-offer -> url-indexing` (decline path). 037/038 are the next free ids (0xx band runs 001-036).
5. Shape both new rows identically to the existing handoff-schema tail rows (035 pattern): `... | - | - | handoff-schema | hook | validate-handoff-schema | PCC-NBW-03x | .claude/hooks/validation/validate-handoff-schema.ts`; each `failure_code` unique.
6. Update the documentation-only surfaces by checklist: Phase Index (append row 33), Skill Assignments, Required Skills, metadata count (33 -> 34), User Checkpoints (add the url-indexing entry; no renumber).
7. Add an additive `## Handoffs` prose subsection documenting `canonical_domain` carried from go-live evidence through the tail to `url-indexing` (F5/F7).
8. Workflow-diagram edit only if it depicts a count or the SEO tail (confirm live).

This decision is resolved on the operator's directive; no further user choice is required before approval. One implementation-grounding item remains open below.

## Decision Framing

Inherited operator-locked decisions (settled, not reopened): enforcement = standard handoff-schema row; hard gate = checkpoint + blocking PCC + skill HALT; waiver = checkpoint approval; placement = terminal/last; convergence = always-run from both accept and decline paths.

Open implementation-grounding item (for implementation planning, not blocking approval):
1. **Branch/merge idiom.** Confirm against a sibling blueprint that already branches/merges that expressing the decline path as a second outgoing blocking row from `seo-audit-offer` (PCC-NBW-038) and a second incoming row into `url-indexing` (037 + 038) matches how this framework models optional-branch convergence at the orchestrator level. `contracts:verify` accepts it (F4); the question is purely idiom-fit, and implementation should mirror the closest existing precedent and the local-business sibling.

## Dependencies

- Leaf 01 (`dev-index-urls` skill + `phases/index-from-sitemap`) merged — satisfied (F9).
- Integration leaf 06s owns `framework:verify`, `skills:scan`, and runtime-handoff-object assertions; this leaf does not.

## Detailed Checklist

### Machine-checked (must be green under `bun run contracts:verify`)
- [ ] Frontmatter `phases:` appends `url-indexing` (after `seo-fix-call`) with `skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`.
- [ ] PCC-NBW-034/035/036 are unchanged.
- [ ] PCC-NBW-037 `national-brand-seo-fix-indexing-handoff` added for `seo-fix-call -> url-indexing`.
- [ ] PCC-NBW-038 `national-brand-seo-offer-indexing-handoff` added for `seo-audit-offer -> url-indexing`.
- [ ] Both new rows use `handoff-schema | hook | validate-handoff-schema`, `-`/`-` artifact cells, canonical evidence path `.claude/hooks/validation/validate-handoff-schema.ts`; each `failure_code` unique (no `duplicate-failure-code`).
- [ ] `url-indexing` is classified (appears as `consumed_by` in 037 and 038) — no `unclassified-phase`; no `overclassified-phase` from the two incoming rows.

### Documentation-only (NOT machine-checked — verify by eye)
- [ ] Phase Index: append `url-indexing` as row 33; do not renumber 30-32.
- [ ] Skill Assignments (965): add the `url-indexing` / `dev-index-urls` row.
- [ ] Required Skills (1340): add the `dev-index-urls` row, mirroring the `dev-build-astro` shape.
- [ ] Metadata (208): "33 phases" -> "34 phases".
- [ ] User Checkpoints (1307): add the `url-indexing` checkpoint entry after the existing items; do not renumber items 12 ("After Phase 30") / 13 ("After Phase 32").
- [ ] `## Handoffs` (997): add additive prose documenting `canonical_domain` carried from go-live evidence through the tail into `url-indexing`. Do not re-point nonexistent prose; do not backfill unrelated tail prose.
- [ ] Workflow diagram: edit only if it depicts a phase count or the SEO tail (confirm live).

### Preservation / scope
- [ ] Edit only `national-brand-website.md`; no `validate-handoff-schema.ts`, no other blueprint, no skill edit.
- [ ] Preserve the SEO excursion tail (seo-audit-offer/call, seo-fix-call) and its 034/035/036 contracts unchanged.
- [ ] Keep new content ASCII (mojibake scan); do not disturb pre-existing box-drawing characters.

### Verification
- [ ] `bun run contracts:verify` green (the real gate for this edit).
- [ ] `bun run hooks:verify` green (typecheck/selftest/mojibake; a markdown-only edit keeps it green).
- [ ] Focused `rg` audit for `seo-audit-offer`, `seo-audit-call`, `seo-fix-call`, `PCC-NBW-034`..`PCC-NBW-038`, and `url-indexing` in the national-brand blueprint.

## Acceptance Criteria

- The `url-indexing` phase is present as the terminal phase (after `seo-fix-call`), with `checkpoint: true` and the `index-from-sitemap` subroutine.
- Indexing is reachable on both paths: `seo-fix-call -> url-indexing` (PCC-NBW-037) and `seo-audit-offer -> url-indexing` (PCC-NBW-038); a declined SEO audit still reaches indexing.
- PCC-NBW-034/035/036 are unchanged; no stale or duplicate edges; no id collision; each new failure code unique.
- Phase Index, Skill Assignments, Required Skills, Handoffs, User Checkpoints, and metadata all reflect the new terminal phase consistently (green-but-inconsistent risk closed by eye).
- `bun run contracts:verify` and `bun run hooks:verify` are green for this blueprint.

## Done Means

`national-brand-website.md` runs a hard-gated `url-indexing` phase as the final step after the optional SEO tail, reached on both the accept and decline paths, validating green under `contracts:verify` and `hooks:verify`, with all index/assignment/required-skill/handoff/checkpoint/metadata surfaces consistent.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md`
- `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed "wired to validate-handoff-schema.ts."** Resolved: the PCC row is a blueprint-table data row enforced by the generic validator; no `.ts` change. The targeted gate for the table is `contracts:verify`; `hooks:verify` would stay green over a broken Phase-Contracts coupling.
- **Placement: grill brief vs operator directive.** The 2026-06-25 grill brief placed indexing "before seo-audit-offer"; the 2026-06-26 operator directive (mirrored from the local-business leaf) places it terminal/last. Resolved in favor of the operator directive: append after `seo-fix-call`, keep PCC-NBW-034 unchanged, no renumber.
- **NBW new ids.** 0xx band runs 001-036 (034/035/036 are the tail rows); next free are PCC-NBW-037 and PCC-NBW-038 for the two convergence rows.
- **"Re-point the Handoffs prose."** The `## Handoffs` prose does not document the go-live/SEO tail; there is no edge to re-point (F5). Handoff prose for `url-indexing` is additive `canonical_domain` documentation.
- **`canonical_domain` schema-optional vs runtime-required.** Falls back to the optional skill manifest (not validation-blocked); the subroutine HALTs at runtime (F7). With indexing terminal, the host must traverse the tail to reach `url-indexing`.
- **Optional-branch convergence idiom.** `contracts:verify` accepts the two-edge convergence (F4), but the orchestrator-level idiom for the decline branch should be confirmed against an existing branching blueprint during implementation planning (Decision Framing open item 1).

## Addendum Log

- 2026-06-26: Operator reversed the phase placement post-synthesis, mirroring the local-business leaf: `url-indexing` moves from "between deployment-go-live and seo-audit-offer" to the **terminal** position after the optional SEO excursion tail, so Google indexes the best (post-fix or as-launched) version, with convergence so indexing always runs (from `seo-fix-call` on accept and from `seo-audit-offer` on decline). Re-synthesized the brief against the live blueprint (this turn): PCC-NBW-034/035/036 now unchanged (re-point and rename dropped); no Phase Index/checkpoint renumber (append, not insert); two new blocking rows PCC-NBW-037 (`seo-fix-call -> url-indexing`) and PCC-NBW-038 (`seo-audit-offer -> url-indexing`); 037/038 confirmed free; surfaces re-grounded (Skill Assignments 965, Handoffs 997, User Checkpoints 1307/1320/1321, Required Skills 1340, metadata 208 "33 phases"). Verification scoped to `contracts:verify` + `hooks:verify`, with `framework:verify`/`skills:scan` deferred to integration leaf 06 for wave uniformity. Consultant files' placement-specific reasoning superseded; non-placement findings carried forward. Leaf stays `P-synth` pending approval.
- 2026-06-26: Planning synthesis (superseded placement). Merged both consultant positions plus both rebuttal addendums and the operator-requested deeper rounds; adopted the `contracts:verify` gate framing, the bounded Handoffs add, and the `canonical_domain` runtime precision; resolved the tail-prose fork as required-but-bounded. Placement (insert after go-live, re-point PCC-NBW-034, renumber 30-32) superseded by the 2026-06-26 operator directive above.
- 2026-06-25: Materialized from parent seed after planning grill. Locked standard-row enforcement, checkpoint+contract+skill-HALT gate, checkpoint waiver. NBW namespace confirmed.
