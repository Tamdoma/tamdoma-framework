# Position

Interview scan: scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture scanned; material fuzz: none.

### C1 — The producer carries no satellite output contract, unlike its satellite-native peers

Recommendation: Treat the missing output-path contract on the producer manifest as the primary defect, not the gate.
Evidence: `.claude/skills/design-create-design-system/SKILL.md:inputs.required.output_path` declares `type: path` with no `path_class`, while both satellite-native design skills declare `path_class: workspace-artifact-root` on the same key (`.claude/skills/design-pick-from-pool/SKILL.md:inputs.required.output_path`, `.claude/skills/design-bootstrap-image-slots/SKILL.md:inputs.required.output_path`). The producer is `workspace: design`, the consumers are `workspace: seo`.
Smallest safe change: Add `path_class: workspace-artifact-root` to the producer's `output_path` entry, matching the two peers exactly.
Verify: `bun .claude/hooks/validation/validate-handoff-schema.ts` accepts a satellite handoff whose `output_path` is the site root and rejects one outside the active named workspace artifact root (`validate-handoff-schema.ts:validateWorkspaceArtifactRoot`).

### C2 — `output_scope: shared` actively blocks the producer from writing the canonical consumer folder

Recommendation: Scope ownership per dispatch before pinning any path; pinning alone cannot land.
Evidence: `.claude/skills/design-create-design-system/SKILL.md` frontmatter sets `output_scope: shared`, so `.claude/hooks/infrastructure/shared-promotion.ts:resolveEffectiveOwnership` returns `{ownership: 'shared', source: 'skill-manifest'}`. `promoteSharedDeliverableForHandoff` then calls `deriveSharedDeliverableRoots`, which returns `null` for any path not under `<workspaceRoot>/deliverables/<category>/<name>` — a site root `05-design-system/` is exactly that case — and `.claude/hooks/posttool/posttool-core.ts:258` turns the failed promotion into `disposition: 'blocked'`.
Smallest safe change: None on its own; C3 carries the fix.
Verify: A satellite handoff with `outputs.deliverable_dir` set to `<siteRoot>/05-design-system` and no ownership override reaches the `shared-promotion-failed` emit with `Non-canonical shared deliverable path`.

### C3 — Subroutine-declared ownership already outranks the skill manifest, so no new mechanism is needed

Recommendation: Add a `finalize/satellite-tokens` subroutine to the producer that declares `ownership: workspace` and writes `[output_path]/05-design-system`.
Evidence: `.claude/hooks/infrastructure/shared-promotion.ts:resolveEffectiveOwnership` resolves subroutine ownership first and returns before the skill-manifest branch is reached. `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md:outputs_written` is the working precedent for the same declaration shape at `ownership: shared`.
Smallest safe change: One sibling subroutine file plus its row in the producer's `## Subroutines` table; the blueprint phase gains `subroutines: [finalize/satellite-tokens]` in the shape `per-site-design-system-impeccable-audit` already uses (`.claude/workspaces/seo/blueprints/satellite-network.md` phase list).
Verify: With the subroutine selected, `resolveEffectiveOwnership` returns `{ownership: 'workspace', source: 'subroutine'}` and `promoteSharedDeliverableForHandoff` returns `{attempted: false}`, leaving the site-root write intact.

### C4 — The gate cannot see location because both its arguments resolve from the same declaration

Recommendation: Give the gate a second, independently-sourced anchor rather than a new verifier.
Evidence: `.claude/skills/design-create-design-system/verification-gates.json:gates[0].args` is `["--tokens-path", "${deliverable_dir}/tokens.yaml"]`, and `.claude/hooks/posttool/posttool-skill.ts:resolveTemplateValue` substitutes `${deliverable_dir}` from `handoff.outputs.deliverable_dir` — the same field that chose the wrong folder. The same function resolves `handoff.inputs[key]` first, so `${output_path}` is already an available template value.
Smallest safe change: Extend the args to `["--tokens-path", "${deliverable_dir}/tokens.yaml", "--canonical-path", "${output_path}/05-design-system/tokens.yaml"]` and extend `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` to halt when the two do not resolve to the same real file.
Verify: `node .claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs --tokens-path <a> --canonical-path <b>` exits nonzero on divergent paths and zero on identical ones.

### C5 — The gate is already phase-scoped, so extending it cannot reach the client-brand dispatch

Recommendation: Extend the existing gate in place; do not add a satellite-only gate file.
Evidence: `.claude/skills/design-create-design-system/verification-gates.json:gates[0].phase` is `per-site-design-system`, and `.claude/hooks/posttool/posttool-skill.ts:runVerificationGates` skips every gate whose `phase` is neither the current phase nor `*`. The design-workspace dispatch never runs under that phase name.
Smallest safe change: None beyond C4; this claim removes the blast-radius objection to C4.
Verify: A non-satellite `design-create-design-system` completion emits no `satellite-tokens-schema` gate record.

