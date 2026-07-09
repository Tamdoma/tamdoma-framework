# Position

The planning brief identifies one broken end-to-end contract: the framework can only wire and validate Formspark behavior that is represented in the provider index, but the current index has no `botpoison` rule and recognizes only `ok` and `empty` as `formspark-status` values. The live wiring subroutine therefore mandates `honeypot`, the live schema has no spam-protection declaration, and the validator's direct JSON probe has no branch for the reproduced `spam` response. `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

This should be planned as one atomic provider-contract repair across the four named framework surfaces, followed by a reference-index wording update. Splitting the work would create unsafe intermediate states: documenting Botpoison without declaration and validation support would make it wirable but not classifiable, while adding only the `spam` failure branch would detect the symptom without preventing dashboard/wiring divergence. `.claude/docs/reference-index.md`; `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

The operator-locked direction is sound. Botpoison should become the sole Formspark spam-protection option exposed by `forms/formspark`; its declaration should be additive within `forms-config-v1`; an undeclared completed `spam` response should be a hard FAIL; and a declared Botpoison form should be explicitly delivery-unverified at WARN because the sanctioned direct probe cannot solve a browser challenge. The live schema already uses additive per-form fields and the live validator already has a `delivery-unverified` WARN outcome, so this reuses existing contracts instead of creating parallel machinery. `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

Current official Formspark documentation confirms the provider mechanics needed by the new index rule: the website uses a public key, Formspark stores the secret key in dashboard configuration, static markup uses the Botpoison browser script and `data-botpoison-public-key`, and AJAX obtains a challenge solution before sending it as `_botpoison`. Those mechanics belong only in the normative index; downstream surfaces should cite the new rule ID. <https://documentation.formspark.io/setup/spam-protection.html>; <https://documentation.formspark.io/examples/ajax.html>; `.claude/skills/_shared/libraries/formspark/INDEX.md`

# Recommended Direction

## 1. Make the provider index complete before changing consumers

- Add `botpoison` to the rule table as the sanctioned `spam-protection` rule.
- Put both provider-supported emission shapes in `## botpoison`: static markup uses the browser script plus the public-key form attribute; AJAX obtains a challenge solution and includes `_botpoison` in the JSON body.
- State that the public key is a non-secret client identifier and that the secret remains operator-owned dashboard configuration.
- Extend `## status-header` with `spam` as pinned `observed-behavior`, not as an official-doc claim. Record its delivery meaning separately from the transport-specific HTTP status: the completed submission was rejected and not recorded.
- Remove the `honeypot` table row and rule body exactly as the operator locked. Official Formspark documentation still describes honeypots, so removal is a framework product decision, not a claim that Formspark removed the feature. `.claude/skills/_shared/libraries/formspark/INDEX.md`; <https://documentation.formspark.io/setup/spam-protection.html>

## 2. Represent the declaration with the smallest sufficient v1 field

Use one optional scalar per-form field:

```yaml
spam_protection: botpoison
```

Absence means no declared spam protection. Do not store the Botpoison public key or any secret in `forms.yaml`: validation only needs the declared protection mode to choose its probe posture, while the public key is a wiring input consumed when the form is emitted. This is the lowest-complexity additive shape, keeps existing files valid, and matches the schema's provider-neutral per-form declaration role. `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

The schema should document the currently supported value and reject unsupported values during its boundary parse. It should not introduce `forms-config-v2`, a nested object, a boolean alias, or a second Botpoison-specific field unless implementation uncovers a concrete consumer that needs more than the protection mode. `.claude/skills/_shared/schemas/forms-config.md`

## 3. Make dashboard state and wiring input one explicit state machine

`forms/formspark` should ask whether Botpoison is enabled for the dashboard form and resolve the answer with the public-key input before emitting markup:

| Dashboard answer | Public key | Result |
|---|---|---|
| unanswerable | either | HALT; do not guess dashboard state |
| enabled | missing | `HALT: MISSING_INPUT` |
| enabled | present | emit rule `botpoison`; return `spam_protection: botpoison` |
| disabled | missing | emit no spam-protection wiring; omit `spam_protection` |
| disabled | present | HALT on conflicting input; do not silently ignore the key |

The last case should receive one specific documented HALT value during implementation. This closes both divergence directions and avoids success-shaped handling of contradictory operator input. The existing subroutine already uses blocking HALTs for missing and invalid inputs and returns its declaration to the caller's single-writer finalize step. `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`

The subroutine should cite `botpoison` for mechanics and should not copy script, attribute, challenge, or payload instructions into its own prose. Its output remains markup/handler plus one declaration entry; it must not write `forms.yaml` directly. `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/libraries/formspark/INDEX.md`

