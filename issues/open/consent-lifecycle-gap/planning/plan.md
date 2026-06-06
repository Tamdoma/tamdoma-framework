# Planning Brief — consent-lifecycle-gap

Imported seed: `issues/open/consent-lifecycle-gap.md`

## User Intent Snapshot

- **Requested change:** Close the framework-level gap where the analytics build
  path can emit a Consent Mode v2 deny-default that no code path can ever lift,
  and have a verification boundary catch it.
- **Outcome sought:** The analytics build honors `privacy.consent.mode` /
  `privacy.consent.default`, dispatches the matching consent-grant mechanism
  (banner / CMP listener / granted default), and fails closed when a `denied`
  default ships with no reachable grant path.
- **Why this matters now:** A built site shipped analytics permanently stuck in
  the cookieless/denied state — fully "instrumented" yet collecting degraded
  data indefinitely, with no build halt, warning, or verification failure.
- **Constraints and exclusions:** Framework-only fix validatable with fixtures
  inside the `.claude/` checkout; no consumer-app edits; do not relitigate which
  consent mode a business should pick; do not touch GTM/GA4 apply-mode API
  behavior or Clarity consent gating; legal/privacy posture is out of scope.
- **Decision trigger:** Both consultants agree on (a) where the config-driven
  default is read, (b) where the lifecycle-closure emitters live and how they
  dispatch, and (c) which validation layer owns the blueprint-agnostic
  fail-closed gate. **Met** — synthesis below resolves all four forks with no
  residual planning fork.

## Scope

In scope (all `.claude/`-owned):

- The analytics dispatcher's responsibility to dispatch consent-lifecycle work
  by configured consent **mode**, not only `container.type`
  (`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`).
- The provider subroutines' obligation to honor `privacy.consent.mode` and
  `privacy.consent.default` when emitting the consent default
  (`analytics/gtm.md`, `analytics/ga4-direct.md`).
- Ownership of the consent-granting mechanism (banner / CMP listener /
  granted-default) as dispatched, verified work rather than an unbound prose
  caveat.
- A blueprint-agnostic verification boundary that fails closed on an open
  consent lifecycle (deny default with no reachable grant path).
- Binding the architecture phase's consent-banner promise to an actual
  enforcement layer.

## Non-Goals

- Any specific app's layout edit (the shipped-layout consent flip is already
  done and is evidence, not scope).
- The legal/regulatory question of which consent mode a given business should
  use.
- GTM/GA4 apply-mode API behavior changes; Clarity tag-level consent gating.
- Privacy/legal posture (e.g., healthcare tracking obligations).

## Deliverables

1. Config-driven consent default in the provider subroutines so
   `none / granted` yields a granted default (per the signal mapping decided
   below) instead of an unconditional `denied`.
2. Mode-driven dispatch of lifecycle closure: `simple_banner` →
   consent-banner + grant/restore emitter; `external_cmp` → CMP-signal listener
   wiring; `none` → honor `privacy.consent.default`.
3. A fail-closed verification that detects a `denied` consent default with no
   reachable grant path in the generated output, registered as a blocking
   `dev-build-astro` gate.
4. A binding that lifts the consent-lifecycle promise to an enforced contract
   so the build phase cannot silently drop it.

## Inputs Reviewed

- Seed report `issues/open/consent-lifecycle-gap.md` (imported; treated as
  pre-planning source, not a canonical brief).
- Live build subroutines: `analytics/apply-config.md`, `analytics/gtm.md`,
  `analytics/ga4-direct.md` (full set enumerated — no consent-banner subroutine
  exists).
- Architecture consent library:
  `arch-create-analytics-config/libraries/consent-patterns.md`.
- Verification model: `.claude/docs/framework-overview.md` (`## Verification`,
  `framework:verify` / `## Phase Contracts`) and `.claude/docs/validation.md`
  (layered validation, post-skill deterministic verification).
- Gate registry: `.claude/skills/dev-build-astro/verification-gates.json` (live
  `verification-gates-v1` registry of blocking development-phase gates) and
  `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`.
- Blueprint check: `landing-pages/blueprints/advertising-landing-page.md`
  (`consent` appears only as analytics-plan prose, never as a contract row).

