# Implementation Brief — consent-lifecycle-gap

Imported seed: `issues/open/consent-lifecycle-gap.md`
Planning brief: `issues/open/consent-lifecycle-gap/planning/plan.md`

## Inherited Intent Snapshot

- **Requested change:** Close the framework gap where the `dev-build-astro`
  analytics path emits a Consent Mode v2 deny-default that no code path can ever
  lift, and add a fail-closed verification boundary that catches an open consent
  lifecycle before a build is treated as successful.
- **Execution outcome sought:** The analytics build reads
  `privacy.consent.mode` / `privacy.consent.default`, dispatches the matching
  closure (granted default / banner / CMP listener), and a blocking
  `dev-build-astro` gate fails closed when a `denied` default ships with no
  reachable grant path — all provable with `.claude/`-checkout fixtures.
- **Why this implementation matters now:** A built site can ship analytics
  permanently stuck in the cookieless/denied state — fully "instrumented" yet
  collecting degraded data indefinitely — with no build halt, warning, or
  verification failure.
- **Constraints and exclusions:** Framework-only fix validatable with fixtures
  inside `.claude/`; no consumer-app edits; do not relitigate which consent mode
  a business should pick; do not touch GTM/GA4 apply-mode API behavior or
  Clarity consent gating; legal/privacy posture is out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies
  the issue. Reuse, reshape, or remove existing code when safe instead of
  layering parallel paths.
- **Execution trigger:** Implementation synthesis complete with no residual
  fork; awaiting operator approval to advance to `I-ready` and execute.

## Implementation Scope

All surfaces are `.claude/`-owned. The execution is a framework-contract repair
across five bounded workstreams, not a generated-site feature build or a
consumer-app patch:

1. A new thin, mode-keyed `analytics/consent-lifecycle` subroutine that owns the
   config-driven default mapping and the per-mode closure contract.
2. Mode dispatch from `analytics/apply-config.md` §3 by `privacy.consent.mode`.
3. A blocking, dual-input `verify-consent-lifecycle.js` gate registered in
   `dev-build-astro/verification-gates.json`, asserting the shipped `dist`
   surface.
4. `## Phase Contracts` rows on the **four** scanned analytics-consuming
   blueprints, each naming that gate as the enforcement layer.
5. Reconciliation of `arch-create-analytics-config` so the upstream authoring
   path no longer hardcodes a never-opens `mode: none, default: denied` config
   that the new gate would reject.

**Region model (operator-declared, build-time).** Consent applicability is
region-conditional and is declared by the operator via `privacy.consent.regions`
(enum `[eu, us_ca, uk, br]`, default `[]`)
(`.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`). The
opt-in / opt-out split follows `consent-patterns.md`'s regulatory table: `eu`,
`uk`, `br` require opt-in (deny-first, an opener is mandatory); `us_ca` is
opt-out (a granted default is allowed). Per the schema, `regions: []` means
"apply to all" and is treated as **consent-required everywhere** (GDPR-safe). A
`granted` default with no opener is legal **only** when `regions` is non-empty
and contains no opt-in region; whenever an opt-in region applies (or `regions`
is empty), the build must emit a deny-first default plus a reachable opener, and
the system does not attempt per-visitor geo-detection at build time
(`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`).

## Non-Goals

- Any consumer-app layout edit (the shipped-layout consent flip is evidence, not
  scope).
- The legal/regulatory question of which consent mode a business should use.
- GTM/GA4 apply-mode API behavior changes; Clarity tag-level consent gating.
- A new ad-signal opt-in schema field — recorded as a named follow-up, not built
  here.
- A polished banner component / theming system — `simple_banner` is held to
  `consent-patterns.md`'s minimum, with gate-HALT as the pressure-release valve.
- Runtime per-visitor region branching — Google Consent Mode's `region:[...]`
  parameter and build-time geo-detection are out of scope; region applicability
  is the operator's declared `privacy.consent.regions`, not an inferred audience.

## Deliverables

1. `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`
   (new shared subroutine).
2. Edited `analytics/gtm.md`, `analytics/ga4-direct.md`, `analytics/apply-config.md`
   (consume the shared contract; mode dispatch; deny-AND-reachable assertions).
3. `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` plus
   fixtures under `scripts/fixtures/consent-lifecycle/`, registered blocking in
   `verification-gates.json` and documented in
   `subroutines/phases/verification-gates.md`.
4. One `## Phase Contracts` blocking row on each of the four scanned
   analytics-consuming blueprints, enforced by the gate.
5. Behavioral + wording reconciliation of
   `arch-create-analytics-config/subroutines/prep/analyze-requirements.md` and
   `arch-create-analytics-config/kit/contracts.md` so the no-banner path authors
   a reachable default.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse,
reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **(Resolved → Low) Skill-handoff shape for `analytics_config_path`.** Confirmed
  this turn: `analytics_config_path` is a top-level `inputs` key in the
  `dev-build-astro` skill handoff and is required in the `analytics/apply-config`
  and website-blueprint variants
  (`.claude/skills/dev-build-astro/SKILL.md`). The gate runner resolves
  `${analytics_config_path}` from `handoff.inputs` with an empty-string fallback
  (`.claude/hooks/posttool/posttool-skill.ts`). The dual-input gate is therefore
  fed correctly when analytics is present; the marker-based alternative is not
  needed. Because the key is only conditionally required, non-analytics builds
  hand the gate an empty path — which is why the no-op-pass guard below is
  mandatory, not optional.
