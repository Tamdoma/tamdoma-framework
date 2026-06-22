# Planning Brief — analytics-apply-default

Imported seed: `issues/open/analytics-apply-default.md`

## User Intent Snapshot

**Requested change.** Every blueprint with an analytics phase must *actually apply* the tag-manager configuration programmatically — create the GTM variables/triggers/tags and publish a container version via API — as the normal, default outcome. No operator should ever have to hand-import a container file to make analytics live.

**Outcome sought.** A blueprint run end-to-end with API access ships with a configured, published container automatically. When API access is genuinely unavailable, that is surfaced as an explicit, early operator decision ("analytics will ship un-configured unless you provide API access"), never a silent late discovery.

**Why this matters now.** A site went live with a completely empty container while the analytics phase reported "complete," and the operator had to configure it by a manual out-of-band import — the exact hand-driven step the apply capability exists to eliminate. The defect lives in shared, blueprint-agnostic surfaces, so it recurs on every launch.

**Constraints and exclusions.** OAuth credentials and parent-account IDs are secrets/config that route only through the established env + integrations-file paths; provisioning solicits the *decision* and the *non-secret* IDs, it never writes secret values into tracked artifacts. The one-time external OAuth-client/refresh-token minting stays an operator action. Excludes the public client-side ID wiring contract (`issues/open/analytics-id-provisioning.md`) and consent-mode default-policy compliance. Publishing a container version is an outward-facing mutation kept on the apply-elected, checkpoint-guarded path.

**Decision trigger.** Met. Both independent positions, both rebuttal addendums, and an operator-requested deeper rebuttal round exist; all four forks resolved to a single merged path with no outstanding user choice. Planning now awaits operator approval to begin implementation planning.

## Observed Symptom (carried from seed, sharpened against live code)

A site completed its entire build and went live with the GTM container **completely unconfigured** — no variables, triggers, tags, or published version — even though the analytics phase "completed." Root cause, traced to live code:

- The website blueprints **do** sequence explicit `analytics-apply-preflight` and `analytics-apply-execute` phases after deployment bring-up (`local-business-website.md:163-170`), each carrying a `scope:` label (`preflight` / `execute`). **But `scope` is decorative.** `loadBlueprintPhaseInputs` (`.claude/hooks/infrastructure/handoff-resolver.ts:525-530`) returns only `phase?.inputs`, and these phases declare **no `inputs:` block**. So `handoff.inputs.mode` is never set.
- `prep/load-handoff.md:118` reads `mode: handoff.inputs.mode OR "plan"`. With no `inputs.mode`, the **execute phase runs in `mode: plan`** — it regenerates a desired-state document and makes **zero API calls** (`apply/execute-api-sequence.md:57-65` returns `null` when `mode == "plan"` or `api_mode == "disabled"`).
- The **preflight's documented "block on missing credentials"** is *also* unreachable: `check-credentials.md:147` only `HALT MISSING_CREDENTIALS` when `mode == "apply" AND api_mode == "disabled"`. Because preflight too runs in plan mode, it never halts — it logs `api_mode: disabled` and passes.
- No phase — intake or analytics — ever **solicits** the OAuth env vars (`GOOGLE_OAUTH_CLIENT_ID/_SECRET/_REFRESH_TOKEN`) or the integrations file (`/.spec/shared/business/integrations/google-analytics.yaml`). Even if scope→mode were wired, apply would still find `api_mode: disabled`.
- The only analytics gates (`verify-analytics-id.js`, `verify-consent-lifecycle.js`) assert public-ID presence and consent wiring in shipped HTML. **None asserts the container is configured/published**, so a bare container passes every gate.

## Expected Behavior

Across every analytics-bearing blueprint (3 website + 1 landing-page; see Findings):

- **Programmatic apply is the default execute outcome.** The `analytics-apply-execute` phase actually runs the skill in apply mode and produces a configured, published container — not a plan-only artifact.
- **Credentials are solicited early.** The framework asks for the analytics apply decision and the non-secret target IDs (or operator-supplied existing IDs) before the apply phase is considered satisfiable.
- **Absent credentials is an explicit, early branch.** If the operator declines API access, the framework records a deliberate "ship un-configured" decision (with a documented later-apply path) instead of silently passing as plan-only.
- **A gate proves the container is configured/published** when apply was elected, so an empty container cannot masquerade as a completed analytics phase.

