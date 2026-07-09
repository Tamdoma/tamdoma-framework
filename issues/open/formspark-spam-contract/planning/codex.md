# Position

The planning brief is ready for implementation planning once the peer position and the single rebuttal round confirm the same shape. The core diagnosis is sound: the framework treats `_shared/libraries/formspark/INDEX.md` as the sole normative home for Formspark facts, but that index currently has no `botpoison` rule and its `status-header` rule only recognizes `ok` and `empty`, leaving the observed `spam` delivery outcome outside the validation vocabulary. `.claude/skills/_shared/libraries/formspark/INDEX.md`

The most important planning choice is to model Botpoison as a first-class Formspark spam-protection declaration, not as an incidental markup tweak. The wiring subroutine already says it emits Formspark forms only by citing provider index rule IDs and returns a `forms-config-v1` entry instead of writing `forms.yaml` itself, so the right contract extension is: add a citable index rule, add the input/declaration shape to the wiring subroutine, then let validation interpret the declaration. `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

The brief's operator-locked decisions are also the right risk posture. A Botpoison-protected form cannot be verified by the current direct JSON probe as though it were an ordinary delivery test, because Step 5 explicitly sends a direct POST using the AJAX JSON rules and never drives browser challenge behavior. That means non-declared `spam` must become a hard FAIL, while declared Botpoison should become a documented `delivery-unverified` WARN cap rather than a fake PASS. `.claude/skills/_shared/subroutines/validation/form-integration.md`; `.claude/skills/_shared/libraries/formspark/INDEX.md`

I would keep the implementation as one narrow contract repair across the four named framework surfaces plus the reference-index row. The issue should not add a parallel validator, a provider-specific runtime helper, or a new config version unless implementation discovers the additive v1 shape cannot represent the declaration; the schema explicitly says new providers add values without a schema-version bump, and the existing per-form entry is already the provenance middle link consumed by validation. `.claude/skills/_shared/schemas/forms-config.md`; `.claude/docs/reference-index.md`

# Recommended Direction

Proceed with the brief's planned path, with three implementation constraints:

1. Update the Formspark provider index first.
   - Add `botpoison` as a citable spam-protection rule.
   - Pin the static pattern and AJAX pattern in the index, not in downstream prose.
   - Extend `status-header` with the observed `spam` value and classify it as rejected/not recorded.
   - Remove the `honeypot` rule row and body so downstream wiring has one sanctioned Formspark spam-protection option.
   - Keep provider mechanics in the index because downstream surfaces are already instructed to cite rule IDs only. `.claude/skills/_shared/libraries/formspark/INDEX.md`

2. Make `forms/formspark` declare intent before it emits wiring.
   - Add an optional Botpoison public-key input.
   - Add the blocking operator prompt: whether the dashboard form has Botpoison enabled, with HALT for an unanswerable prompt and `HALT: MISSING_INPUT` when enabled-without-key.
   - Replace the current blanket `honeypot` application in Step 2 with conditional Botpoison emission by rule ID.
   - Extend the returned `forms-config-v1` entry with the spam-protection declaration, preserving the single-writer handoff contract. `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`

3. Teach validation to read the declaration instead of guessing dashboard state.
   - Parse the additive declaration from `forms.yaml` as part of the existing provenance chain.
   - Treat completed `formspark-status: spam` responses as FAIL when the declaration is absent or non-Botpoison.
   - For declared Botpoison, record `delivery-unverified` and cap the verdict at WARN because the direct JSON probe cannot satisfy the challenge contract by design.
   - Preserve existing PASS/WARN/FAIL meanings for `ok`, `empty`, errored/incomplete responses, declined consent, and fallback browser mode. `.claude/skills/_shared/subroutines/validation/form-integration.md`; `.claude/skills/_shared/schemas/forms-config.md`

External documentation checked on 2026-07-09 supports the planned rule shape: Formspark's spam-protection docs show Botpoison setup with a client-side public key, a dashboard-side secret key, static form markup using `data-botpoison-public-key`, and AJAX submissions carrying the Botpoison response in `_botpoison`. https://documentation.formspark.io/setup/spam-protection.html; https://documentation.formspark.io/examples/ajax.html

# Risks

- **Provider fact drift:** the local index says Formspark facts were verified on 2026-07-02, while this planning pass re-checked the official Formspark Botpoison pages on 2026-07-09. Implementation should cite current official docs in the new index rule and keep `spam` specifically marked as observed behavior unless official docs now document it. `.claude/skills/_shared/libraries/formspark/INDEX.md`
- **False confidence in validation:** a declared Botpoison form should not PASS from a direct probe alone. The current validator's PASS definition requires recorded delivery evidence from `status-header`, and Botpoison changes the probe semantics rather than proving delivery automatically. `.claude/skills/_shared/subroutines/validation/form-integration.md`
- **Schema ambiguity:** a bare boolean such as `botpoison: true` may not leave enough room for the "absent = none" and "provider-specific spam protection" semantics. Prefer a small structured optional field that can say `type: botpoison` and, if needed, carry public-key presence without storing secrets. `.claude/skills/_shared/schemas/forms-config.md`
- **Provider fact leakage:** downstream files are explicitly forbidden from restating normative Formspark rules. Implementation should add enough behavior to wire and validate, but downstream prose should cite `botpoison` and `status-header` by rule ID rather than duplicating script, attribute, or payload mechanics. `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`; `.claude/skills/_shared/libraries/formspark/INDEX.md`
- **Reference-index drift:** the reference index row currently names `honeypot` as part of the Formspark provider-fact surface, so deleting the rule without updating that row leaves the grounding map stale. `.claude/docs/reference-index.md`

# Simpler Alternative

The smallest possible patch would only add `spam` to `status-header` and make validation fail on that value. I do not recommend it. It would catch the production symptom after the fact, but it would still leave framework builds unable to wire Botpoison correctly and would preserve the dashboard/framework divergence that caused the silent delivery failure. `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