- **(High) Strict Phase-Contracts coverage model.** Adding a blocking row
  interacts with `checkUnclassifiedPhases` / `checkDuplicateFailureCodes` /
  `checkArtifactPair`: every phase must stay in exactly one table, failure codes
  must be globally unique across all blueprints, and
  `source_artifact`/`consumer_artifact` must both resolve on disk or both be `-`.
  A careless add fails `framework:verify` on coverage findings unrelated to the
  gate (`.claude/workflow/scripts/contracts-verify.ts`).
- **(High) Gate-vs-arch collision if Workstream 5 is skipped.** The arch skill
  hardcodes `consent_default = "denied"` and authors `mode: none, default: denied`
  on the no-banner path — the exact config the new gate fails. Shipping
  Workstreams 1–4 without 5 makes **every framework-authored no-banner analytics
  build newly fail** the gate. Workstream 5 is load-bearing, not optional
  (`.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`,
  `.claude/skills/arch-create-analytics-config/kit/contracts.md`).
- **(Medium) Static grant-path detection is heuristic.** A `dist` scan that only
  greps banner markup would pass a banner that renders but never calls
  `gtag('consent','update',…)`. The gate must assert the *wiring* (the update
  call / CMP listener), not cosmetic presence.
- **(Medium) `simple_banner` is the scope-creep vector.** Keep it to
  `consent-patterns.md`'s minimum; gate-HALT is the accepted alternative closure.
- **(Medium) `external_cmp` is only partially verifiable.** The gate asserts the
  listener bridge is emitted, not that an external CMP will ever grant.
- **(Medium) Business info cannot decide legal jurisdiction.** The business
  folder has no structured country/jurisdiction field; `goals/audience.md` /
  `customers/segments.md` describe marketing audience, and GDPR applies by
  *visitor* location, not business location. The build-time determination must
  therefore treat business info as a suggestion and require operator
  confirmation, defaulting to deny-first when unknown — never silently inferring
  a grant from audience data.
- **(Low) `.js` vs project `.ts` rule.** The gate fleet is Node-executable `.js`
  spawned by the posttool hook; the "edit `.ts`, never `.js`" rule governs the
  Bun-run hooks/workflow source, not these gate scripts. The new gate is `.js` to
  match every sibling.

## Ordered Execution Structure

Dependency order: the subroutine (1) is the contract the gate (3) verifies and
the dispatcher (2) routes into; the gate must be registered before the blueprint
rows (4) name it; the arch reconciliation (5) must land in the same change so the
gate does not break framework-authored builds. Execute 1 → 2 → 3 → 5 → 4, with 5
landing before 4's `framework:verify` run.

### Workstream 1 — Shared `analytics/consent-lifecycle` subroutine

- [x] Create
      `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`
      as a thin, mode-keyed contract surface following the existing analytics
      subroutine shape (Purpose / Inputs / Process / Output / Validation / HALT /
      Notes). New file justified: no existing analytics primitive owns shared
      consent emission.
- [x] Inputs: `project_path`, parsed `analytics_config`, `privacy.consent.mode`,
      `privacy.consent.default`, `privacy.consent.regions`, provider context.
- [x] Region gate (precedes the default mapping): compute "consent required" =
      `regions` is empty (apply to all) OR `regions` contains any opt-in region
      (`eu`, `uk`, `br`). When consent is required, a `granted` default with no
      opener is not emittable — the subroutine HALTs to the closure contract
      (deny-first + opener). A `granted` default is only honored when `regions`
      is non-empty and lists no opt-in region (e.g. `us_ca` opt-out only).
- [x] Signal mapping (applied after the region gate): `default: granted` →
      `analytics_storage: granted`, ad signals (`ad_storage`, `ad_user_data`,
      `ad_personalization`) `denied`; `default: denied` → all four `denied`
      (deny-first preserved).
- [x] Record the absent ad-signal opt-in field as a named follow-up; do not
      invent a schema field or a blanket grant
      (`.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`).
- [x] Define per-mode closure obligations for `none`, `simple_banner`,
      `external_cmp`, and the HALT wording for a `denied` default with no
      reachable grant path.
- [x] Remove the byte-for-byte duplicated `gtag('consent','default',…)` block
      from `analytics/gtm.md` (lines 62-67) and `analytics/ga4-direct.md`
      (lines 68-73); both consume the shared default/update contract.
- [x] Preserve provider-specific behavior: GTM dataLayer ordering / load, GA4
      direct load, SPA page-view tracking, custom-event delegation, env vars,
      layout injection, noscript fallback.
- [x] Narrow any provider "grant consent" example that shows a full ad-signal
      grant to analytics-only (verify the gtm/ga4 grant blocks rather than
      assuming).

### Workstream 2 — Mode dispatch from `apply-config.md` §3

- [x] Extend `analytics/apply-config.md` §3 to dispatch in two dimensions:
      provider by `container.type`, consent closure by `privacy.consent.mode`,
      routing into `analytics/consent-lifecycle`.
- [x] `none` → default per `privacy.consent.default`, no banner — valid only
      when the region gate says consent is not required; `mode: none` with a
      consent-required region (or `regions: []`) and a `granted`/unreachable
      default is a misconfiguration the gate fails.
- [x] `simple_banner` → deny-first default + banner UI + accept/reject +
      `gtag('consent','update',…)` + cookie/localStorage restore, at
      `consent-patterns.md`'s minimum (no theming system).
- [x] `external_cmp` → dataLayer `consent_update` listener bridge per
      `consent-patterns.md`.
- [x] Convert the §4 "requires additional implementation" caveat into the owned,
      dispatched step.

