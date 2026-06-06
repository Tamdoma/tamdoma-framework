# Position

The planning decision is sound and buildable, and a live-code grounding pass
this turn confirms its four pillars are all reachable against real extension
points — but three concrete implementation realities sharpen (and in one place
correct) the planning brief. This independent position turns the approved
decision into an execution plan and pins those three realities.

**Confirmed buildable as decided.**

1. The duplicated `denied` block is byte-for-byte identical in
   `analytics/gtm.md` (lines 62-67) and `analytics/ga4-direct.md` (lines 68-73);
   both hardcode all four signals to `denied` and read neither
   `privacy.consent.mode` nor `privacy.consent.default`
   (`.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`,
   `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`). A
   shared `analytics/consent-lifecycle` subroutine is the correct DRY home.
2. `apply-config.md` §3 dispatches only on `container.type`; consent mode never
   selects a path, and §4 / the provider Validation lists assert only that the
   `denied` default *exists*
   (`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`).
3. `skill-gate-script` is a first-class `enforced_by` value with a working
   cross-check matrix, so Fork D's Phase-Contract binding is real, not
   aspirational (`.claude/workflow/scripts/contracts-verify.ts`).

**Three realities the implementation must absorb.**

- **Reality A — the ad-signal opt-in knob does not exist in the schema today.**
  `privacy.consent` carries exactly three fields: `mode`, `default`, `regions`
  (`.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`). There
  is no field that could authorize ad-signal grants. This *resolves* planning
  pinned-definition-1 to its first branch with no ambiguity: `default: granted`
  grants `analytics_storage` only; `ad_storage` / `ad_user_data` /
  `ad_personalization` stay `denied`; a blanket ad grant is structurally
  impossible without a schema change, so it is a named follow-up, explicitly
  **not** in scope here. No new HALT path is needed for the normal flow — the
  deny-by-default ad posture is simply preserved.

- **Reality B — the dual-input gate is feasible but conditionally fed.** The
  gate runner resolves `${analytics_config_path}` from `handoff.inputs[key]`
  and falls back to an empty string when the key is absent
  (`.claude/hooks/posttool/posttool-skill.ts:46-63`). Gates fire at the
  `dev-build-astro` *skill* posttool against the skill-level handoff, not the
  `analytics/apply-config` subroutine inputs. So a build that ships no analytics
  config (or where the skill handoff omits the key) hands the gate an empty
  path. The gate therefore must **no-op to pass when `analytics_config_path` is
  empty or the project emits no Analytics component** — otherwise it blocks
  every non-analytics build. Fail-closed applies only once a consent lifecycle
  is actually present.

- **Reality C — the Phase-Contracts target in the brief is not scanned, and the
  row model is strict.** `contracts-verify.ts` discovers blueprints only under
  `.claude/workspaces/*/blueprints/*.md`
  (`.claude/workflow/scripts/contracts-verify.ts`, `discoverBlueprints`); the
  brief's `landing-pages/blueprints/advertising-landing-page.md` is outside that
  set, so a row added there would be invisible to `framework:verify`. The
  analytics-config-consuming blueprints that *are* scanned are the three under
  `.claude/workspaces/website/blueprints/` (`local-business-website.md`,
  `national-brand-website.md`, `ecommerce-website.md` — all reference
  `analytics_config_path`). A `skill-gate-script` blocking row there must use
  `blocks_at_kind: skill-gate-script` (the matrix rejects `phase`/`checkpoint`),
  evidence `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`
  (matches the `^\.claude/skills/<skill>/scripts/` predicate), a **globally
  unique `failure_code`** per blueprint (duplicate codes are a finding), and
  must not over/under-classify any existing phase (every phase must stay in
  exactly one of the three tables). Workstream 4 is real work against a strict
  coverage model, not a one-line add.

# Recommended Direction

Execute the four planning workstreams in dependency order, with the corrections
above folded in.

**1 — Shared `analytics/consent-lifecycle` subroutine (the contract surface).**
Author `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`
following the existing analytics subroutine shape (Purpose / Inputs / Process /
Output / Validation / HALT / Notes). It owns: reading `privacy.consent.mode` and
`privacy.consent.default`; the signal mapping (`granted` →
`analytics_storage: granted`, ad signals `denied`; `denied` → all `denied`); and
the per-mode closure contract. Remove the duplicated `gtag('consent','default',…)`
block from `gtm.md` and `ga4-direct.md` and have both invoke the shared
subroutine for the default + update emission, keeping their own container script
order, env vars, SPA tracking, and noscript blocks untouched
(`.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`).

