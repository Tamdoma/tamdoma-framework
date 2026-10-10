# Slot B disagreements on the merged opening map

Date: 2026-10-08. Read only the requested `map-merged.md` for this rebuttal. Evidence below comes from the independent opening inspection already completed on 2026-10-08. No new provider call or repository edit.

## F1. The client provenance conclusion exceeds the evidence

Merged evidence says “no forms.yaml anywhere, so no current client site was built through forms/formspark.” B did not establish either assertion. B searched `*/.spec/**/forms.yaml` under the supplied MDConsultingNY client root and found none. B expressly limited this to the searched trees and did not establish deployment state or build history. Missing current declarations cannot prove a subroutine was never used, especially when old layouts and manual changes exist.

**Correction:** “No forms.yaml found in the searched client .spec trees. Inspected client form implementations use several transports. Their build provenance and current deployment require verification.” Remove the `(A,B)` attribution from the stronger conclusion.

**Evidence:** better-than-training, B's read-only client enumeration on 2026-10-08; inspected `mdcny-website/website/src/components/form-elements/ContactForm.astro:25-26,97-98`, `corporate-site/website/src/components/form-elements/GeneralIntakeForm.svelte:217-220,268`, `Archival Aesthetics/landing-pages/worker/index.ts:12,153-158`. These establish source patterns, not their generating skill or deployed revision.

## F2. Fork 7 cannot resolve “all workspaces” from declaration absence

A's reading is an unconfirmed interpretation. Framework workspace packages, Formspark provider workspaces and client repositories are distinct targets. The operator's wording includes “workspaces that are using [Formspark] now as well as all the blueprints.” Current client forms still use Formspark even when their declarations are absent. Declaration absence does not exclude them from the requested outcome.

**Correction:** Keep the inventory boundary open. Ask which existing framework/provider workspaces and client installs must be covered, then distinguish compatibility/adoption rehearsal from actual rollout. Present framework-only work as a scope choice requiring an operator answer, not as the inferred meaning of the intake. Do not authorize client writes from this inspection brief.

**Evidence:** operator, intake quoted in the opening brief and operator corrections carried in the merged map, received 2026-10-08. Better-than-training, client sources above plus `clinique-la-roya/landing-pages/worker/index.ts:45-52,131-152` show Formspark routing in current source; `admin-factory-update/SKILL.md:14-26` describes framework-owned snapshot updates, which do not establish live project adoption.

## F3. Option (b) is a protection-policy change, and “zero dashboard steps” is too broad

Automatic filtering plus a custom honeypot is a technically plausible option for new forms. It replaces challenge protection. Neither the API announcement nor the request to automate setup authorizes that policy change. Existing protected forms must not be silently switched or have their frontend challenge wiring removed. A honeypot also needs matching frontend wiring, so API settings alone do not complete protection.

“Only path to zero dashboard steps” ignores token creation, membership, paid entitlement and any selected dashboard-only extras. It is also false for adoption of already configured protected forms: subsequent resolution can avoid repeated dashboard interaction when the known public-key binding exists.

**Correction:** Label (b) “new forms without captcha, using automatic filtering and a wired honeypot, after account/token/plan bootstrap.” State the lost challenge requirement and obtain an explicit decision. Keep existing protected forms unchanged unless a separate migration choice authorizes conversion. Avoid asserting this is the only route to zero repeated form-setup steps. Resolve the automaticSpamFilter docs/spec conflict before making its configuration part of a delivery promise.

**Evidence:** better-than-training, [Formspark OpenAPI](https://api.formspark.io/public/v1/openapi.json), inspected 2026-10-08, POST/PATCH form properties `customHoneypot`, `automaticSpamFilter`, `spamProtection`; [API tokens](https://documentation.formspark.io/api/api-tokens.html), checked 2026-10-08, dashboard-only token/billing/team operations; `_shared/libraries/formspark/INDEX.md:98-112` and `forms/formspark.md:45-55,61-64`, inspected 2026-10-08, protection/wiring pairing. The merged map itself records the conflicting filtering documentation.

## F4. Fork 8 must preserve the operator's requested capability investigation

“Extras … out unless named” does not carry the latest operator correction accurately. The operator explicitly said “look into all of these as well” about billing, team management, workspace deletion and token management. That requires mapping their supported routes and human boundaries, even if implementation remains limited to form setup. It does not authorize billing changes, account changes or new automation features.

**Correction:** Separate investigation scope from implementation scope. Include those four areas in the territory map with dashboard-only boundaries, account owner, needed action and proof/cleanup consequences. Then ask which additional operations, if any, belong in implementation. This matters directly to paid-workspace readiness, token rotation and cleanup of a workspace-creation probe.

**Evidence:** operator, correction 3 verbatim at the top of `map-merged.md`, received 2026-10-08. Better-than-training, [API tokens](https://documentation.formspark.io/api/api-tokens.html) and OpenAPI path inventory, checked 2026-10-08: these operations remain in the dashboard, and no DELETE workspace endpoint is published. B's opening map already identified these boundaries in R3, R7, A6 and N1/N2.
