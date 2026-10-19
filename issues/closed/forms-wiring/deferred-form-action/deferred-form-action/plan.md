# Plan: deferred-form-action

Slot A synthesis, `debate: no`. Integrates `brief.md` and `design.md` against the live
Gate 12/13 CLI (`check-candidate-bindings.js` + `lib/candidate-binding.js` + `lib/action-check.js`),
the action-check fixture harness, and the merged `real-site-form-marker` wiring case.

## Decisions

- **D1 The deferred marker is a named provider set, exported once.** `candidate-binding.js`
  gains `PROVIDER_MARKERS = new Set(['formspark'])` (the only provider wiring subroutine that
  exists today is `forms/formspark`); exported on `module.exports` so `action-check.js` reuses
  the same list — the action fixture suite is the agreement test for the shared names, same as
  the existing HREF/ACTION/SUBMIT pattern pair.
- **D2 Gate 12 admits the marker only on a form action with its submit binding.**
  In `checkBinding`, before the propBound literal loop, compute once:
  `isForm = Object.keys(props).some(name => ACTION_PROP.test(name) || SUBMIT_PROP.test(name))`
  (moved up from its current position; value unchanged) and
  `deferredMarker = value => isForm &&
    Object.keys(props).some(n => SUBMIT_PROP.test(n) && propBound[n] && !valueBlank(propValues[n])) &&
    PROVIDER_MARKERS.has(value)`.
  Inside the literal `checkValue` for an `ACTION_PROP` prop, `deferredMarker(value)` skips the
  `targetVerdict` verdict entirely — the value is a pre-provision intent token, not a URL, and no
  form ID exists yet (#248). Every other literal keeps today's verdict: a marker on a `href` prop
  stays `unresolved-ref` (link CTA rule), an unknown token on `action` stays `unresolved-ref`,
  and a marker action with no bound submit falls back to the same verdict plus its existing
  `blank-shown submitLabel`. Rejected alternatives: whitelisting the word globally (fork
  rejected, would accept `action=formspark` on non-form actions), a typed binding (fork
  rejected, wider migration).
- **D3 Gate 13 marker provenance resolves by provider + route, then receipt key.**
  In `checkActionSection`'s per-prop loop, when the resolved literal `text` is in
  `PROVIDER_MARKERS` and `formsConfig` is bound, entries match on
  (`entry.provider === text`, `normalizeRouteValue(entry.source) === pageRoute`) — the "by key
  and route" resolution: route picks the declaration, `form_key` picks the receipt entry, so
  several purposes on several routes never collapse to the first receipt. Outcomes:
  - `formsConfig === null` → UNVERIFIED `formspark` (design-time call, nothing to prove; marker
    stays a record, never a finding).
  - 0 matching entries → `form-provenance`, `action=formspark (no forms.yaml entry)` — the
    "final page still carrying the marker" failure by name.
  - 2+ matching entries → `form-provenance`, `action=formspark (<n> forms.yaml entries)`.
  - `source_ref` unresolvable under `intakeRoot`, or the receipt file unparseable / not a
    `formspark-receipt` doc / carrying no entry with `key === match.form_key` →
    `form-provenance`, `action=formspark (untraceable declaration)`.
  - Matched receipt entry with `protection !== 'ready'` → `form-provenance`,
    `action=formspark (receipt <form_key> <protection|missing>)` — the unready-receipt failure
    by name.
  - 1 entry + ready receipt → UNVERIFIED with the entry's resolved `action` URL (delivery still
    unproven; valid provenance is never a finding).
  Non-marker literal text keeps today's action+route matching byte-for-byte. `pageRoute ===
  null` falls back to provider alone, mirroring today's action-only fallback.
- **D4 Final-HTML enforcement is positional, not new machinery.** No post-build gate re-runs the
  binding CLI (`verification-gates.json` holds no candidate-bindings entry); the built page's
  real-endpoint requirement is proven by the `real-site-form-marker` case's `page-wired` and
  `built-page` assertions against `submit-form.com/<form_id>` — a leafed marker would name both
  assertions failed. D3's no-matching-entry finding is the composition-side twin of the same
  guarantee.
- **D5 Doc change is one sentence.** `forms-provision.md:81-86` currently says "carries a bound
  `action` prop" without naming the marker; the design allows the doc edit "only if wording must
  change" and it must: the prescribed convention `action: { literal: "formspark" }` is named
  verbatim so a composer and the provision inventory read the same rule. `composition-validator.md`
  gets one clause in the Gate 13 `form-provenance` description noting marker entries match on
  provider + route. `contracts.md` stays untouched — its CTA rule already governs the surface.
- **D6 Proof boundary is the existing action-check fixture harness.** Six new case dirs under
  `test/action-check-fixtures/cases/`, run by `verify-action-check-fixtures.js` through the real
  CLI (via `bun run test:action-check`). No new proof machinery. The live proof is the merged
  `real-site-form-marker` case, unchanged — this leaf only makes its `gate-12-marker` and
  `post-build-gate-clean` assertions go green; the case itself is forms-capture-cases' product.
- **D7 Open-for-plan resolved: the pre-provision signal is structural.** Gate 12 never reads the
  receipt or `forms.yaml`; "before provisioning" is the design-stage CLI invocation itself. The
  signal Gate 12 reads is *form CTA shape* (component Props declare a submit prop + a bound,
  non-blank submit binding) plus membership in `PROVIDER_MARKERS`. Readiness and provenance live
  downstream by stage: Gate 13 `--forms-config` when bound, `forms/formspark`'s
  `FORMSPARK_FORM_NOT_READY` halt at wiring, the wiring case's built-page assertions at build
  output. This is the only answer consistent with the fork's "no form ID exists before
  provision" and the four named failures.
- **D8 No new credentials.** `akrogon status deferred-form-action` prints no `Missing:` lines;
  `env_names` is empty. The live case consumes `FORMSPARK_TOKEN` etc. only inside the runner's
  `bun --env-file=<framework>/.env` process, exactly as forms-capture-cases' merged runs.

## Read-first paths

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — propBound
  literal loop `:895-920`, CTA/form rule `:959-1040`, `ACTION_PROP`/`SUBMIT_PROP`/`MEDIA_PROP`
  `:103-106`, `targetVerdict` `:630`, `valueBlank` `:552`
- `.claude/skills/design-create-compositions/scripts/lib/action-check.js` — full file (137
  lines); provenance match on (route, action) `:78-120`, `resolvePropValues` reuse
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — flag parse
  `:175-205`, `formsConfig` construction `:195-205`, finding/unverified print `:404-414`
- `.claude/skills/design-create-compositions/test/action-check-fixtures/` — `verify-action-check-fixtures.js`
  (case.json contract: `flags`, `expectFindings`, `expectUnverified`, `expectExit`), cases
  `provenance-ok`, `provenance-shared-form`, `form-unwired`; `components/CompSectionForm.astro`,
  `CompSectionCta.astro`
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md:76-115` — marker
  inventory, provision, `form-keys.yaml` publish