## Scope

In scope (systemic, shared surfaces):

- **Make the execute phase run apply via explicit `inputs.mode: apply`** on each `analytics-apply-execute` phase, with `analytics-apply-preflight` given `inputs.mode: apply` plus a bounded `subroutines:` list so it reaches the credential decision without mutating, and `analytics-config` (`scope: plan`) staying plan-only.
- **A blueprint apply-mode contract test** that fails any analytics-bearing blueprint whose apply phases lack the expected mode wiring.
- **Credential provisioning** — an owned step that collects the apply/decline decision and the non-secret integrations IDs (or operator-supplied existing GTM/GA4 IDs), keeps OAuth secrets on the env path, and records presence/absence as an explicit operator decision.
- **Create-or-configure-aware apply** — a target-resolution branch that detects an operator-supplied existing container/property and targets it (resolve → configure → version → publish) without minting duplicates; keep create-new for greenfield.
- **A "container configured/published" verification gate** asserting, when apply was elected, that `outputs.json` records the expected variables/triggers/tags and a published container version.
- **Propagation through shared surfaces** — the analytics skill, its credential/apply subroutines, the shared blueprint phase definitions, and the gate registry — so all four blueprints inherit the behavior with no per-blueprint logic duplication.

Non-goals:

- Public client-side analytics **ID** wiring (`issues/open/analytics-id-provisioning.md`) — distinct contract; cross-referenced, not folded in.
- Consent-mode default-policy compliance — tracked separately.
- Remediating the one site that shipped a bare container this session — evidence, not the work.
- Performing the one-time external OAuth-client/refresh-token minting on the operator's behalf.
- Changing what tags/triggers the desired-state generator produces (the desired state is correct; the defect is that it is never applied).
- A resolver-level `scope → mode` rule, or a central `scope→mode` helper as the documented source of truth (see Judge Synthesis, Fork A).

## Deliverables

- Explicit `inputs.mode: apply` on each `analytics-apply-execute` phase, and `inputs.mode: apply` + a bounded `subroutines:` list on each `analytics-apply-preflight` phase, across all four analytics-bearing blueprints.
- A new assertion family in `.claude/hooks/tests/test-analytics-config-contracts.ts` that parses the four blueprints and fails when an apply phase lacks its expected mode wiring.
- A credential-provisioning surface (intake collection + preflight enforcement) that records the apply/decline branch decision in a preflight artifact.
- A create-or-configure target-resolution path in the apply subroutine set (GTM `containers:lookup`, GA4 `dataStreams.list/get`) feeding the shared workspace resolver.
- A new analytics-owned `skill-gate-script` + blueprint Phase-Contract rows wiring it as a blocking gate on the execute phase, plus a fixture corpus.
- Updated blueprint phase definitions / handoffs across all four analytics-bearing blueprints.
- Updated skill docs (`SKILL.md`, `check-credentials.md`, `execute-api-sequence.md`, `kit/contracts.md`, reference-index entry) reflecting reachable apply + configure-existing.

## Inputs Reviewed

- Imported seed: `issues/open/analytics-apply-default.md`.
- Live skill + subroutines: `SKILL.md`, `subroutines/prep/load-handoff.md`, `subroutines/api/check-credentials.md`, `subroutines/apply/execute-api-sequence.md`, `subroutines/api/workspace-resolver.md`, `kit/contracts.md`.
- Shared connector: `_shared/subroutines/connectors/gtm-api.md`.
- Gates: `dev-build-astro/scripts/verify-analytics-id.js` (read in full); `verify-consent-lifecycle.js` (confirmed via reference-index + blueprint contract row).
- Contract test: `.claude/hooks/tests/test-analytics-config-contracts.ts` (read in full this synthesis turn).
- Orchestrator dispatch: `.claude/hooks/infrastructure/handoff-resolver.ts` (`loadBlueprintPhaseInputs`, re-confirmed this synthesis turn), `.claude/workflow/orchestrator/{state-and-modes,input-resolution}.md`.
- Blueprints: `local-business-website.md` (full; analytics + apply phase blocks re-confirmed this synthesis turn), plus confirmed analytics phases in `national-brand-website.md`, `ecommerce-website.md`, `landing-pages/blueprints/advertising-landing-page.md`.
- Sibling pattern: `issues/open/go-live-cutover.md` (existing-resource preflight family).
- Live API docs (operator-requested): GTM API v2 `accounts/containers:lookup?tagId=GTM-XXXX` and `containers.list`; GA4 Admin API `properties.dataStreams.list/get` (`measurementId` output-only). See Findings.