## Inherited Agreements

None at import — this was a fresh seed. The agreements below are the synthesis
output of the two-consultant planning round, not inherited from upstream.

## Findings

Confirmed against live surfaces during the planning grounding passes:

1. **Config-blind default.** `gtm.md` (the `gtag('consent','default',…)` block)
   and `ga4-direct.md` hardcode all four signals to `denied` and never read
   `privacy.consent.mode` or `privacy.consent.default`. A `none / granted`
   config and a `simple_banner / denied` config produce identical `denied`
   output. The default block is duplicated verbatim across both providers.
2. **Undispatched closure.** `apply-config.md` §3 dispatches only on
   `container.type` (`gtm` vs `ga4-direct`). Consent mode never selects a code
   path. No subroutine in the analytics set emits a banner or CMP listener.
3. **Unbound follow-up.** `apply-config.md` Notes call `simple_banner` a step
   that "requires additional implementation," but bind no owner, no dispatch,
   and no verification to it.
4. **Fail-open verification.** `apply-config.md` §4 and `gtm.md` / `ga4-direct.md`
   Validation checklists assert only that consent is "initialized with storage
   `denied`." Nothing checks a grant path exists. `validation.md` post-skill
   deterministic verification confirms only that declared outputs exist on disk
   — which a deny-default-with-no-grant build satisfies in full.
5. **Promise invisible to the scan.** `framework-overview.md` says
   `framework:verify` scans `## Phase Contracts` so cross-phase promises name an
   enforcement layer. The consent lifecycle is exactly such a promise, but no
   analytics-bearing blueprint declares it as a contract row — the advertising
   blueprint mentions consent only as plan prose — so the scan has nothing to
   evaluate.

Net failure: **the framework can emit a consent gate guaranteed never to open,
and treats that as a successful build.**

The architecture side already carries the full vocabulary the build side
ignores: `consent-patterns.md` documents `none / granted` → "Analytics runs
immediately," a `simple_banner` banner-requirements checklist, an `external_cmp`
dataLayer `consent_update` pattern, and cookie-restore patterns. The fix is
largely a matter of teaching the build path to consume what the architecture
library already specifies.

## Judge Synthesis

Both consultants ran independent positions, one rebuttal round each, and an
operator-requested second round. By the end of the second round the positions
**fully converged on shape and on both contested definitions**. Judged on
host-codebase fit and the six review lenses — not authorship — the four forks
resolve as follows.

### Fork A — Where is the config-driven default read?

**Resolved: one shared `analytics/consent-lifecycle` subroutine.** The `denied`
default block is byte-for-byte duplicated across `gtm.md` and `ga4-direct.md`;
no existing analytics primitive owns consent mode/default mapping, banner
restore, or CMP wiring. Both consultants independently chose a single new
provider-adjacent subroutine following the existing
`subroutines/analytics/<name>.md` layout. Codex's narrowing wins on phrasing: the
subroutine is a **thin, mode-keyed contract surface** (default mapping + required
closure evidence per mode), not a multi-mode "consent engine." Providers keep
their container-specific script order, env vars, SPA tracking, and noscript
behavior and consume the shared contract. This is the DRY fix and removes the
GTM/GA4 drift risk Codex flagged.

### Fork B — Where do the lifecycle-closure emitters live and how do they dispatch?

**Resolved: dispatch by `privacy.consent.mode` from `apply-config.md` §3 into
`analytics/consent-lifecycle`.** §3 gains a consent-mode branch alongside the
existing `container.type` branch; the shared subroutine owns `none`,
`simple_banner`, and `external_cmp` behavior, all sourced from
`consent-patterns.md` rather than reinvented. Both consultants agree. This keeps
the subroutine set small and avoids near-empty parallel files.

### Fork C — Which validation layer owns the fail-closed gate?

