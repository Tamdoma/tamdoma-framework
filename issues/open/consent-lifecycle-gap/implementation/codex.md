# Position

Codex's implementation position is that this should be executed as a small
framework-contract repair, not as a generated-site feature build. The files that
need to change are the `.claude` skill instructions, one `dev-build-astro` gate
script plus fixtures, and the analytics-bearing blueprint contract rows. The
generated Astro component examples are the behavioral surface, but this issue
should not create a parallel runtime library or consumer-app patch.

The planning synthesis is already specific enough to drive the first
implementation pass. The live implementation brief is still a placeholder, so
this position treats `issues/open/consent-lifecycle-gap/planning/plan.md` as the
authoritative inherited contract for now.

The main execution insight from re-reading the codebase is that the build side
is not the only live tension. `arch-create-analytics-config` already has a
schema that allows `privacy.consent.default: granted`, but its requirement
analysis and contracts still say the generated consent default is always
`denied`. That means a new build gate would correctly catch the silent bug, but
the framework's own upstream analytics-config authoring path may still produce a
`mode: none, default: denied` config that no banner or CMP can ever open. The
implementation plan should include this wording/default reconciliation instead
of leaving the new gate to surprise every no-banner analytics build
(`.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`,
`.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`,
`.claude/skills/arch-create-analytics-config/kit/contracts.md`).

# Recommended Direction

Implement in five tightly bounded slices.

1. Add the shared consent lifecycle subroutine.

Create `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`
using the existing subroutine shape already used by `analytics/apply-config`,
`analytics/gtm`, and `analytics/ga4-direct`. Keep it a thin contract surface:
inputs, mode/default mapping, emitted snippet obligations, validation, and HALT
conditions. Do not make it a new skill and do not create a separate JavaScript
package.

The subroutine should define one canonical signal map:

- `default: denied`: all four Consent Mode v2 signals denied.
- `default: granted`: `analytics_storage` granted; `ad_storage`,
  `ad_user_data`, and `ad_personalization` denied unless a real, explicit
  config field already authorizes ad signal grants.

The live schema has no ad-signal opt-in field, so this issue should preserve
denied ad signals and record broader ad grants as a follow-up policy/schema
decision, not invent a silent grant knob
(`.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`,
`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`).

2. Move provider examples onto the shared contract.

Update `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` and
`.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` so their
generated `Analytics.astro` examples no longer hardcode the all-denied consent
block. They should say the consent default and any required closure wiring come
from `analytics/consent-lifecycle`.

Keep all provider-specific behavior untouched: GTM dataLayer ordering, GTM load,
GA4 direct load, SPA page-view handling, custom-event delegation, env vars,
layout injection, and GTM noscript behavior. Those are established contracts in
the current provider files and are not the bug
(`.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`,
`.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`).

3. Dispatch consent mode from `analytics/apply-config`.

Update `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`
so Step 3 dispatches in two dimensions: provider by `container.type`, and
consent lifecycle by `privacy.consent.mode`. Replace the current "requires
additional implementation" note for `simple_banner` with an owned dispatched
step.

The mode behavior should be explicit:

- `none`: emit the config-driven default and no banner.
- `simple_banner`: emit the deny-first default plus accept/reject UI,
  persistence, restore, and `gtag('consent', 'update', ...)` wiring.
- `external_cmp`: emit the deny-first default plus a `consent_update` listener
  bridge that can update gtag/dataLayer from the CMP signal.

This should be sourced from the architecture consent library instead of
rewritten as a new policy
(`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`,
`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`).

4. Add the blocking verifier in the existing gate lane.

Create `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` as a
CommonJS Node script, matching the nearby `verify-h1-meta-content.js` and
`verify-markdown-leak.js` style. It should parse `--project-path` and
`--analytics-config-path`, load YAML with the repo's existing `js-yaml`
dependency, inspect `src/components/Analytics.astro`, print stable failure codes
to stderr, print a short ok line on success, and support `--self-test` with
fixtures under `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/`.

Register it in `.claude/skills/dev-build-astro/verification-gates.json` with
`blocking: true`, `phases: ["development"]`, and args:
`["--project-path", "${project_path}", "--analytics-config-path", "${analytics_config_path}"]`.
Then update `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
so the post-execution verification report names the consent lifecycle gate. This
is the existing enforcement mechanism: gates run before phase advance, have no
bypass flag, and fail closed on missing scripts or malformed registry JSON
(`.claude/skills/dev-build-astro/verification-gates.json`,
`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`).

Verifier contract:

- `mode: none, default: granted` must find a consent default where
  `analytics_storage` is `granted` and ad signals remain `denied`.
- `mode: none, default: denied` must fail with a lifecycle-open code because no
  banner or CMP can open the denied default.
- `mode: simple_banner, default: denied` must find consent-update wiring,
  accept/reject affordances, and persisted restore evidence.
- `mode: external_cmp, default: denied` must find `consent_update` listener
  evidence and a call that applies the update to Consent Mode.
- Any denied default without a mode-appropriate grant/update path fails as a
  blocking error, not a warning.

5. Bind every analytics-bearing blueprint to the gate.

Add blocking `## Phase Contracts` rows to the four blueprints that route
`analytics-config` into `dev-build-astro`:

- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

Use `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`,
evidence `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`,
and unique failure codes in the local blueprint family. This matches
`contracts-verify.ts`, whose `skill-gate-script` predicate already accepts
evidence under `.claude/skills/<skill>/scripts/`
(`.claude/workflow/scripts/contracts-verify.ts`,
`.claude/docs/concepts.md`).

Also update the `arch-create-analytics-config` authoring docs so "always denied"
does not remain the upstream contract for no-banner analytics. The lowest-risk
wording is: use deny-first when consent is required or a closure mode exists;
for `mode: none` with no consent regions, `default: granted` is allowed and
means analytics-only grant. Do not change Clarity or ad-signal consent in this
issue
(`.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`,
`.claude/skills/arch-create-analytics-config/kit/contracts.md`).

# Risks

- The verifier can become brittle if it tries to prove UI quality. Keep it to
  wiring evidence: consent default, consent update path, persistence/restore
  marker, and CMP listener marker.
- Updating only `dev-build-astro` without updating the arch config authoring
  wording would create a correct gate but a confusing framework workflow, because
  upstream no-banner configs can still be authored as permanently denied.
- A blanket `default: granted` implementation would over-grant ad signals. The
  schema currently lacks explicit ad-signal consent fields, so ad signals should
  stay denied in this issue.
- The blueprint contract rows must use evidence paths that already satisfy
  `contracts-verify.ts`; otherwise `framework:verify` will fail on contract
  coverage rather than consent behavior.
- Provider docs currently show full ad-signal grants in their "grant consent"
  examples. Those examples should be narrowed to analytics-only grant unless the
  implementation plan explicitly adds an ad-signal policy knob, which I do not
  recommend for this issue.

# Simpler Alternative

The smallest acceptable version is:

1. Add `analytics/consent-lifecycle.md`.
2. Update `apply-config.md`, `gtm.md`, and `ga4-direct.md` to stop promising
   hardcoded all-denied defaults.
3. Add `verify-consent-lifecycle.js` with fixtures and register it as blocking.
4. Add the four blueprint Phase Contracts rows.
5. Update only the `arch-create-analytics-config` lines that say consent default
   is always denied.

Do not build a polished banner component library in this issue. A minimal
generated banner contract is enough if the gate can prove a denied default has a
reachable update path.

# Checklist

## Grounding and Setup

- [ ] Keep lifecycle state at `I-draft` until both implementation consultant
      files have independent positions and rebuttals.
- [ ] Treat `planning/plan.md` as inherited authority until
      `implementation/plan.md` is synthesized.
- [ ] Do not read or incorporate the peer implementation position during this
      independent Codex pass.

## Consent Lifecycle Subroutine

- [ ] Create `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`.
- [ ] Define inputs: `project_path`, parsed `analytics_config`,
      `privacy.consent.mode`, `privacy.consent.default`, and provider context.
- [ ] Define the canonical default map for denied and granted.
- [ ] State that ad signals remain denied because the current schema has no
      explicit ad-signal opt-in field.
- [ ] Define mode outputs for `none`, `simple_banner`, and `external_cmp`.
- [ ] Define HALT wording for denied defaults with no reachable grant/update
      path.

## Provider and Dispatcher Docs

- [ ] Update `analytics/apply-config.md` Step 3 to dispatch consent lifecycle by
      `privacy.consent.mode`.
- [ ] Update `analytics/apply-config.md` verification checklist from
      "Consent Mode v2 initialized with storage denied" to
      "consent default matches config and denied defaults have reachable closure."
- [ ] Update `analytics/gtm.md` generated example to consume the shared consent
      lifecycle contract.
- [ ] Update `analytics/ga4-direct.md` generated example to consume the shared
      consent lifecycle contract.
- [ ] Preserve provider-specific page-view, event, env, layout, and noscript
      behavior.
- [ ] Narrow consent-update examples so analytics-only grant does not silently
      grant ad signals.

## Architecture Config Reconciliation

- [ ] Update `arch-create-analytics-config/subroutines/prep/analyze-requirements.md`
      so consent default is not described as always denied.
- [ ] Update `arch-create-analytics-config/kit/contracts.md` Config File Rules
      so `privacy.consent.default` may be `granted` only for no-banner,
      no-consent-required analytics, with analytics-only grant semantics.
- [ ] Leave Clarity consent gating unchanged.
- [ ] Leave schema expansion for explicit ad-signal opt-in as a named follow-up,
      not part of this issue.

## Verification Gate

