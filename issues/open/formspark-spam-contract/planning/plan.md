# Planning Brief

Seed: `issues/open/formspark-spam-contract.md`
Issue root: `issues/open/formspark-spam-contract/`

## User Intent Snapshot

- **Requested change:** Extend the Formspark provider contract end to end so Botpoison spam protection is a wirable, citable option and spam rejection is an observable, classifiable delivery failure.
- **Outcome sought:** Framework-built Formspark forms never silently drop 100% of submissions because dashboard-side Botpoison diverges from framework wiring; `validation/form-integration` can FAIL on spam rejection instead of leaving it uninterpretable.
- **Why this matters now:** A live production site delivered zero submissions; direct probes reproduced the failure deterministically (`formspark-status: spam` on every completed response) and the framework's validation contract could not detect it even in principle.
- **Constraints and exclusions:** No change to the rule-ID-only citation architecture; provider-dashboard configuration stays operator-owned; the already-applied one-site local fix is evidence, not remediation; Turnstile and other challenge providers out of scope unless trivially covered by the same rule shape.
- **Decision trigger:** Reproduced total silent delivery failure on a production form, outside the pinned `status-header` vocabulary, undetectable by the pre-deploy validation contract.

## Observed Symptom

A production Formspark form delivered zero submissions while appearing fully functional. Every direct probe — including a browser-realistic URL-encoded POST with the site's own referer — completed with the `formspark-status: spam` response header and was discarded (HTTP 500 on JSON transport; 302 to the provider's generic error page on static transport). Cause: Botpoison enabled on the provider dashboard with no Botpoison token in the framework-emitted wiring.

## Expected Behavior

- `_shared/libraries/formspark/INDEX.md` documents Botpoison as a wirable spam-protection rule with sanctioned emission patterns for both static and AJAX modes, and its `status-header` rule vocabulary includes `spam`.
- `forms/formspark` treats Botpoison as its spam-protection option: optional public-key input, plus an operator prompt that asks whether the dashboard form has Botpoison enabled and reminds the operator to add the key, so wiring and dashboard state never silently diverge.
- `validation/form-integration` classifies a completed spam-rejected probe on a form without declared Botpoison wiring as a hard FAIL, and has a defined documented posture for Botpoison-declared forms.

## Violated Intent

`INDEX.md` declares itself the sole normative home of Formspark provider facts; downstream surfaces cite rule IDs only. A provider fact missing from the index is therefore missing from the entire framework: no skill may know it, no validator may check it. Botpoison and the `spam` status value are exactly such missing facts, and their absence produced a total silent delivery failure the validation contract could not detect.

## Broken Systemic Contract

1. **`_shared/libraries/formspark/INDEX.md`** — no `botpoison` rule (spam-protection category has only `honeypot`); `status-header` documents only `ok` and `empty`, so the observed `spam` value is outside the pinned vocabulary.
2. **`_shared/subroutines/forms/formspark.md`** — no Botpoison input, no emission pattern to cite; Step 2 mandates `honeypot` in both modes (unenforced and silently skippable in practice); the `forms-config-v1` entry carries no spam-protection declaration.
3. **`_shared/subroutines/validation/form-integration.md`** — Step 5 interprets probe responses strictly through the two-value `status-header` rule; a completed `spam` response fits neither branch. The probe transport (direct JSON POST per `ajax-json-headers`/`ajax-json-body`) can never solve a Botpoison challenge, so the probe contract and a Botpoison rule are mutually incompatible as written.

## Scope

- `.claude/skills/_shared/libraries/formspark/INDEX.md` — add `botpoison` rule; extend `status-header` with `spam` as pinned `observed-behavior`; remove the `honeypot` rule (table row and body).
- `.claude/skills/_shared/subroutines/forms/formspark.md` — Botpoison as the subroutine's spam-protection option; operator prompt; emission via rule citation; `forms-config-v1` entry carries the spam-protection declaration.
- `.claude/skills/_shared/schemas/forms-config.md` — spam-protection declaration field(s) added to the per-form entry.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — Step 5 classification of the `spam` value; defined probe posture for Botpoison-declared forms.
- `.claude/docs/reference-index.md` — row purposes for the touched files updated if their described contracts change.

## Non-Goals

- No change to the rule-ID-only citation architecture; the fix goes through the index, not around it.
- Provider-dashboard configuration (enabling/disabling Botpoison, redirect allowlisting) remains operator-owned and out of framework scope.
- The already-applied local fix on the exposing site is out of scope; it is evidence.
- Turnstile or other challenge providers out of scope unless trivially covered by the same rule shape.

## Deliverables

- Citable `botpoison` rule in the library index (static: async `@botpoison/browser` script + `data-botpoison-public-key` on the form element; AJAX: client-side challenge solve + `_botpoison` token in the JSON payload; public key recorded as a non-secret client identifier).
- `status-header` rule extended with `spam` as pinned `observed-behavior` (completed responses carrying `formspark-status: spam`; HTTP 500 on JSON transport; 302-to-error-page on static transport; submission rejected and not recorded).
- `forms/formspark` updated: optional Botpoison public-key input, operator prompt contract, emission pattern citation, declaration entry addition.
- `forms-config` schema updated with the spam-protection declaration.
- `validation/form-integration` updated: spam-value FAIL branch for non-Botpoison-declared forms; defined posture for Botpoison-declared forms.

