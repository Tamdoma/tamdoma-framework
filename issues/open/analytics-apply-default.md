# Seeded Issue

## User Intent Snapshot

The operator builds websites that should ship with **working, automatically-deployed analytics** — not just an analytics *plan*. The desired default across every blueprint with an analytics phase is **programmatic apply**: the framework creates/configures the tag-manager container (variables, triggers, tags) and publishes a version via API, so the site launches with conversion tracking actually live. For that to be possible the framework must **solicit the API credentials up front** (at intake or at the analytics phase) and treat programmatic apply as the default path. If the credentials are genuinely unavailable, that should be surfaced as an explicit, early operator decision ("analytics will ship un-configured unless you provide API access") — never a silent late degradation to a plan-only artifact discovered after launch.

## Observed Symptom

A site completed its entire build and went live with the tag-manager container **completely unconfigured** — no variables, no triggers, no tags, no published version — even though the analytics phase had "completed." The analytics skill ran in its default `plan` mode, which emits a desired-state document but makes **zero** API calls. The credential-gated `apply` path that would actually deploy the tags was never attempted, because:

- No phase — not project intake, not the analytics phase — ever prompted the operator for the API credentials (`GOOGLE_OAUTH_CLIENT_ID` / `_SECRET` / `_REFRESH_TOKEN`) that apply requires.
- With those credentials absent, the credentials check resolves `api_mode = disabled`, and the apply sequence **silently skips** (returns null) rather than running.
- The apply phase is sequenced as a late, post-launch afterthought, and its mode defaults to `plan`, so the "create real resources" behavior is never reached on the normal path.

The gap surfaced only at the very end of the build, and configuring the container required a **manual, out-of-band import-file workaround** — exactly the hand-driven step the apply capability exists to eliminate.

## Expected Behavior

Across every blueprint with an analytics phase:

- **Programmatic apply is the default.** The analytics phase's normal outcome is a configured, **published** container (variables + triggers + tags created via API), not a plan-only artifact.
- **Credentials are solicited early.** The framework asks for the analytics API credentials at intake or at the start of the analytics phase — at the latest, *before* the phase is considered satisfiable — so the apply path is reachable on the normal route.
- **Absent credentials is an explicit, early branch.** If the operator cannot/will not provide API access, the framework records that as a deliberate decision and tells them analytics will ship un-configured (and how to apply later), instead of silently downgrading to plan-only and passing all gates.
- **A gate proves the container is actually configured** when apply was elected, so an unconfigured container cannot masquerade as a completed analytics phase.

## Violated Intent

The analytics skill advertises two modes — `plan` (preview) and `apply` (create real resources) — and the reference index describes it as the surface that "plans **and creates**" GTM/GA4 configuration. In practice the "creates" half is structurally unreachable on the normal path:

1. **No credential provisioning step exists.** Apply depends on OAuth credentials that **no phase ever solicits**, so apply can only run if the operator already knew to set them out of band. The skill records that apply *needs* credentials but never owns the step that obtains them.
2. **The default mode is the inert one.** Mode defaults to `plan`, and the credential check downgrades to `api_mode = disabled` whenever the unrequested credentials are missing — so the default, unattended path produces a desired-state document and stops, while presenting as a completed phase.

The advertised "guided, automated tag deployment" is therefore not the default; it is an opt-in path gated on a prerequisite the framework never asks for.

## Why This Is Systemic

The defect lives in shared, blueprint-agnostic surfaces, not in one project's configuration:

- The **default mode** (`plan`), the **credential-check downgrade** to `api_mode = disabled`, and the **silent skip** of the apply sequence all live in the shared analytics skill and its subroutines — reused by every blueprint with an analytics phase.
- **No blueprint intake or analytics phase** in the shared blueprint set solicits the analytics API credentials, so the apply path is unreachable by default in all of them identically.
- The only analytics gates assert public-ID presence and consent wiring in shipped HTML; **none asserts the container is actually configured/published**, so a bare container passes every gate in every blueprint.

The recurrence is structural: every launch that wants live analytics inherits the same unreachable-apply default and the same late-discovery failure.

