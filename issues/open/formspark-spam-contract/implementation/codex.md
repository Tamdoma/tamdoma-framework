# Position

Implement the approved planning decision as one bounded five-file documentation-contract patch, in dependency order: provider index first, declaration schema second, wiring producer third, validation consumer fourth, and the reference-index descriptions last. No runtime helper, parser module, schema version, migration, or second probe path is warranted; all affected behavior is currently specified through these Markdown contracts. `.claude/skills/_shared/libraries/formspark/INDEX.md` is explicitly the sole normative Formspark fact source, while the wiring and validation subroutines cite its rule IDs rather than restating provider mechanics. (`.claude/skills/_shared/libraries/formspark/INDEX.md` — opening contract; `.claude/skills/_shared/subroutines/forms/formspark.md` — `## Notes`; `.claude/skills/_shared/subroutines/validation/form-integration.md` — `## Notes`)

The implementation should make one classification-order detail explicit: a received HTTP response is a completed response even when its status is non-2xx. Inspect `formspark-status` before treating the transport as errored, so the reproduced JSON response carrying `formspark-status: spam` on HTTP 500 becomes FAIL rather than falling into `delivery-unverified` WARN. The current validator distinguishes a completed status-header result from an errored or incomplete request, and the approved planning brief extends that distinction with `spam`. (`.claude/skills/_shared/subroutines/validation/form-integration.md` — `### Step 5: Consent-Gated Delivery Probe (both modes)`; `.claude/skills/_shared/libraries/formspark/INDEX.md` — `## status-header`)

# Recommended Direction

1. **Make the provider index internally complete before touching consumers.**
   - Replace the `honeypot` rules-table row with `botpoison`, using the existing `spam-protection` category and an official-doc source.
   - Replace `## honeypot` with `## botpoison`. Keep all provider mechanics here: the static script/form-attribute pattern, the AJAX challenge/`_botpoison` payload pattern, the public-key/non-secret distinction, and the dashboard-secret/operator-owned distinction. Cite the official Formspark spam-protection and AJAX pages in this rule body; implemented downstream files should contain neither those URLs nor those mechanics.
   - Extend `## status-header` with `spam`. Separate its stable delivery meaning (spam protection rejected the submission; it was not recorded) from the reproduced transport observations (JSON HTTP 500 and static redirect-to-error behavior). Preserve the rule's `observed-behavior` and empirical re-verification posture rather than presenting either HTTP shape as a provider guarantee.
   - These edits reshape the index's existing rule table and leaf-rule pattern; they do not introduce a parallel provider-fact surface. (`.claude/skills/_shared/libraries/formspark/INDEX.md` — `## Rules`, `## honeypot`, `## status-header`)

2. **Add the declaration discriminator to `forms-config-v1` without changing ownership or version.**
   - Add `spam_protection` to `## Per-Form Entry` as an optional scalar.
   - State one legal present value, `botpoison`; absence means no declared spam protection. Do not add `none`, a public key, a nested object, or a v2 schema.
   - Add a validation rule that a present value must equal `botpoison`, and show one declared form in the example while keeping all pre-change entries valid.
   - Preserve the existing producer/finalize/consumer chain and single-writer rule. (`.claude/skills/_shared/schemas/forms-config.md` — `## Purpose`, `## Per-Form Entry`, `## Validation Rules`, `## Single-Writer Rule`)

3. **Make wiring resolve dashboard state and key presence before emission.**
   - Add optional input `botpoison_public_key` as a string; an absent or empty value is the “missing key” state.
   - In Step 2, replace the unconditional `honeypot` application with one blocking dashboard-state question and the approved five-state table. The subroutine must not infer dashboard state from key presence.
   - Resolve the states exactly: unanswerable -> HALT; enabled/missing -> `HALT: MISSING_INPUT`; enabled/present -> apply rule `botpoison` and declare `spam_protection: botpoison`; disabled/missing -> omit both; disabled/present -> `HALT: CONFLICTING_INPUT`.
   - Keep static/AJAX mechanics out of this file: enabled/present applies rule `botpoison` in the selected mode. Extend the declaration example conditionally and preserve the caller-owned single-writer handoff.
   - Add `HALT: CONFLICTING_INPUT` to Return Values. The current return vocabulary has only `DONE`, `MISSING_INPUT`, and `INVALID_MODE`, so this must be a named contract addition rather than prose hidden in Step 2. (`.claude/skills/_shared/subroutines/forms/formspark.md` — `## Input`, `### Step 2: Emit the Form Wiring`, `### Step 3: Hand Off the Declaration Entry`, `## Return Values`)