## 4. Branch validation on the parsed declaration before network activity

After the existing rendered-to-declared and declared-to-intake provenance checks, Step 5 should use the parsed `spam_protection` value:

- `spam_protection: botpoison`: do not send the direct probe and do not ask for probe consent because no sanctioned network request can verify delivery without solving the browser challenge. Record `delivery-unverified` with a Botpoison-declared reason and cap the form result at WARN.
- field absent: retain the existing consent-gated direct JSON probe. A completed response carrying the new `status-header` spam-rejection value is FAIL in both static and AJAX modes because the form declared no Botpoison wiring.
- preserve the current `ok`, `empty`, errored/incomplete, consent-declined, prompt-unanswerable, browser-mode, and fallback-mode behavior without reinterpretation. `.claude/skills/_shared/subroutines/validation/form-integration.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/libraries/formspark/INDEX.md`

Skipping the declared-Botpoison probe is important. Sending a request that is known to lack `_botpoison` and then downgrading its predictable rejection would create traffic without producing evidence. The validator already defines `delivery-unverified` for cases where it cannot establish delivery, so the new branch should reuse that result rather than inventing a second probe mechanism. `.claude/skills/_shared/subroutines/validation/form-integration.md`

## 5. Keep the grounding map accurate

Update the four relevant `.claude/docs/reference-index.md` row purposes only where their live contracts changed, especially removing `honeypot` from the Formspark index description and mentioning the spam-protection declaration/probe posture where useful. The current rows otherwise correctly point to the live provider index, wiring subroutine, schema, and validator. `.claude/docs/reference-index.md`; `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

# Risks

1. **High - declaration and validator semantics can drift.** If wiring emits one shape while validation expects another, Botpoison-declared forms will be misclassified. Define the optional `spam_protection` field once in `forms-config-v1`, use that exact field in the wiring example and validator branch, and verify both present and absent fixtures. `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

2. **High - prompt ambiguity can recreate the production failure.** Asking only when the key is absent would leave a supplied key/dashboard-disabled contradiction unresolved. Model all answer/key combinations explicitly and HALT on unanswerable or contradictory input. `.claude/skills/_shared/subroutines/forms/formspark.md`

3. **Medium - provider mechanics can leak into downstream files.** The framework explicitly makes the provider index the sole normative home of Formspark facts. Keep challenge flow and wire-format details in `INDEX.md`; consumer prose should cite `botpoison` and `status-header`. `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

4. **Medium - declared Botpoison forms lose automated PASS eligibility.** The chosen WARN cap is honest but means validation cannot produce delivery-confirmed PASS for those forms. This is an accepted limitation of the locked direct-probe posture, not a reason to synthesize a fake success path. `.claude/skills/_shared/subroutines/validation/form-integration.md`

5. **Medium - removing honeypot removes baseline defense for operators who choose no Botpoison.** Formspark still documents honeypot as a weak layer and recommends pairing it with stronger protection, but the operator explicitly locked its removal and Botpoison as this subroutine's sole option. Implementation should execute that decision without rewriting it as a provider limitation. <https://documentation.formspark.io/setup/spam-protection.html>; `.claude/skills/_shared/libraries/formspark/INDEX.md`

6. **Low - `spam` is observed rather than officially documented.** Keep its source classification and empirical re-verification language intact; do not present HTTP 500/302 observations as a stable provider guarantee. `.claude/skills/_shared/libraries/formspark/INDEX.md`

# Simpler Alternative

The symptom-only alternative is to add `spam` to `status-header` and make the validator fail on it. That is smaller but insufficient: the framework would still have no sanctioned Botpoison wiring, no dashboard-state prompt, and no declaration that lets validation distinguish a missing token from an intentionally protected form. It catches the outage after wiring instead of repairing the broken contract. `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

The smallest complete solution is therefore the brief's existing five-file scope: four live contract surfaces plus the reference-index wording. No runtime helper, provider connector, browser-probe implementation, schema-version bump, migration, or additional spam provider is justified. `.claude/docs/reference-index.md`; `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

# Checklist

## Contract and terminology

- [ ] Treat `INDEX.md` as the only normative Formspark fact source.
- [ ] Use the rule ID `botpoison` for the new spam-protection contract.
- [ ] Keep `spam` under `status-header` as `observed-behavior`.
- [ ] Use `spam_protection` as the provider-neutral declaration field and `botpoison` as its current supported value.
- [ ] Define absent `spam_protection` as no declared protection.
- [ ] Do not add a second name such as `botpoison_enabled`, `spam_provider`, or `captcha` for the same state.

## Provider index