### Workstream 3 — Blocking gate `verify-consent-lifecycle.js`

- [x] Author `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`
      as Node CommonJS matching the sibling convention (`console.error` findings,
      `console.log` status token, `process.exit(0|1)`, `--self-test`), like
      `scripts/verify-markdown-leak.js`.
- [x] Parse args in the fleet convention: `${project_path}` as the bare leading
      positional, `--analytics-config-path ${analytics_config_path}` as a flag.
      Load the config with the repo's existing `js-yaml`.
- [x] Assert against the **shipped `dist/**/*.html`** inline scripts (the
      `is:inline` consent block renders verbatim into the head — the same "what
      shipped" surface markdown-leak and h1-meta scan). Source
      `src/components/Analytics.astro` is a diagnostic aid, not the blocking
      surface.
- [x] **Tri-state config contract (merged):**
      - empty `analytics_config_path` **and** no Analytics output in `dist` →
        **pass** (no lifecycle to verify; non-analytics build).
      - Analytics output present **but** `analytics_config_path` empty/missing →
        **fail** with a missing-config failure code (do not silently pass an
        instrumented-but-unverifiable build).
      - config present + output present → run the mode/default assertions.
- [x] Region-aware assertions (the gate reads `privacy.consent.regions`):
      compute "consent required" = `regions` empty OR contains any opt-in region
      (`eu`/`uk`/`br`). When consent is required, a `granted` default OR a
      `denied` default with no reachable opener → **fail** (this is the
      never-opens / over-grant case). When consent is not required (`regions`
      non-empty and opt-out-only, e.g. `us_ca`), `mode: none, default: granted`
      is allowed and must yield `analytics_storage: granted`.
- [x] Mode/default assertions: `denied` default with no mode-appropriate grant
      wiring (no `gtag('consent','update'` for `simple_banner`, no
      `consent_update` listener for `external_cmp`) → **fail**;
      `mode: none, default: granted` not yielding `analytics_storage: granted`
      (where allowed by the region gate) → **fail**. Assert wiring, not cosmetic
      markup.
- [x] Register in `verification-gates.json`: `blocking: true`,
      `"phases": ["development"]`, args
      `["${project_path}", "--analytics-config-path", "${analytics_config_path}"]`.
- [x] Document the gate and its report row in
      `subroutines/phases/verification-gates.md`.
- [x] Replace the deny-side-only assertions in `apply-config.md` §4 and the
      provider Validation lists with deny-AND-reachable-grant assertions where
      the mode requires it.
- [x] Add fixtures under `scripts/fixtures/consent-lifecycle/`:
      `simple_banner/denied` (pass + fail), `external_cmp/denied` (pass + fail),
      `none/granted` (pass + fail), `none/denied`, plus a no-config/no-analytics
      pass case and an analytics-output/missing-config fail case. Add region
      fixtures: `none/granted` with `regions: [us_ca]` (opt-out → pass),
      `none/granted` with `regions: [eu]` (opt-in → fail), and `none/granted`
      with `regions: []` (apply-to-all → fail). Wire into `--self-test`.

### Workstream 4 — Bind the promise on the four scanned blueprints

- [x] Read the existing `## Phase Contracts` table of each scanned
      analytics-consuming blueprint before editing:
      - `.claude/workspaces/website/blueprints/national-brand-website.md`
      - `.claude/workspaces/website/blueprints/local-business-website.md`
      - `.claude/workspaces/website/blueprints/ecommerce-website.md`
      - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- [x] Add one blocking row per blueprint: `enforced_by: skill-gate-script`,
      `blocks_at_kind: skill-gate-script`, evidence
      `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`, a
      **globally unique `failure_code`** in the blueprint's local family (the
      landing-page family is `<CODE>-LAND-0NN`), real `produced_by`/`consumed_by`
      phase names, and resolvable (or `-`/`-`) artifact cells — without
      over-classifying any existing phase.
- [x] Map the architecture deliverable's "consent banner displays and functions
      correctly" checklist item to the gate as its enforcement layer.
- [x] Run `bun run contracts:verify` and confirm zero new coverage findings.

### Workstream 5 — Reconcile `arch-create-analytics-config` (load-bearing)

Region determination is authored here, in
`arch-create-analytics-config/subroutines/prep/analyze-requirements.md`. Step 0c
already asks the operator a consent question and maps the answer to `regions`
(`analyze-requirements.md:132-149`), and Step 2 reads `consent_regions`
(`analyze-requirements.md:199-218`) — but Step 2 then **hardcodes**
`consent_default = "denied"` regardless of the answer
(`analyze-requirements.md:214-215`), so even the "US-only / No banner" choice
ships a never-opens config. The reconciliation makes the determination
business-info-seeded, operator-confirmed, and default-from-region.

- [x] **Seed the region determination from business info first.** Before the
      operator prompt, read the available business signals under
      `/.spec/shared/business/` — `business/info.md`, `goals/audience.md`,
      `customers/segments.md`, and any local service-area/address — to propose a
      jurisdiction set. There is no structured country/jurisdiction field today,
      and these signals describe *marketing* audience, not *legal* data
      jurisdiction, so they only pre-fill a suggestion (never auto-decide). Skills
      discover these via `_shared/business-data-discovery.md`.
- [x] **Reframe Step 0c to ask where the client operates / which jurisdictions
      apply**, pre-filled with the business-info suggestion, and require explicit
      operator confirmation. Consent jurisdiction is a legal determination the
      operator owns; the system advises. Keep using `AskUserQuestion` (the
      existing Step 0c pattern).
