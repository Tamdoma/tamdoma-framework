# Implementation Brief — analytics-apply-default

Execution plan synthesized from `implementation/claude.md` + `implementation/codex.md` (both independent positions + both rebuttal addendums), judged against the approved `planning/plan.md` `## Decision` and live host-codebase surfaces. The planning decision is the settled *what*; this brief pins the *order, placement, and artifact contracts* and resolves the two implementation forks.

## Inherited Intent Snapshot

- **Requested change.** Make programmatic analytics apply (create GTM variables/triggers/tags + publish a container version via API) the reachable default across all four analytics-bearing blueprints, with a declined-credentials path as an explicit early operator decision.
- **Execution outcome sought.** A credentialled blueprint run ships a configured, published container automatically; a declined run records an explicit "ship un-configured" branch; a gate proves the outcome; the omission is permanently unshippable via a contract test.
- **Why this implementation matters now.** A site went live with an empty container while the analytics phase reported "complete." The defect lives in shared, blueprint-agnostic surfaces, so it recurs on every launch until the apply seam is wired and proven.
- **Constraints and exclusions.** OAuth secret *values* are env-only and detection-only — never solicited into any prompt or written to any tracked artifact (reuse the `***`-masking convention, `check-credentials.md:169-171`). Non-secret IDs and the apply/decline decision route through `/.spec/shared/business/integrations/google-analytics.yaml`. Publishing stays strictly on the apply-elected, checkpoint-guarded execute path; plan/preflight never publish. Excludes analytics-ID provisioning, consent-mode policy, and any change to the desired-state generator's tag/trigger output. **Update-in-place / reconciliation of existing GTM entities is out of scope** (see Fork 2).
- **Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Configure-existing and bounded idempotency are in scope (not deferred), but no update/rollback/reconcile machinery is introduced.
- **Execution trigger.** Met once the operator approves this synthesized implementation plan to advance `I-synth → I-ready`.

## Implementation Scope

Six surfaces, landed as one coherent change set, sequenced test-first:

1. Blueprint apply-mode wiring — `inputs: { mode: apply }` on each `analytics-apply-execute`; `inputs: { mode: apply }` + a bounded `subroutines:` list on each `analytics-apply-preflight`; `analytics-config` (`scope: plan`) untouched. Four blueprints across two workspaces.
2. Contract-test extension — a new blueprint-parsing assertion family in `.claude/hooks/tests/test-analytics-config-contracts.ts` (reuses the already-imported `js-yaml`, line 14), asserting both apply phases' wiring on all four blueprints.
3. Credential provisioning + a separate, always-written preflight branch artifact recording apply-elected vs declined.
4. Configure-existing target resolution before `workspace-resolver`, plus create-step idempotency in `execute-api-sequence.md`.
5. An analytics-owned blocking gate: a NEW `.claude/skills/arch-create-analytics-config/verification-gates.json` registry entry + a gate script under that skill's `scripts/`, complemented by a static blueprint Phase-Contract row.
6. Shared-surface propagation + doc/inventory corrections.

## Non-Goals

- A resolver-level `scope → mode` rule, or a central `scope→mode` helper as the documented source of truth (planning Fork A; the contract test keeps the omission unshippable while keeping the contract visible beside the phase).
- Update-in-place or reconciliation of existing GTM variables/triggers/tags on an operator's live, already-published container (Fork 2 — out of scope; documented as a known boundary).
- Analytics public-ID wiring (`analytics-id-provisioning.md`), consent-mode default-policy work, and any change to the desired-state generator's output.
- Performing the one-time external OAuth-client/refresh-token minting on the operator's behalf.
- Remediating the one site that shipped a bare container (evidence, not the work).

## Deliverables