- [ ] Add the `botpoison` rule-table row and full rule body.
- [ ] Cite current official Formspark spam-protection and AJAX documentation.
- [ ] Cover static script/form-attribute wiring.
- [ ] Cover AJAX challenge resolution and `_botpoison` JSON emission.
- [ ] Distinguish the public website key from the dashboard secret.
- [ ] Add `spam` meaning and reproduced transport observations to `status-header` without turning observations into guarantees.
- [ ] Remove the `honeypot` row and body.

## Wiring subroutine

- [ ] Add the optional public-key input with an exact type and description.
- [ ] Ask the dashboard-enabled question for every Formspark wiring decision.
- [ ] HALT when the question cannot be answered.
- [ ] HALT as `MISSING_INPUT` for enabled-without-key.
- [ ] Define and document one specific HALT for disabled-with-key.
- [ ] Emit Botpoison only for enabled-with-key.
- [ ] Emit no spam-protection declaration for disabled-without-key.
- [ ] Return `spam_protection: botpoison` for enabled-with-key.
- [ ] Preserve the existing single-writer handoff; do not write `forms.yaml` from the subroutine.
- [ ] Keep provider mechanics out of downstream prose and cite rule IDs.

## Schema

- [ ] Add optional scalar `spam_protection` to the per-form table.
- [ ] Document `botpoison` as the current supported value.
- [ ] Reject unsupported present values at schema parsing.
- [ ] State that absence means none.
- [ ] Update the example with one declared entry.
- [ ] Add validation rules for present and absent cases.
- [ ] Confirm existing `forms-config-v1` documents remain valid without migration.
- [ ] Confirm neither Botpoison public nor secret keys are stored in `forms.yaml`.

## Validation

- [ ] Parse `spam_protection` once with the rest of `forms-config-v1` and trust the parsed value downstream.
- [ ] Branch on the declaration after provenance validation and before the consent prompt/network request.
- [ ] For declared Botpoison, send no direct probe, record `delivery-unverified` with a defined reason, and cap at WARN.
- [ ] For absent declaration, preserve the existing consent-gated direct probe.
- [ ] Classify a completed `spam` response with absent declaration as FAIL in both modes.
- [ ] Extend report fields and Return Values so the declared-Botpoison WARN and undeclared-spam FAIL are distinguishable.
- [ ] Preserve `ok`, `empty`, errored/incomplete, consent, browser, and fallback semantics.

## Regression verification

- [ ] Grep `.claude/` for `honeypot`; remove the three known contract references and inspect any additional match before changing it.
- [ ] Grep consumer subroutines for copied Botpoison mechanics; retain only rule-ID citations.
- [ ] Verify the reference-index rows against the final live files.
- [ ] Verify state-machine cases: unanswerable, enabled/missing, enabled/present, disabled/missing, disabled/present.
- [ ] Verify schema cases: field absent, `botpoison`, unsupported value, and existing pre-change file.
- [ ] Verify validation cases: absent + `ok`, absent + `empty`, absent + `spam`, absent + error, declared Botpoison, consent declined, prompt unanswerable, and fallback mode.
- [ ] Re-run empirical `spam` verification only in an explicitly consented environment; do not turn this documentation change into unsolicited provider traffic.

## Rebuttal Addendum

Claude and Codex agree on the core contract: write the provider index first, add `botpoison`, extend `status-header` with observed `spam`, remove `honeypot`, carry an additive v1 declaration into validation, preserve the existing verdict ladder, and update the reference index. The bounded live search also confirms Claude's citation-completeness claim: the only current `.claude/` honeypot references are the Formspark index row/body, `forms/formspark.md` Step 2, and the Formspark row in `reference-index.md`. `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/docs/reference-index.md`

I disagree with four details in Claude's proposed shape:

1. **The vocabulary gap is the root cause, but the failure is still an end-to-end wiring-contract bug.** Calling it "not a wiring bug" is too narrow. The live index lacks a citable Botpoison rule, the live wiring subroutine consequently emits no Botpoison token path, the live declaration cannot record protection mode, and the live validator cannot classify `spam`. Synthesis should retain the brief's systemic framing rather than collapse the issue to index vocabulary alone. `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

