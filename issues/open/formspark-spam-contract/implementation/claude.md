# Position

The approved planning brief leaves no open design decisions — five files, all contracts pinned (single-scalar `spam_protection`, five-state prompt with `HALT: CONFLICTING_INPUT`, branch-before-consent no-probe posture, index-first ordering). Implementation is therefore a pure documentation-contract edit: no code, no build step, no runtime surface. The execution risk is not "will it work" but drift — the five files cross-cite each other by rule ID and section name, so the edits must land as one coherent pass with the index first and every downstream sentence written as a citation, never a restatement (`.claude/skills/_shared/libraries/formspark/INDEX.md`).

Two concrete facts from the live surfaces shape the execution order beyond what planning specified:

1. The wiring subroutine's process is currently three numbered steps, and the five-state prompt is a decision gate distinct from emission — it belongs as its own step between "Resolve the Action URL" and "Emit the Form Wiring," which renumbers Steps 2–3 to 3–4. Nothing outside the file cites those step numbers: `form-integration.md` references `forms/formspark` only by emitted-pattern rule IDs and the consent-prompt note, not by step number (`.claude/skills/_shared/subroutines/validation/form-integration.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`).
2. The validation subroutine's Step 5 opens with the consent prompt as its first action ("Immediately before probing, ask the operator one blocking Y/N question"). The declared-Botpoison branch must be inserted *above* that sentence as the step's new entry condition, not appended as another outcome bullet, or the "no consent prompt fires" contract is not structurally guaranteed (`.claude/skills/_shared/subroutines/validation/form-integration.md`).

# Recommended Direction

Execute in dependency order — index, schema, wiring, validation, reference index — which maps to planning workstreams A, C, B, D, E. The schema moves ahead of the wiring subroutine because Step 3's declaration entry template references the schema field the wiring emits (`.claude/skills/_shared/subroutines/forms/formspark.md`).

## 1. `_shared/libraries/formspark/INDEX.md` (planning Workstream A)

- Rules table: replace the `honeypot` row with `botpoison | spam-protection | optional | /setup/spam-protection; /examples/ajax`. Severity is `optional` (not `recommended`): wiring emits it only when a key is supplied, matching the severity vocabulary already used by `control-fields` (`.claude/skills/_shared/libraries/formspark/INDEX.md`).
- Add the `## botpoison` body in the rules-table position order (between `control-fields` and `status-header`): static pattern (async `@botpoison/browser` script tag + `data-botpoison-public-key` on the form element), AJAX pattern (client-side challenge solve before POST; `_botpoison` token travels as a JSON payload key exactly as `control-fields` keys do per `ajax-json-body`), the public key as a non-secret client identifier, the secret key as operator-owned dashboard configuration. Official documentation URLs live here and nowhere downstream.
- `## status-header`: add the third value bullet — `spam` — submission completed but rejected by dashboard-side spam protection and not recorded; observed transport shapes (HTTP 500 on JSON transport, 302-to-provider-error-page on static transport) recorded as reproduced observations, not guarantees. Keep the existing closing sentence ("only delivery evidence a validator can assert without dashboard access") and the header's not-officially-documented framing intact.
- Delete the `## honeypot` body entirely.
- Update the header's "Facts verified against <https://documentation.formspark.io/> on 2026-07-02" date after re-checking the two cited doc pages during the edit; the `observed-behavior` facts are exempt from doc verification by the index's own rule (`.claude/skills/_shared/libraries/formspark/INDEX.md`).

## 2. `_shared/schemas/forms-config.md` (planning Workstream C)

- Per-Form Entry table: add row `spam_protection | string | No | Declared spam-protection mode. Only supported value: \`botpoison\`. Absent means no declared spam protection. Any other present value is a schema violation.` — presence + "Must" constraint style, matching every existing optional/required field; no `none` value, no key field (`.claude/skills/_shared/schemas/forms-config.md`).
- Example: add `spam_protection: botpoison` to the existing single entry so the declared shape is demonstrated.
- Validation Rules: add rule 4 — an entry with a present `spam_protection` value other than `botpoison` fails the schema parse (FAIL), and absence of the field means no declared protection.
- `$schema` stays `forms-config-v1`; frontmatter `version` bumps `1.0.0` → `1.1.0` (additive field).