- [ ] Create `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`.
- [ ] Parse `--project-path` and `--analytics-config-path`.
- [ ] Load `analytics-config.yaml` through `js-yaml`.
- [ ] Inspect `src/components/Analytics.astro` under the project path.
- [ ] Emit stable failure codes for missing component, default mismatch,
      lifecycle-open denied default, missing banner update, missing persistence
      restore, and missing CMP listener.
- [ ] Add `--self-test`.
- [ ] Add positive and negative fixtures for `none/granted`,
      `none/denied`, `simple_banner/denied`, and `external_cmp/denied`.
- [ ] Register the gate in `verification-gates.json` as blocking development
      gate with `${project_path}` and `${analytics_config_path}` args.
- [ ] Update `phases/verification-gates.md` to document the gate and report row.

## Blueprint Contracts

- [ ] Add consent lifecycle blocking rows to national brand, local business,
      ecommerce, and advertising landing page blueprints.
- [ ] Use `skill-gate-script` for both `enforced_by` and `blocks_at_kind`.
- [ ] Use evidence `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`.
- [ ] Choose unique failure codes per blueprint family.
- [ ] Run `bun run contracts:verify` after blueprint row edits.

## Verification

- [ ] Run `node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js --self-test`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Run a focused grep or fixture check proving provider docs no longer
      contain hardcoded all-denied as the only consent default.
- [ ] Confirm `git --no-pager diff` touches only issue-approved `.claude`
      surfaces and the issue artifacts required by this workflow.

## Rebuttal Addendum

Claude's implementation position is mostly compatible with mine and improves
the execution brief in three places: it confirms the absent ad-signal opt-in
field, sharpens the strict `## Phase Contracts` row requirements, and correctly
flags that the gate runner resolves template args from the skill-level handoff
inputs (`.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`,
`.claude/workflow/scripts/contracts-verify.ts`,
`.claude/hooks/posttool/posttool-skill.ts`). I would adopt those points with
three corrections before synthesis.

First, the missing ad-signal knob is not a fork anymore. The schema has
`privacy.consent.mode`, `privacy.consent.default`, and `privacy.consent.regions`,
with no field that can authorize `ad_storage`, `ad_user_data`, or
`ad_personalization`, so `default: granted` should mean
`analytics_storage: granted` and ad signals stay denied in this issue
(`.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`,
`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`).
Claude is right that this should be normal execution, not a runtime HALT.

Second, I disagree with the proposed no-op behavior when
`analytics_config_path` is empty. No analytics output should pass, but an
`Analytics.astro` component or rendered analytics script with an empty config
argument should fail with a missing-config failure code. `dev-build-astro`
declares `analytics_config_path` as a top-level input and as required when
`analytics/apply-config` is invoked, while the posttool runner drops unresolved
template values to an empty arg; silently passing an emitted analytics component
in that state would recreate the original "instrumented but unverifiable"
failure shape (`.claude/skills/dev-build-astro/SKILL.md`,
`.claude/hooks/posttool/posttool-skill.ts`). The safer contract is:
no config plus no analytics output passes; analytics output plus missing config
fails; config plus output runs the mode/default assertions.

Third, I would not default to the marker-only simpler alternative. A generated
marker can be useful extra evidence, but if the same subroutine emits both the
marker and the wiring, the gate may only prove that the generated output is
self-consistent, not that it honored the upstream analytics config. The
planning decision's dual-input gate is still the better default because the
config is the external contract boundary. If implementation proves the handoff
does not reliably carry `analytics_config_path`, fix that handoff path or add a
marker as supplemental evidence; do not replace config verification with a
self-declared marker.

One peer correction should be reversed: the advertising landing-page blueprint
is inside the scanned blueprint family. `discoverBlueprints` walks every
`.claude/workspaces/<workspace>/blueprints/*.md`, and
`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` is in
that set and consumes analytics config, so the implementation target remains
four blueprints, not only the three website blueprints
(`.claude/workflow/scripts/contracts-verify.ts`,
`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).
Claude is right, however, that every added row must respect the strict coverage
model: `blocks_at_kind: skill-gate-script`, evidence under the skill scripts
folder, globally unique `failure_code`, real phase names, valid artifact cells,
and no overclassified phases (`.claude/workflow/scripts/contracts-verify.ts`).

I would also adopt Claude's suggestion to verify the shipped surface in `dist`
as the primary gate target, because existing post-build gates already inspect
rendered output and Consent Mode inline scripts should render into HTML. Source
inspection of `src/components/Analytics.astro` can remain a fixture or diagnostic
aid, but the blocking assertion should prove what shipped.

## Addendum Log

- 2026-06-05 - Placeholder file created during seed import.
- 2026-06-06 - Codex independent implementation position written from the
  synthesized planning brief and live framework implementation surfaces.
- 2026-06-06 - Codex rebuttal addendum written against Claude's independent
  implementation position.