- [x] **Derive `mode` and `default` from the confirmed region set** in Step 2,
      replacing the hardcoded `consent_default = "denied"`
      (`analyze-requirements.md:214-215`): any opt-in region (`eu`/`uk`/`br`) →
      `mode: simple_banner`/`external_cmp` + `default: denied` + a reachable
      opener; opt-out-only (`us_ca`) or an explicit no-consent declaration →
      `mode: none` + `default: granted` (analytics_storage-only). This makes
      upstream consistent with `consent-patterns.md`'s "none/granted → analytics
      runs immediately" and stops the framework authoring the config the new gate
      rejects.
- [x] **Resolve the `regions: []` overloading fail-closed.** The schema says
      `[]` = "apply to all" (`config-schema.yaml:124`) while Step 0c maps the
      "No / US-only" answer to `regions: []` (`analyze-requirements.md:149`) —
      two contradictory meanings. Resolve so an unknown/empty determination is
      treated as **consent-required (deny-first)**, and the no-consent answer
      writes an explicit opt-out/US marker (or `default: granted`) rather than an
      empty array, so the build can tell the two apart.
- [x] Update the schema-description text, the validation checklist
      (`Consent default is "denied"`), and the §"Consent default ALWAYS denied"
      comment so they no longer assert always-denied.
- [x] In `arch-create-analytics-config/kit/contracts.md`, update the Config File
      Rules so `privacy.consent.default` may be `granted` only for
      no-consent-required (opt-out-only) analytics, with analytics-only grant
      semantics; keep the deny-first rule for banner/CMP modes and for the
      unknown/empty case.
- [x] Leave Clarity consent gating unchanged. Leave ad-signal opt-in schema
      expansion as a named follow-up.

### Verification / preservation

- [x] `node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js --self-test`
      — all pass/fail fixtures behave, including the tri-state config cases.
- [x] `bun run contracts:verify` — zero new coverage findings from the four rows.
- [x] `bun run hooks:typecheck` unaffected (gate is `.js`; verify no TS surface
      regressed).
- [x] `bun issues/.scripts/lifecycle.ts --self-test`.
- [x] Grep proof that `gtm.md` / `ga4-direct.md` no longer hardcode all-denied
      as the only consent default.
- [x] Do not alter `container.type` dispatch for non-consent paths; keep the
      GDPR-safe deny-first default for `simple_banner`.
- [x] `git --no-pager diff` touches only issue-approved `.claude` surfaces and
      the required issue artifacts.
- [x] No consumer-app remediation; fixtures only.

## Review Addendum

Implementation QA pass completed on 2026-06-06.

- [x] QA verified the shared `analytics/consent-lifecycle` contract is the
      provider-owned consent authority; static provider-local default blocks were
      removed from `analytics/gtm.md` and `analytics/ga4-direct.md`.
- [x] QA verified the gate's grant-path detector accepts compact and spaced
      `gtag('consent', 'update', ...)` spellings; pass fixtures cover compact
      calls.
- [x] QA reran
      `node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js --self-test`.
- [x] QA reran `bun run contracts:verify`; it still fails on pre-existing image
      artifact rows only. No consent-lifecycle row findings were reported.
- [x] QA reran `git --no-pager diff --check`; no whitespace errors, only normal
      LF/CRLF warnings.

Residual risk: `bun run contracts:verify` is not globally green because of
pre-existing image coverage artifact rows in the four edited blueprints. This
implementation did not change those rows; the new consent lifecycle rows use
`-`/`-` artifacts and do not introduce new Phase Contracts findings.

### Review - Claude

- Last review date: 2026-06-06
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-checked the external-CMP repair commit (`6ef82555`). All three
  findings are verified fixed against live code: arch HALTs `mode: none` under
  consent-required; `blockHasSignal` is spacing/quote-tolerant; and `hasCmpBridge`
  now brace-matches an `addEventListener('consent_update', ...)` block and requires
  `gtag('consent','update',...)` inside it, with a cosmetic-marker fixture that
  fails as expected. Self-test green. No open findings.

#### Fix Checklist
- [x] **Arch can still author the never-opens config via the explicit-mode
      branch.** `arch-create-analytics-config/subroutines/prep/analyze-requirements.md:222-227`
      honors `analytics_requirements.consent.mode` unconditionally, so an explicit
      `mode: none` combined with a consent-required region (any opt-in region or
      `regions: []`) still derives `default: denied` (`:230-231`) → authors
      `mode: none, default: denied`, the exact config Workstream 5 exists to stop
      the framework from writing. The normal Step 0c flow does not set `mode`, and
      the build gate catches the result fail-closed, but the upstream authoring
      path is the Workstream 5 contract.
  - [x] When `consent_required` is true, force a closed mode (`simple_banner`
        default, `external_cmp` when explicitly selected) or HALT on an explicit
        `mode: none` conflict, rather than honoring `mode: none`.
  - [x] Add grep/fixture proof that opt-in and unknown/empty regions cannot
        author `mode: none, default: denied`.
- [x] **Default-block signal matcher is cosmetic-spacing fragile.**
      `dev-build-astro/scripts/verify-consent-lifecycle.js:76-80` (`blockHasSignal`)
      matches each signal by exact substring (`'signal': 'value'` / `"signal":
      "value"`), one fixed spacing and quote form only — even though the sibling
      `CONSENT_UPDATE_PATTERN` (`:8`) was already hardened. A compact,
      extra-spaced, or unquoted-key consent default object (valid JS the tolerant
      `findConsentDefaultBlocks` regex at `:67` still locates) would be falsely
      reported as missing its signals and false-fail a correct build.
  - [x] Replace the exact substrings in `blockHasSignal` with a per-signal
        matcher tolerant of arbitrary spacing and quoted/unquoted keys.
  - [x] Add a self-test fixture covering a compact-formatted consent default
        block. (Satisfied by converting `none-granted-us-ca-pass` to the compact
        unquoted-key form, which false-fails under the old matcher.)