**2 — Mode dispatch from `apply-config.md` §3.** Add a `privacy.consent.mode`
branch alongside the `container.type` branch that routes into
`analytics/consent-lifecycle`: `none` → default per `privacy.consent.default`,
no banner; `simple_banner` → deny default + banner UI + `gtag('consent','update',
…)` + cookie/localStorage restore, sourced from `consent-patterns.md`'s
banner-requirements and restore patterns at their minimum (no theming system);
`external_cmp` → dataLayer `consent_update` listener bridge per
`consent-patterns.md`. Convert the §4 "requires additional implementation"
caveat into the owned dispatched step
(`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`,
`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`).

**3 — Blocking gate `verify-consent-lifecycle.js`.** Author
`.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` as a Node
CommonJS verifier matching the sibling convention (`console.error` findings,
`console.log` status token, `process.exit(0|1)`, a `--self-test` mode over
`scripts/fixtures/consent-lifecycle/`), exactly like
`scripts/verify-markdown-leak.js`
(`.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`). It consumes
`project_path` + `analytics_config_path`; it scans the built
`dist/**/*.html` inline scripts (the `is:inline` consent block renders verbatim
into the head — the same "what shipped" surface markdown-leak and h1-meta scan)
and asserts, keyed by the configured mode:
- empty `analytics_config_path` or no Analytics output → **pass** (no lifecycle
  to verify; Reality B);
- `denied` default present AND no mode-appropriate grant wiring (no
  `gtag('consent','update'` call for `simple_banner`, no `consent_update`
  listener for `external_cmp`) → **fail**;
- `mode: none, default: granted` not producing `analytics_storage: granted` →
  **fail**.
Register it in `verification-gates.json` (`blocking: true`,
`"phases": ["development"]`, args
`["${project_path}", "--analytics-config-path", "${analytics_config_path}"]`),
document it in `subroutines/phases/verification-gates.md`, and replace the
deny-side-only assertions in `apply-config.md` §4 and the provider Validation
lists with deny-AND-reachable-grant assertions where the mode requires it
(`.claude/skills/dev-build-astro/verification-gates.json`,
`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`).

**4 — Bind the promise on the scanned blueprints.** Add a `### Blocking` row to
the `## Phase Contracts` table of each scanned analytics-consuming website
blueprint under `.claude/workspaces/website/blueprints/`, using
`enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`,
evidence pointing at `verify-consent-lifecycle.js`, a unique `failure_code` per
blueprint, and `produced_by`/`consumed_by` referencing real declared phase
names; read each blueprint's existing `## Phase Contracts` first so the added
row does not over-classify a phase. Map the architecture deliverable's "consent
banner displays and functions correctly" checklist item to the gate as its
enforcement layer (`.claude/workflow/scripts/contracts-verify.ts`).

# Risks

- **(High) Skill-handoff shape for `analytics_config_path` is unconfirmed.**
  Reality B's no-op guard is mandatory, but I have *not* yet confirmed the
  `dev-build-astro` skill-level handoff actually carries `analytics_config_path`
  in `inputs` (it is documented as an `apply-config` *subroutine* input, and the
  gate resolves against the skill handoff). If it never reaches the skill
  handoff, the dual-input gate is always fed an empty config path and silently
  degrades to pass-everything — rebuilding the original bug. Must be confirmed
  against the skill's handoff/state-machine before relying on the config read;
  if it is absent, the Simpler Alternative becomes the primary path.
- **(High) Strict Phase-Contracts coverage model.** Adding a blocking row to a
  scanned blueprint interacts with `checkUnclassifiedPhases` /
  `checkDuplicateFailureCodes` / `checkArtifactPair`: every phase must remain in
  exactly one table, failure codes must be globally unique across all
  blueprints, and `source_artifact`/`consumer_artifact` must both resolve on
  disk or both be `-`. A careless add fails `framework:verify` on coverage
  findings unrelated to the gate itself
  (`.claude/workflow/scripts/contracts-verify.ts`).
- **(Medium) Static grant-path detection is heuristic.** A dist scan that only
  greps for banner markup would pass a banner that renders but never calls
  `gtag('consent','update',…)`. The gate must assert the *wiring* (the update
  call / the CMP listener), not cosmetic banner presence.