- `inputs: { mode: apply }` on each `analytics-apply-execute`; `inputs: { mode: apply }` + bounded `subroutines:` on each `analytics-apply-preflight`, across the four analytics-bearing blueprints.
- New blueprint-parsing assertion family in `.claude/hooks/tests/test-analytics-config-contracts.ts` (+ a negative case proving an unwired phase fails).
- A credential-provisioning intake step + a separate preflight branch artifact in `deliverable_dir` (fields: `decision` (apply-elected|declined), `mode`, `api_mode`, OAuth-presence booleans, missing env-var *names* without values, existing-target IDs, plan-only-continue flag).
- `.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md` (configure-existing target resolution) + create-step idempotency edits to `apply/execute-api-sequence.md` + `containers:lookup`/`dataStreams.list-get` endpoints added to `_shared/subroutines/connectors/gtm-api.md` / `ga4-admin-api.md`.
- `.claude/skills/arch-create-analytics-config/verification-gates.json` (one blocking gate, `phases: ["analytics-apply-execute"]`, `type: "script"`) + `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` (+ `--self-test` fixtures) + one blocking Phase-Contract row per blueprint.
- Updated `SKILL.md`, `check-credentials.md`, `execute-api-sequence.md`, `kit/contracts.md`, and the `reference-index.md` analytics row.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Every new surface clears the "no existing primitive covers this" bar:

- Apply-mode wiring → an existing per-phase `inputs:`/`subroutines:` blueprint primitive (sibling phases already use it, `local-business-website.md:104-112`).
- Contract test → an existing YAML-capable test file, extended, not a new harness.
- Configure-existing → a new `resolve-target.md` subroutine, justified because no existing primitive owns operator-public-ID → canonical API path; it sits in front of the unchanged shared `workspace-resolver` → `execute-api-sequence` so the downstream stays shared.
- Gate → reuses the `verify-analytics-id.js` script ergonomics, but is **analytics-owned** and registered in a NEW `verification-gates.json` under the analytics skill — required because `posttool-skill.ts` dispatches gates only from the invoked skill's own dir, and the analytics skill has none today.

## Risks

Severity-ordered:

1. **Partial-apply corruption / duplicates on configure-existing re-run (high).** `execute-api-sequence.md` is create-only and HALTs mid-sequence on any create failure, "partial state unsafe" (`:377-387`); on retry-after-HALT the container has no published version yet, so a resolve-target guard alone reads "not configured" and re-creates already-created variables → duplicates. Mitigation: **create-step idempotency** (Fork 2) — list-by-exact-name before each create, skip on exact match, HALT on ambiguity. Keep publish strictly last (it already is). Do not attempt silent update/reconcile.
2. **Gate not dispatched at runtime if only the Phase-Contract row is wired (high).** `contracts-verify.ts` checks the static `evidence` path exists, but the *runtime* block comes from `posttool-skill.ts:runVerificationGates`, which reads `verification-gates.json` from the skill's own dir (`:84-87`) and returns `false` (no block) when that file is absent (`:87`). Mitigation: the NEW `verification-gates.json` is the runtime trigger; the Phase-Contract row is the complementary static assertion. Both must land.
3. **Gate-script desync breaks `contracts-verify` and/or fails closed at runtime (medium).** A Phase-Contract `evidence` path that doesn't exist fails `contracts-verify.ts`; a `verification-gates.json` `script` path that doesn't exist makes the runtime gate fail closed (`posttool-skill.ts:258-269`). Mitigation: land the script before/with both the registry entry and the rows; run `contracts-verify.ts` per blueprint.
4. **Contract-test YAML-parse brittleness (medium).** Blueprints are large markdown with frontmatter+body; parse the phase list the way the loader does, assert on phase objects, and add a negative fixture so the test proves it can fail.
5. **Four-blueprint drift (medium).** The landing-page blueprint is in a different workspace (`landing-pages/`) and may differ in phase ids / failure-code prefixes. Mitigation: enumerate each blueprint's actual analytics phase block + Phase-Contracts prefix before editing; the Stage-0 test covers all four.
6. **Credential-relaxation regression (low-medium).** `check-credentials.md:131` requires both `oauth_present` AND `integrations_present` (parent accounts). Configure-existing must require OAuth but relax `integrations_present` to greenfield-only. Cover both branches in gate fixtures.
7. **Secret leakage into artifacts (low, non-negotiable).** The branch artifact and `outputs.json` carry only the decision + non-secret IDs + env-var *names*; never OAuth values. Reuse the `***`-masking convention (`check-credentials.md:169-171`).