- [x] **`external_cmp` listener-bridge assertion can false-pass.**
      `dev-build-astro/scripts/verify-consent-lifecycle.js:98-102` (`hasCmpBridge`)
      checks two independent tokens over the whole document — `content.includes('consent_update')`
      AND a `gtag('consent','update',…)` call anywhere — without proving the update
      call is registered as a listener for the CMP `consent_update` event. A build
      with a cosmetic `consent_update` mention (comment/string) plus an
      unconditional `gtag('consent','update',…)` passes the bridge assertion
      falsely, defeating the `external_cmp` lifecycle gate. Independently confirmed
      against live code; corroborates Codex's re-check entry in `## Addendum Log`,
      which logged the finding but did not refresh `### Review - Codex` or transition
      the state.
  - [x] Tighten `hasCmpBridge` to require the `gtag` consent update to be wired to
        a `consent_update` listener registration (e.g. `addEventListener('consent_update', …)`
        or the equivalent CMP listener form), not two decoupled token checks.
  - [x] Add a false-pass fixture: cosmetic `consent_update` text plus an unrelated
        unconditional consent update call must FAIL the gate.

Non-blocking observations (no fix required):
- The Workstream 4 sub-item "map the architecture deliverable's `consent banner
  displays and functions correctly` checklist item to the gate" references a
  string that does not exist anywhere in `.claude/`; the real enforcement binding
  (the four blueprint `## Phase Contracts` rows) is in place, so nothing is lost —
  the checked box simply has no target.
- The four consent rows reuse the `analytics-config -> development-data-extraction`
  boundary (shared with the sibling `*-analytics-data-handoff` row). It is
  `contracts:verify`-clean and defensible, but the boundary is a proxy for a gate
  that actually enforces at the `development` phase against shipped `dist`.

### Review - Codex

- Last review date: 2026-06-06
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent re-check verified the expression-bodied listener repair.
  The listener matcher now bounds candidate blocks to the
  `addEventListener(...)` call, so a later unrelated grant function body cannot
  satisfy the simple-banner accept predicate. No open findings.

#### Fix Checklist
- [x] `dev-build-astro/scripts/verify-consent-lifecycle.js` must assert the
      `simple_banner` accept wiring, not only the presence of any
      `gtag('consent', 'update', ...)` call and any persistence token somewhere
      in the shipped HTML.
  - [x] Harden the `simple_banner` predicate so it passes only when a
        mode-appropriate accept/click handler block, or equivalent banner accept
        wiring, contains consent persistence and a Consent Mode update that
        grants `analytics_storage`.
  - [x] Add a failing self-test fixture where `localStorage`/`analytics_consent`
        appears and an unconditional `gtag('consent', 'update', ...)` call runs
        without accept-handler wiring; the fixture must fail the gate.
  - [x] Preserve the existing positive `simple_banner-denied-pass`,
        `external_cmp-denied-pass`, and `external_cmp-cosmetic-marker-fail`
        coverage.
  - [x] Tighten the listener-block extraction so an expression-bodied
        `addEventListener('click', () => ...)` cannot satisfy the banner accept
        predicate by borrowing a later unrelated function body that persists
        `granted` and calls `gtag('consent', 'update', ...)`.
  - [x] Add a failing self-test fixture for that expression-bodied false-pass
        shape; it should fail until the grant update is actually wired to the
        click listener or equivalent accept handler.

### QA Repair Review - Codex

- Last review date: 2026-06-06
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: The simple banner verifier now requires a qualifying listener block
  inside the matched `addEventListener(...)` call. The expression-bodied
  false-pass fixture fails, and the existing positive simple-banner and external
  CMP behavior is preserved.

#### Verification

- [x] `node .claude\skills\dev-build-astro\scripts\verify-consent-lifecycle.js --self-test`
      passed, including `simple_banner-cosmetic-marker-fail`.
- [x] Direct `simple_banner-cosmetic-marker-fail` run failed as expected.
- [x] Direct `simple_banner-denied-pass`, `external_cmp-denied-pass`, and
      `external_cmp-cosmetic-marker-fail` runs preserve the required pass/fail
      behavior.
- [x] A direct reject-only simple banner fixture fails when a click listener
      persists `denied` and updates all Consent Mode signals to `denied`.
- [x] `node .claude\skills\dev-build-astro\scripts\verify-consent-lifecycle.js --self-test`
      passed, including `simple_banner-expression-listener-fail`.
- [x] Direct `simple_banner-expression-listener-fail` run failed as expected.
- [x] Direct `simple_banner-denied-pass` and `external_cmp-denied-pass` runs
      still pass after the listener extraction repair.

## Regression Checklist

- [x] A non-analytics development build (empty `analytics_config_path`, no
      Analytics output) passes the gate — the no-op-pass guard holds and the gate
      does not block consent-free builds.
- [x] An analytics build whose handoff drops the config path fails with the
      missing-config code rather than silently passing.
- [x] Existing `verification-gates.json` gates and their `${project_path}`
      interpolation are unchanged in shape.