4. **Make validation declaration-aware before consent or network activity.**
   - Parse the matched `forms-config-v1` entry during the existing provenance step, including the optional discriminator. Unsupported present values fail schema validation there; later branches may trust the parsed value. (`.claude/skills/_shared/subroutines/validation/form-integration.md` — `### Step 4: Provenance Check (both modes)`; `.claude/skills/_shared/schemas/forms-config.md` — `## Validation Rules`)
   - At the start of Step 5, branch on `spam_protection` before rendering the consent question. For `botpoison`, record consent as “not asked — Botpoison declared”, probe as “not run — Botpoison declared”, apply `delivery-unverified` with that reason, send no request, and cap the otherwise healthy result at WARN. This is distinct from consent declined and must remain distinguishable in Step 7 and the output artifact.
   - When the field is absent, keep the current consent flow and direct JSON probe. For any completed HTTP response, read `formspark-status` before generic HTTP-error classification: `ok` records evidence, `empty` FAILs, and `spam` FAILs. Only a request with no usable completed response remains probe-unavailable WARN.
   - Preserve the existing hard-evidence behavior in fallback mode: completed `empty` and `spam` results remain FAIL; the fallback WARN cap prevents an otherwise successful/unverified result from becoming PASS, but must not demote those provider-declared failures. The current contract already makes completed `empty` a FAIL in both modes while capping successful fallback verification at WARN. (`.claude/skills/_shared/subroutines/validation/form-integration.md` — `### Step 5: Consent-Gated Delivery Probe (both modes)`, `### Step 6b: Fallback Mode`, `## Return Values`)
   - Extend Step 7, Output, and Return Values just enough to name undeclared-`spam` FAIL and declared-Botpoison WARN without adding a verdict or marker. (`.claude/skills/_shared/subroutines/validation/form-integration.md` — `### Step 7: Report Results`, `## Output`, `## Return Values`)

5. **Refresh the four reference-index row descriptions after the contracts land.**
   - Remove `honeypot` from the Formspark index row.
   - Mention Botpoison wiring/state resolution, the optional declaration, and declaration-aware probe posture only where each row's purpose materially changed.
   - Keep the rows as locators; do not copy rule mechanics into them. The current rows accurately describe the pre-change ownership split and point to the same four live surfaces. (`.claude/docs/reference-index.md` — Shared Libraries/Subroutines rows for `formspark/INDEX.md`, `forms/formspark.md`, `forms-config.md`, and `form-integration.md`)

6. **Verify the contract as documentation plus repository-wide invariants.**
   - Run bounded greps for removed `honeypot` citations, provider URLs outside the index, the new rule ID, the schema field, both HALT values, and all three status values.
   - Manually walk the five dashboard/key states and the validation matrix from the approved planning brief.
   - Run `bun run framework:verify`; it is the repository's registered aggregate framework verification command. (`package.json` — `scripts.framework:verify`; `.claude/docs/framework-overview.md` — `## Verification`)

# Risks

