# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/`

## User Intent Snapshot

**Requested change.** Add a `url-indexing` phase to `local-business-website.md` as the **terminal phase**, running last — after the optional SEO excursion tail (`seo-audit-offer -> seo-audit-call -> seo-fix-call`) — hard-gated, sourcing URLs from the live canonical sitemap via the `dev-index-urls` skill.

**Outcome sought.** A freshly gone-live local-business site submits its canonical URLs for indexing as the final build step, so Google receives the **best version of the site available** — the post-fix site when the SEO audit/fix path runs, or the as-launched site when the audit is declined. Indexing blocks at a checkpoint until it succeeds or the operator waives, and it runs for **every** gone-live site regardless of whether the optional SEO branch was taken.

**Why this matters now.** This is one of three identical wirings; it can run in parallel with the other two once the skill (leaf 01) exists. Indexing last avoids submitting a pre-fix site to Google and then needing a re-crawl after technical-SEO fixes redeploy the site.

**Constraints and exclusions.** Edit only `local-business-website.md`. No edit to `validate-handoff-schema.ts` (the generic validator already enforces the new handoff-schema rows). No other blueprint touched. No indexer-skill edits.

**Decision trigger.** Operator approval; "done" when the phase, handoffs, PCC rows, and all index/assignment/checkpoint surfaces are consistent and validate.

## Operator-Locked Decisions

From the planning grill (2026-06-25):
1. **PCC enforcement = standard handoff-schema row, no `.ts` change.** The PCC rows live in the blueprint's Phase Contracts table; `validate-handoff-schema.ts` is the generic handoff-v1 validator and is not edited.
2. **Hard gate = `checkpoint: true` + blocking handoff-schema PCC row(s).** The "indexing actually succeeded" guarantee comes from the skill's all-accepted HALT plus the checkpoint, not from the PCC row (which only proves the handoff JSON is well-formed).
3. **Waiver = phase checkpoint approval.**