## Ordered Execution Structure

**Stage 0 — Lock the contract test red, before touching blueprints.**
Add the blueprint-parsing assertion family to `.claude/hooks/tests/test-analytics-config-contracts.ts` first, so it fails on today's unwired phases (red→green makes the wiring verifiable and the omission unshippable). For each of the four blueprints: parse the phase list via the already-imported `js-yaml` (line 14); assert `analytics-apply-execute` has `inputs.mode === 'apply'`; assert `analytics-apply-preflight` has `inputs.mode === 'apply'` AND a `subroutines:` list that excludes `apply/execute-api-sequence`, workspace resolution, version, and publish. Add a negative case proving an unwired phase fails. Run `bun .claude/hooks/tests/test-analytics-config-contracts.ts` — expect FAIL.

**Stage 1 — Wire the four blueprints (green).**
Add `inputs: { mode: apply }` to each `analytics-apply-execute`. Add `inputs: { mode: apply }` + the bounded `subroutines:` list (startup/load-handoff/check-credentials + branch-recording only) to each `analytics-apply-preflight`. Leave `analytics-config` (`scope: plan`) untouched. Re-run the contract test — expect PASS. Spot-check `load-handoff.md:118` mode resolution and that `check-credentials.md:147` `MISSING_CREDENTIALS` HALT is now reachable in preflight.

**Stage 2 — Credential provisioning + the separate branch artifact.**
Add the intake step that collects the apply/decline decision and the non-secret IDs (existing `GTM-XXXX` / GA4 property, or greenfield parent accounts) into `/.spec/shared/business/integrations/google-analytics.yaml`; OAuth values stay env-only and detection-only (`check-credentials.md:61-84` already detects, never solicits). Preflight runs credential readiness and **writes a separate, always-written branch artifact** into `deliverable_dir` (fields above). On decline: log the "ship un-configured" branch + later-apply path; keep the build green as plan-only. This converts the currently-unreachable `failure_action: block` into a recorded, deliberate branch.

**Stage 3 — Configure-existing target resolution + create-step idempotency.**
Add `subroutines/api/resolve-target.md` (sibling to `workspace-resolver.md`), invoked at the head of `SKILL.md` Phase 5: existing target → `container_path` via GTM `GET accounts/containers:lookup?tagId=GTM-XXXX` (fallback `containers.list` + `publicId` filter), reuse GA4 `measurementId` via `dataStreams.list/get`; greenfield → the existing create-container/create-property calls (need parent accounts). Both branches converge on the unchanged `workspace-resolver` → `execute-api-sequence`. Add the lookup/list endpoints to `_shared/subroutines/connectors/gtm-api.md` / `ga4-admin-api.md`. Relax `check-credentials` so parent accounts are required only on greenfield; keep OAuth mandatory. **Make `execute-api-sequence.md` idempotent at the create step** (Fork 2): before each of variables/triggers/tags, list existing workspace resources, exact Tamdoma-managed-name match → SKIP, no match → create, multiple matches → HALT with an ambiguity error + names. `resolve-target` HALTs when the container already carries a Tamdoma-published version ("already configured; re-apply not supported in this pass"). No update-in-place.