## Inherited Agreements (operator-locked)

- Programmatic apply is the intended **default**; manual import is the failure the issue exists to eliminate.
- Credentials are secrets routed only through the env/integrations path; never persisted into tracked artifacts.
- The one-time OAuth-client/refresh-token minting remains an operator action; the framework owns *soliciting the decision, routing the non-secret IDs, and branching*.
- Publishing a container version stays on the operator-confirmed / apply-elected path (the execute phase already carries a checkpoint).
- This issue excludes `analytics-id-provisioning` and consent-mode policy work.

## Findings (grounded)

1. **`scope` is not wired to analytics `mode` — the precise root cause.** `loadBlueprintPhaseInputs` reads only `phase.inputs` (`handoff-resolver.ts:529`). The `analytics-apply-execute`/`-preflight` phases have a `scope:` but no `inputs:`, so `inputs.mode` is unset and `load-handoff.md:118` defaults `mode` to `plan`. The "execute" phase therefore makes zero API calls, and the preflight credential HALT (`check-credentials.md:147`, gated on `mode=="apply"`) is unreachable. The apply *phases exist and are sequenced with a checkpoint* — they are simply mislabeled and silently degrade to plan.

2. **Two credential surfaces, both unprovisioned.** `api_mode = enabled` requires **both** `oauth_present` (3 env vars) **and** `integrations_present` (`gtm.parent_account_id` + `ga4.parent_account_id` in `/.spec/shared/business/integrations/google-analytics.yaml`) (`check-credentials.md:131`). No blueprint intake or analytics phase solicits either. The integrations parent-accounts are needed for the **create-new** path; the **configure-existing** path can skip them (resolve the existing container directly), reducing the credential surface.

3. **Create-only apply.** `execute-api-sequence.md` and `gtm-api.md` mint a **new** container/property (Phase 5 of `SKILL.md` invokes "create container" / "create property"). There is no first-class path to configure an operator-supplied existing container — the common "I already made the container, here's GTM-XXXX" case — echoing the greenfield assumption in `go-live-cutover.md`.

4. **Live API gives a clean configure-existing primitive.** GTM API v2 exposes `GET accounts/containers:lookup?tagId=GTM-XXXX`, which resolves a container directly from its public GTM ID (returns the `Container` with its numeric `path`) — no account enumeration needed. `containers.list` + filter on `publicId` is the fallback when the account is unknown. GA4 Admin `properties.dataStreams.list/get` returns the `measurementId` (output-only) for an existing property/stream. So configure-existing is: lookup container → resolve workspace → create entities → create version → publish; and for GA4, list streams on the supplied property instead of creating one. This is cleaner than the go-live "list-and-match" preflight because GTM offers a first-class lookup-by-public-ID.

5. **No gate asserts the container is configured/published.** `verify-analytics-id.js` scans `dist/**/*.html` loader IDs; `verify-consent-lifecycle.js` asserts consent wiring. Neither reads `outputs.json` or asserts a published version. A new gate must assert the API outcome, not the HTML, and only when apply was elected. The existing gate-script pattern (blocking row in the blueprint Phase Contracts table, `enforced_by: skill-gate-script`, with a fixture corpus and `--self-test`) is the template to reuse.

6. **Blueprint inventory correction.** The analytics-bearing blueprints are `website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` and `landing-pages/blueprints/advertising-landing-page.md` — **four** blueprints across **two** workspaces. The seed's `advertising-landing-page.md`/`_template.md` "siblings under the website set" is inaccurate: `advertising-landing-page.md` lives in the `landing-pages/` workspace, and there is no `_template.md` in either blueprint directory. `technical-seo-fix.md` has no analytics phase.