## 3. `_shared/subroutines/forms/formspark.md` (planning Workstream B)

- Input table: add `botpoison_public_key | string | No | Botpoison public key (non-secret client identifier) for dashboard forms with Botpoison enabled; see library rule \`botpoison\``.
- Insert new **Step 2: Resolve Spam Protection** carrying the planning brief's five-state table verbatim in contract terms: blocking operator question "does the dashboard form have Botpoison enabled?"; unanswerable → HALT; enabled + no key → `HALT: MISSING_INPUT`; enabled + key → emit rule `botpoison`, declare `spam_protection: botpoison`; disabled + no key → no spam-protection wiring, field omitted; disabled + key → `HALT: CONFLICTING_INPUT`. Renumber current Steps 2–3 to 3–4 (no external step-number citations exist; verified against the validator, which cites emitted patterns by rule ID only) (`.claude/skills/_shared/subroutines/validation/form-integration.md`).
- Renumbered Step 3 (Emit): change "Both modes: apply library rules `named-inputs` and `honeypot`" to apply `named-inputs` always and `botpoison` per the Step 2 resolution; zero mechanics restated.
- Renumbered Step 4 (Hand Off): add the conditional `spam_protection: botpoison` line to the YAML entry template with a comment-level note that the line is present only for the enabled-with-key state.
- Return Values: add `**HALT: CONFLICTING_INPUT** — dashboard Botpoison answered disabled while \`botpoison_public_key\` was supplied`. The existing two HALT bullets stay untouched.
- Notes: extend the delivery-verification note by one sentence — Botpoison-declared forms skip the validation probe entirely by design (cite `validation/form-integration`); this keeps the existing unattended-degradation guidance accurate.
- Frontmatter `version` bumps `1.0.0` → `1.1.0` and the `description` gains the spam-protection resolution clause.

## 4. `_shared/subroutines/validation/form-integration.md` (planning Workstream D)

- Step 5, new opening paragraph *before* the consent-question block: read the matched `forms.yaml` entry's `spam_protection` (parsed once in Step 4 with the rest of the entry). If `botpoison`: do not ask the consent question, send no request, record `delivery-unverified` with a Botpoison-declared reason, cap the form verdict at **WARN**, and skip the remainder of Step 5. Only field-absent entries proceed to the existing consent gate — the structure itself enforces "branch before consent."
- Consent-granted interpretation list: add the fourth branch — library-defined spam-rejection value on a completed response → **FAIL** in both modes (the form declared no Botpoison wiring).
- Fallback-mode paragraph: extend "a completed response with the library-defined dropped-empty value is a FAIL" to include the spam-rejection value.
- Step 7: add the declared spam-protection state and the Botpoison-declared `delivery-unverified` reason to the reported fields.
- Return Values: **FAIL** bullet gains "or a consented completed response asserted the library-defined spam-rejection value on a form with no declared spam protection"; **WARN** bullet gains the Botpoison-declared no-probe case alongside declined/unavailable/errored.
- Notes: the "only live traffic" paragraph stays true and gains precision — Botpoison-declared forms generate zero probe traffic.
- Frontmatter `version` bumps `2.0.0` → `2.1.0`; `description` mentions the declaration-aware probe posture.

## 5. `.claude/docs/reference-index.md` (planning Workstream E)

- `INDEX.md` row: replace "honeypot" in the purpose text with the Botpoison rule and the `spam` delivery-evidence value (required — the current row names a rule that will no longer exist) (`.claude/docs/reference-index.md`).
- `form-integration.md` row: extend the purpose with the declaration-aware probe posture ("consent-gated, declaration-aware `formspark-status` delivery probe" or equivalent one-line adjustment).
- `formspark.md` and `forms-config.md` rows: re-read after the edits; their current one-line purposes (wiring recipes + single-writer handoff; declaration file + provenance) remain accurate and need no change unless final wording turns them false.