- [x] GTM/GA4 provider behavior (load order, SPA tracking, env vars, noscript)
      is byte-identical apart from the consent-default removal.
- [x] No existing blueprint phase is moved between contract tables; no duplicate
      failure code is introduced.
- [x] Framework-authored opt-out-only (e.g. `us_ca`) no-banner builds author a
      reachable `default: granted` and pass the gate.
- [x] Framework-authored opt-in (`eu`/`uk`/`br`) builds author `mode: simple_banner`
      /`external_cmp` + deny-first + opener and pass the gate.
- [x] A `simple_banner` handler that only persists a rejected/denied choice and
      never grants `analytics_storage` fails the gate.
- [x] An unknown/empty region determination produces a deny-first config (not a
      silent grant) — fail-closed.
- [x] The reframed Step 0c pre-fills from business info but still requires
      explicit operator confirmation; a skipped/unknown answer defaults to
      deny-first rather than guessing a grant.

## Rollout Notes

The arch reconciliation (Workstream 5) and the gate (Workstream 3) must land in
the same change: the gate makes a never-opens config a hard failure, and the
arch fix is what stops the framework from authoring that config. Landing the gate
first would red-flag every existing no-banner build. The four blueprint rows
(Workstream 4) must land after the gate is registered so `enforced_by` resolves.

## Done Means

The analytics build path can no longer emit a consent gate guaranteed never to
open: the default is config-driven with a deliberate analytics-only grant
mapping, the closure is dispatched and owned by one shared subroutine, a blocking
`dev-build-astro` gate fails closed on an open consent lifecycle (asserting the
shipped `dist` surface), the cross-phase promise is declared on all four scanned
analytics-consuming blueprints and enforced by that gate, and the upstream arch
authoring path no longer hardcodes the never-opens config — all provable with
framework fixtures, no consumer-app edits.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md` (handoff inputs; confirms
  `analytics_config_path` is a skill-level input)
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` (sibling gate
  convention)
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`
  (Step 0c operator consent prompt; Step 2 region/default derivation)
- `.claude/skills/arch-create-analytics-config/kit/contracts.md`
- `.claude/skills/_shared/business-data-discovery.md` (how skills discover
  `/.spec/shared/business/` inputs)

### Documentation

- `.claude/docs/framework-overview.md` (`## Verification`, `framework:verify` /
  `## Phase Contracts`)
- `.claude/docs/validation.md` (layered validation; skill-specific
  verification-gate scripts as layer 10)

### Workflow

- `.claude/workflow/scripts/contracts-verify.ts` (`discoverBlueprints` scans
  every `.claude/workspaces/*/blueprints/*.md`; `skill-gate-script` predicate)

### Hooks

- `.claude/hooks/posttool/posttool-skill.ts` (gate `${var}` arg interpolation
  from `handoff.inputs`, empty-string fallback)

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts`, `issues/config.yaml` (lifecycle law /
  configuration).

## Doc/Code Tensions

1. **Config-driven default (doc) vs hardcoded `denied` (code) — diverged.**
   `consent-patterns.md` documents `mode: none, default: granted` → "Analytics
   runs immediately," but `gtm.md` / `ga4-direct.md` hardcode all four signals to
   `denied` and read neither `privacy.consent.mode` nor `privacy.consent.default`.

2. **Build gate (new) vs upstream arch authoring (code) — diverged, load-bearing.**
   `arch-create-analytics-config/subroutines/prep/analyze-requirements.md`
   hardcodes `consent_default = "denied"` regardless of mode and the no-banner
   path resolves to `mode: none, default: denied`; `kit/contracts.md` reasserts
   "Consent default MUST be denied". This is the exact config the new gate is
   designed to fail, so the gate and the upstream authoring path collide unless
   Workstream 5 lands with the gate.

3. **Skill-handoff input (doc) vs gate dependency — confirmed.**
   `dev-build-astro/SKILL.md` declares `analytics_config_path` as a top-level
   `inputs` key and required in the `analytics/apply-config` and website-blueprint
   variants; `posttool-skill.ts` resolves `${analytics_config_path}` from
   `handoff.inputs` with an empty-string fallback. The dual-input gate is fed
   correctly when analytics is present, and the empty-string fallback for
   non-analytics builds is what makes the no-op-pass guard necessary. The
   marker-based alternative is not needed.

4. **Cross-phase-promise enforcement (doc) vs undeclared promise (blueprint) —
   diverged.** `framework-overview.md` says `framework:verify` scans
   `## Phase Contracts` so cross-phase promises name an enforcement layer; all
   four scanned analytics-consuming blueprints currently carry consent only as
   plan prose, never as a contract row, so the scan has nothing to evaluate.

5. **`regions: []` means two opposite things — diverged.** The schema says
   `regions: []` = "apply to all" (consent everywhere)
   (`config-schema.yaml:124`), but `analyze-requirements.md` Step 0c maps the
   "No / US-only" operator answer to `{required: false, regions: []}`
   (`analyze-requirements.md:149`). The build cannot distinguish "US-only, grant
   is fine" from "applies everywhere, must deny" from the empty array alone.
   Workstream 5 resolves this fail-closed (unknown/empty → deny-first; the
   no-consent answer writes an explicit marker).

6. **Operator answer (doc) vs hardcoded denied (code) — diverged.** Step 0c asks
   the operator and records the consent choice, but Step 2 then sets
   `consent_default = "denied"` unconditionally
   (`analyze-requirements.md:214-215`), so the operator's "US-only / no banner"
   answer still yields a never-opens config. Also note the final `privacy.consent`
   schema carries only `mode`/`default`/`regions` — the intermediate
   `consent.required` boolean is dropped before the build sees it, so the build
   must infer consent-requirement from `regions` (per the resolved rule above).

