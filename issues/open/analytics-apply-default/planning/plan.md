# Planning Brief — analytics-apply-default

Imported seed: `issues/open/analytics-apply-default.md`

## User Intent Snapshot

**Requested change.** Every blueprint with an analytics phase must *actually apply* the tag-manager configuration programmatically — create the GTM variables/triggers/tags and publish a container version via API — as the normal, default outcome. No operator should ever have to hand-import a container file to make analytics live.

**Outcome sought.** A blueprint run end-to-end with API access ships with a configured, published container automatically. When API access is genuinely unavailable, that is surfaced as an explicit, early operator decision ("analytics will ship un-configured unless you provide API access"), never a silent late discovery.

**Why this matters now.** A site went live with a completely empty container while the analytics phase reported "complete," and the operator had to configure it by a manual out-of-band import — the exact hand-driven step the apply capability exists to eliminate. The defect lives in shared, blueprint-agnostic surfaces, so it recurs on every launch.

**Constraints and exclusions.** OAuth credentials and parent-account IDs are secrets/config that route only through the established env + integrations-file paths; provisioning solicits and routes them, it never writes their values into tracked artifacts. The one-time external OAuth-client/refresh-token minting stays an operator action. Excludes the public client-side ID wiring contract (`issues/open/analytics-id-provisioning.md`) and consent-mode default-policy compliance. Publishing a container version is an outward-facing mutation kept on the apply-elected, checkpoint-guarded path.

**Decision trigger.** Planning is ready to advance when the scope→mode wiring fix, the credential-provisioning owner/timing, the create-or-configure detection design, and the new "container configured/published" gate are each resolved to a single recommended path (or an explicit user-choice fork) and both consultant positions plus rebuttals exist.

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
- **Credentials are solicited early.** The framework asks for analytics API credentials (OAuth + parent accounts, or operator-supplied existing IDs) before the apply phase is considered satisfiable.
- **Absent credentials is an explicit, early branch.** If the operator declines API access, the framework records a deliberate "ship un-configured" decision (with a documented later-apply path) instead of silently passing as plan-only.
- **A gate proves the container is configured/published** when apply was elected, so an empty container cannot masquerade as a completed analytics phase.

## Scope

In scope (systemic, shared surfaces):

- **Wire `scope` → analytics `mode`** so `scope: execute` runs the skill in apply mode and `scope: plan`/`preflight` stay plan-mode (preflight still reaches its credential HALT).
- **Credential provisioning** — an owned step that solicits OAuth env vars + the integrations parent-account file (or operator-supplied existing GTM/GA4 IDs), routes secrets to the env path, and records presence/absence as an explicit operator decision.
- **Create-or-configure-aware apply** — detect operator-supplied existing container/property and target it (resolve → configure → version → publish) without minting duplicates; keep create-new for greenfield.
- **A "container configured/published" verification gate** asserting, when apply was elected, that `outputs.json` records the expected variables/triggers/tags and a published container version.
- **Propagation through shared surfaces** — the analytics skill, its credential/apply subroutines, the shared blueprint phase definitions, and the gate registry — so all four blueprints inherit the behavior with no per-blueprint logic duplication.

Non-goals:

- Public client-side analytics **ID** wiring (`issues/open/analytics-id-provisioning.md`) — distinct contract; cross-referenced, not folded in.
- Consent-mode default-policy compliance — tracked separately.
- Remediating the one site that shipped a bare container this session — evidence, not the work.
- Performing the one-time external OAuth-client/refresh-token minting on the operator's behalf.
- Changing what tags/triggers the desired-state generator produces (the desired state is correct; the defect is that it is never applied).

## Deliverables

- Scope→mode resolution change (orchestrator/handoff dispatch or per-phase `inputs`) landing `scope: execute → mode: apply`.
- A credential-provisioning surface (subroutine + phase wiring) that solicits and routes credentials and records the branch decision.
- A create-or-configure detection + targeting path in the apply subroutine set (GTM `containers:lookup`, GA4 `dataStreams.list`).
- A new analytics gate script + blueprint Phase-Contract rows wiring it as a blocking gate on the execute phase, plus a fixture corpus.
- Updated blueprint phase definitions / handoffs across all four analytics-bearing blueprints.
- Updated skill docs (`SKILL.md`, `check-credentials.md`, `execute-api-sequence.md`, reference-index entry) reflecting reachable apply + configure-existing.

## Inputs Reviewed