7. **The analytics contract test exists but does not yet parse blueprints.** `.claude/hooks/tests/test-analytics-config-contracts.ts` is a drift/regression guard: it `assert()`s against skill docs (`SKILL.md`, `goal-event-mapping.md`, `goal-to-gtm.md`), the GTM templates, and the kit schemas (`config-schema.yaml`, `goals-schema.yaml`), and it **already loads YAML via `js-yaml`**. It does **not** read any blueprint or assert apply-mode wiring today. So "extend the contract test to reject any analytics blueprint whose apply phases lack `inputs.mode`" is a new assertion family on a test that already has the YAML-parsing machinery — a clean extension, not a new test file.

8. **Per-phase `subroutines:` lists are an existing blueprint primitive.** In the same blueprint, `analytics-config` (`scope: plan`) and the verify phases already declare explicit `subroutines:` lists (`local-business-website.md:104-112,123-143`), while `analytics-apply-preflight`/`-execute` declare **neither `inputs:` nor `subroutines:`** (`local-business-website.md:163-170`). So the selected-subroutine non-mutating preflight is not a new mechanism — it reuses an established per-phase pattern; preflight needs only `inputs.mode: apply` plus a `subroutines:` list limited to startup/load-handoff/check-credentials. The skill honors `subroutines: handoff.subroutines OR []` (`load-handoff.md:120`).

## Judge Synthesis