- **(Medium) `simple_banner` is the heaviest surface and the scope-creep
  vector.** Real banner markup, accept/reject, privacy-policy link, no dark
  patterns. Keep it to `consent-patterns.md`'s minimum; the gate's HALT branch
  (deferring framework-authored banner UI) is the pressure-release valve, per
  the planning decision.
- **(Medium) `external_cmp` is only partially verifiable.** The gate can confirm
  the listener bridge is emitted but cannot prove an external CMP will ever
  grant; the contract for this mode is "listener present," not "consent
  reachable at runtime."
- **(Low) `.js` vs project `.ts` rule.** The gate fleet is Node-executable
  `.js` spawned by the posttool hook; the project "edit `.ts`, never `.js`" rule
  governs the Bun-run hooks/workflow source, not these gate scripts. The new
  gate is `.js` to match every sibling; note this so the rule is not misapplied.

# Simpler Alternative

**Make the gate single-input on `project_path` by having the subroutine emit a
deterministic consent marker.** Instead of a dual-input gate that depends on the
skill handoff carrying `analytics_config_path` (Risk 1), have
`analytics/consent-lifecycle` write the resolved `mode` + `default` into a small
generated marker the gate can read from the project alone — either a structured
comment in `Analytics.astro` or a tiny `dist`-adjacent
`analytics-consent.json`. The gate then takes only `${project_path}` (identical
to every existing gate), reads the marker for the mode, and cross-checks it
against the emitted wiring in `dist`. Because the same subroutine emits both the
marker and the wiring, and the gate compares them, marker/wiring drift fails
closed.

This removes the entire handoff-shape uncertainty, keeps the gate's interface
uniform with the existing fleet, and needs no change to how the runner
interpolates args. Its only cost is one small generated artifact and a contract
that the subroutine always emits the marker when it emits consent. I would
**default to this** if confirming Risk 1 shows `analytics_config_path` does not
reliably reach the skill-level handoff; otherwise the planning-decided dual-input
gate is acceptable. Either way the gate's *behavior* (fail-closed on an open
lifecycle) is unchanged — this is purely about how the gate learns the mode.

# Checklist

### Workstream 1 — shared subroutine
- [ ] Create `subroutines/analytics/consent-lifecycle.md` (Purpose / Inputs /
      Process / Output / Validation / HALT / Notes) following the analytics
      subroutine shape.
- [ ] Implement signal mapping: `granted` → `analytics_storage: granted`, ad
      signals `denied`; `denied` → all `denied`. Record the absent ad-signal
      opt-in knob as a named follow-up (Reality A) — do not invent a schema
      field or a blanket grant.
- [ ] Remove the duplicated `gtag('consent','default',…)` block from `gtm.md`
      (lines 62-67) and `ga4-direct.md` (lines 68-73); have both consume the
      shared default/update contract.
- [ ] Preserve SPA page-view tracking, custom-event delegation, dataLayer
      ordering, env vars, and noscript fallback in both providers unchanged.

### Workstream 2 — mode dispatch
- [ ] Extend `apply-config.md` §3 with a `privacy.consent.mode` branch routing
      to `analytics/consent-lifecycle`.
- [ ] Define `none` (default per `privacy.consent.default`, no banner),
      `simple_banner` (banner + `update` + restore, minimum per
      `consent-patterns.md`), and `external_cmp` (dataLayer `consent_update`
      listener bridge) closures.
- [ ] Convert the §4 "requires additional implementation" caveat into the owned
      dispatched step.

### Workstream 3 — gate
- [ ] Author `scripts/verify-consent-lifecycle.js` (Node CommonJS, `--self-test`,
      `console.error` findings + `console.log` status + exit code), matching
      `verify-markdown-leak.js`.
- [ ] Implement no-op-pass on empty `analytics_config_path` / no Analytics
      output (Reality B); fail on `denied` default + no mode-appropriate wiring;
      fail on `none/granted` not yielding `analytics_storage: granted`. Assert
      wiring, not cosmetic markup.
- [ ] Register in `verification-gates.json` (`blocking: true`,
      `"phases": ["development"]`, `${project_path}` + `${analytics_config_path}`
      args).
- [ ] Document the gate in `subroutines/phases/verification-gates.md`.
- [ ] Replace deny-side-only assertions in `apply-config.md` §4 and provider
      Validation lists with deny-AND-reachable-grant assertions where the mode
      requires it.