- `.claude/skills/_shared/subroutines/forms/formspark.md:39-55` — receipt readiness halt
  `FORMSPARK_FORM_NOT_READY`, endpoint build per library rule `endpoint-shape`
- `.claude/skills/_shared/schemas/forms-config.md:30-78` — `forms-config-v1` fields incl.
  `provider`, `form_key`, `source`, `source_ref`
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` — `site-form-marker` case
  `:2539-2650`, `runGate12` `:2339-2346`, `formKeysRows`/`hasBuiltFormDeclaration` `:993-1010`
- `.claude/workflow/scripts/lib/blueprint-fixture.ts` — `compositionJson` `actionMarker`
  `:86-120`, `seedReceipt` `:400-440`
- `issues/chart/forms-wiring/forks/form-action.md`, `issues/chart/forms-wiring/slots/forks-map-B.md:63-69`
  — locked marker decision, "by key and route, never the first receipt entry"
- GitHub `Tamdoma/tamdoma-framework#248` — the rejected-marker report and reproduction

## Interfaces used

- `checkBinding(binding, inventory, componentProps, page, options)` — option surface unchanged
- `checkActionSection({ section, binding, inventory, page, formsConfig, conditionResolved,
  producer })` — signature unchanged; `formsConfig.entries` consumed on the new
  (`provider`, `source`) key for marker literals
- `forms-config-v1` entry fields `provider`, `form_key`, `action`, `source`, `source_ref`;
  `formspark-receipt-v1` entry fields `key`, `form_id`, `protection`
- CLI flags `--forms-config`, `--intake-root` (existing; no new flag)
- Fixture contract: `case.json` `{ name, ia, flags{forms-config?, intake-root?}, expectFindings,
  expectUnverified, expectExit }`
- Wiring-proof runner: `--case real-site-form-marker`, `REAL_CASE_HANDLERS` prefix `real-`
- `js-yaml` `load` for the receipt file (already a dependency of the CLI; `action-check.js`
  gains the require)

