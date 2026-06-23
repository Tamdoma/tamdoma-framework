# Position

The implementation should treat the synthesized planning decision as the executable contract, because `implementation/plan.md` is still scaffolded while `planning/plan.md` contains the actual approved shape. The lowest-risk path is a small set of explicit contract edits: wire `inputs.mode: apply` in blueprint phase frontmatter, extend the existing analytics contract test to make omissions fail, then make the analytics skill produce and verify a real apply outcome. The implementation should not add a resolver-level `scope -> mode` mapping, because `scope` and `inputs` are distinct fields in the phase parser and the handoff resolver only copies `phase.inputs` into handoff inputs. `.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/infrastructure/handoff-resolver.ts`

The first implementation slice should be the blueprint wiring plus the regression test. Add `inputs.mode: apply` to `analytics-apply-execute` in all four analytics-bearing blueprints, and add `inputs.mode: apply` plus a bounded preflight `subroutines:` list to `analytics-apply-preflight`. The selected preflight list should not include mutating apply targets; since the skill runs startup/load-handoff before targeted dispatch, the listed target can stay to credential readiness and branch recording rather than duplicating Step 0 as a normal target. `.claude/skills/arch-create-analytics-config/SKILL.md`; `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

The contract test belongs in `.claude/hooks/tests/test-analytics-config-contracts.ts`, not a new harness. That file already uses `js-yaml` and currently checks analytics skill/schema drift without parsing blueprints, so the clean implementation is to add a blueprint fixture inventory and assert the two apply phases by name: preflight must carry `inputs.mode: apply` plus the bounded non-mutating subroutine posture, execute must carry `inputs.mode: apply`, and `analytics-config` must remain plan-only. `.claude/hooks/tests/test-analytics-config-contracts.ts`

The second slice should make the credential decision artifact real. Extend the analytics credential/preflight path so it reads the non-secret analytics integrations shape, distinguishes `apply` from an explicit `decline`, and writes one branch artifact beside the analytics deliverables. That artifact should be the gate's source of truth, not phase `scope`, and it should record enough structured fields to diagnose the branch: decision, mode, api_mode, oauth presence booleans, missing env var names without values, existing-target IDs when present, and whether the branch is allowed to continue plan-only. `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

The integrations config should be extended once, at the analytics boundary, with non-secret target fields rather than parallel prompt artifacts. Keep OAuth secrets env-only; keep parent account IDs for greenfield creation; add existing GTM/GA4 target IDs for configure-existing. The current `check-credentials` rule requires both GTM and GA4 parent accounts to enable API mode, so implementation must relax that only for an existing-target branch that can resolve the existing resources without parent-account creation IDs. `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md`; `.claude/skills/_shared/subroutines/connectors/gtm-api.md`; `.claude/skills/_shared/subroutines/connectors/ga4-admin-api.md`

The third slice should add one target-resolution step before workspace resolution. A new `api/resolve-targets` subroutine is justified because no existing primitive owns the branch from operator-supplied public IDs to canonical API paths. It should resolve GTM with `accounts/containers:lookup?tagId=GTM-XXXX`, fall back to account container listing only when needed, resolve GA4 streams through `properties.dataStreams.list/get`, and return the same downstream values the existing apply path already needs: `container_path`, GA4 property/stream identity, measurement ID, and target mode. `.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md`; `.claude/skills/_shared/subroutines/connectors/gtm-api.md`; `.claude/skills/_shared/subroutines/connectors/ga4-admin-api.md`

The apply sequence should become idempotent before it becomes broader. `execute-api-sequence.md` already halts mid-sequence on most API failures, which means retry-after-halt can see partial GTM state. Before creating variables, triggers, and tags, it should list existing workspace resources, match exact Tamdoma-managed names, reuse or update exactly one match, create when no match exists, and halt with a specific ambiguity error when multiple candidates match. This avoids rollback machinery while making configure-existing and retry normal. `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md`

The verification gate should be analytics-owned. Put the script and fixtures under `arch-create-analytics-config`, give it a `--self-test` lane mirroring the existing gate-script ergonomics, and wire each blueprint Phase Contracts table to it as a blocking gate on `analytics-apply-execute`. It should read the branch artifact and `outputs.json`: pass for plan-only or explicitly declined branches, fail when apply was elected but `outputs.json` is absent, has no published version, or has empty variables/triggers/tags. The existing dev-build gates only verify rendered HTML public IDs and consent lifecycle, so this gate should not be folded into `dev-build-astro`. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

# Recommended Direction

Implement in this order:

1. Blueprint phase frontmatter and `test-analytics-config-contracts.ts` first, then run the contract test while the behavioral changes are still untouched.
2. Credential/preflight branch artifact next, including the integrations config contract and docs for apply vs decline.
3. Target resolution and idempotent apply sequence next, with the create-new and configure-existing branches converging before `workspace-resolver`.
4. Analytics apply-output gate and Phase Contracts rows last, because the gate depends on the branch artifact and final `outputs.json` shape.
5. Reference-index and skill contract updates only after the live behavior and tests exist.

This order keeps the root cause fixed early, then builds the higher-risk API behavior behind explicit artifacts and tests.

# Risks