## Broken Systemic Contract

The analytics phase is contracted to deliver a **working analytics implementation by default**, owning the full lifecycle of what apply needs. It instead owns only the *declaration* that apply exists:

- **Not credential-provisioning.** It names the credentials apply requires but never solicits them at any phase, so apply is unreachable unless configured out of band.
- **Not default-automated.** Its default mode produces a plan and stops; the create-and-publish behavior is opt-in and silently skipped when the unrequested credentials are absent.
- **Not create-or-configure aware.** When apply *is* run, its sequence is shaped to **create a new** container/property; it has no first-class path to **configure an existing** container the operator already created (the common "I made the container, here's the ID" case) — mirroring the greenfield assumption seeded for go-live cutover.
- **Not gate-verified.** No gate proves the container was configured/published, so "analytics phase complete" can coexist with an empty container.

## Scope Of The Problem

In scope (systemic):

- Credential provisioning for analytics apply — an owned step (intake or analytics phase) that solicits the API credentials and records an explicit decision when they are declined.
- Making programmatic apply the **default** outcome of the analytics phase across all analytics-bearing blueprints, with plan-only as the explicit fallback.
- An apply path that handles **both** create-new and configure-existing container topologies.
- A verification gate asserting the container is configured/published when apply was elected.

Out of scope (incidental, local):

- The one site that shipped with a bare container this session and its manual import-file remediation — evidence of the systemic failure, not the work.
- Public client-side analytics **ID** wiring (the committed `PUBLIC_*` sink), which is a distinct contract already captured in `issues/open/analytics-id-provisioning.md`. This seed cross-references it but does not fold it in.
- Consent-mode default-policy compliance, tracked separately.

## Recommended Direction

1. **Own credential provisioning at a defined phase.** Add a step (project intake and/or the head of the analytics phase) that solicits the analytics API credentials and routes them to the secret env path the connector already reads. Record their presence/absence as an explicit, early operator decision the rest of the flow branches on — not a value the framework assumes will appear out of band.
2. **Default the analytics phase to programmatic apply.** Make the phase's default outcome a configured, published container. Plan-only becomes an explicit, operator-chosen fallback (e.g. "no API access"), logged as such — so the unattended default deploys tags rather than emitting a document.
3. **Make apply create-or-configure aware.** Before creating, detect an operator-supplied existing container/property and target it (resolve by public ID → its workspace → create entities → version → publish), so the common "container already exists" case is first-class and does not mint duplicates. Reuse the existing-resource preflight pattern from the go-live cutover seed family.
4. **Gate on a configured container.** Add an analytics verification that asserts, when apply was elected, that the container has the expected variables/triggers/tags and a published version — so a bare container cannot pass as a completed analytics phase.
5. **Propagate via shared surfaces.** Land all of the above in the shared analytics skill, its credential/apply subroutines, and the shared blueprint phase definitions, so every analytics-bearing blueprint inherits the default-programmatic behavior without per-blueprint edits.

## Acceptance Criteria

- A blueprint with an analytics phase, run end to end with API credentials available, ships with the container **configured and published** automatically — no manual import or out-of-band step.
- The analytics API credentials are solicited at a defined early phase; their absence produces an **explicit, logged operator decision** to ship un-configured (with a documented later-apply path), never a silent plan-only downgrade.
- Apply succeeds against **both** a not-yet-created container and an operator-supplied existing container, without creating duplicate containers/properties.
- A verification gate fails a build that elected apply but left the container unconfigured/unpublished.
- The behavior holds for every blueprint with an analytics phase, delivered through shared surfaces rather than per-blueprint duplication.

## Constraints And Exclusions