1. **High — non-2xx precedence can hide the actual spam result.** If implementation checks HTTP success before the response header, a completed `spam` response will incorrectly become WARN. The smallest fix is explicit header-first classification for every completed response, with a verification case for HTTP 500 plus `formspark-status: spam`. (`.claude/skills/_shared/subroutines/validation/form-integration.md` — `### Step 5: Consent-Gated Delivery Probe (both modes)`)
2. **High — prompting too late can send a forbidden probe.** The declared-Botpoison branch must occur before both the consent prompt and network request. A branch after consent still violates the approved observable contract even if the request is later skipped. (`.claude/skills/_shared/subroutines/validation/form-integration.md` — current Step 5 prompt-first order)
3. **Medium — downstream restatement can recreate drift.** Botpoison mechanics and official URLs belong only in the provider index; wiring and validation should use `botpoison` and `status-header` rule IDs. (`.claude/skills/_shared/libraries/formspark/INDEX.md` — opening contract)
4. **Medium — the fallback WARN cap can be applied too broadly.** It must cap successful or unverified fallback results, not erase completed provider evidence that already means FAIL. (`.claude/skills/_shared/subroutines/validation/form-integration.md` — Step 5 fallback paragraph and `### Step 6b: Fallback Mode`)
5. **Medium — the declaration can grow beyond its only consumer need.** Adding the key, `none`, nesting, or v2 creates redundant states and migration work. The current v1 schema already uses additive per-entry fields and a single-writer handoff. (`.claude/skills/_shared/schemas/forms-config.md` — `## Per-Form Entry`, `## Single-Writer Rule`)
6. **Low — broad honeypot cleanup could exceed scope.** Remove only the framework contract's current citations and inspect every bounded grep match before editing; provider documentation can still describe honeypots even though this framework no longer offers that rule.

# Simpler Alternative

There is no smaller safe subset than the approved five surfaces. Updating only the provider index leaves no producer for Botpoison wiring, no durable declaration, and no consumer branch; updating only the validator would classify the symptom without preventing the wiring/dashboard divergence. The simplest implementation is therefore the five existing Markdown edits with no new files, no executable helper, and no schema migration.

# Checklist

- [ ] Update `.claude/skills/_shared/libraries/formspark/INDEX.md` first: add `botpoison`, remove `honeypot`, extend `status-header` with `spam`, and keep official provider URLs/mechanics local to this file.
- [ ] Confirm the `botpoison` rule distinguishes public client key from operator-owned dashboard secret and covers both static and AJAX modes.
- [ ] Confirm `spam` separates rejection meaning from observed JSON/static transport shapes and retains empirical re-verification wording.
- [ ] Update `.claude/skills/_shared/schemas/forms-config.md`: optional scalar, only `botpoison`, absent means none, unsupported present values rejected, one declared example, no v2/migration/key/`none`.
- [ ] Update `.claude/skills/_shared/subroutines/forms/formspark.md`: optional public-key input, five-state prompt, rule-ID-only emission, conditional declaration, and `HALT: CONFLICTING_INPUT`.
- [ ] Verify no dashboard/key combination silently discards or invents input.
- [ ] Preserve the wiring subroutine's returned-entry and caller-owned single-writer contract.
- [ ] Update `.claude/skills/_shared/subroutines/validation/form-integration.md`: parse once, branch before consent, declared form sends no request, and reporting distinguishes “not asked/not run” from declined consent.
- [ ] Put completed-response header classification before generic HTTP error handling; verify HTTP 500 plus `spam` is FAIL.
- [ ] Verify absent declaration with `ok`, `empty`, `spam`, no response, declined consent, and unanswerable prompt in browser and fallback postures.
- [ ] Verify declared Botpoison never prompts or probes and cannot exceed WARN even when other checks pass.
- [ ] Verify completed `empty` and `spam` remain FAIL in fallback mode; only otherwise successful/unverified fallback outcomes are WARN-capped.
- [ ] Update only the four affected `.claude/docs/reference-index.md` row descriptions and spot-check each against its live target.
- [ ] Run `rg -n 'honeypot' .claude` and require no surviving framework citation; inspect any match before changing it.
- [ ] Run bounded downstream greps proving official Formspark/Botpoison URLs and mechanics are not restated outside the provider index.
- [ ] Run bounded greps proving `botpoison`, `spam_protection`, `HALT: CONFLICTING_INPUT`, and the `spam` classification appear in their intended producer/consumer surfaces.
- [ ] Run `bun run framework:verify` and record any failure with its exact command and output.
- [ ] Review `git --no-pager diff --check` and the final five-file diff for scope, rule-ID citation discipline, and accidental unrelated edits.