### C6 — The blueprint contract registry has no row for the token edge, which is why nothing flagged the mismatch

Recommendation: Register the producer-consumer token-path edge as a blocking Phase Contracts row.
Evidence: `.claude/workspaces/seo/blueprints/satellite-network.md` `## Phase Contracts` registers `per-site-design-system` only as a source for `design-system-motion` (DSM-SAT-001), `satellite-design-contrast-carrier` (DCC-SAT-001), and the audit barrier PCC-SAT-020. Every one of those checks token *content*; none checks token *location*, and there is no row at all for `per-site-design-system -> per-site-image-bootstrap`.
Smallest safe change: One row with `enforced_by: skill-gate-script`, `blocks_at_target: satellite-tokens-schema`, and a new `PCC-SAT-0NN` failure code, in the shape of the existing `satellite-image-prop-wiring` row.
Verify: `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` passes with the added row.

### C7 — The two folders are a client home and a satellite home, and both must survive

Recommendation: Document `<siteRoot>/05-design-system/` as the satellite token home and the workspace deliverables tree as the client-brand home; disambiguate by dispatch, not by deleting one.
Evidence: `.claude/skills/design-create-design-system/SKILL.md` `## Output` `### Deliverable Location` names `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml` with no satellite exception, and `.claude/hooks/infrastructure/paths.ts:sharedDeliverablePath` moves that tree to `.spec/shared/deliverables/design/systems/<name>/` on promotion. Meanwhile every satellite consumer reads `<siteRoot>/05-design-system/tokens.yaml` (`.claude/workspaces/seo/satellite-network/phase-input-map.json` `per-site-image-bootstrap` and `per-site-build`; `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:buildImageBootstrapHandoffInputs`, `:buildDevBuildAstroHandoffInputs`; `.claude/workspaces/seo/satellite-network/README.md` `## Per-Site Folder Ownership`).
Smallest safe change: A `### Deliverable Location` subsection stating both homes and the dispatch that selects each.
Verify: The section names both paths and the selecting condition, and no consumer path in `phase-input-map.json` changes.

### C8 — Reject the promotion direction outright

Recommendation: Do not add a reconciliation or copy step in any form.
Evidence: The only promotion machinery in the tree is `.claude/hooks/infrastructure/shared-promotion.ts:ensureSharedPromotion`, which is a one-way `git mv` plus a `promoted-to.txt` forwarding marker into a network-blind shared root. It moves the artifact away from the consumer rather than toward it, and a per-site copy step is the standing-promotion mechanism `plan.md` `## Constraints And Exclusions` forbids.
Smallest safe change: Record the rejection so no later pass re-derives it.
Verify: No new copy, sync, or mirror step appears in the satellite phase list.

# Recommended Direction

Pin the producer for satellite dispatches through the existing subroutine-ownership mechanism (C3), then make the mismatch loud by giving the already phase-scoped gate an independent canonical anchor (C4) and registering the edge in the blueprint contract table (C6).

# Simpler Alternative

Considered: change nothing but the gate — add the canonical-path check and let it halt whenever the producer writes elsewhere. Rejected: C2 shows the producer *cannot* write the canonical folder today, so a gate alone converts a silent stale read into a permanently blocked phase with no legal way to pass it.

# Checklist

- Ground first: `shared-promotion.ts:resolveEffectiveOwnership`, `posttool-core.ts` shared-output branch, `posttool-skill.ts:resolveTemplateValue` and `runVerificationGates`, the producer frontmatter, and the blueprint `## Phase Contracts` table.
- Add `path_class: workspace-artifact-root` to the producer `output_path`. Basis: C1.
- Confirm the shared-promotion block before editing anything, so the fix is ordered correctly. Basis: C2.
- Add `finalize/satellite-tokens` with `ownership: workspace` and select it on the blueprint phase. Basis: C3.
- Extend the gate args with `--canonical-path` and the verifier with the location assertion. Basis: C4, C5.
- Add the blocking Phase Contracts row for the token-path edge. Basis: C6.
- Document both deliverable homes and the dispatch that selects each. Basis: C7.
- Record the rejection of any copy or promotion step. Basis: C8.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Pin, promote, or block-check | Pin the producer, with the block check as the second layer | Only pinning makes the canonical write legal; the check alone has nothing to pass | If only a check is added, the phase blocks permanently because shared promotion refuses the site-root path | C2, C4, C8 |
| F2 | How the pin is expressed | A `finalize/satellite-tokens` subroutine declaring `ownership: workspace` | Subroutine ownership already outranks the skill manifest, so no new precedence rule is invented | If expressed as a skill-manifest change, the client-brand dispatch loses shared promotion | C2, C3 |
| F3 | Where the location assertion lives | The existing phase-scoped gate plus its verifier | The gate already fires only on `per-site-design-system`, so blast radius is zero | If a new always-on verifier is added, the design-workspace dispatch fails on a missing `05-design-system` | C4, C5 |
| F4 | Whether the edge is registered | Yes, one blocking Phase Contracts row | An unregistered edge is why the divergence was silent, not merely unverified | If left unregistered, the next producer-path change repeats the same silent drift | C6 |
| F5 | Which folder is the documented token home | `<siteRoot>/05-design-system/` for satellite, workspace deliverables for client brand | The two serve different dispatches of one skill; collapsing them breaks the other consumer | If one home is deleted, either satellite builds or client brand-token promotion breaks | C7 |

