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
- `forms/formspark` treats Botpoison as its sole spam-protection option: optional public-key input plus a blocking operator prompt that resolves dashboard state against the key input through an explicit five-state machine, so wiring and dashboard state never silently diverge in either direction.
- `forms-config-v1` carries one optional scalar declaration (`spam_protection: botpoison`); absence means no declared protection.
- `validation/form-integration` classifies a completed spam-rejected probe on a form without the declaration as a hard FAIL, and for declared-Botpoison forms branches before the consent prompt, sends no probe, records a Botpoison-declared `delivery-unverified` reason, and caps at WARN.

## Violated Intent

`INDEX.md` declares itself the sole normative home of Formspark provider facts; downstream surfaces cite rule IDs only. A provider fact missing from the index is therefore missing from the entire framework: no skill may know it, no validator may check it. Botpoison and the `spam` status value are exactly such missing facts. The vocabulary gap in the index is the root cause; the blast radius is the whole end-to-end wiring-declaration-validation contract, and both statements are true at once — the missing rule left the wiring subroutine with no token path, the schema with no declaration, and the validator with no classification branch, producing a total silent delivery failure the validation contract could not detect.

## Broken Systemic Contract

1. **`_shared/libraries/formspark/INDEX.md`** — no `botpoison` rule (spam-protection category has only `honeypot`); `status-header` documents only `ok` and `empty`, so the observed `spam` value is outside the pinned vocabulary.
2. **`_shared/subroutines/forms/formspark.md`** — no Botpoison input, no emission pattern to cite; Step 2 mandates `honeypot` in both modes (unenforced and silently skippable in practice); the `forms-config-v1` entry carries no spam-protection declaration.
3. **`_shared/subroutines/validation/form-integration.md`** — Step 5 interprets probe responses strictly through the two-value `status-header` rule; a completed `spam` response fits neither branch. The probe transport (direct JSON POST per `ajax-json-headers`/`ajax-json-body`) can never solve a Botpoison challenge, so the probe contract and a Botpoison rule are mutually incompatible as written.

## Scope

- `.claude/skills/_shared/libraries/formspark/INDEX.md` — add `botpoison` rule; extend `status-header` with `spam` as pinned `observed-behavior`; remove the `honeypot` rule (table row and body).
- `.claude/skills/_shared/subroutines/forms/formspark.md` — Botpoison as the subroutine's sole spam-protection option; five-state operator prompt contract; emission via rule citation; `forms-config-v1` entry carries the declaration; Return Values gains `HALT: CONFLICTING_INPUT`.
- `.claude/skills/_shared/schemas/forms-config.md` — one optional scalar `spam_protection` field added to the per-form entry.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — declaration-driven Step 5 branch order; `spam` FAIL classification; no-probe posture for declared forms.
- `.claude/docs/reference-index.md` — row purposes for the touched files updated where their described contracts change.

## Non-Goals

- No change to the rule-ID-only citation architecture; the fix goes through the index, not around it.
- Provider-dashboard configuration (enabling/disabling Botpoison, redirect allowlisting) remains operator-owned and out of framework scope.
- The already-applied local fix on the exposing site is out of scope; it is evidence.
- Turnstile or other challenge providers out of scope unless trivially covered by the same rule shape.
- No new verdict states, no second probe mechanism, no runtime helper, no provider connector, no schema v2, no migration.

## Deliverables

- Citable `botpoison` rule in the library index (static: async `@botpoison/browser` script + `data-botpoison-public-key` on the form element; AJAX: client-side challenge solve + `_botpoison` token in the JSON payload; public key recorded as a non-secret client identifier; official Formspark documentation URLs cited in this rule body and nowhere downstream).
- `status-header` rule extended with `spam` as pinned `observed-behavior` (completed responses carrying `formspark-status: spam`; HTTP 500 on JSON transport; 302-to-error-page on static transport; submission rejected and not recorded), with observations kept observational, not presented as provider guarantees.
- `forms/formspark` updated: optional Botpoison public-key input, five-state prompt contract, emission pattern citation, declaration entry addition, Return Values extended with `HALT: CONFLICTING_INPUT`.
- `forms-config` schema updated with optional scalar `spam_protection` (`botpoison` the only supported value; absence means none; unsupported present values rejected at the boundary parse; no key field).
- `validation/form-integration` updated: declaration branch before consent; spam-value FAIL branch for non-declared forms; no-probe `delivery-unverified` WARN-capped posture for declared forms.