- Imported seed: `issues/open/analytics-apply-default.md`.
- Live skill + subroutines: `SKILL.md`, `subroutines/prep/load-handoff.md`, `subroutines/api/check-credentials.md`, `subroutines/apply/execute-api-sequence.md`, `kit/contracts.md`.
- Shared connector: `_shared/subroutines/connectors/gtm-api.md`.
- Gates: `dev-build-astro/scripts/verify-analytics-id.js` (read in full); `verify-consent-lifecycle.js` (confirmed via reference-index + blueprint contract row).
- Orchestrator dispatch: `.claude/hooks/infrastructure/handoff-resolver.ts` (`loadBlueprintPhaseInputs`, `--scope` pass-through), `.claude/workflow/orchestrator/{state-and-modes,input-resolution}.md`.
- Blueprints: `local-business-website.md` (full), plus confirmed analytics phases in `national-brand-website.md`, `ecommerce-website.md`, `landing-pages/blueprints/advertising-landing-page.md`.
- Sibling pattern: `issues/open/go-live-cutover.md` (existing-resource preflight family).
- Live API docs (operator-requested): GTM API v2 `accounts/containers:lookup?tagId=GTM-XXXX` and `containers.list`; GA4 Admin API `properties.dataStreams.list/get` (`measurementId` output-only). See Findings.

## Inherited Agreements (operator-locked)

- Programmatic apply is the intended **default**; manual import is the failure the issue exists to eliminate.
- Credentials are secrets routed only through the env/integrations path; never persisted into tracked artifacts.
- The one-time OAuth-client/refresh-token minting remains an operator action; the framework owns *soliciting, routing, and branching*.
- Publishing a container version stays on the operator-confirmed / apply-elected path (the execute phase already carries a checkpoint).
- This issue excludes `analytics-id-provisioning` and consent-mode policy work.

## Findings (grounded)

1. **`scope` is not wired to analytics `mode` — the precise root cause.** `loadBlueprintPhaseInputs` reads only `phase.inputs` (`handoff-resolver.ts:529`). The `analytics-apply-execute`/`-preflight` phases have a `scope:` but no `inputs:`, so `inputs.mode` is unset and `load-handoff.md:118` defaults `mode` to `plan`. The "execute" phase therefore makes zero API calls, and the preflight credential HALT (`check-credentials.md:147`, gated on `mode=="apply"`) is unreachable. This is sharper than the seed's "default mode is plan" framing: the apply *phases exist and are sequenced with a checkpoint* — they are simply mislabeled and silently degrade to plan.

2. **Two credential surfaces, both unprovisioned.** `api_mode = enabled` requires **both** `oauth_present` (3 env vars) **and** `integrations_present` (`gtm.parent_account_id` + `ga4.parent_account_id` in `/.spec/shared/business/integrations/google-analytics.yaml`) (`check-credentials.md:131`). No blueprint intake or analytics phase solicits either. The integrations parent-accounts are needed for the **create-new** path; the **configure-existing** path can skip them (resolve the existing container directly), reducing the credential surface.

3. **Create-only apply.** `execute-api-sequence.md` and `gtm-api.md` mint a **new** container/property (Phase 5 of `SKILL.md` invokes "create container" / "create property"). There is no first-class path to configure an operator-supplied existing container — the common "I already made the container, here's GTM-XXXX" case — echoing the greenfield assumption in `go-live-cutover.md`.

4. **Live API gives a clean configure-existing primitive.** GTM API v2 exposes `GET accounts/containers:lookup?tagId=GTM-XXXX`, which resolves a container directly from its public GTM ID (returns the `Container` with its numeric `path`) — no account enumeration needed. `containers.list` + filter on `publicId` is the fallback when the account is unknown. GA4 Admin `properties.dataStreams.list/get` returns the `measurementId` (output-only) for an existing property/stream. So configure-existing is: lookup container → resolve workspace → create entities → create version → publish; and for GA4, list streams on the supplied property instead of creating one. This is cleaner than the go-live "list-and-match" preflight because GTM offers a first-class lookup-by-public-ID.

5. **No gate asserts the container is configured/published.** `verify-analytics-id.js` scans `dist/**/*.html` loader IDs; `verify-consent-lifecycle.js` asserts consent wiring. Neither reads `outputs.json` or asserts a published version. A new gate must assert the API outcome, not the HTML, and only when apply was elected. The existing gate-script pattern (blocking row in the blueprint Phase Contracts table, `enforced_by: skill-gate-script`, with a fixture corpus and `--self-test`) is the template to reuse.