## Outside Frame

The bounded-judgment child was not spawned: this pane exposes no tier-scoped `subagent_spawn` API, so `lanes/position.md` `## Bounded Judgment Child` step 5 applies and the position was authored here with no ledger row.

## Rebuttal Addendum

### Rebuttal Round 1

- b-F2 (C1, C2) — Concede the mechanism, keep the ordering. `outputs.ownership` set on the handoff resolves as `source: 'skill'` and returns before the `output_scope: shared` manifest branch (`.claude/hooks/infrastructure/shared-promotion.ts:resolveEffectiveOwnership`), so a workspace-owned handoff is a second legal route to the canonical write and my C3 was wrong to treat the subroutine as the only expression. The surviving delta is location: `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` exports only `buildDevBuildAstroHandoffInputs` and `buildImageBootstrapHandoffInputs`, and `.claude/workspaces/seo/blueprints/satellite-network.md` `per-site-design-system` declares no `subroutines`, so the "existing satellite producer handoff boundary" C1 edits does not exist yet. Both routes create it; the plan must name the file.
- b-F1 (C4) — Adopt the one-home framing over my F5 wording. "One satellite token home, scratch/layout is working context" satisfies the single-home acceptance criterion while leaving the client-brand dispatch's workspace deliverables tree untouched; my F5 phrasing invited reading it as two satellite homes.
- b-F1 (C4), contested edit target — C4 adds the statement to `.claude/skills/design-bootstrap-image-slots/SKILL.md` `## Process`. That file declares `design_tokens_path` as a caller-resolved required input and defines no producer location — C4's own evidence — so restating the producer home there duplicates a contract it does not own. The producer `SKILL.md` plus `.claude/workspaces/seo/satellite-network/README.md` `## Per-Site Folder Ownership` carry it.
- b-F4 (C3) — Adopt outright, over my F3's silence on ordering. `verify-satellite-tokens.mjs:main` runs `readFile` then `loadSatelliteTokens`, so a wrong-path file is reported as a schema outcome; resolving file identity first names the actual defect. Real-path comparison covers the traversal and alias cases C3 lists at no added cost, and my C5 already shows the gate is phase-scoped, so a required `--canonical-path` argument reaches no other dispatch.
- b-F3 — Adopt. `.claude/skills/design-pick-from-pool/SKILL.md:inputs.required.output_path` is the satellite-native precedent — `path_class: workspace-artifact-root`, described as the per-site `05-design-system` output directory — so satellite-only scoping is the host convention, not a carve-out.
- b-F5 — Adopt. `.claude/workspaces/seo/satellite-network/phase-input-map.json` already lists `05-design-system/tokens.yaml` under `per-site-image-bootstrap` and `per-site-build`, and the map is input-only, so this leaf's deliverable 2 is met by verification rather than by an edit.
- b-F6 — Adopt. Producer destination, gate identity, consumer resolution, and replay is the right boundary, and `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` is the existing home for the consumer half.
- b Outside Frame — Adopt. Neither route above edits `.claude/hooks/infrastructure/shared-promotion.ts`, and the `phase-input-map.json` limit matches this leaf's stated sibling boundary.
- New evidence bearing on both tables: the producer declares no `produces` block, which is the surface `.claude/hooks/validation/validate-write-lane-reachability.ts` checks, and `.claude/hooks/infrastructure/handoff-resolver.ts:interpolatePattern` expands only `[workspace]`, `[project]`, `[project_slug]`, and `[skill]`. A per-site path is therefore not expressible as a static `output_path_pattern`, so the pin is a handoff-time resolution under either route.