Then run the full regression pass (planning Workstream E): grep `.claude/` for `honeypot` (expect zero), grep the two subroutines for restated Botpoison mechanics and provider URLs (expect zero outside `INDEX.md`), verify the five prompt states / schema cases / validation cases read coherently end-to-end, and confirm cross-reference See-blocks are unchanged-and-correct.

# Risks

- **Structural drift in Step 5 (highest).** Appending the Botpoison branch as another bullet inside the existing consent flow instead of a gate above it would leave the consent prompt formally reachable for declared forms. Mitigation: the branch is the step's entry condition; the consent question is inside the field-absent path only (`.claude/skills/_shared/subroutines/validation/form-integration.md`).
- **Restatement creep in the wiring subroutine.** The five-state table tempts inline explanation of what Botpoison *is*. The step names states and HALTs; all mechanics stay behind the `botpoison` rule ID (`.claude/skills/_shared/subroutines/forms/formspark.md`).
- **Renumbering slip.** Steps 2–3 become 3–4 in `forms/formspark.md`; a missed heading or internal reference would break the file's own flow. Bounded: the file has no internal step-number cross-references today and no external citers by step number; verify with a grep for `Step [0-9]` under `.claude/` after the edit.
- **Severity vocabulary mismatch.** The rules table uses `required`, `hard-fail`, `optional`, `recommended`, `evidence`. Choosing `optional` for `botpoison` is a judgment call (emission is conditional on operator state) — if the peer position argues `recommended`, that is a wording fork for synthesis, not a contract fork (`.claude/skills/_shared/libraries/formspark/INDEX.md`).
- **Verification-date update scope.** Updating the index header's verified-against date requires actually re-checking the two cited doc pages during implementation; skipping the check while bumping the date would forge verification. If the pages are unreachable at execution time, keep the old date and note the discrepancy in the implementation report.

# Simpler Alternative

The only meaningful simplification left inside the approved scope is to skip the wiring-subroutine step insertion and fold the five-state prompt into the existing Step 2 emission text. Rejected: it saves one renumbering but buries a blocking decision gate inside an emission step, making the HALT states harder to cite and the prompt contract harder to verify against the planning table. The renumbering is provably safe (no step-number citers), so the discrete step is the lower-complexity shape for every future reader (`.claude/skills/_shared/subroutines/forms/formspark.md`).

Frontmatter version bumps are the one deliberate extra beyond planning's letter: all three subroutine/schema files carry semver `version` fields and the validator already sits at `2.0.0`, so additive contract changes without a bump would silently desynchronize the files' own versioning convention. Cost: three one-line edits.

# Checklist

- [ ] `INDEX.md`: `botpoison` row replaces `honeypot` row; `## botpoison` body (static + AJAX patterns, key non-secrecy, doc URLs); `## status-header` third value with observed transport shapes; `## honeypot` body deleted; verified-against date updated after live doc re-check.
- [ ] `forms-config.md`: `spam_protection` row in Per-Form Entry table; example updated; Validation Rules rule 4; version 1.1.0.
- [ ] `forms/formspark.md`: `botpoison_public_key` input row; new Step 2 with five-state table; Steps 2–3 renumbered 3–4; Step 3 cites `botpoison` instead of `honeypot`; Step 4 template gains conditional declaration line; `HALT: CONFLICTING_INPUT` in Return Values; Notes sentence; version 1.1.0.
- [ ] `form-integration.md`: Step 5 declaration gate above the consent question; fourth interpretation branch (spam → FAIL); fallback paragraph extended; Step 7 fields; Return Values FAIL/WARN extensions; Notes precision; version 2.1.0.
- [ ] `reference-index.md`: `INDEX.md` row rewritten (no "honeypot"); `form-integration.md` row extended; other two rows re-verified.
- [ ] Regression: grep `.claude/` for `honeypot` → zero; grep subroutines for Botpoison mechanics/provider URLs → zero outside `INDEX.md`; grep `Step [0-9]` for renumbering consistency; five prompt states, schema cases, and validation cases each readable end-to-end against the planning tables; See-blocks intact; existing `ok`/`empty`/errored/declined/fallback semantics textually untouched.