## Waves

W1 holds two units: U1 (Gate 12 admission) and U2 (Gate 13 provenance) own disjoint files and
disjoint fixture cases and share no test resource; U3 (docs) also disjoint but waves cap at 3 —
all three share W1. U4 (live recording) depends on U1+U2 landing.

| Wave | Unit | Owned paths | Shared test resource | Depends on |
|------|------|-------------|----------------------|------------|
| W1 | U1: Gate 12 marker admission | `lib/candidate-binding.js`; cases `marker-deferred-ok`, `marker-link-href`, `marker-unknown-provider`, `marker-missing-submit` | none | — |
| W1 | U2: Gate 13 marker provenance | `lib/action-check.js`; cases `marker-provenance-ok`, `marker-final-declaration`, `marker-unready-receipt` | none | — |
| W1 | U3: prescription docs | `subroutines/prep/forms-provision.md`, `subroutines/finalize/composition-validator.md` | none | — |
| W2 | U4: live marker-case recording | none (consumes merged `real-site-form-marker`; report evidence only) | trusted consumer pool root + real provider GETs (per merged case) | U1, U2 |

## Implementation notes

- 2026-10-18, check.repair F1: brief done-criterion 2 and design binding decision 2 require a labelled synthetic final-HTML `action="formspark"` rejection case. Add and record that case through the existing wiring runner's built-page/validation dispatch helpers with otherwise matching declaration and ready receipt. This missing proof case is handed to A under the check.repair proof split.
- 2026-10-18, wave regrouping: U2 imports `PROVIDER_MARKERS` exported by U1's file (D1) — a
  real prerequisite, so U2 cannot share W1 with U1 under the plan's own rule. Corrected
  grouping: W1 = {U1}, W2 = {U2, U3} (disjoint paths, no shared resource), W3 = {U4}. U3 was
  never dependent; it shares W2 with U2. No decision changes.

## Verification — criterion → observation map

| # | Criterion | Proof | Size | Rerun trigger |
|---|-----------|-------|------|---------------|
| 1 | Marker on a form action with its submit binding passes Gate 12 | New case `marker-deferred-ok` (clone of `provenance-unverified` with `action: {literal:"formspark"}`): `expectExit 0`, `expectFindings []`, `expectUnverified ["UNVERIFIED page1 form delivery-unverified formspark"]` via `akrogon run-check --name action-check -- bun run test:action-check` | seconds | candidate-binding admission logic changes |
| 2 | Marker on link href / unknown provider / unready receipt / final `action="formspark"` each fail by name | `marker-link-href`: `unresolved-ref ctaHref=formspark`, exit 1. `marker-unknown-provider`: `unresolved-ref action=netlify`, exit 1. `marker-unready-receipt` (`protection: pending` under intake): `form-provenance action=formspark (receipt site/quote pending)`, exit 1. `marker-final-declaration` (marker + forms.yaml bound, no matching entry): `form-provenance action=formspark (no forms.yaml entry)`, exit 1. Same `action-check` run-check | seconds | marker/provenance rule changes |
| 2b | Resolved marker provenance (positive control for the new branch) | `marker-provenance-ok`: marker + forms.yaml entry on `/page1/` + ready receipt → exit 0, `UNVERIFIED page1 form delivery-unverified https://submit-form.test/abc123` (resolved endpoint recorded). Same run-check | seconds | marker/provenance rule changes |
| 2c | Marker shape guard | `marker-missing-submit` (action bound, submit unbound): `unresolved-ref action=formspark` + `blank-shown submitLabel`, exit 1. Same run-check | seconds | submit-binding predicate changes |
| 3 | Real build at this leaf's head turns the marker into a built page posting to the receipt's endpoint, recorded with revision, date and command | `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts --case real-site-form-marker`; report carries `consumer_revision`, `run_at_utc`, `command`; assertions `gate-12-marker`, `page-wired`, `built-page`, `post-build-gate-clean`, `get-only-budget`, `no-browser-submit` all pass | hours (real build sessions) | marker admission, provenance, or the wiring path changes |

Restart boundaries (slow-run leaf): the whole proof is one `--case` invocation and restarts as a
unit; a failed case re-runs alone after `wipeCaseResidue`. Fixture tests run before and after
each unit.

## Doc checklist

- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — name the deferred
  marker literal in Step 1 (D5).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` —
  one clause in Gate 13's `form-provenance` description for provider+route marker matching.
- No other doc affected: `contracts.md`, `forms-config.md`, `forms/formspark.md` already state
  the rules the change implements.

## Notes / limitations

- `PROVIDER_MARKERS` is a one-element set by design: forms-config declares provider as an open
  string, but `forms/` holds exactly one provider subroutine. A second provider adds its token
  here with its own wiring leaf.
- Marker literals are exact-match, case-sensitive (`'formspark'`); `Formspark` is an unknown
  token and fails like any other literal — deliberate, matching how the composer writes it.
- Brief/design conflict (design wins, noted for review): the brief cites
  `forms-provision.md:81-86` as prescribing the marker, but that range names only "bound action
  prop". The literal convention is observable in `run-formspark-build-wiring-proof.ts` and #248;
  D5 closes the doc gap rather than inventing a second prescription.
- "Final `action="formspark"`" is enforced at the declaration boundary (D3) plus the built-page
  endpoint assertions (D4); no new dist scanner is added — none exists in the leaf's owned
  surfaces and none is needed for the named failures.
- `Test-Change` trailer applies to the fixture commit: new case dirs are additive, but the
  verifier reads the case directory, so the commit is a test-surface change carrying the trailer.

## Red-run evidence (plan.synthesis)

`check action-check: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/forms-wiring/deferred-form-action/deferred-form-action/implementation/check-action-check-1792292406942-3976375.log`
(`akrogon run-check --name action-check -- bun run test:action-check`, worktree deps installed via
`bun install --frozen-lockfile --backend=copyfile`).

Intended red — all four failures carry the #248 signature today:

- `marker-deferred-ok` (criterion 1): `unresolved-ref action=formspark`, exit 1.
- `marker-provenance-ok` (criterion 2 positive control): `form-provenance action=formspark
  (no forms.yaml entry)` + `unresolved-ref action=formspark` — the entry match exists today but
  only on (route, action), so the marker can never match its declaration.
- `marker-final-declaration` (criterion 2, final marker): `form-provenance` names the defect
  correctly, but is shadowed by the stray `unresolved-ref action=formspark` — after D2 only the
  provenance finding remains.
- `marker-unready-receipt` (criterion 2, unready receipt): today reports
  `(no forms.yaml entry)` — wrong attribution; D3's provider+route match reaches the receipt and
  reports `(receipt site/quote pending)`.

Green guards, red-proof unnecessary (behavior correct today and asserted so it stays):

- `marker-link-href`: `unresolved-ref ctaHref=formspark`.
- `marker-unknown-provider`: `unresolved-ref action=netlify` (+ existing `delivery-unverified`
  record).
- `marker-missing-submit`: `unresolved-ref action=formspark` + `blank-shown submitLabel` — the
  submit-binding predicate (D2) keeps this red by design.

All 27 pre-existing fixture cases and the regression suite pass unchanged.

## Implementation notes (2026-10-18)

- Wave plan re-sequenced: U2 imports `PROVIDER_MARKERS` that U1 exports, so W1 = U1, W2 = {U2, U3}, W3 = U4.
- Two in-branch repairs the fixture surface could not see: (a) the marker's
  form signal must be binding-side — the live consumer's component map carries
  entries without `status: matched`, so component Props are unreadable
  (`658f043a9`); (b) the planted gate12 binding needed a claiming ref per
  section or `unbound-unit` masked the marker behind exit 1 (`ef464974f`).

## Live proof — criterion 3

- Revision `ef464974f`, run 2026-10-18 04:1x UTC.
- Command: `bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts --case real-site-form-marker --consumer-root /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-declared-surfaces` (check log `implementation/check-live-marker-1792297191490-1534186.log`; report `consumer-declared-surfaces/.temp/formspark-build-wiring-proof/report.json`).
- Green: `gate-12-marker` (exit 0, no `unresolved-ref`), `page-wired` and
  `built-page` (contact.astro + dist HTML post to `submit-form.com/DflCxYxDi`),
  `form-keys-published`, `get-only-budget`, `no-browser-submit`,
  `retained-form-identity`, `read-back-ready`. Prep log records the marker read
  as provision intent (`action: {literal: "formspark"}` plus `submitLabel`).
- Still red, known shared gaps (sibling leaf merged with the same):
  `forms-yaml-entry` (batch worker skipped the `forms/formspark` subroutine so
  the declared entry lacks `source_ref`) and `post-build-gate-clean`
  (fixture-fidelity: nav spec shape, `/about` hrefs, architecture parity,
  schema route keys, content specimen).