## Rebuttal Addendum

Claude's implementation position is strong on document shape and execution order. I adopt its proposal to make spam-protection resolution a distinct Step 2 in `forms/formspark`, renumber the existing emission and declaration steps, and place the declared-Botpoison branch as the entry condition of validator Step 5. The live wiring file has only three local process steps, while the validator cites wiring rules rather than those wiring step numbers, so the added decision step makes the five-state HALT contract easier to audit without changing a downstream identifier. (`.claude/skills/_shared/subroutines/forms/formspark.md` — `## Process`; `.claude/skills/_shared/subroutines/validation/form-integration.md` — Steps 3–5)

I also adopt Claude's narrower reference-index treatment: the `INDEX.md` row must lose `honeypot`, and the validator row should become declaration-aware; the wiring and schema rows need editing only if their final one-line purposes become inaccurate. The current wiring and schema rows already describe the producer/single-writer and declaration/provenance roles without attempting to enumerate every field. (`.claude/docs/reference-index.md` — Formspark rows; `.claude/skills/_shared/subroutines/forms/formspark.md` — `### Step 3: Hand Off the Declaration Entry`; `.claude/skills/_shared/schemas/forms-config.md` — `## Purpose`)

Three corrections should be carried into synthesis:

1. **High — make response classification order explicit.** Claude adds `spam` as a fourth completed-response branch, but does not pin that branch ahead of generic non-2xx handling. That ordering is essential: the approved reproduction is HTTP 500 plus `formspark-status: spam`, and an implementation that treats the 500 as a transport error first still produces `delivery-unverified` WARN instead of the required FAIL. For every received response, inspect and classify `formspark-status` before generic HTTP-status handling; only a request with no usable completed response belongs in the unavailable/errored WARN branch. Verify the exact HTTP 500 + `spam` case. (`.claude/skills/_shared/subroutines/validation/form-integration.md` — `### Step 5: Consent-Gated Delivery Probe (both modes)`; `.claude/skills/_shared/libraries/formspark/INDEX.md` — `## status-header`)
2. **Medium — do not advance the index-wide verification date from a two-page check.** The opening date qualifies the provider facts across the whole index, not just the new Botpoison rule. Rechecking the spam-protection and AJAX pages is sufficient to source the new rule, but insufficient to claim every existing official-doc-backed rule was reverified on 2026-07-09. Keep the 2026-07-02 header date unless implementation rechecks all official-source facts covered by that sentence; the new rule's own source cells and body carry its current provenance. (`.claude/skills/_shared/libraries/formspark/INDEX.md` — opening verification statement and `## Rules`)
3. **Medium — omit the proposed frontmatter version bumps.** Claude correctly distinguishes the `forms-config-v1` identifier from a frontmatter semantic version, but the approved plan explicitly chooses no version bump and no migration, and the requested contract fits the existing five-file text edit without adding a metadata decision. The three live files currently expose `1.0.0`, `1.0.0`, and `2.0.0`; changing those values is extra scope rather than a prerequisite for the Botpoison producer/schema/consumer contract. Keep them unchanged unless synthesis intentionally reopens and approves that metadata change. (`.claude/skills/_shared/subroutines/forms/formspark.md` — frontmatter; `.claude/skills/_shared/schemas/forms-config.md` — frontmatter; `.claude/skills/_shared/subroutines/validation/form-integration.md` — frontmatter)

With those corrections, Claude's discrete Step 2, `optional` Botpoison rule severity, rule-ID-only downstream prose, declared-form no-prompt/no-request branch, fallback FAIL preservation, and minimal reference-index edits are compatible with my position and the approved planning decision. No operator fork remains for implementation synthesis.

## Addendum Log

- 2026-07-09: Scaffold created during portable seed import.
- 2026-07-09: Initial independent implementation position grounded against the approved planning synthesis, the four live Formspark contract surfaces, and repository verification conventions.
- 2026-07-09: Implementation rebuttal round 1 adopted Claude's structural refinements and recorded response-order, verification-date, and version-scope corrections for synthesis.