7. **Region-derived mode (plan) vs explicit `mode` preservation (code) -
   confirmed after repair.** Workstream 5 requires any opt-in or unknown/empty
   region to author `simple_banner`/`external_cmp` plus `default: denied` and a
   reachable opener. `analyze-requirements.md` now checks `consent_required`
   before preserving an explicit mode, HALTs on explicit `mode: none`, preserves
   explicit `external_cmp`, defaults consent-required regions to
   `simple_banner`, and derives `default: denied` from reachable lifecycle modes.

8. **External CMP listener bridge (contract) vs gate predicate (code) -
   confirmed after repair.** `analytics/consent-lifecycle.md` requires
   `external_cmp` to emit a bridge that listens for a CMP/dataLayer
   `consent_update` event and forwards it to `gtag('consent', 'update', ...)`.
   `verify-consent-lifecycle.js` now requires an
   `addEventListener('consent_update', ...)` listener block containing the
   Consent Mode update call, and the cosmetic-marker false-pass fixture fails.

9. **Simple banner accept wiring (contract) vs gate predicate (code) -
   confirmed after repair.** `analytics/consent-lifecycle.md` requires
   `simple_banner` to emit accept/reject controls, consent persistence, and
   `gtag('consent', 'update', ...)` when the user accepts.
   `verify-consent-lifecycle.js` now requires a click listener block containing
   persistence, the Consent Mode update call, and `analytics_storage: granted`;
   the unconditional-update, reject-only, and expression-bodied listener
   false-pass fixtures fail. The shared listener matcher now bounds candidate
   callback blocks to the matched `addEventListener(...)` call, so a later
   unrelated grant function body cannot satisfy the accept predicate.

## Addendum Log

- 2026-06-05 — Placeholder implementation brief created during seed import.
- 2026-06-06 — Implementation synthesis. Both independent positions plus both
  rebuttal addendums judged together. Positions converged on the four planning
  workstreams; synthesis absorbed the rebuttal deltas: (a) the blueprint bind set
  is **four**, not three (`landing-pages/advertising-landing-page.md` IS scanned
  by `discoverBlueprints` and routes analytics-config); (b) added a fifth,
  load-bearing workstream reconciling `arch-create-analytics-config` so the
  upstream no-banner path authors a reachable `default: granted` instead of the
  hardcoded never-opens `mode: none, default: denied`; (c) merged the no-op-pass
  guard into a tri-state config contract (no config + no output → pass; output +
  missing config → fail; config + output → assert); (d) confirmed via
  `dev-build-astro/SKILL.md` that the skill handoff carries `analytics_config_path`,
  resolving the open grounding item in favor of the dual-input gate and retiring
  the marker-based alternative; (e) the gate asserts the shipped `dist` surface
  (both consultants converged), with source inspection as a diagnostic; (f)
  aligned the arg convention to the existing fleet (positional `project_path`).
  No residual fork; phase awaits operator approval to advance to `I-ready`.
- 2026-06-06 — Operator approved, and added the region constraint: consent
  applicability is region-conditional ("non-US traffic only"; banner consent is
  optional per country). Operator chose the **build-time, operator-declared**
  region model (over runtime per-region Consent Mode or both). Folded through:
  subroutine + gate now read `privacy.consent.regions` (opt-in `eu`/`uk`/`br` →
  deny-first + opener mandatory; opt-out `us_ca` → granted allowed; empty/unknown
  → deny-first, fail-closed); region fixtures added. Grounding found the arch
  Step 0c already asks the operator (`analyze-requirements.md:132-149`) but Step 2
  hardcodes `consent_default = "denied"` (`:214-215`) and `regions: []` is
  overloaded (schema "apply to all" vs arch "US-only") — both recorded as
  Doc/Code Tensions 5–6. Per operator instruction, Workstream 5 now: seeds the
  region determination from `/.spec/shared/business/` business info (no structured
  jurisdiction field exists — audience/segments only suggest, never decide),
  reframes Step 0c to ask where the client operates pre-filled with that
  suggestion, requires explicit operator confirmation, derives `mode`/`default`
  from the confirmed regions, and resolves the `regions: []` ambiguity
  fail-closed.
- 2026-06-06 - Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5
  Codex. Addendum authored by: Codex. Contract review found two required fixes:
  consent-required regions can still preserve explicit `mode: none`, and the
  consent gate's default-signal matcher is formatting-sensitive. Issue routed to
  C-fix.
- 2026-06-06 - Review - Claude. Checked by agent: Claude. Checker LLM: Claude
  Opus 4.8 (claude-opus-4-8). Addendum authored by: Claude. Independent contract
  review against live code (ran the gate `--self-test`, `contracts:verify`, and
  `hooks:typecheck`; diffed all 40 changed files). Confirmed both of Codex's
  findings are real and open: the arch explicit-mode branch
  (`analyze-requirements.md:222-227`) still authors `mode: none, default: denied`
  for an explicit `mode: none` with a consent-required region, and
  `verify-consent-lifecycle.js` `blockHasSignal` (`:76-80`) exact-matches signal
  spacing/quoting while only the update matcher was hardened. The other four
  workstreams verified sound (provider-drift removal, dispatcher, gate
  registration, `reference-index` rows, zero new `contracts:verify` findings).
  Held the composed state at C-fix.