- The current implementation brief is not execution-grade yet; synthesis needs to turn the planning decision and consultant positions into a concrete ordered checklist before `implement-issue` runs.
- Preflight can accidentally become mutating if the selected subroutine list includes apply/workspace targets; the implementation plan should name the exact non-mutating list and test it.
- Existing-target support can incorrectly require greenfield parent account IDs unless `check-credentials` models create-new and configure-existing separately.
- Partial apply is the highest operational risk. Without exact-match idempotency, a failed run can create duplicate triggers/tags on retry.
- The apply-output gate can produce false failures if it keys off phase `scope` or HTML analytics ID presence instead of the recorded branch artifact and analytics `outputs.json`.

# Simpler Alternative

The smallest acceptable implementation would wire `inputs.mode: apply`, add the blueprint contract test, and add the apply-output gate for newly created containers only. I do not recommend stopping there because the synthesized planning decision explicitly kept configure-existing and bounded idempotency in scope, and those are what make reruns and operator-created GTM containers safe.

# Checklist

- [ ] Extend the four analytics-bearing blueprints with explicit apply inputs: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, and `advertising-landing-page.md`.
- [ ] Add preflight's bounded selected target list so it reaches credential readiness and branch recording without workspace resolution, API sequence, version creation, or publish.
- [ ] Extend `.claude/hooks/tests/test-analytics-config-contracts.ts` to parse those four blueprints and assert preflight/execute wiring plus plan-only `analytics-config`.
- [ ] Extend `check-credentials.md` and `kit/contracts.md` with apply/decline branch recording and non-secret integrations fields for greenfield and existing-target branches.
- [ ] Add `api/resolve-targets.md` or equivalent analytics-owned target-resolution surface before `workspace-resolver`.
- [ ] Update GTM/GA4 connector docs with lookup/list/get endpoints used by configure-existing.
- [ ] Update `SKILL.md` process ordering so target resolution feeds workspace resolution and apply sequence.
- [ ] Make `execute-api-sequence.md` idempotent by exact Tamdoma-managed resource matching before create/update.
- [ ] Add the analytics-owned apply-output gate script, fixtures, and `--self-test`.
- [ ] Wire the blocking Phase Contracts row into all four blueprints.
- [ ] Update `.claude/docs/reference-index.md` after behavior, gate, and tests exist.
- [ ] Verify with `bun .claude/hooks/tests/test-analytics-config-contracts.ts`, the new gate `--self-test`, and a targeted blueprint contract check if one exists in the repo.

## Rebuttal Addendum

Claude's implementation position converges on the right placement and sequencing for most of the work. I agree with making the blueprint contract test red first, putting the apply-output gate under `arch-create-analytics-config` even though that creates the first analytics-owned gate script, and inserting target resolution before `api/workspace-resolver`. Those choices match the existing mechanics: phase inputs come from blueprint `inputs`, selected subroutines are carried exactly, and the analytics skill already says startup runs before targeted dispatch. `.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/skills/arch-create-analytics-config/SKILL.md`; `.claude/hooks/tests/test-analytics-config-contracts.ts`

The preflight subroutine list needs one correction. It should not list startup or `prep/load-handoff` as if they were normal selected targets, because startup and handoff validation already run before targeted dispatch. The implementation plan should require a bounded, non-mutating post-startup target list, likely `api/check-credentials` plus any new branch-recording target if branch recording is separated from credential checking. The contract test should assert the important invariant: no workspace resolution, no apply sequence, no version creation, no publish, and no duplicate Step 0 target.

My main disagreement is with the proposed "already configured; re-apply not supported" halt as the idempotency posture. That is too narrow for the accepted planning contract. The synthesized plan requires apply to succeed against an operator-supplied existing container without duplicates, and it explicitly calls partial-apply idempotency a residual implementation risk. A halt keyed only to an already published Tamdoma version does not handle the more dangerous case: a prior failed run that created some variables, triggers, or tags before publishing anything. `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md`; `issues/open/analytics-apply-default/planning/plan.md`

The synthesis should keep bounded idempotency, not expand into full reconciliation. Before each create, list the relevant workspace resources; exact Tamdoma-managed name match means reuse or update that one resource; no match means create; multiple matches means halt with a specific ambiguity error and resource names. If a previously published Tamdoma version already matches the desired state, recording that as a no-op success is acceptable. If it mismatches, halt with precise evidence. This avoids cleanup/rollback machinery while satisfying "no duplicates" for configure-existing and retry-after-halt.

On artifact shape, I still prefer a separate preflight branch artifact beside `outputs.json`. Claude's suggestion to put the branch on `outputs.json` is only acceptable if preflight can write that artifact before apply and the gate does not treat missing apply outputs as a failure for explicit decline or plan-only branches. A separate branch artifact keeps the gate contract simpler: branch artifact says whether apply was elected, `outputs.json` proves the elected apply actually produced and published resources.

Splitting create-only and configure-existing into two sequenced internal changes is fine as an implementation tactic, but not as a scope reduction. The issue should not advance to `I-ready` until configure-existing, target resolution, bounded idempotency, and the analytics-owned output gate are all in the implementation plan.

## Addendum Log

- 2026-06-22 - Codex independent implementation position written from the scaffolded implementation brief plus synthesized planning decision; did not read Claude's implementation position.
- 2026-06-22 - Codex implementation rebuttal added after Claude's independent implementation position; accepted the red-first test, analytics-owned gate, and target-resolution staging while rejecting a blanket already-configured halt in favor of bounded idempotent apply matching.