## Inputs Reviewed

- Seed report: `issues/open/formspark-spam-contract.md` (also the lifecycle `seed_path`).
- `.claude/docs/reference-index.md` — Shared Libraries/Subroutines rows for the four Formspark surfaces.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` (live, full read).
- `.claude/skills/_shared/subroutines/forms/formspark.md` (live, full read).
- `.claude/skills/_shared/subroutines/validation/form-integration.md` (live, full read).
- `.claude/skills/_shared/schemas/forms-config.md` (live, full read).
- Both planning consultant positions plus both rebuttal addendums including the operator-requested round-2 exchange (`planning/claude.md`, `planning/codex.md`).
- Official Formspark documentation (spam-protection and AJAX pages) as evidence for the index rule's mechanics — normative only once pinned into `INDEX.md`.

## Findings

- The seed's claims all confirm against live surfaces: `status-header` pins only `ok`/`empty` (`INDEX.md ## status-header`); `honeypot` names Botpoison as the stronger option with no rule (`INDEX.md ## honeypot`); `forms/formspark.md` Step 2 mandates `honeypot` in both modes; `form-integration.md` Step 5 mandates the JSON probe transport.
- `status-header` already carries the `observed-behavior` source category and an explicit re-verify-empirically instruction, so pinning `spam` from reproduced production evidence is the sanctioned extension path, not a new mechanism.
- `forms-config-v1` states "new providers add values, not schema versions" for `provider`; the schema's own change posture favors additive fields over a v2 bump. The schema has no sentinel-value vocabulary anywhere — every per-form field uses presence plus "Must ..." constraints — so absence is its native representation of "none".
- `form-integration` Step 5 already has a graded outcome ladder (recorded-delivery / dropped-empty FAIL / errored-incomplete WARN `delivery-unverified`) and a consent-declined path that models "probe never fires → `delivery-unverified` → at most WARN"; the declared-Botpoison posture reuses that machinery exactly.
- `forms/formspark` Return Values is a closed two-value HALT vocabulary today (`HALT: MISSING_INPUT`, `HALT: INVALID_MODE`); any third value is new contract vocabulary and is therefore pinned in planning, not invented during implementation.
- Exactly three surfaces cite `honeypot` today (confirmed independently by both consultants): the index itself, `forms/formspark.md` Step 2, and the `reference-index.md` row purpose for `INDEX.md`.

## Judge Synthesis

Both consultants independently arrived at the same load-bearing structure: index-first ordering, `spam` pinned as `observed-behavior`, honeypot removal executed as a framework product decision (not a claim Formspark removed the feature), an additive optional v1 declaration, HALT-on-unanswerable and enabled-without-key, and the declared-Botpoison WARN cap on existing `delivery-unverified` machinery. The rebuttal rounds resolved every remaining difference by concession or convergence; no fork required operator escalation. The four resolutions, each adopted on evidence:

1. **Declaration shape (Codex's position adopted).** One optional scalar — `spam_protection: botpoison` when declared, field absent otherwise, unsupported present values rejected at the schema's boundary parse. No explicit `none` value (the schema has no sentinel-value style, and two spellings of one state is an illegal-state surface), no public-key field (no reader of `forms.yaml` consumes the key; it is a build-time wiring input whose durable record is the emitted markup), no nested structure, no v2.
2. **Probe posture for declared-Botpoison forms (Codex's position adopted).** Validation branches on the parsed declaration after provenance checks and before the consent prompt: no consent question, no request, a Botpoison-declared `delivery-unverified` reason recorded, verdict capped at WARN. The forfeited signal — a tokenless probe could reveal declared-but-dashboard-disabled divergence — is in the harmless direction (submissions still deliver) and does not justify known-non-verifying traffic against every correctly-protected form.
3. **Fifth input state (Codex's substance + Claude's contract timing adopted).** The prompt contract covers dashboard-disabled-with-key as an explicit HALT — silently ignoring a supplied key is the same success-shaped divergence this issue exists to kill. This is a recorded extension of grill-locked decision 3 (which locked only unanswerable and enabled-without-key), and its identifier is pinned now as `HALT: CONFLICTING_INPUT` per the existing `HALT: <REASON>` shape, because Return Values is a closed vocabulary that planning, not implementation, extends.
4. **Framing and source boundary (both/and).** The index vocabulary gap is the root cause; the broken contract is end-to-end across all four surfaces — the brief states both. Official Formspark documentation URLs land only in the `botpoison` rule body's source references; implemented downstream surfaces cite rule IDs only (issue artifacts may cite the URLs as evidence provenance).

## Decision

Adopt the five-file, index-first repair with these settled contracts:

1. **Probe posture for Botpoison-declared forms:** branch before consent; no probe fires and no consent prompt is asked; record the Botpoison-declared `delivery-unverified` reason; cap the verdict at WARN. (Grill-locked, sharpened by synthesis to the literal no-request/no-consent shape.)
2. **Fate of the `honeypot` rule:** deleted from the library index entirely (rules table row and `## honeypot` body); `forms/formspark` stops citing it and Botpoison becomes the subroutine's sole spam-protection option; all three known citers updated in this issue. (Grill-locked.)
3. **Operator prompt contract — five explicit states:**

   | Dashboard answer | Public key | Result |
   |---|---|---|
   | unanswerable | either | HALT; never guess dashboard state |
   | enabled | missing | `HALT: MISSING_INPUT` |
   | enabled | present | emit rule `botpoison`; declare `spam_protection: botpoison` |
   | disabled | missing | emit no spam-protection wiring; omit the field |
   | disabled | present | `HALT: CONFLICTING_INPUT`; never silently ignore a supplied key |

   The first two HALTs are grill-locked; the fifth state and its pinned identifier are a synthesis-recorded extension of that lock.
4. **Schema shape:** one additive optional scalar `spam_protection` within `forms-config-v1`; `botpoison` is the only supported value; absence means no declared protection; unsupported present values fail the boundary parse; no key field, no `none` value, no version bump; existing `forms.yaml` files stay valid without migration. (Grill-locked shape, sharpened to single-representation.)
5. **Execution ordering:** the index changes land first; all downstream text is written purely as rule-ID citations. Provider documentation URLs live only in the index rule body.

Residual risks accepted with the decision:

- **Deliberate behavior changes, not regressions:** unattended builds that previously wired Formspark forms silently will now HALT at the prompt; legacy sites without the declaration whose dashboards have Botpoison enabled will FAIL re-validation where they previously passed or WARNed. Rollout notes must present both as intended.
- **Declared-Botpoison forms lose automated delivery-confirmed PASS eligibility** — an honest limitation of the locked no-probe posture, not a gap to paper over with a fake success path.
- **`spam` transport observations are `observed-behavior`** from one production reproduction; the rule keeps the index's re-verify-empirically instruction covering them.
- **Restatement creep** is the highest implementation risk; Workstream E's greps are the enforcement.

## Detailed Checklist

### Workstream A: Library index (`_shared/libraries/formspark/INDEX.md`) — lands first

- [ ] Add `botpoison` rule row (`spam-protection` category) with official-docs source citation (spam-protection and AJAX documentation URLs live here and nowhere downstream).
- [ ] Write the `## botpoison` rule body: static pattern (async `@botpoison/browser` script + `data-botpoison-public-key` attribute), AJAX pattern (client-side solve, `_botpoison` token in the JSON payload, stated interaction with `ajax-json-body` — the token travels as a JSON key like the control fields do), public key as non-secret client identifier, dashboard secret as operator-owned.
- [ ] Extend `## status-header` with the `spam` value as pinned `observed-behavior`, including the reproduced evidence shape (completed response + `formspark-status: spam`; HTTP 500 JSON transport; 302-to-error-page static transport) and its meaning (rejected by spam protection, not recorded); keep the delivery meaning distinct from the transport-specific observations and do not present the latter as provider guarantees.
- [ ] Remove the `honeypot` rule: delete its rules-table row and the `## honeypot` body section.
- [ ] Keep the rules table `source` column accurate for all changes.

### Workstream B: Wiring subroutine (`_shared/subroutines/forms/formspark.md`)

- [ ] Add optional Botpoison public-key input to the Input table with exact type and description.
- [ ] Replace the Step 2 `honeypot` citation with the Botpoison spam-protection option (sole option; no honeypot emission remains); cite rule `botpoison` by ID with zero restated mechanics.
- [ ] Specify the blocking operator prompt implementing the five-state table from `## Decision`: unanswerable → HALT; enabled-without-key → `HALT: MISSING_INPUT`; enabled-with-key → emit and declare; disabled-without-key → omit wiring and field; disabled-with-key → `HALT: CONFLICTING_INPUT`.
- [ ] Emit the `botpoison` rule's pattern (by rule ID) for enabled-with-key, in both static and AJAX modes.
- [ ] Extend the Step 3 `forms-config-v1` entry with `spam_protection: botpoison` for enabled-with-key; preserve the single-writer handoff (the subroutine still never writes `forms.yaml`).
- [ ] Extend Return Values with `HALT: CONFLICTING_INPUT` (third HALT value; follows the existing `HALT: <REASON>` shape).

### Workstream C: Schema (`_shared/schemas/forms-config.md`)

- [ ] Add optional scalar `spam_protection` to the per-form entry within `forms-config-v1` (no version bump); document `botpoison` as the only supported value and absence as no declared protection; no key field and no `none` value.
- [ ] Reject unsupported present values at the schema's boundary parse (validation-rules section).
- [ ] Update the example with one declared entry; confirm existing `forms-config-v1` documents remain valid without migration.

### Workstream D: Validation (`_shared/subroutines/validation/form-integration.md`)

- [ ] Parse `spam_protection` once with the rest of the `forms-config-v1` entry; branch on the parsed value after the provenance checks and **before the consent prompt and any network activity**.
- [ ] Declared Botpoison: no consent prompt, no probe request; record `delivery-unverified` with a Botpoison-declared reason; cap the form result at WARN, reusing the existing declined/errored ladder — no new verdict states, no second probe mechanism.
- [ ] Field absent: retain the existing consent-gated direct JSON probe; a completed probe response with the `spam` value is a **FAIL** in both modes (fallback mode included).
- [ ] Extend Step 7 reporting and the Return Values section so the declared-Botpoison WARN and undeclared-spam FAIL are distinguishable outcomes.
- [ ] Preserve existing `ok`, `empty`, errored/incomplete, consent-declined, prompt-unanswerable, browser-mode, and fallback-mode behavior without reinterpretation.

### Workstream E: Verification and regression

- [ ] All new downstream text cites the index by rule ID only; no provider facts restated (grep the two subroutines for restated Botpoison mechanics and for provider documentation URLs — URLs outside `INDEX.md` are restatement by reference).
- [ ] Confirm the emitted static Botpoison pattern matches the production-proven wiring from the seed evidence (script + attribute shape).
- [ ] Verify the five prompt states: unanswerable, enabled/missing, enabled/present, disabled/missing, disabled/present.
- [ ] Verify schema cases: field absent, `botpoison`, unsupported value, existing pre-change file.
- [ ] Verify validation cases: absent + `ok`, absent + `empty`, absent + `spam`, absent + error, declared Botpoison (no consent prompt, no request), consent declined, prompt unanswerable, fallback mode.
- [ ] Existing outcomes preserved: `ok` recorded-delivery, `empty` FAIL, errored/declined WARN ladder, consent semantics, fallback-mode WARN cap all unchanged.
- [ ] No `honeypot` citation survives anywhere under `.claude/` (grep; today's citers are the index, `forms/formspark.md` Step 2, and the `reference-index.md` row purpose for `INDEX.md`; inspect any additional match before changing it).
- [ ] `.claude/docs/reference-index.md` rows for the touched files still describe their contracts accurately (drop "honeypot" from the `INDEX.md` row purpose; mention the spam-protection declaration/probe posture where useful).
- [ ] Cross-references between the four surfaces (See/Reference sections) remain consistent.
- [ ] Any empirical re-verification of the `spam` behavior happens only in an explicitly consented environment.

## Acceptance Criteria

- The library index contains a citable `botpoison` rule and a `status-header` rule whose value vocabulary includes `spam`; the `honeypot` rule no longer exists in the index and nothing under `.claude/` cites it.
- `forms/formspark` no longer cites `honeypot`; Botpoison is its sole spam-protection option, optional via a public-key input, and the prompt resolves all five dashboard/key states: HALT when unanswerable, `HALT: MISSING_INPUT` for enabled-without-key, emit-and-declare for enabled-with-key, omit for disabled-without-key, `HALT: CONFLICTING_INPUT` for disabled-with-key.
- `forms/formspark` can emit Botpoison wiring for both static and AJAX modes from a declared public-key input, and the emitted `forms-config-v1` entry declares `spam_protection: botpoison`.
- `forms-config-v1` accepts the optional scalar `spam_protection` with `botpoison` as its only supported value, rejects unsupported present values at the boundary parse, and treats absence as no declared protection; existing files validate unchanged.
- `validation/form-integration` classifies a completed spam-rejected probe on a non-declared form as FAIL (field absence counts as non-declared), and for declared forms branches before consent, sends no probe, records the Botpoison-declared `delivery-unverified` reason, and caps at WARN.
- A form wired per the new `botpoison` rule against a Botpoison-enabled dashboard form completes submission with the recorded-delivery status value and honors `_redirect` (production-proven pattern).
- No downstream surface restates provider facts or cites provider documentation URLs; all new behavior cites the index by rule ID.

## Done Means

A framework build can wire a Botpoison-protected Formspark form from a declared public key, the operator's dashboard answer and key input are resolved through five explicit states with no silent divergence path, and pre-deploy validation FAILs (instead of passing or WARNing) when a probe is spam-rejected on a form that declared no Botpoison wiring.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; Shared Libraries/Subroutines rows for the four Formspark surfaces.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` - sole normative home of Formspark provider facts; carries the `status-header` rule this issue extends and the `honeypot` rule it removes.
- `.claude/skills/_shared/subroutines/forms/formspark.md` - wiring subroutine whose Step 2 mandate, Step 3 declaration entry, and closed Return Values vocabulary this issue changes.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` - Step 5 probe contract, consent semantics, and `delivery-unverified` outcome ladder this issue extends.
- `.claude/skills/_shared/schemas/forms-config.md` - `forms-config-v1` per-form entry the `spam_protection` declaration extends; presence-based constraint style with no sentinel-value vocabulary.

## Doc/Code Tensions

- Confirmed: `INDEX.md ## status-header` pins only `ok`/`empty`; reproduced production behavior returned `spam` on completed responses. The rule's own `observed-behavior` category is the sanctioned pinning path.
- Confirmed: `INDEX.md` front matter claims sole-normative-home status, yet `## honeypot` names Botpoison as the provider-recommended stronger option with no rule making it wirable.
- Confirmed: `forms/formspark.md` Step 2 mandates library rule `honeypot` in both modes, but `validation/form-integration.md` has no check for it — the mandate is unenforced and silently skippable.
- Confirmed: `validation/form-integration.md` Step 5 requires the probe transport from `ajax-json-headers`/`ajax-json-body`; on a Botpoison-protected form that transport can never pass the challenge — the probe contract and a Botpoison rule are mutually incompatible as written; the decision resolves this by branching before consent and sending no probe for declared forms.
- Confirmed (synthesis pass): `forms/formspark.md ## Return Values` is a closed two-HALT vocabulary (`MISSING_INPUT`, `INVALID_MODE`); the fifth prompt state requires the vocabulary extension `HALT: CONFLICTING_INPUT`, pinned here.
- Confirmed (synthesis pass): `reference-index.md` rows for the four surfaces match their live contracts today; the `INDEX.md` row purpose names `honeypot` and must be updated by Workstream E when the rule is removed.

## Addendum Log

- 2026-07-09: Brief seeded from portable seed `issues/open/formspark-spam-contract.md`; all four seed-asserted tensions re-confirmed against live surfaces.
- 2026-07-09: Planning grill round 1 — operator locked probe posture (marker + WARN cap), honeypot rule removal, prompt HALT-both-cases posture, and additive-optional v1 schema shape (absent = none).
- 2026-07-09: Planning synthesis — both consultant positions plus two rebuttal rounds (operator-requested deeper debate) merged; adopted single-scalar `spam_protection` declaration, no-probe/no-consent declared-Botpoison branch, five-state prompt contract with `HALT: CONFLICTING_INPUT` pinned, index-only provider-URL boundary. No fork required operator escalation.
