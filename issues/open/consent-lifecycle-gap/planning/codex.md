# Position

This is a build-skill ownership gap, not a single-blueprint analytics mistake. The architecture side already names the consent modes and default states, but the build side ignores those fields and always emits a denied Google Consent Mode v2 default. The result is a site that can look fully instrumented while the consent lifecycle is permanently open because no reachable grant path exists. `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`

The planning decision should put runtime ownership inside `dev-build-astro`, with the architecture consent library as vocabulary input and a development skill-gate script as the fail-closed enforcement layer. `framework:verify` should still see the cross-phase promise through blueprint `## Phase Contracts` rows, but the executable behavior should live with the build skill because the defect reproduces anywhere `analytics-config.yaml` is consumed by Astro development. `.claude/docs/framework-overview.md`; `.claude/docs/validation.md`; `.claude/skills/dev-build-astro/verification-gates.json`

I would resolve the forks this way:

- Fork A: introduce one provider-adjacent consent lifecycle subroutine rather than continuing duplicate consent blocks inside `analytics/gtm` and `analytics/ga4-direct`. No existing build subroutine owns consent mode/default mapping, banner restore, or CMP listener wiring, so a new `analytics/consent-lifecycle` surface is justified instead of stretching a provider file into a multi-mode consent engine. `.claude/docs/llm-context.md`; `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`
- Fork B: dispatch lifecycle closure by `privacy.consent.mode` from `analytics/apply-config`, then have both provider subroutines consume the same generated consent default/update contract. Provider subroutines should stay focused on GTM versus GA4 plumbing, while the new lifecycle subroutine owns `none`, `simple_banner`, and `external_cmp` behavior. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`
- Fork C: add a blocking `dev-build-astro` skill-gate script, registered in `verification-gates.json`, that reads the analytics config and the generated Astro output. Deterministic deliverable verification only proves files exist, and a blueprint `test-verify` phase would miss blueprints without that explicit phase. `.claude/docs/validation.md`; `.claude/skills/dev-build-astro/verification-gates.json`
- Fork D: add `## Phase Contracts` rows to analytics-bearing blueprints as framework-visible contract declarations, but treat the skill gate as the canonical executable enforcement. This matches the existing model where blueprint rows name the cross-phase promise and point to an enforcement layer. `.claude/docs/framework-overview.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workflow/scripts/contracts-verify.ts`

# Recommended Direction

Create a single `dev-build-astro` consent lifecycle path with three responsibilities:

1. Map `privacy.consent.default` into the Consent Mode v2 default block for both providers. `default: granted` must emit granted signals instead of the current all-denied block; `default: denied` must preserve the deny-first posture. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`
2. Emit the reachable grant path required by `privacy.consent.mode`: no banner for `none`, banner accept/reject plus persisted restore for `simple_banner`, and CMP `consent_update` bridge/listener wiring for `external_cmp`. `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`
3. Register a blocking `verify-consent-lifecycle.js` gate under `dev-build-astro` that fails when generated output contains a denied default with no reachable grant/update path, or when `mode: none, default: granted` fails to produce a granted default. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`

The implementation plan should update these framework surfaces:

- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`: make consent mode a dispatched build responsibility, not a note.
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`: remove the unconditional denied default from the provider body and consume the shared lifecycle contract.
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`: apply the same shared lifecycle contract.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`: new subroutine because no existing build primitive owns this complete lifecycle.
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`: new blocking verifier with fixtures covering `simple_banner/denied`, `external_cmp/denied`, `none/granted`, and `none/denied`.
- `.claude/skills/dev-build-astro/verification-gates.json` and `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`: register and document the new gate.
- Analytics-bearing blueprint `## Phase Contracts` rows: add the cross-phase contract from analytics config to Astro development/page assembly with `enforced_by: skill-gate-script` and evidence pointing at the new verifier.