- 2026-06-06 - QA Repair Review - Codex. Checked by agent: Codex. Checker LLM:
  GPT-5 Codex. Addendum authored by: Codex. Verified both Claude and Codex
  C-fix checklists against the dirty repair patch and marked the completed items.
  Re-ran the consent lifecycle self-test, hooks typecheck, lifecycle self-test,
  diff check, and contracts verification; only the known pre-existing image
  artifact rows remain outside this issue.
- 2026-06-06 - Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5
  Codex. Addendum authored by: Codex. Re-check found one required fix: the
  external CMP verifier can false-pass cosmetic `consent_update` text plus an
  unrelated consent update call without proving the listener bridge. Issue
  routed to C-fix.
- 2026-06-06 - Review - Claude. Checked by agent: Claude. Checker LLM: Claude
  Opus 4.8 (claude-opus-4-8). Addendum authored by: Claude. Re-checked the repair
  commit `4d65a2b4`: independently verified both original C-fix findings are fixed
  (arch HALT on `mode: none` under consent-required + reachable-mode default
  derivation; spacing/quote-tolerant `blockHasSignal` + compact unquoted-key
  `us-ca-pass` regression fixture; gate self-test green, `hooks:typecheck` exit 0).
  Independently confirmed Codex's re-check finding: `hasCmpBridge`
  (`verify-consent-lifecycle.js:98-102`) asserts the listener bridge with two
  decoupled token checks and can false-pass. Recorded it as an open item in the
  Review - Claude subsection. Control-root state is already C-fix (the prior Codex
  re-check transitioned it but did not refresh its subsection Fix Checklist);
  composed target C-fix equals current phase, so this is a no-write hold.
- 2026-06-06 - QA Repair Review - Codex. Checked by agent: Codex. Checker LLM:
  GPT-5 Codex. Addendum authored by: Codex. Verified the external CMP C-fix repair
  against both Claude and Codex open checklist items. `hasCmpBridge` now requires
  an `addEventListener('consent_update', ...)` listener block with a consent update
  call, `external_cmp-cosmetic-marker-fail` fails as expected, and the existing
  positive external CMP fixture still passes. Re-ran the consent lifecycle
  self-test, hooks typecheck, lifecycle self-test, diff check, and contracts
  verification; only the known pre-existing image artifact rows remain outside
  this issue.
- 2026-06-06 - Review - Claude. Checked by agent: Claude. Checker LLM: Claude
  Opus 4.8 (claude-opus-4-8). Addendum authored by: Claude. Re-checked the
  external-CMP repair commit `6ef82555`: independently verified the new
  `hasCmpBridge` brace-matches an `addEventListener('consent_update', ...)` block
  and requires `gtag('consent','update',...)` inside it, and that the new
  `external_cmp-cosmetic-marker-fail` fixture fails the gate while the positive
  fixture still passes (self-test green). All three findings are now resolved;
  no open items across any reviewer subsection. Refreshed my own subsection to
  merge-ready (a prior repair pass had altered its verdict prose/metadata beyond
  the box-check lane; corrected here). Control-root state is C-ready and composed
  target is merge-ready, so recorded merge-ready awaiting operator approval and
  held without a transition.
- 2026-06-06 - Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5
  Codex. Addendum authored by: Codex. Contract review verified the external CMP
  repair but found one required fix: the `simple_banner` verifier can false-pass
  a persistence token plus an unconditional consent update call without proving
  the update is wired to user acceptance. Issue routed to C-fix.
- 2026-06-06 - QA Repair Review - Codex. Checked by agent: Codex. Checker LLM:
  GPT-5 Codex. Addendum authored by: Codex. Verified the simple-banner dirty
  repair patch. The new unconditional-update fixture fails and existing
  simple-banner/external-CMP pass/fail fixtures are preserved, but QA found a
  remaining false-pass: a reject-only click listener with persistence and
  `gtag('consent', 'update', ...)` setting `analytics_storage: denied` exits 0,
  so the reachable grant-path contract remains open.
- 2026-06-06 - QA Follow-up Repair - Codex. Checked by agent: Codex. Checker LLM:
  GPT-5 Codex. Addendum authored by: Codex. Repaired the QA-found reject-only
  false-pass by requiring the simple-banner click listener block to include
  `analytics_storage: granted`; added `simple_banner-reject-only-fail` and
  verified it fails while the positive simple-banner and external-CMP fixtures
  remain intact.
- 2026-06-06 - Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5
  Codex. Addendum authored by: Codex. Re-check verified the reject-only repair
  but found one remaining `simple_banner` false-pass: an expression-bodied click
  listener can be followed by an unrelated granting function body, and the
  listener matcher accepts that later block as if it were the wired accept
  handler. Issue routed to C-fix.
- 2026-06-06 - QA Repair Review - Codex. Checked by agent: Codex. Checker LLM:
  GPT-5 Codex. Addendum authored by: Codex. Verified the expression-bodied
  listener repair. `hasListenerBlock` now bounds candidate callback blocks to
  the matched `addEventListener(...)` call, `simple_banner-expression-listener-fail`
  fails as expected, and the positive simple-banner and external-CMP fixtures
  still pass. All open Codex fix checklist items are verified.
- 2026-06-06 - Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5
  Codex. Addendum authored by: Codex. Independent contract review of commit
  `bd61dab7` found no issues. Verified the expression-bodied listener
  false-pass fixture fails, positive simple-banner and external-CMP fixtures
  pass, no reviewer subsection has unchecked required-fix items, and the
  control-root state remains C-ready. Recorded merge-ready awaiting operator
  approval.