**Resolved: a blocking `verify-consent-lifecycle.js` skill-gate registered in
`dev-build-astro/verification-gates.json`** (validation layer 10, the existing
extension point), documented in `subroutines/phases/verification-gates.md`. The
gate is **dual-input** — it consumes `project_path` **plus**
`analytics_config_path` — because output alone cannot tell the gate which grant
path to demand: a `denied` default is correct for `simple_banner` and wrong for
`none / granted`, and only the config carries the mode. A skill-bound gate is the
only placement that satisfies the seed's blueprint-agnostic requirement, since
the defect reproduces anywhere `analytics-config.yaml` is consumed. Both
consultants converged here; Claude's first-round rebuttal explicitly adopted
Codex's concrete registry placement after re-confirming the live registry.

### Fork D — How is the cross-phase promise bound without a blueprint home?

**Resolved: the skill-gate is the canonical executable enforcement; add
`## Phase Contracts` rows as framework-visible declarations that point at it**
(`enforced_by: skill-gate-script`, evidence pointing at the new verifier). The
row without the gate is the status quo that failed; the gate without the row
leaves `framework:verify` blind. Both, anchored to the gate, is the durable fix.
Both consultants agree.

### Pinned definitions (the two items that survived into the second round)

These were the only live questions after Fork resolution. Codex's second-round
rebuttal explicitly adopted both of Claude's positions, so neither is an open
fork — they are settled contract wording for the implementation plan.

1. **`default: granted` signal mapping is deliberate, not a blanket flip.**
   `default: granted` grants `analytics_storage` for the no-banner analytics
   path; `ad_storage`, `ad_user_data`, and `ad_personalization` stay `denied`
   unless an explicit config field authorizes them, because
   `consent-patterns.md`'s regulatory table licenses broader ad grants only
   under opt-out regimes (CCPA/CPRA), not universally. A blanket four-signal
   grant would trade silent suppression for silent over-grant. **If the
   analytics-config schema has no ad-signal opt-in field, the implementation
   must not invent a silent blanket grant** — it preserves denied ad signals or
   surfaces the missing policy knob as a named HALT / follow-up decision. (Whether
   that knob exists today is an implementation-phase check, not a planning fork.)
   `default: denied` preserves the deny-first posture unchanged.

2. **Gate HALT means a blocking build failure, not a warning or degraded ship.**
   The live gate lane already enforces this: `dev-build-astro` gates are
   `blocking: true`, run before phase advance, the bypass flag was removed, and
   missing scripts / malformed JSON fail closed. Contract wording: when a
   `denied` default has no mode-appropriate closure evidence, the gate **blocks
   progression** until the build either emits the closure artifact or the config
   changes to a state whose default is intentionally reachable. For
   `simple_banner`, the build may emit the banner/update/restore path **or** the
   gate halts — both close the silent-success bug. Framework-authored banner UI
   is **not** mandatory as the sole closure; that keeps the first pass from
   becoming a banner-UI project.

## Decision

Implement one build-owned consent lifecycle path inside `dev-build-astro`:

- A new thin, mode-keyed `analytics/consent-lifecycle` subroutine owns the
  config-driven default mapping and the per-mode closure contract; providers
  consume it and the duplicated `denied` block is removed from both.
- `apply-config.md` §3 dispatches consent closure by `privacy.consent.mode`.
- A blocking `verify-consent-lifecycle.js` gate (dual-input: `project_path` +
  `analytics_config_path`) registered in `verification-gates.json` fails closed
  when a `denied` default ships with no mode-appropriate reachable grant path,
  or when `mode: none, default: granted` fails to produce a granted default.
- `## Phase Contracts` rows on analytics-bearing blueprints declare the promise
  and name that gate as the enforcement layer.
- `default: granted` → grant `analytics_storage`; ad signals stay denied unless
  explicitly opted in. Gate HALT is a blocking failure.

No residual planning fork requires a user decision. The phase is ready for
approval to advance to implementation planning.

## Dependencies

- The `analytics/consent-lifecycle` subroutine (Workstream 1/2) is the contract
  the gate verifies (Workstream 3); the gate's failure codes must match the
  closure-evidence the subroutine emits per mode.
- The `## Phase Contracts` rows (Workstream 4) point at the gate, so the gate
  must be registered before the rows name it as `enforced_by`.
- The ad-signal opt-in schema check (pinned definition 1) feeds the default
  mapping; if the knob is absent it becomes a named follow-up rather than a
  blocker for the `analytics_storage`-only grant.