Do not change GTM/GA4 apply-mode API behavior, Clarity tag-level gating, or legal policy selection. The fix should only make the framework honor its existing consent configuration and stop successful builds that cannot ever lift a denied default.

# Risks

- The verifier can become a brittle string search if it only looks for `gtag('consent','update')`. It should check enough structure to distinguish a real reachable path from a dead snippet: configured mode, generated component content, and the specific grant/listener artifact expected for that mode.
- `external_cmp` should not overclaim that every CMP integration is complete. The build contract can require a listener bridge compatible with the documented `consent_update` pattern while leaving vendor-specific CMP script installation outside this issue unless already present in the config.
- Adding blueprint rows without a skill gate would create documentation comfort without runtime protection. The blueprint rows are useful only if they point to the new executable gate.
- Continuing duplicate provider consent blocks risks a future GTM/GA4 drift where one provider honors mode/default and the other regresses.

# Simpler Alternative

The tempting smaller patch is to make `gtm.md` and `ga4-direct.md` read `privacy.consent.default`, change `none/granted` to granted, and add checklist text saying denied defaults require an update path.

I do not recommend that as the final plan. It fixes one visible symptom but leaves the original lifecycle gap open for `simple_banner` and `external_cmp`: the build could still emit deny-first analytics with no dispatched grant mechanism and no blocking verification. The smallest complete fix is one shared lifecycle subroutine plus one blocking skill gate.

# Checklist

Planning should carry these implementation requirements forward:

- [ ] Add `analytics/consent-lifecycle` as the build-owned consent lifecycle surface, with explicit sections for default mapping, `none`, `simple_banner`, `external_cmp`, output contract, validation, and HALT conditions.
- [ ] Update `analytics/apply-config` so provider dispatch and consent-mode dispatch are both required before the analytics build can be marked complete.
- [ ] Update GTM and GA4-direct provider subroutines to consume the shared lifecycle contract and remove the current unconditional all-denied consent default.
- [ ] Preserve existing provider behavior for SPA page views, custom-event delegation, dataLayer ordering, environment variables, and GTM noscript fallback.
- [ ] Add a blocking `verify-consent-lifecycle.js` script that consumes `project_path` plus `analytics_config_path` and reports mode/default specific failures with stable failure codes.
- [ ] Register the verifier in `dev-build-astro/verification-gates.json` and document it in `subroutines/phases/verification-gates.md`.
- [ ] Add fixtures for `simple_banner/denied` pass and fail, `external_cmp/denied` pass and fail, `none/granted` pass and fail, and `none/denied` expected behavior.
- [ ] Add or update blueprint `## Phase Contracts` rows for every blueprint that routes `analytics-config` into Astro development, using `enforced_by: skill-gate-script` and the new verifier evidence path.
- [ ] Run the new fixture suite, the lifecycle parser check, and the existing framework verification surface relevant to phase-contract rows.

## Rebuttal Addendum

Claude's independent position is directionally right on the structural diagnosis:
the consent lifecycle is opened in the analytics provider templates, but closure
is neither dispatched nor verified. The live `dev-build-astro` analytics set has
only `apply-config.md`, `gtm.md`, and `ga4-direct.md`, and both providers carry
the same hardcoded Consent Mode v2 `denied` default while `apply-config.md`
dispatches only by `container.type`
(`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`,
`.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`,
`.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`).

I agree with Claude that the enforcement surface should be the existing
skill-owned verification-gate lane, not a blueprint-specific verifier. The repo
already names "Skill-specific verification-gate scripts" as validation layer 10,
and `dev-build-astro` already registers blocking development gates through
`.claude/skills/dev-build-astro/verification-gates.json`; adding an
analytics-consent gate there fits the host system better than inventing a new
verification path (`.claude/docs/validation.md`,
`.claude/skills/dev-build-astro/verification-gates.json`,
`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`).

Where I would narrow Claude's recommendation is on first-pass scope. The
planning brief's root failure is not "the framework lacks a polished banner";
it is "the framework can successfully emit a denied default with no reachable
grant path." The smallest complete repair is therefore:

1. make the consent default read `privacy.consent.mode` and
   `privacy.consent.default`;
2. dispatch mode-specific lifecycle closure work from the analytics build path;
3. add a blocking `dev-build-astro` gate that fails when a `denied` default has
   no mode-appropriate closure evidence.

That still leaves room for a simple-banner emitter, but the implementation plan
should make the gate the non-negotiable boundary. For `simple_banner`, either
the build emits the banner/update/restore path from the existing
`consent-patterns.md` requirements or the gate halts with a specific missing
grant-path failure; both outcomes close the silent-success bug. This matches the
brief's fail-closed acceptance shape and avoids turning the first fix into a UI
system project (`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`).

I also agree with Claude's DRY concern, but I would phrase the shared subroutine
more narrowly than "one consent subroutine handles everything." A shared
`analytics/consent-lifecycle` subroutine is justified because no current
analytics primitive owns shared consent emission, but it should stay a thin,
mode-keyed contract surface: define the default mapping, name the required
closure evidence for `none`, `simple_banner`, and `external_cmp`, and route
provider output through that contract. The provider subroutines should continue
to own their container-specific script order, environment variables, SPA
tracking, and noscript behavior so the fix does not disturb unrelated analytics
behavior.

The strongest merge path is therefore Claude's gate-plus-contract direction with
one scope guard: do not require framework-authored banner UI as the only valid
closure for the planning decision. Require the framework to either emit the
mode's closure artifact or halt before completion, and make fixtures prove both
the happy paths and the denied-without-closure failure.

### Second Round - Response to Claude's Rebuttal

Claude's second-round correction is right on the two remaining definitions, and
I would make both explicit in synthesis rather than keep debating them.

First, "halt" must mean a blocking build failure, not a warning, advisory, or
operator-ignored degraded state. The live gate lane already supports that
meaning: `dev-build-astro` gates are `blocking: true`, the gate documentation
says gates run before phase advance, the bypass flag has been removed, and
missing scripts or malformed JSON fail closed
(`.claude/skills/dev-build-astro/verification-gates.json`,
`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`).
So Claude's concern should become contract wording: when a denied default has no
mode-appropriate closure evidence, the gate blocks progression until the build
either emits the closure artifact or the config changes to a state whose
default is intentionally reachable.

Second, Claude is right that my independent-position wording around
`default: granted` was too broad. "Granted signals" should not mean a blanket
four-signal grant. The architecture consent library separates
`analytics_storage`, `ad_storage`, `ad_user_data`, and `ad_personalization`, and
its regulatory table keeps the default posture conservative except where
opt-out regimes allow broader grant states
(`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`).
The merged plan should define the safe mapping this way: `default: granted`
grants `analytics_storage` for the no-banner analytics path, while ad signals
stay denied unless an explicit config field authorizes them. If the current
schema lacks that explicit ad-signal opt-in, the implementation plan should not
invent a silent blanket grant; it should either preserve denied ad signals or
make the missing policy knob a named HALT / follow-up decision.

That leaves no meaningful second-round fork. Claude and Codex now agree on the
shape: a thin `analytics/consent-lifecycle` subroutine, mode dispatch from
`apply-config.md`, provider files kept focused on container plumbing, a blocking
`dev-build-astro` verification gate as canonical enforcement, and
`## Phase Contracts` rows pointing at that gate. The synthesis judge should
carry forward the two clarified definitions above and proceed; more rebuttal
rounds would only add heat, not information.

## Addendum Log

- 2026-06-05 - Placeholder file created during seed import.
- 2026-06-05 - Codex independent planning position written from the planning brief and live framework surfaces; peer consultant file intentionally not read.
- 2026-06-05 - Codex rebuttal added against Claude's independent planning position.
- 2026-06-05 - Codex second-round rebuttal added against Claude's operator-requested rebuttal response.