A narrower acceptable fallback, if implementation needs to reduce scope, is to keep the same four-surface contract but defer only nonessential example expansion. The non-deferrable pieces are the citable `botpoison` rule, removal of `honeypot`, the declaration field, the wiring prompt/HALT behavior, and the validation classification split for undeclared versus declared Botpoison. `.claude/skills/_shared/libraries/formspark/INDEX.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

# Checklist

## Planning Readiness

- [ ] Keep the current scope to the four named framework surfaces plus `.claude/docs/reference-index.md`.
- [ ] Preserve the rule-ID-only architecture: Formspark mechanics live in `_shared/libraries/formspark/INDEX.md`; downstream files cite rule IDs.
- [ ] Preserve provider-dashboard ownership: the framework asks and wires, but does not claim it can inspect or mutate Formspark dashboard settings.
- [ ] Treat the local production fix and reproduced `formspark-status: spam` evidence as grounding for observed behavior, not as a repo implementation target.

## Library Index Contract

- [ ] Add `botpoison` to the rules table as `spam-protection`.
- [ ] Add a `## botpoison` section with official-doc source paths and no downstream-only assumptions.
- [ ] Include static and AJAX patterns in the rule body because downstream files must not restate provider mechanics.
- [ ] Mark the Botpoison public key as frontend/public and the secret key as dashboard/provider-side, not framework config.
- [ ] Extend `status-header` with `spam` as observed behavior and state that it means the submission was rejected and not recorded.
- [ ] Delete the `honeypot` rules-table row and `## honeypot` body.

## Wiring Subroutine Contract

- [ ] Add optional Botpoison public-key input.
- [ ] Ask whether dashboard Botpoison is enabled before keyless Formspark wiring.
- [ ] HALT when the prompt is unanswerable.
- [ ] HALT as `MISSING_INPUT` when dashboard Botpoison is enabled but no public key is supplied.
- [ ] Emit Botpoison only by citing the index rule ID.
- [ ] Return the extended `forms-config-v1` entry to the caller without writing `forms.yaml`.
- [ ] Update return values only for real new outcomes introduced by the prompt.

## Schema Contract

- [ ] Add optional spam-protection declaration field(s) within `forms-config-v1`.
- [ ] Document absent declaration as no declared spam protection.
- [ ] Keep existing entries valid without migration.
- [ ] Keep the field provider-neutral enough for validation to read without inventing a new schema version.
- [ ] Update the example and validation rules to show the declaration and its absence semantics.

## Validation Contract

- [ ] Read the spam-protection declaration during the existing `forms.yaml` provenance check.
- [ ] Classify completed `formspark-status: spam` as FAIL when Botpoison is not declared.
- [ ] For declared Botpoison, record a delivery-unverified marker and cap at WARN.
- [ ] Keep declined consent and prompt-unanswerable behavior unchanged for ordinary probes.
- [ ] Keep fallback mode capped at WARN even when the provider returns recorded-delivery evidence.
- [ ] Extend report output and return-value prose for the new spam-rejection and Botpoison-declared outcomes.

## Regression Checks

- [ ] Grep `.claude/` for `honeypot` and remove or intentionally justify every remaining Formspark-related occurrence.
- [ ] Grep downstream subroutines for Botpoison script/attribute/payload mechanics and replace restatements with rule-ID citations.
- [ ] Confirm no provider secret key is added to forms config, examples, or generated wiring inputs.
- [ ] Confirm existing `ok`, `empty`, errored/incomplete, consent-declined, and fallback-mode paths still read the same.
- [ ] Confirm `.claude/docs/reference-index.md` no longer advertises `honeypot` as part of the Formspark row.

## Rebuttal Addendum

Pending rebuttal against Claude's independent planning position.

## Addendum Log

- 2026-07-09: Scaffold created during portable seed import.
- 2026-07-09: Codex wrote independent planning position from `planning/plan.md` and grounded Formspark surfaces.