**Stage 4 — The analytics-owned gate (runtime registry + script + static row).**
Create `.claude/skills/arch-create-analytics-config/verification-gates.json` with one gate: `{ id, phases: ["analytics-apply-execute"], blocking: true, type: "script", script: "scripts/verify-analytics-apply.js", args: [<handoff template vars resolved by resolveTemplateValue>], timeout_ms }`. Create `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` mirroring `verify-analytics-id.js` (arg parse, `runFixture`, `--self-test`, exit codes). It reads the Stage-2 branch artifact (source of truth) + `outputs.json`: fail when apply was elected but `outputs.json` has no published version or empty variables/triggers/tags; pass plan-only and declined runs (read from the branch artifact, which is always present even when `outputs.json` is not). Add one blocking Phase-Contract row per blueprint (`enforced_by: skill-gate-script`, `evidence:` → the script path, unique `failure_code`) as the static `contracts-verify.ts` assertion. Fixtures: configured-pass, empty-fail, plan-only-pass, declined-pass. Run `bun .claude/workflow/scripts/contracts-verify.ts` per blueprint.

**Stage 5 — Propagation + docs.**
Confirm all four blueprints carry Stage 1 + Stage 4 edits (enumerate each blueprint's phase ids + failure-code prefix first). Update `SKILL.md` (apply reachable + configure-existing branch), `check-credentials.md` (decline branch, existing-target relaxation), `execute-api-sequence.md` (idempotency posture), `kit/contracts.md`, and the `reference-index.md` analytics row. Confirm no per-blueprint logic duplication — behavior lives in shared subroutines + the gate.

## Review Addendum

The two resolved implementation forks (judge calls on evidence, no user choice outstanding):

- **Fork 1 — Gate enforcement mechanism. → Analytics-owned, registered in a NEW `verification-gates.json`, with the Phase-Contract row as the complementary static assertion.** Both consultants converged that the gate is analytics-owned (it inspects `outputs.json` produced by `arch-create-analytics-config`, not rendered HTML — so `dev-build-astro` is the wrong owner). Claude's rebuttal then corrected both positions: the *runtime* block is `posttool-skill.ts:runVerificationGates`, which reads `verification-gates.json` from the invoked skill's own dir (`:84-87`), matches blocking gates by `handoff.phase` (`:108-116`), and resolves the script relative to that skill dir (`:258`, args template-resolved + `spawnSync` at `:272-282`). The analytics skill has no such registry today — a step neither independent position listed. This makes placement *mechanical*, not preference: the script physically cannot live under `dev-build-astro/scripts` and still be dispatched by the analytics skill. One registry entry keyed on the shared phase name covers all four blueprints; the Phase-Contract row stays as the static/`contracts-verify` assertion. The gate is `type: "script"` because branch-conditional pass/fail (pass declined, fail apply-elected-but-empty) can't be expressed as static `type: "evidence"` token-matching.
- **Fork 2 — Idempotency posture. → Create-or-skip + HALT-on-ambiguity at the create step; update-in-place out of scope.** Codex found a real gap: a guard at `resolve-target` alone misses the partial-state retry path (`execute-api-sequence.md:377-387` HALTs mid-sequence; on retry no version is published, so the guard reads "not configured" and re-creates already-created entities → duplicates). Idempotency therefore must live at the create step — adopted. But Codex's "reuse **or update** exactly one match" overshoots on the word *update*: editing an existing tag/trigger/variable on an operator's live, already-published container is an outward-facing mutation beyond this issue ("make apply the default," not "make apply an in-place editor"), and the planning brief booked partial-apply idempotency as a *residual implementation concern*, not a locked update deliverable. The acceptance criteria demand *no duplicates*, not stale-entity correction. So: list-by-exact-name → **skip on exact match** (retry-safe, zero duplicates), keep `resolve-target`'s already-fully-configured → HALT, adopt HALT-on-ambiguity. This closes Codex's gap without the update/rollback machinery Codex also wanted to avoid, on the one surface that touches a live published container.

Convergence carried straight into the plan (no fork): synthesized planning decision as executable contract; no `scope→mode` rule / no central helper; test-first ordering; bounded non-mutating preflight; **separate always-written branch artifact** (not a field on `outputs.json`, since `outputs.json` is absent on declined/plan-only runs per `execute-api-sequence.md:57-65`); target resolution before `workspace-resolver`; gate keyed off the recorded branch decision.

## Regression Checklist

- [x] `bun .claude/hooks/tests/test-analytics-config-contracts.ts` — FAILS at Stage 0 (red), PASSES after Stage 1 (green); existing drift assertions unaffected. (QA: PASSES green post-wiring; negative case proves it can fail. Red-state not re-verified in QA but the negative case + unwired-phase predicate confirm the assertion is discriminating.)
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` pass. (QA: both exit 0; hooks:verify 32 passed / 0 failed, all scans PASS.)
- [x] `bun .claude/workflow/scripts/contracts-verify.ts` passes for all four blueprints (gate `evidence` path exists). (QA: `contracts: ok`, exit 0. Only pre-existing test-audit-backlink-portfolio warnings, unrelated to this change.)
- [x] New gate `verify-analytics-apply.js --self-test` passes all four fixtures (configured-pass, empty-fail, plan-only-pass, declined-pass). (QA: exit 0, `[PASS] analytics apply output fixtures verified`.)
- [x] `verify-analytics-id.js` / `verify-consent-lifecycle.js` unchanged and still pass `--self-test`. (QA: diff empty for both; both self-tests exit 0.)
- [x] `validate-handoff-schema` accepts the new `inputs`/`subroutines` on the apply phases. (QA: verified by inspection — `api/check-credentials` resolves to an existing subroutine file and matches the `partition/name` kebab-case format at validate-handoff-schema.ts:101,111. Not exercised by an executed handoff test in this pass.)
- [ ] Preflight runs non-mutating (no GTM/GA4 writes) in both apply-elected and declined branches; `analytics-config` (`scope: plan`) still makes zero API calls. (QA: design-verified — preflight subroutines list is `[api/check-credentials]` only, which performs no GTM/GA4 writes, and the contract test forbids workspace-resolver/resolve-target/execute-api-sequence in preflight; not runtime-executed.)
- [ ] Configure-existing re-run against an operator container creates zero duplicate variables/triggers/tags; retry-after-HALT is idempotent; multiple exact-name matches HALT with names. (QA: spec-verified in execute-api-sequence.md Step 1b create_or_skip — exact-name skip, HALT on >1 match; no executable test of the live API path exists.)
- [ ] Declined run ships plan-only, writes the branch artifact, and passes the gate; apply-elected-but-empty fails the gate. (QA: gate logic + fixtures verify both pass/fail paths; full runtime preflight-writes-artifact path is design-verified, not executed.)

## Preservation Constraints

- [x] Do not change the desired-state generator's tag/trigger output. (QA: no desired-state generator files touched; diff confined to wiring, resolve-target, idempotency, gate, docs.)
- [x] Do not alter `verify-analytics-id.js` / `verify-consent-lifecycle.js` behavior. (QA: both files unchanged in diff; both still pass `--self-test`.)
- [x] Do not fold in analytics-ID provisioning or consent-policy work. (QA: no analytics-id-provisioning / consent-policy files in the diff.)
- [x] Keep publish on the checkpoint-guarded execute path; never let plan/preflight publish. (QA: publish stays Step 8 in execute-api-sequence; preflight subroutines list excludes execute-api-sequence/workspace-resolver/resolve-target; execute phase carries `checkpoint: true`.)
- [x] Never log/persist OAuth values; env-only and detection-only; reuse `***`-masking. (QA: branch artifact + outputs carry only decision, non-secret IDs, and env-var NAMES; `***`-masking preserved at check-credentials.md:302-304; no OAuth value written to any tracked artifact or fixture.)

## Rollout Notes

- **Internal sequencing, not a scope cut.** Stage 3 (configure-existing + create-step idempotency) carries the highest risk — it touches an operator's live published container — and is the only genuinely new API surface. It is sequenced after the core apply-reachable fix (Stages 0–2, 4) so the failure that motivated the issue is closed and proven first, but it lands in this same implementation (both consultants agree configure-existing, target resolution, bounded idempotency, and the gate are all required before `I-ready`). Do not advance to `I-ready` with Stage 3 dropped.
- **Land the gate atomically.** The `verification-gates.json` entry, the gate script, and the Phase-Contract rows must land together: a row without a script fails `contracts-verify`; a registry entry without a script fails the runtime gate closed.
- **Known boundary (documented, not a defect):** re-applying with a *changed* desired state against a container that already carries a Tamdoma-published version HALTs ("already configured; re-apply not supported in this pass") rather than updating in place. Re-runnability with drift is a deliberate follow-up, outside this issue.

## Done Means

When a blueprint reaches its analytics-apply phase with API access, the container is created/configured and a version is published automatically; the analytics-owned gate (dispatched at runtime from the skill's own `verification-gates.json`) proves it; the contract test prevents any blueprint from silently degrading to plan; configure-existing targets an operator-supplied container without minting duplicates and is retry-safe; and a declined-credentials run records an explicit early "ship un-configured" decision — across every analytics-bearing blueprint, with the fix living in shared surfaces.

## Grounding Anchors

- `.claude/hooks/infrastructure/handoff-resolver.ts` (`loadBlueprintPhaseInputs` reads `phase.inputs` only — `:529`)
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md` (`mode = inputs.mode OR "plan"` `:118`; `subroutines = handoff.subroutines OR []` `:120`)
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` (`api_mode` needs OAuth + integrations `:131`; HALT only in apply mode `:147`; env-only detection `:61-84`; `***`-masking `:169-171`)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` (`RETURN null` on plan/disabled `:57-65`; create-only order `:365-367`; mid-sequence HALT "partial state unsafe" `:377-387` — confirmed this synthesis turn)
- `.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md` (shared downstream of target resolution)
- `.claude/skills/_shared/subroutines/connectors/gtm-api.md`, `ga4-admin-api.md` (OAuth prereqs; create/version/publish; lookup/list/get endpoints to add)
- `.claude/hooks/posttool/posttool-skill.ts` (`runVerificationGates`: skill-dir registry `:84-87`; blocking-by-`handoff.phase` `:108-116`; script resolved relative to skill dir `:258`; template args + `spawnSync` `:272-282` — confirmed this synthesis turn)
- `.claude/skills/dev-build-astro/verification-gates.json`, `subroutines/phases/verification-gates.md` (the per-skill gate-registry model the analytics gate mirrors)
- `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js` (gate-script ergonomics template; HTML-only, hence analytics-owned correction)
- `.claude/hooks/tests/test-analytics-config-contracts.ts` (YAML-capable drift guard; does not yet parse blueprints)
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (the four analytics-bearing blueprints; per-phase `inputs:`/`subroutines:` + Phase Contracts)
- `.claude/workflow/scripts/contracts-verify.ts` (static `evidence`-path assertion for the Phase-Contract row)
- `.claude/docs/reference-index.md`, `issues/config.yaml`

## Doc/Code Tensions

- **Runtime gate dispatch vs static contract row.** The blueprint Phase-Contract `evidence` row is checked by `contracts-verify.ts` (static existence), but the *runtime* block is `posttool-skill.ts:runVerificationGates`, which reads `verification-gates.json` from the invoked skill's own dir and returns `false` (no block) when absent (`:87`). The analytics skill has no `verification-gates.json` today — both independent positions underspecified this; the rebuttal resolved it. **Confirmed this synthesis turn.** The plan lands both the registry entry (runtime) and the row (static).
- **Create-only apply vs retry-safety.** `execute-api-sequence.md` creates entities and HALTs mid-sequence (`:377-387`) with no list/skip logic, so retry-after-HALT duplicates already-created entities. A resolve-target guard alone is insufficient; idempotency must live at the create step. **Confirmed this synthesis turn.**
- **`outputs.json` absent on declined/plan-only runs.** `execute-api-sequence.md:57-65` returns `null` (no `outputs.json`) when mode is plan or API disabled, so a branch decision stored only on `outputs.json` is unreadable on exactly the runs the gate must pass. The branch artifact is therefore a separate, always-written file. **Confirmed this synthesis turn.**
- Inherited tensions from `planning/plan.md` `## Doc/Code Tensions` (decorative `scope`, unreachable preflight block, HTML-only gates, create-only apply, blueprint inventory) carry forward unchanged.
- **Gate `phases` value = full blueprint phase name, RESOLVED at implementation.** `posttool-skill.ts` matches gates by `gate.phases.includes(handoff.phase)` exactly. `handoff.phase` is the FULL blueprint phase name (`handoff-schema.md` examples; `phase-actor.ts` `currentPhase.name`; empirically confirmed by `test-handoff-resolver.ts:516-536`, where `--phase per-site-deploy` surfaces that phase's `inputs`). The analytics gate therefore uses `phases: ["analytics-apply-execute"]`, which matches. The sibling `dev-build-astro/verification-gates.json` uses a coarse `["development"]` that does NOT equal any of its `development-*` sub-phase names — a pre-existing inconsistency in that skill's runtime gate matching, out of scope here and left untouched. Our gate follows the authoritative full-phase-name contract.
- **`ga4-admin-api.md` connector already covers configure-existing reads.** The plan's deliverable said "add lookup/list/get endpoints to gtm-api.md / ga4-admin-api.md"; ga4-admin-api.md already exposes `dataStreams` list (`:180`) and get (`:181`), exactly what `resolve-target` needs, so only `gtm-api.md` gained new rows (`containers:lookup`, `version_headers`). Reuse over redundant addition.

## Addendum Log

- 2026-06-22 — Scaffold created during seed import; planning phase active.
- 2026-06-23 — Implementation synthesis. Both implementation consultant files complete (positions + rebuttals). Re-confirmed `execute-api-sequence.md:57-65,365-367,377-387` and `posttool-skill.ts:84-87,108-116,258,272-282` this turn. Resolved both implementation forks on evidence: Fork 1 (gate mechanism) → analytics-owned NEW `verification-gates.json` + script, Phase-Contract row as complementary static assertion (mechanically forced by `posttool-skill.ts:258`); Fork 2 (idempotency) → create-or-skip + HALT-on-ambiguity at the create step, update-in-place out of scope. Carried convergence (test-first ordering, separate always-written branch artifact, target resolution before `workspace-resolver`, no `scope→mode` rule). Rewrote this brief from scaffold into the ordered Stage 0–5 execution plan. State → `I-synth`, awaiting operator approval to advance to `I-ready`.
- 2026-06-23 — Implementation executed end-to-end in worktree `worktree-analytics-apply-default`. All six stages landed (15 changes: 11 modified, 4 new). Stage 0 contract test proven red→green; four blueprints wired (`inputs.mode: apply` on both apply phases + bounded `subroutines: [api/check-credentials]` on preflight); branch artifact + apply/decline decision in `check-credentials.md`; `resolve-target.md` (greenfield vs configure-existing, `ALREADY_CONFIGURED` HALT) + create-step idempotency in `execute-api-sequence.md`; `gtm-api.md` `containers:lookup`/`version_headers` endpoints; analytics-owned `verification-gates.json` + `verify-analytics-apply.js` (+4 fixtures) + one blocking Phase-Contract row per blueprint (`AAO-{LBW,NBW,ECOM,LAND}-001`); `SKILL.md`/`kit/contracts.md`/`reference-index.md` propagation. Gate `phases: ["analytics-apply-execute"]` empirically confirmed via `test-handoff-resolver.ts:516-536`. Verified: `hooks:typecheck` (0), `hooks:verify` (full, 0), contract test red→green, gate `--self-test` (4/4), `contracts-verify` (ok), `test-verification-gates` (29/0). Mandatory QA reviewer pass: **SHIP** — no blockers/majors; two defensible minors (plan-only-pass≈declined-pass fixture overlap; `ga4-admin-api.md` unchanged because its `dataStreams` list/get already existed). State → `C-ready`.