6. **Blueprint inventory correction.** The analytics-bearing blueprints are `website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` and `landing-pages/blueprints/advertising-landing-page.md` — **four** blueprints across **two** workspaces. The seed's `advertising-landing-page.md`/`_template.md` "siblings under the website set" is inaccurate: `advertising-landing-page.md` lives in the `landing-pages/` workspace, and there is no `_template.md` in either blueprint directory. `technical-seo-fix.md` has no analytics phase.

## Decision Framing (forks for the consult round)

- **Fork A — Where to wire `scope: execute → mode: apply`.** (a) Centralized scope→mode map in the orchestrator/handoff dispatch (one durable rule, every blueprint inherits it); (b) per-phase `inputs: { mode: apply }` on each execute phase (explicit, in-blueprint, but 4 edits + every future blueprint must remember). Lean: (a) for durability and DRY, with preflight explicitly kept in plan-but-credential-checking posture. Consult to confirm the exact dispatch seam.
- **Fork B — Who owns credential provisioning and when.** (a) project intake / info-gathering (earliest; matches "explicit early decision"); (b) head of the `analytics-config` plan phase (4e); (c) a dedicated early phase. Lean: solicit at intake, re-confirm/branch at the apply preflight; record the decline branch so plan-only still passes gates explicitly. Consult to confirm owner and the "declined" branch mechanics.
- **Fork C — Create-vs-configure detection signal.** Detect existing topology from operator-supplied GTM-XXXX / GA4 property in the integrations file (or intake), then `containers:lookup` + `dataStreams.list`; fall back to create-new (needs parent accounts). Largely settled by API capability; consult to confirm where the operator supplies the existing IDs.
- **Fork D — Gate strictness and placement.** A blocking `skill-gate-script` on `analytics-apply-execute` that reads `outputs.json` and fails when apply was elected but no published version / empty resources. Confirm: blocking vs advisory, and whether it also cross-checks the published container's public ID against the shipped loader ID.

## Detailed Checklist

### Workstream 1 — Make the existing apply phase actually execute (scope→mode)
- [ ] Choose the wiring seam (Fork A) and implement `scope: execute → inputs.mode = apply`.
- [ ] Ensure `scope: preflight` runs the credential check in a posture that **reaches** the `MISSING_CREDENTIALS` decision (so missing creds becomes the early explicit branch, not a silent pass).
- [ ] Confirm `scope: plan` (Phase 4e) remains plan-only (no regression to mutating during planning).
- [ ] Verify via the analytics contract test (`.claude/hooks/tests/test-analytics-config-contracts.ts`) and `load-handoff` mode resolution.

### Workstream 2 — Credential provisioning + explicit decline branch
- [ ] Add the owned solicitation step (Fork B): OAuth env vars + integrations parent-account file, or operator-supplied existing GTM/GA4 IDs.
- [ ] Route secret values only to the env path; route parent-account IDs to `/.spec/shared/business/integrations/google-analytics.yaml`; persist no secret values into tracked artifacts.
- [ ] Record presence/absence as an explicit operator decision; on decline, log the "ship un-configured" branch + documented later-apply path and keep the build green as plan-only.
- [ ] Update the blueprint handoff `failure_action` semantics so "credentials declined" is a recorded branch, not an unreachable block.

### Workstream 3 — Create-or-configure-aware apply
- [ ] Add existing-topology detection from operator-supplied IDs.
- [ ] Implement GTM `accounts/containers:lookup?tagId=GTM-XXXX` (fallback `containers.list` + `publicId` filter) to resolve the existing container path.
- [ ] Implement GA4 `properties.dataStreams.list/get` to reuse an existing property's `measurementId` instead of creating a property/stream.
- [ ] Keep the create-new path for greenfield (needs parent accounts); ensure no duplicate containers/properties are minted when an existing ID is supplied.
- [ ] Resolve workspace on the existing container before creating entities (reuse `api/workspace-resolver.md`).

### Workstream 4 — "Container configured/published" gate
- [ ] Add a `skill-gate-script` (mirroring `verify-analytics-id.js` structure: arg parse, `--self-test`, fixture corpus) that reads `outputs.json`.
- [ ] Fail when apply was elected (scope execute) but `outputs.json` shows no published version or empty variables/triggers/tags.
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
- [ ] Keep publish on the checkpoint-guarded apply path; no silent publish side effects.
- [ ] Never log/persist secret values.

## Acceptance Criteria