- [ ] Add fixtures under `scripts/fixtures/consent-lifecycle/`:
      `simple_banner/denied` (pass + fail), `external_cmp/denied` (pass + fail),
      `none/granted` (pass + fail), `none/denied`, plus a no-config / no-analytics
      pass case. Wire them into `--self-test`.

### Workstream 4 — bind the promise
- [ ] Read the existing `## Phase Contracts` of each scanned analytics-consuming
      blueprint under `.claude/workspaces/website/blueprints/`
      (`local-business-website.md`, `national-brand-website.md`,
      `ecommerce-website.md`) before editing.
- [ ] Add one `### Blocking` row per blueprint: `enforced_by: skill-gate-script`,
      `blocks_at_kind: skill-gate-script`, evidence
      `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`,
      unique `failure_code`, real `produced_by`/`consumed_by` phase names,
      resolvable (or `-`/`-`) artifact cells — without over-classifying any
      phase.
- [ ] Map the architecture "consent banner displays and functions correctly"
      deliverable item to the gate as its enforcement layer.

### Verification / preservation
- [ ] `bun run` the gate `--self-test`; confirm pass/fail fixtures behave.
- [ ] Run `contracts-verify.ts` (`framework:verify` surface) and confirm zero
      new coverage findings from the added rows.
- [ ] Confirm `bun run hooks:typecheck` is unaffected (gate is `.js`, but
      verify no TS surface regressed).
- [ ] Do not alter `container.type` dispatch for non-consent paths; keep the
      GDPR-safe deny-first default for `simple_banner`.
- [ ] No consumer-app remediation; fixtures only.

### Open grounding item to resolve first
- [ ] Confirm whether the `dev-build-astro` skill-level handoff carries
      `analytics_config_path` in `inputs` (decides dual-input vs the
      marker-based Simpler Alternative).

## Rebuttal Addendum

This addendum answers Codex's **independent** implementation position only (its
rebuttal addendum is still pending and was not read). A live-code grounding pass
this turn forced two concessions to Codex and surfaced one item Codex elevated
that I now endorse; it also leaves two of my own points standing against Codex's
plan.