## Inputs Reviewed

- Seed report: `issues/open/formspark-spam-contract.md` (also the lifecycle `seed_path`).
- `.claude/docs/reference-index.md` — Shared Libraries/Subroutines rows for the four Formspark surfaces.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` (live, full read).
- `.claude/skills/_shared/subroutines/forms/formspark.md` (live, full read).
- `.claude/skills/_shared/subroutines/validation/form-integration.md` (live, full read).
- `.claude/skills/_shared/schemas/forms-config.md` (live, full read).

## Findings

- The seed's claims all confirm against live surfaces: `status-header` pins only `ok`/`empty` (`INDEX.md ## status-header`); `honeypot` names Botpoison as the stronger option with no rule (`INDEX.md ## honeypot`); `forms/formspark.md` Step 2 mandates `honeypot` in both modes; `form-integration.md` Step 5 mandates the JSON probe transport.
- `status-header` already carries the `observed-behavior` source category and an explicit re-verify-empirically instruction, so pinning `spam` from reproduced production evidence is the sanctioned extension path, not a new mechanism.
- `forms-config-v1` states "new providers add values, not schema versions" for `provider`; the schema's own change posture favors additive fields over a v2 bump.
- `form-integration` Step 5 already has a graded outcome ladder (recorded-delivery / dropped-empty FAIL / errored-incomplete WARN `delivery-unverified`) and a consent/unattended degradation pattern the Botpoison-declared posture can reuse.
- `forms/formspark` already has a blocking-input HALT pattern (`HALT: MISSING_INPUT`) and the validation subroutine models blocking operator prompts with defined unattended degradation — precedent for the new operator prompt contract.

## Decision Framing

All four planning forks are operator-locked (grill round, 2026-07-09); none is re-opened by consultant positions:

1. **Probe posture for Botpoison-declared forms — settled:** the probe does not attempt the challenge. Record a defined `delivery-unverified`-style marker for Botpoison-declared forms (probe cannot pass the challenge by design) and cap the verdict at WARN, reusing the existing declined/errored ladder.
2. **Fate of the `honeypot` rule — settled: removed.** The `honeypot` rule is deleted from the library index entirely (rules table row and `## honeypot` body); `forms/formspark` stops citing it and Botpoison becomes the subroutine's sole spam-protection option. Only three surfaces cite `honeypot` today: the index itself, `forms/formspark.md` Step 2, and the `reference-index.md` row purpose for `INDEX.md` — all three are updated in this issue.
3. **Operator prompt posture — settled: HALT both cases.** An unanswerable prompt (unattended run) HALTs — wiring blind against an unknown dashboard state is exactly the failure this issue fixes. "Dashboard Botpoison enabled" without a key HALTs as `MISSING_INPUT` until the key is supplied.
4. **Schema change shape — settled: additive optional field(s) within v1, absent = none.** `forms-config-v1` gains optional spam-protection field(s); an absent field means no declared protection, so a completed spam-rejected probe on such a form is a FAIL. Existing `forms.yaml` files stay valid without migration.

## Detailed Checklist

### Workstream A: Library index (`_shared/libraries/formspark/INDEX.md`)

- [ ] Add `botpoison` rule row (`spam-protection` category) with official-docs source citation.
- [ ] Write the `## botpoison` rule body: static pattern (async `@botpoison/browser` script + `data-botpoison-public-key` attribute), AJAX pattern (client-side solve, `_botpoison` token in JSON payload), public key as non-secret client identifier.
- [ ] Extend `## status-header` with the `spam` value as pinned `observed-behavior`, including the reproduced evidence shape (completed response + `formspark-status: spam`; HTTP 500 JSON transport; 302-to-error-page static transport) and its meaning (rejected by spam protection, not recorded).
- [ ] Remove the `honeypot` rule: delete its rules-table row and the `## honeypot` body section.
- [ ] Keep the rules table `source` column accurate for all changes.

### Workstream B: Wiring subroutine (`_shared/subroutines/forms/formspark.md`)

- [ ] Add optional Botpoison public-key input to the Input table.
- [ ] Replace the Step 2 `honeypot` citation with the Botpoison spam-protection option (Botpoison is the sole spam-protection option; no honeypot emission remains).
- [ ] Specify the blocking operator prompt: asks whether the dashboard form has Botpoison enabled; reminds the operator to add the key before wiring without one. Unanswerable prompt (unattended run) HALTs; "enabled but no key" HALTs as `MISSING_INPUT`.
- [ ] Emit the `botpoison` rule's pattern (by rule ID) when a key is provided, in both static and AJAX modes.
- [ ] Extend the Step 3 `forms-config-v1` entry with the spam-protection declaration.
- [ ] Update Return Values if the prompt adds a HALT or degradation outcome.