From the operator placement decision (2026-06-26, supersedes the grill's "before seo-audit-offer" placement):
4. **Placement = terminal/last, after the optional SEO excursion tail.** `url-indexing` runs after `seo-fix-call`, not between `deployment-go-live` and `seo-audit-offer`. Rationale: Google should index the best version available, after any technical-SEO fixes have redeployed the site.
5. **Indexing always runs (convergence).** `url-indexing` is the unconditional final phase, reached on two paths: from `seo-fix-call` when the SEO audit is accepted, and directly from `seo-audit-offer` when the audit is declined. Every gone-live site is indexed.

## Scope Of The Leaf

`local-business-website.md` only:
- `phases:` frontmatter — **append** `url-indexing` at the end, after `seo-fix-call`.
- Phase Index table — add `url-indexing` as the new last row (33). No renumber of existing rows (append, not insert).
- Skill Assignments table — add the `url-indexing` / `dev-index-urls` row.
- Required Skills table — add the `dev-index-urls` row (mirrors the existing `dev-build-astro | Exists | development` shape).
- Handoffs section — add additive `canonical_domain` documentation for the path into `url-indexing` (the tail carries no prose handoffs today; this is new prose, not a re-point — see Findings F4).
- Phase Contracts (Blocking) — **keep PCC-LBW-912/913/914 unchanged**; add two new blocking rows:
  - `local-business-seo-fix-indexing-handoff` (`PCC-LBW-915`) for `seo-fix-call -> url-indexing` (accept path).
  - `local-business-seo-offer-indexing-handoff` (`PCC-LBW-916`) for `seo-audit-offer -> url-indexing` (decline path).
- User Checkpoints — add the `url-indexing` checkpoint (after Phase 33). No renumber of existing checkpoints (indexing is appended after them).
- Metadata phase count ("33 phases" -> "34") and workflow diagram only if it shows a count (it does not — see F5).

Out of scope: any other blueprint, the validator, the indexer skill, dev-build-astro.

## Non-Goals

- No edit to the shared `validate-handoff-schema.ts` (no change required).
- No other blueprint file.
- No change to PCC-LBW-912 (`deployment-go-live -> seo-audit-offer` stays accurate now that indexing is appended, not inserted).
- No change to the optional-branch semantics of `seo-audit-offer` beyond adding its decline-path edge to `url-indexing`.
- No runtime-handoff-object authoring or `skills:scan` work — those belong to integration leaf 06s, not this blueprint-authoring leaf (see F6).

## Deliverables

A `local-business-website.md` carrying the terminal `url-indexing` phase, two new blocking handoff-schema PCC rows expressing the converging accept/decline paths, and updated Phase Index, Skill Assignments, Required Skills, Handoffs, and User Checkpoints surfaces, validating green under `contracts:verify` and `hooks:verify`.

## Inputs Reviewed

- `.claude/workspaces/website/blueprints/local-business-website.md` (frontmatter phases, Phase Index, Phase Contracts incl. PCC-LBW-912/913/914, Required Skills table, Metadata).
- `.claude/hooks/validation/validate-handoff-schema.ts` (generic runtime handoff validator; no per-blueprint row data lives here).
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` (the static coverage parser behind `contracts:verify`).
- `.claude/skills/dev-index-urls/SKILL.md` and `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` (the skill + subroutine this phase depends on).
- Leaf 01 planning brief (the `dev-index-urls` skill + `phases/index-from-sitemap` contract this phase depends on).

## Findings

- **F1 — The SEO tail is an optional excursion gated by a user offer.** The live tail is `deployment-go-live (29) -> seo-audit-offer (30) -> seo-audit-call (31) -> seo-fix-call (32)`. `seo-audit-offer` is `skill: manual`, `actor: user`, `checkpoint: true` — the client accepts or declines the audit; `seo-audit-call` invokes `seo/technical-seo-audit` (the crawl) and `seo-fix-call` invokes `website/technical-seo-fix` (`.claude/workspaces/website/blueprints/local-business-website.md`). The Metadata calls this the "optional SEO excursion tail." So indexing-last requires an explicit decline-path edge or it would be skipped when the audit is declined — resolved by operator decision 5 (convergence).
- **F2 — Appending avoids the re-point and the renumber entirely.** Because `url-indexing` goes after `seo-fix-call`, `deployment-go-live -> seo-audit-offer` (PCC-LBW-912) stays accurate and unchanged, and the Phase Index/checkpoint numbers of 30-32 do not shift. This removes the prior plan's PCC-912 re-point, the id-rename fork, and the 30-32 -> 31-33 renumber.
- **F3 — Machine-checked vs documentation-only is the central correctness model.** `contracts:verify` (in `framework:verify`) statically parses only the `## Phase Contracts` section plus the frontmatter `phases:` list. It enforces that every `produced_by`/`consumed_by`/`blocks_at_target` names a real frontmatter phase (`unknown-phase`) and that every frontmatter phase is classified in a contracts table (`unclassified-phase`), plus row shape (`enforced-by-mismatch`, `non-canonical-canonical-evidence`, `duplicate-failure-code`, `empty-artifact-cell`) (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`). Everything else — Phase Index, Skill Assignments, Required Skills, metadata count, User Checkpoints — is documentation only: nothing parses those surfaces, so they pass verify even when wrong. The dangerous failure mode is a green verify over an internally inconsistent document.
- **F4 — Convergence (two incoming edges) is verify-clean.** `url-indexing` will appear as `consumed_by` in both PCC-LBW-915 and PCC-LBW-916; the coverage classifier dedupes by category, so a phase consumed in two blocking rows is classified once as `blocking` — no `overclassified-phase` finding (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`). Likewise `seo-audit-offer` as `produced_by` in both PCC-LBW-913 (accept) and PCC-LBW-916 (decline) is verify-clean. There is no rule against a phase having two outgoing or two incoming blocking edges. The blueprint already models non-linear flow ("2 parallel cohorts", `parallelWith`), so branch/merge shapes are within the framework's vocabulary.
- **F5 — No prose handoff to "re-point," no diagram edit.** The live `## Handoffs` prose ends at "Phase 6a -> Phase 6b"; the tail edges live only in the Phase Contracts table, not in prose. Any handoff prose for `url-indexing` is additive (to document `canonical_domain`), not a replacement. The ASCII workflow diagram shows neither a phase count nor the SEO tail, so it needs no edit (`.claude/workspaces/website/blueprints/local-business-website.md`).
- **F6 — The validator and `skills:scan` need no change here.** `validate-handoff-schema.ts` reads the runtime handoff object, not blueprint rows; a standard handoff-schema PCC row needs zero `.ts` change. Runtime-handoff `subroutines` assertions and `skills:scan` belong to integration leaf 06s (`.claude/hooks/validation/validate-handoff-schema.ts`).
- **F7 — `canonical_domain` is schema-optional but runtime-required-by-HALT, and must now traverse the tail.** The skill manifest declares `canonical_domain`/`sitemap_url` optional, and `index-from-sitemap` ships no frontmatter manifest, so input validation falls back to the optional skill manifest — `validate-handoff-schema` will NOT block a `url-indexing` handoff that omits `canonical_domain` (`.claude/skills/dev-index-urls/SKILL.md`; `.claude/hooks/validation/validate-handoff-schema.ts`). But the subroutine HALTs without a resolvable canonical host (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`). The canonical host originates at `deployment-go-live`; with indexing now terminal, the runtime handoff must carry `canonical_domain` through to `url-indexing` on whichever path runs (go-live -> ... -> seo-fix-call -> url-indexing, or go-live -> seo-audit-offer -> url-indexing). Document the obligation; it is not validation-blocked.
- **F8 — Hard gate is the checkpoint plus the skill HALT, not the PCC row.** `checkpoint: true` on `url-indexing` plus `index-from-sitemap`'s HALT-on-any-rejection is the gate; the PCC rows are necessary for lifecycle continuity, not sufficient for the gate (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`).
- **F9 — Dependency barrier satisfied.** Leaf 01 is merged; `dev-index-urls` and `phases/index-from-sitemap` exist, so the phase's `subroutines:` reference resolves.

## Judge Synthesis

The original synthesized plan placed `url-indexing` between `deployment-go-live` and `seo-audit-offer` (re-pointing PCC-LBW-912, renaming its id, renumbering 30-32). The operator reversed that placement on 2026-06-26: indexing must run **last**, after the optional SEO tail, so Google indexes the best version of the site, and it must still run for every site via convergence (operator decisions 4 and 5).

That reversal makes the prior fork (the PCC-912 handoff-name rename) moot — 912 is no longer re-pointed and keeps its accurate name. The remaining consultant agreements still hold and carry forward: machine-checked vs documentation-only split (F3), `canonical_domain` is schema-optional but runtime-required (F7), the hard gate is checkpoint + skill HALT (F8), no validator/skill/other-blueprint edits (F6), add the Required Skills row (F3), and no diagram edit (F5). The new work is the convergence wiring (two new blocking rows expressing the accept and decline paths into a terminal `url-indexing`), which is verify-clean (F4).

Note: `planning/claude.md` and `planning/codex.md` were written against the superseded "before seo-audit-offer" placement. Their placement-specific reasoning (the re-point and rename) is superseded by operator decision 4/5; their non-placement findings remain valid and are folded in above.

## Decision

Implement as a surgical edit to `.claude/workspaces/website/blueprints/local-business-website.md`:

1. Append the `url-indexing` frontmatter phase after `seo-fix-call` (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`).
2. Keep PCC-LBW-912/913/914 unchanged.
3. Add `local-business-seo-fix-indexing-handoff` as `PCC-LBW-915` for `seo-fix-call -> url-indexing` (accept path).
4. Add `local-business-seo-offer-indexing-handoff` as `PCC-LBW-916` for `seo-audit-offer -> url-indexing` (decline path). `915`/`916` are free (LBW uses 001-027, 902-914, 928-929).
5. Shape both new rows identically to the existing tail rows (913 pattern): `... | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-91x | .claude/hooks/validation/validate-handoff-schema.ts`; each `failure_code` unique.
6. Update the documentation-only surfaces by checklist: Phase Index (append row 33), Skill Assignments, Required Skills, metadata count (33 -> 34), User Checkpoints (add the url-indexing entry; no renumber).
7. Add an additive `## Handoffs` prose subsection documenting `canonical_domain` carried from go-live evidence through to `url-indexing` (F5/F7).
8. No workflow-diagram edit (F5).

This decision is resolved on the operator's directive; no further user choice is required before approval. One implementation-grounding item remains open below.

## Decision Framing

Inherited operator-locked decisions (settled, not reopened): enforcement = standard handoff-schema row; hard gate = checkpoint + blocking PCC + skill HALT; waiver = checkpoint approval; placement = terminal/last; convergence = always-run from both accept and decline paths.

Open implementation-grounding item (for implementation planning, not blocking approval):
1. **Branch/merge idiom.** Confirm against a sibling blueprint that already branches/merges (e.g., the "2 parallel cohorts" region) that expressing the optional decline path as a second outgoing blocking row from `seo-audit-offer` (PCC-916) and a second incoming row into `url-indexing` (PCC-915 + PCC-916) matches how this framework models optional-branch convergence at the orchestrator level. `contracts:verify` accepts it (F4); the question is purely idiom-fit, and implementation should mirror the closest existing precedent.

## Dependencies

- Leaf 01 (`dev-index-urls` skill + `phases/index-from-sitemap`) merged — satisfied (F9).
- Integration leaf 06s owns `framework:verify`, `skills:scan`, and runtime-handoff-object assertions; this leaf does not.

## Detailed Checklist

### Machine-checked (must be green under `bun run contracts:verify`)
- [ ] Frontmatter `phases:` appends `url-indexing` (after `seo-fix-call`) with `skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`.
- [ ] PCC-LBW-912/913/914 are unchanged.
- [ ] PCC-LBW-915 `local-business-seo-fix-indexing-handoff` added for `seo-fix-call -> url-indexing`.
- [ ] PCC-LBW-916 `local-business-seo-offer-indexing-handoff` added for `seo-audit-offer -> url-indexing`.
- [ ] Both new rows use `handoff-schema | hook | validate-handoff-schema`, `-`/`-` artifact cells, canonical evidence path; each `failure_code` unique (no `duplicate-failure-code`).
- [ ] `url-indexing` is classified (appears as `consumed_by` in 915 and 916) — no `unclassified-phase`; no `overclassified-phase` from the two incoming rows.

### Documentation-only (NOT machine-checked — verify by eye)
- [ ] Phase Index: append `url-indexing` as row 33; do not renumber 30-32.
- [ ] Skill Assignments: add the `url-indexing` / `dev-index-urls` row.
- [ ] Required Skills: add the `dev-index-urls` row, mirroring the `dev-build-astro | Exists | development` shape.
- [ ] Metadata: "33 phases" -> "34 phases".
- [ ] User Checkpoints: add the `url-indexing` checkpoint entry (after Phase 33); do not renumber the existing SEO Audit Offer / SEO Fix Return entries.
- [ ] `## Handoffs`: add additive prose documenting `canonical_domain` carried from go-live evidence through the tail into `url-indexing`. Do not re-point nonexistent prose.
- [ ] No workflow-diagram change.

### Preservation / scope
- [ ] Edit only `local-business-website.md`; no `validate-handoff-schema.ts`, no other blueprint, no skill edit.
- [ ] Preserve the SEO excursion tail (seo-audit-offer/call, seo-fix-call) and its 912/913/914 contracts unchanged.
- [ ] Keep new content ASCII (mojibake scan); do not disturb pre-existing box-drawing characters.

### Verification
- [ ] `bun run contracts:verify` green (the real gate for this edit).
- [ ] `bun run hooks:verify` green (typecheck/selftest/mojibake; a markdown-only edit keeps it green).
- [ ] Focused `rg` audit for `seo-audit-offer`, `seo-audit-call`, `seo-fix-call`, `PCC-LBW-912`..`PCC-LBW-916`, and `url-indexing` in the local-business blueprint.

## Acceptance Criteria

- The `url-indexing` phase is present as the terminal phase (after `seo-fix-call`), with `checkpoint: true` and the `index-from-sitemap` subroutine.
- Indexing is reachable on both paths: `seo-fix-call -> url-indexing` (PCC-LBW-915) and `seo-audit-offer -> url-indexing` (PCC-LBW-916); a declined SEO audit still reaches indexing.
- PCC-LBW-912/913/914 are unchanged; no stale or duplicate edges.
- Phase Index, Skill Assignments, Required Skills, Handoffs, and User Checkpoints all reflect the new terminal phase consistently (green-but-inconsistent risk closed by eye).
- `bun run contracts:verify` and `bun run hooks:verify` are green for this blueprint.

## Done Means

`local-business-website.md` runs a hard-gated `url-indexing` phase as the final step after the optional SEO tail, reached on both the accept and decline paths, validating green under `contracts:verify` and `hooks:verify`, with all index/assignment/required-skill/handoff/checkpoint surfaces consistent.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed "wired to validate-handoff-schema.ts."** Resolved: the PCC row is a blueprint-table data row enforced by the generic validator; no `.ts` change.
- **PCC namespace.** LBW namespace is `PCC-LBW`. New ids `PCC-LBW-915` and `PCC-LBW-916` (912/913/914 used; 928/929 are deployment ids; 915/916 confirmed free).
- **"Re-point the Handoff prose."** The `## Handoffs` prose ends at "Phase 6a -> Phase 6b"; there is no go-live/seo-tail prose edge to re-point (F5). Handoff prose for `url-indexing` is additive `canonical_domain` documentation.
- **`canonical_domain` schema-optional vs runtime-required.** Falls back to the optional skill manifest (not validation-blocked); the subroutine HALTs at runtime (F7). With indexing terminal, the host must traverse the tail to reach `url-indexing`.
- **Optional-branch convergence idiom.** `contracts:verify` accepts the two-edge convergence (F4), but the orchestrator-level idiom for the decline branch should be confirmed against an existing branching blueprint during implementation planning (Decision Framing open item 1).

## Addendum Log

- 2026-06-26: Operator reversed the phase placement post-synthesis. `url-indexing` moves from "between deployment-go-live and seo-audit-offer" to the **terminal** position after the optional SEO excursion tail, so Google indexes the best (post-fix or as-launched) version. Operator confirmed convergence: indexing always runs, reached from `seo-fix-call` (accept path) and from `seo-audit-offer` (decline path). Re-synthesized the brief: PCC-LBW-912 now unchanged (re-point and id-rename dropped); no Phase Index/checkpoint renumber (append, not insert); two new blocking rows PCC-LBW-915 (`seo-fix-call -> url-indexing`) and PCC-LBW-916 (`seo-audit-offer -> url-indexing`). Grounded the tail structure, optionality, and convergence verify-cleanliness against the live blueprint and `phase-contracts-coverage.ts`. Consultant files' placement-specific reasoning is superseded; their non-placement findings carry forward. Leaf stays P-synth pending approval.
- 2026-06-26: Planning synthesis (superseded placement). Merged both positions, both rebuttals, and the operator-requested round-2 rebuttal; resolved the PCC-912 rename fork (now moot under the new placement).
- 2026-06-25: Materialized from parent seed after planning grill. Locked: standard handoff-schema PCC row (no `.ts` change); checkpoint+contract+skill-HALT hard gate; checkpoint waiver.