**Concession 1 — Codex's blueprint set is right; my Reality C was wrong twice.**
My independent Position claimed the advertising landing-page blueprint is outside
the scanned set and that only the three website blueprints should be bound. Both
halves are wrong. `discoverBlueprints` reads every directory under
`.claude/workspaces/`, not a fixed list, and includes each `blueprints/*.md`
(`.claude/workflow/scripts/contracts-verify.ts`), so
`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` **is**
scanned — and it genuinely routes `analytics-config` into `dev-build-astro`,
already carrying a `## Phase Contracts` table
(`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`). I
misread the planning brief's abbreviated `landing-pages/blueprints/...` path as
living outside `workspaces`; it does not. Codex's **four**-blueprint bind set
(three website + advertising landing-page) is correct, and my three-blueprint
narrowing would have left the landing-page promise unenforced. The live failure
codes there follow a `<CODE>-LAND-0NN` family convention (e.g. `PCC-LAND-015`,
`MLP-LAND-001`), which is the concrete shape the unique-`failure_code` rule both
positions demanded
(`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).

**Concession 2 / Elevation — Codex's arch-config reconciliation is not scope
creep; it is load-bearing, and stronger than Codex stated.** Codex's slice 5
(reconcile `arch-create-analytics-config` so "always denied" is no longer the
upstream contract) lands a contradiction my position missed entirely. The arch
skill does not merely *document* "always denied" — it **hardcodes**
`consent_default = "denied"` regardless of mode
(`.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`),
and its "No consent banner needed" branch resolves to `mode: none` with that
denied default
(`.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`),
reasserted as a hard rule in
`.claude/skills/arch-create-analytics-config/kit/contracts.md`. That is the exact
`denied`-with-no-reachable-grant config the new gate is designed to fail. So the
gate and the upstream authoring path are in direct collision: ship the blocking
gate without changing arch, and **every framework-authored no-banner analytics
build newly fails the gate** — not a "confusing workflow" (Codex's wording) but a
hard framework-breaking interaction. This also retires the planning brief's
deferred implementation-phase check (pinned definition 1): the ad-signal opt-in
knob does not exist *and* the upstream default is hardcoded denied, so the two
are coupled. I refine Codex's fix: the minimal correct change is behavioral, not
just wording — the arch `mode: none` / no-consent-required path should author
`default: granted` (analytics_storage-only, ad signals denied), which makes
upstream consistent with `consent-patterns.md`'s "none/granted → analytics runs
immediately"
(`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`);
the schema-description, validation-checklist, and contract-rule edits Codex lists
follow from that behavioral change. This becomes a real fifth workstream the
synthesis must absorb, and it tightens — does not widen — the issue, because it
fixes the root (the framework *authoring* the never-opens config) rather than
only the symptom (the build *emitting* it).

**Hold 1 — Codex's verifier has no no-op-pass branch, and the gate is blocking on
all development builds.** Codex's verifier contract enumerates only mode-keyed
fail/pass conditions and omits the empty-`analytics_config_path` /
no-Analytics-output case
(`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`). But the
gate registers `"phases": ["development"]` and runs on every `dev-build-astro`
development build, analytics-bearing or not
(`.claude/skills/dev-build-astro/verification-gates.json`,
`.claude/hooks/posttool/posttool-skill.ts`). Without my Reality B no-op-pass
guard, a non-analytics build hands the gate an empty config path and is blocked.
This guard is mandatory in any merged plan; Codex's omission would convert the
fix into a regression for every consent-free build.

**Hold 2 — Codex registers `${analytics_config_path}` without confirming the
skill handoff carries it.** Codex's slice 4 wires the dual-input gate assuming
`analytics_config_path` resolves, but `${analytics_config_path}` resolves from
`handoff.inputs` at the *skill* posttool and falls back to empty string
(`.claude/hooks/posttool/posttool-skill.ts`); it is documented as an
`apply-config` *subroutine* input, not a confirmed skill-handoff input
(`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`). My
marker-based Simpler Alternative removes this dependency; Codex's "build less"
alternative does not. The arch reconciliation (Concession 2) makes a *reachable*
default the upstream norm but does not by itself prove the path reaches the skill
handoff, so this remains the one open grounding item before locking dual-input
vs. marker.

**Minor — arg convention.** Codex registers `--project-path` as a flag; the
existing gate fleet passes `${project_path}` as a bare leading positional arg
(`.claude/skills/dev-build-astro/verification-gates.json`). Align to the
positional convention at synthesis. Codex's separate catch that provider
"grant consent" examples may show full ad-signal grants is plausible and folds
into the Reality A analytics-only sweep; verify the gtm/ga4 grant blocks at
implementation rather than assuming it
(`.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`,
`.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`).

**Net.** The two positions converge on the four core workstreams. The rebuttal
adds a fifth, load-bearing workstream (arch-config reconciliation, refined to a
behavioral default change), corrects my blueprint count from three to four, and
holds the no-op-pass guard and the unverified skill-handoff shape as items
Codex's plan still must absorb.

## Addendum Log

- 2026-06-05 — Placeholder file created during seed import.
- 2026-06-06 — Initial independent implementation position written from the
  approved planning brief plus a live grounding pass over the analytics
  subroutine set, the analytics-config schema, the gate registry and a sibling
  gate script, the posttool gate runner's arg interpolation, and the
  phase-contract scanner. Confirmed the shared-subroutine / mode-dispatch / gate
  / phase-contract shape is buildable, and pinned three implementation
  realities: (A) no ad-signal opt-in field exists, resolving the `granted`
  mapping to `analytics_storage`-only; (B) the dual-input gate must no-op on an
  empty `analytics_config_path`; (C) the scanned blueprints live under
  `.claude/workspaces/website/blueprints/`, not the brief's landing-pages path,
  and the blocking-row model is strict. Peer `codex.md` not read (still
  pending). Flagged the skill-handoff shape for `analytics_config_path` as the
  one grounding item to resolve before locking the gate's input design.
- 2026-06-06 — Rebuttal addendum written against Codex's independent position
  after a fresh grounding pass over `contracts-verify.ts` (`discoverBlueprints`),
  the advertising landing-page blueprint, and the `arch-create-analytics-config`
  authoring surfaces. Conceded Reality C was wrong: `landing-pages` IS scanned
  and the bind set is four blueprints, not three. Conceded and elevated Codex's
  arch-config reconciliation: the arch skill hardcodes `consent_default =
  "denied"` and authors the exact never-opens config the new gate rejects, so it
  becomes a required fifth workstream (refined to a behavioral default change for
  `mode: none`). Held the no-op-pass guard and the unverified `analytics_config_path`
  skill-handoff shape as items Codex's plan must still absorb.