### Workstream C: Schema (`_shared/schemas/forms-config.md`)

- [ ] Add optional spam-protection field(s) to the per-form entry within `forms-config-v1` (no version bump); document absent = no declared protection.
- [ ] Update the example and validation-rules sections accordingly.

### Workstream D: Validation (`_shared/subroutines/validation/form-integration.md`)

- [ ] Step 5: completed probe response with the `spam` value on a form without declared Botpoison wiring is a **FAIL** in both modes; an entry with the declaration field absent counts as without-declared-wiring.
- [ ] Step 5: Botpoison-declared forms do not fire a FAIL-bearing probe interpretation — record the defined `delivery-unverified`-style marker and cap at WARN, reusing the existing declined/errored ladder.
- [ ] Extend Step 7 reporting and the Return Values section for the new outcomes.

### Workstream E: Verification and regression

- [ ] All new downstream text cites the index by rule ID only; no provider facts restated (grep the two subroutines for restated Botpoison mechanics).
- [ ] Confirm the emitted static Botpoison pattern matches the production-proven wiring from the seed evidence (script + attribute shape).
- [ ] Existing outcomes preserved: `ok` recorded-delivery, `empty` FAIL, errored/declined WARN ladder, consent semantics, fallback-mode WARN cap all unchanged.
- [ ] No `honeypot` citation survives anywhere under `.claude/` (grep; today's citers are the index, `forms/formspark.md` Step 2, and the `reference-index.md` row purpose for `INDEX.md`).
- [ ] `.claude/docs/reference-index.md` rows for the touched files still describe their contracts accurately (including dropping "honeypot" from the `INDEX.md` row purpose).
- [ ] Cross-references between the four surfaces (See/Reference sections) remain consistent.

## Acceptance Criteria

- The library index contains a citable `botpoison` rule and a `status-header` rule whose value vocabulary includes `spam`; the `honeypot` rule no longer exists in the index and nothing under `.claude/` cites it.
- `forms/formspark` no longer cites `honeypot`; Botpoison is its sole spam-protection option, optional via a public-key input, and the subroutine asks the operator whether dashboard Botpoison is enabled and reminds them to add it before wiring without a key. The prompt HALTs when unanswerable and HALTs as `MISSING_INPUT` when Botpoison is enabled but no key is supplied.
- `forms/formspark` can emit Botpoison wiring for both static and AJAX modes from a declared public-key input, and the emitted `forms-config-v1` entry declares the form's spam-protection mode.
- `validation/form-integration` classifies a completed spam-rejected probe on a non-Botpoison-declared form as FAIL (declaration-field absence counts as non-declared), and records a defined `delivery-unverified`-style marker with a WARN cap for Botpoison-declared forms.
- A form wired per the new `botpoison` rule against a Botpoison-enabled dashboard form completes submission with the recorded-delivery status value and honors `_redirect` (production-proven pattern).
- No downstream surface restates provider facts; all new behavior cites the index by rule ID.

## Done Means

A framework build can wire a Botpoison-protected Formspark form from a declared public key, the operator is explicitly asked about dashboard spam protection before keyless wiring, and pre-deploy validation FAILs (instead of passing or WARNing) when a probe is spam-rejected on a form that declared no Botpoison wiring.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; Shared Libraries/Subroutines rows for the four Formspark surfaces.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` - sole normative home of Formspark provider facts; carries `honeypot` and `status-header` rules this issue extends.
- `.claude/skills/_shared/subroutines/forms/formspark.md` - wiring subroutine whose Step 2 mandate and Step 3 declaration entry this issue changes.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` - Step 5 probe contract and outcome ladder this issue extends.
- `.claude/skills/_shared/schemas/forms-config.md` - `forms-config-v1` per-form entry the spam-protection declaration extends.

## Doc/Code Tensions

- Confirmed: `INDEX.md ## status-header` pins only `ok`/`empty`; reproduced production behavior returned `spam` on completed responses. The rule's own `observed-behavior` category is the sanctioned pinning path.
- Confirmed: `INDEX.md` front matter claims sole-normative-home status, yet `## honeypot` names Botpoison as the provider-recommended stronger option with no rule making it wirable.
- Confirmed: `forms/formspark.md` Step 2 mandates library rule `honeypot` in both modes, but `validation/form-integration.md` has no check for it — the mandate is unenforced and silently skippable.
- Confirmed: `validation/form-integration.md` Step 5 requires the probe transport from `ajax-json-headers`/`ajax-json-body`; on a Botpoison-protected form that transport can never pass the challenge — the probe contract and a Botpoison rule are mutually incompatible as written.

## Addendum Log

- 2026-07-09: Brief seeded from portable seed `issues/open/formspark-spam-contract.md`; all four seed-asserted tensions re-confirmed against live surfaces.
- 2026-07-09: Planning grill round 1 — operator locked probe posture (marker + WARN cap), honeypot rule removal, prompt HALT-both-cases posture, and additive-optional v1 schema shape (absent = none).