## Detailed Checklist

### Workstream 1 — Config-driven consent default (shared subroutine)

- [ ] Create `analytics/consent-lifecycle.md` as a thin, mode-keyed contract
      surface following the existing analytics subroutine structure
      (Purpose / Inputs / Process / Output / Validation / HALT / Notes).
- [ ] Move the consent-default block out of `analytics/gtm.md` and
      `analytics/ga4-direct.md` into the shared subroutine (DRY the duplicated
      block); providers consume the generated default/update contract.
- [ ] Read `privacy.consent.mode` and `privacy.consent.default` from the parsed
      config.
- [ ] Implement the signal mapping: `default: granted` → `analytics_storage`
      granted, ad signals (`ad_storage`, `ad_user_data`, `ad_personalization`)
      denied unless an explicit config field opts them in; `default: denied` →
      all signals denied (deny-first preserved).
- [ ] If the analytics-config schema lacks an ad-signal opt-in field, do not
      emit a blanket grant — preserve denied ad signals and record the missing
      policy knob as a named HALT / follow-up rather than inventing one.

### Workstream 2 — Mode-driven lifecycle closure dispatch

- [ ] Extend `apply-config.md` §3 dispatch to branch on `privacy.consent.mode`
      (in addition to `container.type`) and route to `analytics/consent-lifecycle`.
- [ ] Define the `simple_banner` closure (banner UI + accept/reject +
      `gtag('consent','update',…)` + cookie/localStorage restore), sourcing the
      banner-requirements checklist and cookie-restore pattern from
      `consent-patterns.md`. Keep it to the library's minimum — no theming system.
- [ ] Define the `external_cmp` listener wiring (dataLayer `consent_update`
      bridge) per `consent-patterns.md`'s GTM integration pattern; the contract
      requires the listener bridge, not proof an external CMP will grant.
- [ ] Define the `none` path: emit the default per `privacy.consent.default`,
      no banner.
- [ ] Convert the "requires additional implementation" caveat in
      `apply-config.md` into an owned, dispatched step.
- [ ] Preserve SPA page-view tracking, custom-event delegation, dataLayer
      ordering, env vars, and the noscript fallback in both providers unchanged.

### Workstream 3 — Fail-closed verification gate

- [ ] Author `scripts/verify-consent-lifecycle.js` as a blocking verifier that
      consumes `project_path` plus `analytics_config_path` and reports
      mode/default-specific failures with stable failure codes.
- [ ] Failing condition: generated output contains a `denied` default AND no
      mode-appropriate reachable grant path (no `gtag('consent','update',…)`
      call, no banner wiring, no CMP listener) for the configured mode; also fail
      when `mode: none, default: granted` does not produce a granted default. The
      gate asserts the *wiring*, not cosmetic banner markup.
- [ ] Register the gate in `dev-build-astro/verification-gates.json`
      (`blocking: true`, development phase, `${project_path}` /
      `${analytics_config_path}` interpolation matching the existing gates).
- [ ] Document the gate in `subroutines/phases/verification-gates.md`.
- [ ] Replace the deny-side-only assertions in `apply-config.md` §4 and the
      provider Validation checklists with deny-AND-reachable-grant assertions
      where the mode requires it.
- [ ] Author framework-checkout fixtures with expected pass/fail outcomes:
      `simple_banner/denied` (pass + fail), `external_cmp/denied` (pass + fail),
      `none/granted` (pass + fail), `none/denied`.

### Workstream 4 — Bind the cross-phase promise

- [ ] Add a `## Phase Contracts` row to every blueprint that routes
      `analytics-config` into Astro development, using
      `enforced_by: skill-gate-script` and evidence pointing at
      `verify-consent-lifecycle.js`.
- [ ] Map the architecture deliverable's "consent banner displays and functions
      correctly" checklist item to the gate as its enforcement layer.

### Verification / preservation

- [ ] Run the new fixture suite, the lifecycle parser check, and the existing
      framework verification surface relevant to phase-contract rows.
- [ ] Do not change SPA page-view tracking, custom-event delegation, dataLayer
      ordering, or the noscript fallback in either provider.