## Rebuttal Addendum

Rebuttal against Codex's independent implementation position (its `# Position` through `# Checklist`; its rebuttal addendum was not read).

**Overall agreement.** Both positions independently derive the same execution order (index → schema → wiring → validation → reference index), the same no-new-files/no-helper/no-migration posture, the same parse-once-in-Step-4 placement for the declaration, and the same branch-above-the-consent-question structure for Step 5. None of that needs synthesis attention.

**Adopted from Codex — completed-response classification order (its Risk 1).** This is the strongest point in Codex's position and my checklist should absorb it. The live Step 5 interprets "the completed response" through `status-header` and routes "request errored or response incomplete" to `delivery-unverified` WARN, but never defines whether a received HTTP 500 carrying `formspark-status: spam` is "completed" or "errored" (`.claude/skills/_shared/subroutines/validation/form-integration.md` — `### Step 5: Consent-Gated Delivery Probe (both modes)`). My fourth interpretation branch said "on a completed response" and silently relied on the favorable reading. Codex makes the ordering explicit — any received response bearing the status header is a completed response regardless of HTTP status code, classified header-first before generic transport-error handling — which is exactly what keeps the reproduced HTTP-500-plus-`spam` symptom a FAIL instead of a WARN. Adopt verbatim, with its verification case.

**Adopted from Codex — `bun run framework:verify` as the closing verification step.** The script exists as a registered repository verification command (`package.json` — `scripts.framework:verify`). My checklist ended at greps and diff review; the aggregate command belongs after them.

**Maintained against Codex — discrete Step 2 versus folding the gate into the existing emission step.** Codex resolves the five states "in Step 2," replacing the unconditional `honeypot` application inside the current three-step structure. I maintain the discrete new step: the five-state resolution is a blocking decision gate with two HALT exits, and burying it inside an emission step makes `HALT: MISSING_INPUT` / `HALT: CONFLICTING_INPUT` harder to cite and the prompt table harder to verify against the planning decision table. The renumbering cost is provably zero — no internal or external step-number citation exists; the validator cites emitted patterns by rule ID only (`.claude/skills/_shared/subroutines/validation/form-integration.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`). Structure fork for synthesis, not a contract fork: both shapes implement the identical five-state table.

**Flagged for synthesis — frontmatter version bumps.** Codex's schema section is titled "without changing ownership or version" and its position bumps no frontmatter `version` field anywhere. My position bumps all three (`1.1.0` / `1.1.0` / `2.1.0`), reading planning's "no version bump" as pinning the `$schema` identifier `forms-config-v1` (no v2, no migration), not the Markdown files' own semver convention, which all three files carry today (`.claude/skills/_shared/schemas/forms-config.md`; `.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`). If synthesis reads planning's letter strictly, dropping the bumps is safe; leaving contract-changed files at their old semver is the only cost. Genuine wording fork, low stakes.

**Unopposed judgment calls.** Codex names no rules-table severity for the `botpoison` row (mine: `optional`, matching the conditional-emission semantics of `control-fields`) and does not address the index header's verified-against date (mine: update only after actually re-checking the cited doc pages; never forge the date). Both stand unopposed for synthesis to confirm or adjust.

**Minor deltas, no objection.** Codex extends `## Output` in the validator alongside Step 7 and Return Values — a completeness improvement over my Step-7-plus-Return-Values wording. Codex's bounded-grep list (both HALT values, all three status values, the schema field, the rule ID) is a superset of mine and should be the one synthesis keeps.

## Addendum Log

- 2026-07-09: Scaffold created during portable seed import.
- 2026-07-09: Independent implementation position written against the approved planning synthesis and full live reads of the four contract surfaces plus the reference-index rows.
- 2026-07-09: Implementation rebuttal round 1 written against Codex's independent implementation position; adopted its header-first classification order and `framework:verify` step, maintained the discrete Step 2, flagged the version-bump fork for synthesis.