- API credentials are secrets: route them only through the established secret env path the connector reads; never write their values into config, logs, handoffs, deliverables, or evidence. Provisioning solicits them; it does not persist their values into tracked artifacts.
- The one-time external credential setup (creating the OAuth client and minting a refresh token in the provider's console) remains an operator action the framework cannot perform on the operator's behalf; the framework owns *soliciting and routing* the resulting values and *deciding the branch*, not creating the upstream account/consent.
- This seed excludes the public client-side ID wiring contract (`issues/open/analytics-id-provisioning.md`) and consent-mode default-policy compliance; do not fold either in here.
- Publishing a container version is an outward-facing mutation; keep it on the operator-confirmed/apply-elected path, not a silent default side effect of an unrelated phase.
- Diagnosis-plus-direction seed only; full planning belongs to `consult-issue`.

## Sanitized Evidence Summary

A site went live with its tag-manager container entirely unconfigured even though the analytics phase reported complete. The analytics skill's default mode emits a desired-state plan and makes no API calls; the create-and-publish path is gated on API credentials that no intake or analytics phase ever solicits, so the credential check downgraded to disabled and the apply sequence silently skipped. The apply phase was also sequenced as a post-launch afterthought defaulting to plan. The only analytics gates check public-ID presence and consent wiring in shipped HTML — none asserts the container is actually configured/published — so a bare container passed every gate. The container had to be configured by a manual out-of-band import. Root cause: the framework treats programmatic apply as an opt-in path gated on an unrequested prerequisite, instead of soliciting credentials early and defaulting to automated, verified tag deployment.

## Grounding Anchors

- `.claude/skills/arch-create-analytics-config/SKILL.md` (`mode` default `plan`; apply phase "creates resources"; Phase 3 `MISSING_CREDENTIALS` only reachable if apply is run)
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` (`api_mode = disabled` when OAuth env vars / integrations config absent; `HALT MISSING_CREDENTIALS` only in apply mode)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` (variables→triggers→tags→conversions→version→publish; silent skip when `api_mode == disabled`)
- `.claude/skills/_shared/subroutines/connectors/gtm-api.md` (OAuth env-var prerequisites; create container / create tag / create-version / publish endpoints)
- `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`, `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` (the only analytics gates — public-ID presence + consent wiring; neither asserts container configured/published)
- `.claude/workspaces/website/blueprints/local-business-website.md` (analytics phase sequencing + plan/apply mode; intake phases collect no API credentials) and the sibling analytics-bearing blueprints (`ecommerce-website.md`, `national-brand-website.md`, `advertising-landing-page.md`, `_template.md`)
- `.claude/docs/reference-index.md` (analytics skill described as "plans and creates")
- `issues/open/analytics-id-provisioning.md` (sibling, distinct contract — public-ID wiring), `issues/open/go-live-cutover.md` (sibling greenfield-assumption family)
- `issues/config.yaml` (grounding configuration)

## Doc/Code Tensions

- **"Plans and creates" vs plan-only default.** The reference index and skill description advertise a surface that "plans **and creates**" GTM/GA4 configuration, but `mode` defaults to `plan` and the create path is gated on credentials no phase solicits — so the default, unattended outcome is plan-only. The advertised create capability is not the default behavior.
- **Apply requires credentials nothing provides.** `check-credentials.md` and `gtm-api.md` require OAuth env vars for apply, yet no blueprint intake or analytics phase collects them; the skill declares an input channel the workflow never feeds, so apply is structurally unreachable by default.
- **Silent skip vs loud halt.** `SKILL.md` Phase 3 documents a `HALT: MISSING_CREDENTIALS` for apply mode, but `execute-api-sequence.md` *silently skips* (`RETURN null`) when `api_mode == disabled`, and the default `plan` mode never reaches the halt — so the missing-credential condition surfaces as silence, not the documented loud failure, on the normal path.
- **Gate scope gap.** `verify-analytics-id.js` and `verify-consent-lifecycle.js` are the only analytics gates and assert public-ID presence and consent wiring in shipped HTML; neither asserts the container has tags or a published version, so a build with a correct public ID but an empty container passes every gate and deploys.
- **Create-only apply vs existing-container reality.** `execute-api-sequence.md` is shaped to create a new container/property, but the common operator case is an already-created container whose ID is known; the skill has no first-class configure-existing path, echoing the greenfield assumption documented in `go-live-cutover.md`.