- A blueprint run end-to-end with API credentials available ships with the container **configured and published** automatically — no manual import or out-of-band step.
- Analytics API credentials are solicited at a defined early phase; their absence produces an **explicit, logged operator decision** to ship un-configured (with a documented later-apply path), never a silent plan-only downgrade.
- Apply succeeds against **both** a not-yet-created container and an operator-supplied existing container, **without** creating duplicate containers/properties.
- A verification gate **fails** a build that elected apply but left the container unconfigured/unpublished.
- The behavior holds for all four analytics-bearing blueprints, delivered through shared surfaces, with no per-blueprint duplication.

## Done Means

When a blueprint reaches its analytics-apply phase with API access, the container is created/configured and a version is published automatically, a gate proves it, and a declined-credentials run instead records an explicit early "ship un-configured" decision — across every analytics-bearing blueprint, with the fix living in shared surfaces.

## Grounding Anchors

- `.claude/hooks/infrastructure/handoff-resolver.ts` (`loadBlueprintPhaseInputs` reads `phase.inputs` only; `--scope` pass-through)
- `.claude/skills/arch-create-analytics-config/SKILL.md` (`mode` default `plan`; Phase 3/5 apply gating)
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md` (`mode = inputs.mode OR "plan"`)
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` (`api_mode` needs OAuth + integrations; HALT only in apply mode)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` (silent `RETURN null` when plan/disabled)
- `.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md` (workspace resolution for entity creation)
- `.claude/skills/_shared/subroutines/connectors/gtm-api.md` (OAuth prereqs; create/version/publish endpoints)
- `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`, `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` (the only analytics gates)
- `.claude/workspaces/website/blueprints/local-business-website.md` (analytics-config/apply phase definitions + Phase Contracts), and sibling analytics-bearing blueprints `national-brand-website.md`, `ecommerce-website.md`, `landing-pages/blueprints/advertising-landing-page.md`
- `.claude/docs/reference-index.md` (analytics skill "plans and creates")
- `issues/open/go-live-cutover.md` (existing-resource preflight family)
- `issues/config.yaml` (grounding configuration)

## Doc/Code Tensions

- **`scope` label vs `mode` (root cause).** Blueprints sequence `analytics-apply-execute`/`-preflight` with `scope:` labels implying apply behavior, but `loadBlueprintPhaseInputs` only reads `phase.inputs` and these phases set none, so `inputs.mode` is never set and the skill defaults to `mode: plan`. The "execute" phase runs as plan. **Diverged** from the seed's "apply is never sequenced / a late afterthought" — the phases exist and carry a checkpoint; the gap is the unwired `scope → mode` seam.
- **Preflight "block on missing credentials" is unreachable.** The blueprint handoff documents `failure_action: block` for missing credentials, but `check-credentials.md` only HALTs in `mode == "apply"`; since preflight also runs in plan mode, the block never fires. **Diverged.**
- **"Plans and creates" vs plan-only default.** Reference index + `SKILL.md` advertise "plans and creates," but the create path is unreachable on the normal route (mode stays plan + credentials unprovisioned). **Confirmed.**
- **Apply requires credentials nothing provides.** `check-credentials.md`/`gtm-api.md` require OAuth + integrations parent accounts; no intake or analytics phase solicits them. **Confirmed.**
- **Silent skip vs loud halt.** `SKILL.md` Phase 3 documents `HALT: MISSING_CREDENTIALS`; `execute-api-sequence.md` silently `RETURN null` when disabled, and plan mode never reaches the halt. **Confirmed.**
- **Gate scope gap.** `verify-analytics-id.js` + `verify-consent-lifecycle.js` assert HTML public-ID + consent only; neither asserts a configured/published container. **Confirmed.**
- **Create-only apply vs existing-container reality.** `execute-api-sequence.md` creates a new container; no first-class configure-existing path, though GTM `containers:lookup` makes one cheap. **Confirmed.**
- **Blueprint inventory.** Seed lists `advertising-landing-page.md`/`_template.md` under the website set; actually `advertising-landing-page.md` is in the `landing-pages/` workspace and no `_template.md` exists. Analytics-bearing set is 3 website + 1 landing-page. **Diverged.**

## Addendum Log

- 2026-06-22 — Imported from `issues/open/analytics-apply-default.md`. Re-resolved inherited grounding anchors against live code; sharpened root cause to the unwired `scope → mode` seam in `handoff-resolver.ts`; corrected the blueprint inventory; grounded the configure-existing design in GTM `containers:lookup` and GA4 `dataStreams.list`. Single-issue (facets are acceptance-coupled). Claude's independent planning position written.