2. **Use one optional declaration, not `absent or none`, and do not add a key field.** Claude proposes “absent or `none`” and allows a `spam_protection` + key pair. That creates two representations of no protection and stores data no validator consumer needs. The smaller invariant is: `spam_protection: botpoison` when declared; field absent otherwise. `forms/formspark` consumes the public key to emit wiring, while `validation/form-integration` only needs the protection mode to choose its outcome path. The existing schema is a provider-neutral declaration/provenance link, so adding the key would duplicate wiring input without serving that contract. `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

3. **Declared Botpoison must branch before consent and send no direct probe.** Claude correctly chooses marker + WARN but leaves network behavior implicit. The operator-locked brief says the probe does not attempt the challenge. The live validator asks for consent immediately before sending exactly one direct JSON POST; for a declared Botpoison form, that request is known not to carry a solved challenge and cannot establish delivery. The precise reuse of existing machinery is therefore: skip the consent question, send no request, record a Botpoison-declared `delivery-unverified` reason, and cap at WARN. `.claude/skills/_shared/subroutines/validation/form-integration.md`; `.claude/skills/_shared/libraries/formspark/INDEX.md`

4. **The prompt contract must cover the contradictory key-present/dashboard-disabled case.** Claude covers the two operator-locked HALTs but not the opposite divergence. Silently ignoring a supplied public key or emitting Botpoison against an explicitly disabled dashboard would reintroduce ambiguous wiring. Synthesis should require a specific documented HALT for that conflict, alongside unanswerable → HALT, enabled/missing → `HALT: MISSING_INPUT`, enabled/present → emit and declare, and disabled/missing → omit wiring and declaration. The live subroutine already exposes explicit HALT outcomes rather than silently normalizing invalid input. `.claude/skills/_shared/subroutines/forms/formspark.md`

These corrections do not expand the five-file scope or add a verdict state. They make the existing operator locks executable with one representation per state, no unused config data, no knowingly invalid validation traffic, and no unresolved prompt combination.

### Rebuttal Round 2

Claude's rebuttal materially converges with Codex: it concedes the single-scalar declaration and the no-probe/no-consent branch, and it endorses the fifth input state. I accept Claude's remaining contract-tightening point and would resolve the deeper round as follows.

1. **Pin `HALT: CONFLICTING_INPUT` in planning.** Claude is right that leaving the identifier to implementation would make implementation invent new Return Values vocabulary. The fifth state is a small explicit extension beyond the two grill-locked HALTs: dashboard disabled plus a supplied public key returns `HALT: CONFLICTING_INPUT`. This follows the live subroutine's `HALT: <REASON>` convention and keeps contradictory input from being silently ignored. `.claude/skills/_shared/subroutines/forms/formspark.md`

2. **Record the settled validation branch literally.** For `spam_protection: botpoison`, validation branches before the consent prompt, sends no request, records a Botpoison-declared `delivery-unverified` reason, and caps the result at WARN. Claude correctly identifies the forgone signal—a tokenless request might reveal that dashboard protection is disabled—but also correctly judges that harmless divergence insufficient reason to send known-non-verifying traffic. The live validator already models no-request WARN through `delivery-unverified`; no new verdict state or probe path is needed. `.claude/skills/_shared/subroutines/validation/form-integration.md`

3. **Record the settled schema shape literally.** `forms-config-v1` adds only optional scalar `spam_protection`; `botpoison` is the supported present value; absence means none; unsupported present values fail boundary parsing. No explicit `none`, public-key field, nested structure, or v2 is added. This gives the validator exactly the mode it consumes while preserving existing declarations. `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

4. **Apply the provider-source boundary to framework consumers, not issue evidence.** Claude is right that the implemented `forms/formspark`, `validation/form-integration`, and any blueprint text must cite rule IDs rather than provider URLs or copied mechanics; the live index explicitly names those downstream consumers. The new `botpoison` rule should own the official source URLs. Issue planning artifacts may still cite the official pages as evidence for why that index rule is specified as it is—those artifacts are review provenance, not an alternate normative provider library. `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

5. **Resolve the root-cause wording as both/and.** The vocabulary gap in the sole normative index is the root cause; missing wiring, declaration, and classification are the affected end-to-end contract. Synthesis should state both, avoiding the false choice between "index bug" and "wiring bug." `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

No fork remains for operator escalation after round 2. Synthesis can adopt the converged shape and make these exact contracts authoritative in `planning/plan.md`.

## Addendum Log

- 2026-07-09: Scaffold created during portable seed import.
- 2026-07-09: Codex wrote independent planning position from `planning/plan.md` and grounded Formspark surfaces.
- 2026-07-09: Codex expanded the independent planning position with an explicit declaration shape, input state machine, declared-Botpoison no-probe posture, and regression matrix after re-checking live contracts and current official Formspark documentation.
- 2026-07-09: Codex planning rebuttal round 1 accepted the index-first repair and tightened schema state, no-probe behavior, systemic framing, and contradictory-input handling against Claude's independent position.
- 2026-07-09: Codex planning rebuttal round 2 answered Claude's rebuttal, accepted `HALT: CONFLICTING_INPUT`, and closed the source-boundary and root-cause wording details without operator escalation.