Both consultants converged on the issue shape (the seed's "apply is never sequenced" framing is too shallow; the phases exist and silently degrade to plan; one acceptance-coupled issue, not a series) and on all four original forks. The one new question from the operator-requested deeper round — whether to pre-authorize a central `scope→mode` helper — also resolves cleanly. Each fork is judged on host-codebase fit, not authorship.

**Fork A — where to make `scope: execute` actually run apply. → Explicit per-phase `inputs.mode: apply` + a blueprint apply-mode contract test. (Merged; Claude withdrew its central-mapping proposal.)** Claude's independent position wanted a single `scope → mode` rule at the dispatch seam for DRY/durability; Codex argued for explicit per-phase `inputs.mode: apply` plus a contract test, because `scope` is a generic cross-blueprint taxonomy label, not an analytics knob. The live code settles it: `loadBlueprintPhaseInputs` returns only `phase?.inputs` (`handoff-resolver.ts:529`), and `scope` carries ~14 unrelated labels across blueprints (`plan`, `data-extraction`, `component-build`, `page-assembly`, `bring_up`, `go_live`, …; `local-business-website.md:104-174`). A resolver rule reading analytics semantics out of `scope` would overload a shared field. Claude's only argument *for* centralizing — that per-phase `inputs` can be silently forgotten by a future blueprint — is neutralized by the contract test, which makes the omission unshippable while keeping the contract visible beside the phase.

**The test must cover both apply phases, not just execute. (Claude's rebuttal refinement, adopted.)** The credential safety net lives in the *preflight* phase (`MISSING_CREDENTIALS` is unreachable in plan mode; `check-credentials.md:147`). If the test asserts only `execute`'s wiring, a future blueprint could wire execute yet leave preflight unwired, restoring the silent pass on missing credentials. The test asserts the wiring/posture of both `analytics-apply-preflight` and `analytics-apply-execute`.

**Sub-decision — no central helper in the planning contract. (Claude's deeper-round point; compatible with Codex's rebuttal.)** Codex's rebuttal allowed a narrow, analytics-scoped, contract-tested helper as a *secondary implementation convenience*, never the source of truth. Claude's deeper round argued not to pre-authorize even that in planning, since a helper re-buries the contract the explicit-inputs decision exists to keep visible, to save four one-line entries. These align: the planning source of truth is explicit `inputs.mode: apply` + the contract test, full stop. A helper is permitted only at implementation, only if four-blueprint duplication proves painful, and only if it still materializes `handoff.inputs.mode` and is covered by the same contract test. It is not a planning decision and is recorded as a non-goal here.

**Fork B — who owns credential provisioning and when. → Intake collects the decision + non-secret IDs; preflight enforces and records the branch. (Merged; both converged.)** OAuth secret *values* are never solicited into any prompt or artifact by either intake or analytics — they are set out-of-band in env and merely *detected* by `check-credentials` (which needs both `oauth_present` and `integrations_present`; `check-credentials.md:131`). Intake collects only the apply/decline *decision* and the non-secret existing-target IDs that live in `/.spec/shared/business/integrations/google-analytics.yaml`. Preflight runs the credential readiness check, then writes a branch artifact recording whether apply was elected or explicitly declined; a decline keeps the build green as plan-only with a logged later-apply path. This converts the currently-unreachable preflight `block` into a reachable, deliberate branch.

**Preflight mechanism — selected-subroutine non-mutating readiness path. (Codex's design, adopted by Claude.)** Preflight passes `inputs.mode: apply` (so the HALT is reachable) *and* a `subroutines:` list limited to startup/load-handoff/check-credentials, explicitly excluding `apply/execute-api-sequence`, workspace resolution, version creation, and publish. This reuses an existing blueprint primitive — sibling phases already declare per-phase `subroutines:` lists (`local-business-website.md:104-112`), and the skill honors `subroutines: handoff.subroutines OR []` (`load-handoff.md:120`) — so preflight reaches the credential decision with zero risk of mutating GTM/GA4.

**Fork C — how the operator supplies an existing container/property. → Non-secret existing-target fields in the integrations file, resolved by a target-resolution step before workspace resolution. (Merged; both converged.)** The operator records an existing `GTM-XXXX` / GA4 property as non-secret fields in `/.spec/shared/business/integrations/google-analytics.yaml` (collected at intake). A target-resolution step runs before the shared `workspace-resolver`: existing-target resolves to a `container_path` via GTM API v2 `GET accounts/containers:lookup?tagId=GTM-XXXX` (fallback `containers.list` + `publicId` filter) and reuses an existing GA4 property's `measurementId` via `properties.dataStreams.list/get`; greenfield creates the container/property (which needs the parent-account IDs). Either branch produces a `container_path`, and everything downstream — workspace resolution, entity creation, version, publish — stays shared (`workspace-resolver.md`). Credential readiness must not hard-require parent-account IDs when an existing target is supplied.

**Fork D — the verification gate. → Analytics-owned blocking gate that reads `outputs.json` + the preflight branch artifact. (Merged; both converged, with Claude's gate-input refinement folded in.)** A new `skill-gate-script` mirrors the existing gate ergonomics (`verify-analytics-id.js`: arg parse, `--self-test`, fixture corpus) but is *analytics-owned*, because the artifact it inspects (`outputs.json`) is produced by `arch-create-analytics-config`, not rendered HTML. It keys off the *recorded branch decision* from the preflight artifact — not the phase `scope` — so a run that elected apply but declined credentials mid-flow is not misclassified. It fails when apply was elected but `outputs.json` shows no published version or empty variables/triggers/tags, and passes plan-only and declined runs. It wires as a blocking Phase-Contract row on `analytics-apply-execute` in all four blueprints, with fixtures: configured-pass, empty-fail, plan-only-pass, declined-pass.

## Decision

Merged path of record — all four forks resolved on evidence; no user choice outstanding:

1. **Wire apply via explicit phase inputs.** Add `inputs.mode: apply` to every `analytics-apply-execute` phase across the four analytics-bearing blueprints. Give each `analytics-apply-preflight` `inputs.mode: apply` plus a `subroutines:` list scoped to startup/load-handoff/check-credentials (non-mutating). Keep `analytics-config` (`scope: plan`) plan-only. No resolver-level `scope → mode` rule; no central helper in the planning contract.
2. **Make omission unshippable.** Extend `.claude/hooks/tests/test-analytics-config-contracts.ts` with a new assertion family that parses all four blueprints and fails when either analytics apply phase lacks its expected mode wiring (execute → `mode: apply`; preflight → `mode: apply` + bounded subroutines).
3. **Provision credentials at intake, enforce at preflight.** Intake collects the apply/decline decision and the non-secret existing-target IDs into `/.spec/shared/business/integrations/google-analytics.yaml`; OAuth secrets stay env-only and detection-only. Preflight runs credential readiness and writes a branch artifact (apply-elected vs declined); decline ships plan-only with a logged later-apply path.
4. **Configure-existing as a first-class target branch.** Add target resolution before `workspace-resolver`: existing target → `containers:lookup` / `dataStreams.list-get`; greenfield → create. No duplicate containers/properties; parent accounts required only for greenfield.
5. **Prove the outcome with an analytics-owned gate.** New blocking `skill-gate-script` reading `outputs.json` + the preflight branch artifact; fails apply-elected-but-empty, passes plan-only/declined; wired across all four blueprints with fixtures.
6. **Land in shared surfaces; correct docs + inventory.** Update `SKILL.md`, `check-credentials.md`, `execute-api-sequence.md`, `kit/contracts.md`, and the reference-index row; the four analytics-bearing blueprints are 3 website + 1 landing-page.

Residual risks carried into implementation: partial-apply idempotency on re-run against an existing container (`execute-api-sequence.md` HALTs mid-sequence leaving partial state — the gate's published-version assertion only partly covers it); publishing remains an outward-facing mutation kept strictly on the apply-elected, checkpoint-guarded execute path; the new contract-test assertion family must parse blueprint phase YAML robustly (the test already loads `js-yaml`).

Status: planning synthesized; **awaiting operator approval to advance to implementation planning (`I-draft`).**

## Detailed Checklist

### Workstream 1 — Make the apply phases actually execute (explicit inputs + contract test)
- [ ] Add `inputs: { mode: apply }` to each `analytics-apply-execute` phase in all four analytics-bearing blueprints.
- [ ] Add `inputs: { mode: apply }` + a `subroutines:` list (startup/load-handoff/check-credentials only) to each `analytics-apply-preflight` phase, so the credential decision is reachable without mutating.
- [ ] Confirm `analytics-config` (`scope: plan`) remains plan-only (no regression to mutating during planning).
- [ ] Extend `.claude/hooks/tests/test-analytics-config-contracts.ts` with a new assertion family: parse each of the four blueprints (via the already-imported `js-yaml`) and fail when `analytics-apply-execute` lacks `inputs.mode: apply` or `analytics-apply-preflight` lacks `inputs.mode: apply` + the bounded subroutine list.
- [ ] Verify via `bun .claude/hooks/tests/test-analytics-config-contracts.ts` and `load-handoff` mode resolution.

### Workstream 2 — Credential provisioning + explicit decline branch
- [ ] Add the owned intake-collection step: the apply/decline decision and the non-secret integrations fields (parent-account IDs for greenfield, or existing GTM/GA4 IDs).
- [ ] Route secret values only to the env path; route non-secret IDs to `/.spec/shared/business/integrations/google-analytics.yaml`; persist no secret values into tracked artifacts.
- [ ] Define preflight to run credential readiness and **write a branch artifact** recording apply-elected vs declined; on decline, log the "ship un-configured" branch + documented later-apply path and keep the build green as plan-only.
- [ ] Update the blueprint handoff `failure_action` semantics so "credentials declined" is a recorded branch, not an unreachable block.

### Workstream 3 — Create-or-configure-aware apply
- [ ] Add a target-resolution step before workspace resolution that detects existing topology from operator-supplied IDs.
- [ ] Implement GTM `accounts/containers:lookup?tagId=GTM-XXXX` (fallback `containers.list` + `publicId` filter) to resolve the existing container `container_path`.
- [ ] Implement GA4 `properties.dataStreams.list/get` to reuse an existing property's `measurementId` instead of creating a property/stream.
- [ ] Keep the create-new path for greenfield (needs parent accounts); ensure no duplicate containers/properties are minted when an existing ID is supplied.
- [ ] Preserve the shared `api/workspace-resolver.md` as the downstream consumer once a `container_path` exists (existing and greenfield branches converge there).
- [ ] Flag partial-apply idempotency on re-run against an existing container as an explicit implementation concern (`execute-api-sequence.md` HALTs mid-sequence leaving partial state).

### Workstream 4 — "Container configured/published" gate (analytics-owned)
- [ ] Add a `skill-gate-script` (mirroring `verify-analytics-id.js` structure: arg parse, `--self-test`, fixture corpus) owned by the analytics skill, that reads `outputs.json` and the preflight branch artifact.
- [ ] Key the pass/fail decision off the **recorded branch decision**, not the phase `scope`: fail when apply was elected but `outputs.json` shows no published version or empty variables/triggers/tags.
- [ ] Allow plan-only / declined-credentials builds to pass (no false failure when apply was deliberately not elected).
- [ ] Wire a blocking Phase-Contract row on `analytics-apply-execute` in all four blueprints; add fixtures (configured-pass, empty-fail, plan-only-pass, declined-pass).

### Workstream 5 — Propagation + docs
- [ ] Apply the phase/handoff/gate changes to all four analytics-bearing blueprints (3 website + 1 landing-page).
- [ ] Update `SKILL.md` (apply reachable + configure-existing), `check-credentials.md`, `execute-api-sequence.md`, `kit/contracts.md`, and the `reference-index.md` analytics row.
- [ ] Confirm no per-blueprint logic duplication — behavior lands in shared surfaces.

### Preservation constraints
- [ ] Do not change the desired-state generator's tag/trigger output.
- [ ] Do not alter the public-ID gate (`verify-analytics-id.js`) or consent gate (`verify-consent-lifecycle.js`) behavior.
- [ ] Do not fold in analytics-ID provisioning or consent-policy work.
- [ ] Keep publish on the checkpoint-guarded apply path; no silent publish side effects; never let plan/preflight publish.
- [ ] Never log/persist secret values; OAuth stays env-only and detection-only.

## Acceptance Criteria

- A blueprint run end-to-end with API credentials available ships with the container **configured and published** automatically — no manual import or out-of-band step.
- Analytics apply readiness is solicited at a defined early phase (intake decision + non-secret IDs); its absence produces an **explicit, logged operator decision** to ship un-configured (with a documented later-apply path), never a silent plan-only downgrade.
- Apply succeeds against **both** a not-yet-created container and an operator-supplied existing container, **without** creating duplicate containers/properties.
- A verification gate **fails** a build that elected apply but left the container unconfigured/unpublished, and **passes** plan-only and declined runs by reading the recorded branch decision.
- The contract test **fails** any analytics-bearing blueprint whose `analytics-apply-execute` or `analytics-apply-preflight` phase lacks its expected mode wiring.
- The behavior holds for all four analytics-bearing blueprints, delivered through shared surfaces, with no per-blueprint duplication.

## Done Means

When a blueprint reaches its analytics-apply phase with API access, the container is created/configured and a version is published automatically, an analytics-owned gate proves it, the contract test prevents any blueprint from silently degrading to plan, and a declined-credentials run instead records an explicit early "ship un-configured" decision — across every analytics-bearing blueprint, with the fix living in shared surfaces.

## Grounding Anchors

- `.claude/hooks/infrastructure/handoff-resolver.ts` (`loadBlueprintPhaseInputs` reads `phase.inputs` only — re-confirmed; `--scope` pass-through)
- `.claude/hooks/tests/test-analytics-config-contracts.ts` (analytics drift/regression guard; YAML-capable; does not yet parse blueprints)
- `.claude/skills/arch-create-analytics-config/SKILL.md` (`mode` default `plan`; Phase 3/5 apply gating)
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md` (`mode = inputs.mode OR "plan"`; `subroutines = handoff.subroutines OR []`)
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` (`api_mode` needs OAuth + integrations; HALT only in apply mode)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` (silent `RETURN null` when plan/disabled; mid-sequence HALT leaves partial state)
- `.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md` (workspace resolution for entity creation; shared downstream of target resolution)
- `.claude/skills/_shared/subroutines/connectors/gtm-api.md` (OAuth prereqs; create/version/publish endpoints)
- `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`, `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` (the only analytics gates; HTML-only)
- `.claude/workspaces/website/blueprints/local-business-website.md` (analytics-config/apply phase definitions + per-phase `subroutines:` pattern + Phase Contracts), and sibling analytics-bearing blueprints `national-brand-website.md`, `ecommerce-website.md`, `landing-pages/blueprints/advertising-landing-page.md`
- `.claude/docs/reference-index.md` (analytics skill "plans and creates")
- `issues/open/go-live-cutover.md` (existing-resource preflight family)
- `issues/config.yaml` (grounding configuration)

## Doc/Code Tensions

- **`scope` label vs `mode` (root cause).** Blueprints sequence `analytics-apply-execute`/`-preflight` with `scope:` labels implying apply behavior, but `loadBlueprintPhaseInputs` only reads `phase.inputs` and these phases set none, so `inputs.mode` is never set and the skill defaults to `mode: plan`. The "execute" phase runs as plan. **Diverged** from the seed's "apply is never sequenced / a late afterthought" — the phases exist and carry a checkpoint; the gap is the unwired `scope → mode` seam.
- **Preflight "block on missing credentials" is unreachable.** The blueprint handoff documents `failure_action: block` for missing credentials, but `check-credentials.md` only HALTs in `mode == "apply"`; since preflight also runs in plan mode, the block never fires. **Diverged.**
- **Contract-test scope.** `test-analytics-config-contracts.ts` guards skill-doc/schema drift and already loads YAML via `js-yaml`, but it does not parse blueprints or assert apply-mode wiring today. Extending it to assert blueprint apply-mode wiring is a new assertion family, not a new test file. **Confirmed (this synthesis turn).**
- **Apply phases declare no `subroutines:`, but sibling phases do.** `analytics-config` and the verify phases declare explicit per-phase `subroutines:` lists, while the apply phases declare none — so the selected-subroutine preflight reuses an existing primitive. **Confirmed (this synthesis turn).**
- **"Plans and creates" vs plan-only default.** Reference index + `SKILL.md` advertise "plans and creates," but the create path is unreachable on the normal route (mode stays plan + credentials unprovisioned). **Confirmed.**
- **Apply requires credentials nothing provides.** `check-credentials.md`/`gtm-api.md` require OAuth + integrations parent accounts; no intake or analytics phase solicits them. **Confirmed.**
- **Silent skip vs loud halt.** `SKILL.md` Phase 3 documents `HALT: MISSING_CREDENTIALS`; `execute-api-sequence.md` silently `RETURN null` when disabled, and plan mode never reaches the halt. **Confirmed.**
- **Gate scope gap.** `verify-analytics-id.js` + `verify-consent-lifecycle.js` assert HTML public-ID + consent only; neither asserts a configured/published container. **Confirmed.**
- **Create-only apply vs existing-container reality.** `execute-api-sequence.md` creates a new container; no first-class configure-existing path, though GTM `containers:lookup` makes one cheap. **Confirmed.**
- **Blueprint inventory.** Seed lists `advertising-landing-page.md`/`_template.md` under the website set; actually `advertising-landing-page.md` is in the `landing-pages/` workspace and no `_template.md` exists. Analytics-bearing set is 3 website + 1 landing-page. **Diverged.**

## Addendum Log

- 2026-06-22 — Imported from `issues/open/analytics-apply-default.md`. Re-resolved inherited grounding anchors against live code; sharpened root cause to the unwired `scope → mode` seam in `handoff-resolver.ts`; corrected the blueprint inventory; grounded the configure-existing design in GTM `containers:lookup` and GA4 `dataStreams.list`. Single-issue (facets are acceptance-coupled). Claude's independent planning position written.
- 2026-06-22 — Both planning rebuttal addendums written, plus an operator-requested deeper rebuttal round. Fork A resolved to explicit `inputs.mode: apply` + contract test (no resolver rule, no central helper); preflight resolved to a selected-subroutine non-mutating readiness path; credential ownership resolved to intake-collects/preflight-enforces; configure-existing kept in-scope with named API primitives; gate resolved to analytics-owned, keyed off the recorded branch decision.
- 2026-06-22 — Planning synthesis. Re-confirmed `handoff-resolver.ts:529`, the apply-phase shape (no `inputs:`/`subroutines:`) and sibling `subroutines:` pattern in `local-business-website.md`, and that `test-analytics-config-contracts.ts` is YAML-capable but does not yet parse blueprints. Merged both positions and all rebuttal rounds into one decision brief; added `## Judge Synthesis` and `## Decision`; all four forks resolved with no outstanding user choice. State stays `P-synth` pending operator approval to advance to `I-draft`.