- [ ] Do not alter the `container.type` dispatch behavior for non-consent paths.
- [ ] Keep the GDPR-safe deny-first default intact for `simple_banner`.
- [ ] No consumer-app remediation; fixtures only.

## Acceptance Criteria

- A config with `mode: simple_banner` yields output containing both a consent
  default and a reachable consent-grant mechanism, or fails the gate.
- A config with `mode: none, default: granted` yields a `granted`
  `analytics_storage` default (ad signals denied unless explicitly opted in) —
  no permanent suppression and no silent ad-signal over-grant.
- A config with `mode: external_cmp` yields CMP-signal listener wiring.
- A build that sets consent `denied` with no reachable grant path fails the
  blocking gate rather than completing successfully.
- The provider subroutines demonstrably consume the shared lifecycle contract
  that reads `privacy.consent.mode` and `privacy.consent.default` rather than
  hardcoding `denied`.
- All criteria are verifiable with fixtures inside the framework checkout, with
  no consumer-app edits required.

## Done Means

The analytics build path can no longer emit a consent gate that is guaranteed
never to open: the default is config-driven with a deliberate signal mapping,
the closure is dispatched and owned by one shared subroutine, and a blocking
`dev-build-astro` gate fails closed on an open consent lifecycle — all provable
with framework fixtures, with the cross-phase promise declared in
`## Phase Contracts` and enforced by that gate.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`

### Documentation

- `.claude/docs/framework-overview.md` (`## Verification`, `framework:verify` /
  `## Phase Contracts`)
- `.claude/docs/validation.md` (layered validation; post-skill deterministic
  verification; skill-specific verification-gate scripts as layer 10)

### Workflow

- `.claude/workflow/scripts/contracts-verify.ts` (phase-contract scan surface,
  cited by Codex; to be confirmed during implementation grounding).

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts`, `issues/config.yaml` (lifecycle law /
  configuration for state creation).

## Doc/Code Tensions

1. **Config-driven default (doc) vs hardcoded `denied` (code) — diverged.**
   `consent-patterns.md` documents `mode: none, default: granted` → "Analytics
   runs immediately," and `apply-config.md`'s schema exposes
   `privacy.consent.default`. The live `gtm.md` and `ga4-direct.md` consent
   blocks hardcode all four signals to `denied` and read neither
   `privacy.consent.mode` nor `privacy.consent.default`.

2. **Acknowledged-required step (doc) vs unbound enforcement (code) —
   diverged.** `apply-config.md` calls `simple_banner` a step that "requires
   additional implementation"; the architecture deliverable promises a working
   banner. No dispatcher checklist or verification gate enforces that closure,
   so the documented requirement has no owning code path.

3. **Cross-phase-promise enforcement (doc) vs undeclared promise (blueprint) —
   diverged.** `framework-overview.md` states `framework:verify` scans
   `## Phase Contracts` so cross-phase promises name an enforcement layer before
   a downstream phase relies on them. The consent lifecycle is such a promise,
   but `advertising-landing-page.md` carries `consent` only as analytics-plan
   prose, never as a contract row, so the scan never evaluates it. The guarantee
   holds only for promises someone remembered to declare.

## Addendum Log

- 2026-06-05 — Imported from seed `issues/open/consent-lifecycle-gap.md`;
  planning brief seeded and all three Doc/Code Tensions re-resolved against live
  framework surfaces (all confirmed diverged).
- 2026-06-06 — Planning synthesis. Both consultant independent positions, one
  rebuttal round each, and an operator-requested second round judged together.
  All four forks (A: shared `analytics/consent-lifecycle` subroutine; B: mode
  dispatch from `apply-config.md`; C: blocking dual-input gate in
  `verification-gates.json`; D: `## Phase Contracts` rows enforced by the gate)
  resolved with no residual planning fork. Two definitions pinned as settled
  contract wording: the `default: granted` signal mapping (grant
  `analytics_storage`, ad signals denied unless explicitly opted in; named
  follow-up if the schema knob is absent) and gate HALT (a blocking build
  failure, not a degraded ship). Decision finalized; phase awaits approval.
