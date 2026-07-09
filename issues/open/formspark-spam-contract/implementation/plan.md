# Implementation Brief

## Inherited Intent Snapshot

- **Requested change:** Extend the Formspark provider contract end to end — library index, wiring subroutine, `forms-config-v1` schema, validation subroutine, reference-index rows — so Botpoison is a wirable, citable spam-protection option and `spam` is a classifiable delivery failure.
- **Execution outcome sought:** Framework-built Formspark forms can never silently drop 100% of submissions because dashboard-side Botpoison diverges from framework wiring; pre-deploy validation FAILs on spam rejection instead of leaving it uninterpretable.
- **Why this implementation matters now:** A production site delivered zero submissions; the failure was reproduced deterministically (`formspark-status: spam` on every completed response) and was undetectable by the current validation contract even in principle.
- **Constraints and exclusions:** Rule-ID-only citation architecture unchanged; provider-dashboard configuration stays operator-owned; no new verdict states, no second probe mechanism, no runtime helper, no schema v2, no migration; Turnstile and other providers out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This lands as a pure documentation-contract edit: five existing Markdown files, no new files.
- **Execution trigger:** Implementation synthesis approved (`I-synth` -> `I-ready`).

## Implementation Scope

Five files, edited in dependency order:

1. `.claude/skills/_shared/libraries/formspark/INDEX.md` — add `botpoison` rule (table row + body), extend `## status-header` with `spam`, delete the `honeypot` rule entirely.
2. `.claude/skills/_shared/schemas/forms-config.md` — add optional scalar `spam_protection` to the per-form entry, validation rule, example.
3. `.claude/skills/_shared/subroutines/forms/formspark.md` — optional `botpoison_public_key` input, new discrete five-state resolution step, rule-ID emission, conditional declaration, `HALT: CONFLICTING_INPUT`.
4. `.claude/skills/_shared/subroutines/validation/form-integration.md` — declaration gate above the Step 5 consent question, header-first response classification, `spam` FAIL branch, reporting/Return Values extensions.
5. `.claude/docs/reference-index.md` — the `INDEX.md` and `form-integration.md` row purposes updated; the other two Formspark rows re-verified only.

The schema lands before the wiring subroutine because the wiring subroutine's declaration-entry template references the schema field it emits.

## Non-Goals

- No frontmatter `version` bumps in any of the three versioned files (`1.0.0` / `1.0.0` / `2.0.0` stay as-is): the approved planning decision chose no version bump and no migration, and the contract change fits the existing text-edit scope without adding a metadata decision.
- No advance of the index header's "facts verified against" date (2026-07-02): that sentence qualifies every official-doc-backed fact in the whole index; rechecking only the two Botpoison-relevant pages cannot honestly re-verify it. The new rule's own source cells and body carry its provenance.
- No provider documentation URLs or Botpoison mechanics anywhere outside the index rule body.
- No new verdict states, no second probe mechanism, no runtime helper, no provider connector, no schema v2, no migration, no Turnstile.
- No edits to the already-fixed production site; it is evidence, not scope.

## Deliverables

- Citable `botpoison` index rule: table row in the `spam-protection` category with severity `optional` (emission is conditional on operator state, matching `control-fields` semantics) and official-doc source; body between `control-fields` and `status-header` covering the static pattern (async `@botpoison/browser` script + `data-botpoison-public-key` on the form element), the AJAX pattern (client-side challenge solve; `_botpoison` token as a JSON payload key per `ajax-json-body`), the public key as non-secret client identifier, and the dashboard secret as operator-owned. Official Formspark spam-protection and AJAX documentation URLs live here and nowhere downstream.
- `## status-header` extended with `spam` as pinned `observed-behavior`: submission completed but rejected by dashboard-side spam protection and not recorded; reproduced transport shapes (HTTP 500 on JSON transport, 302-to-error-page on static transport) recorded as observations, not provider guarantees; existing closing sentence and re-verify-empirically posture intact.
- `honeypot` rule fully removed (table row + `## honeypot` body); zero surviving citations under `.claude/`.
- `forms-config.md`: `spam_protection | string | No` per-form entry row (only supported value `botpoison`; absence means no declared protection; any other present value is a schema violation), validation rule 4 enforcing the boundary parse, example updated with one declared entry, existing files valid without migration.
- `forms/formspark.md`: `botpoison_public_key` optional input row; new discrete **Step 2: Resolve Spam Protection** carrying the planning brief's five-state table (unanswerable → HALT; enabled + no key → `HALT: MISSING_INPUT`; enabled + key → emit rule `botpoison`, declare `spam_protection: botpoison`; disabled + no key → omit both; disabled + key → `HALT: CONFLICTING_INPUT`); existing Steps 2–3 renumbered 3–4 (no internal or external step-number citers exist); renumbered emission step applies `named-inputs` always and `botpoison` per the resolution; declaration-entry template gains the conditional `spam_protection: botpoison` line; Return Values gains the third HALT; Notes notes that declared forms skip the validation probe by design.
- `form-integration.md`: Step 5 opens with the declaration gate *before* the consent-question block — declared `botpoison` means no consent question, no request, `delivery-unverified` recorded with a Botpoison-declared reason (distinguishable from consent declined), verdict capped at WARN, remainder of Step 5 skipped; only field-absent entries reach the existing consent gate. Header-first classification pinned: any received response carrying `formspark-status` is a completed response regardless of HTTP status code and is classified through `status-header` before generic transport-error handling; only a request with no usable completed response is probe-unavailable WARN. Fourth interpretation branch: `spam` on a completed response → **FAIL** in both modes; the fallback-mode FAIL sentence extends to the spam-rejection value; the fallback WARN cap continues to cap only successful/unverified outcomes, never completed provider-declared failures. Step 7, `## Output`, and Return Values extended so declared-Botpoison WARN and undeclared-`spam` FAIL are distinguishable; Notes gains "declared forms generate zero probe traffic."
- `reference-index.md`: `INDEX.md` row purpose rewritten (drops `honeypot`, names the Botpoison rule and `spam` evidence value); `form-integration.md` row extended to declaration-aware probe posture; `formspark.md` and `forms-config.md` rows re-read and left unchanged unless final wording turns them false.

## Risks

1. **High — response-classification order.** If a received HTTP 500 is treated as a transport error before its `formspark-status` header is read, the reproduced spam case becomes `delivery-unverified` WARN instead of FAIL. Mitigation: the header-first rule is written into Step 5 explicitly, and verification includes the exact HTTP 500 + `spam` case.
2. **High — structural drift in Step 5.** Appending the Botpoison branch as another outcome bullet leaves the consent prompt formally reachable for declared forms. Mitigation: the branch is the step's entry condition, physically above the consent-question block; the consent flow lives inside the field-absent path only.
3. **Medium — restatement creep.** The five-state table and the validator branch tempt inline explanation of Botpoison mechanics. Mitigation: downstream text names states, HALTs, and rule IDs only; Workstream E greps enforce zero mechanics and zero provider URLs outside the index.
4. **Medium — renumbering slip.** Wiring Steps 2–3 become 3–4; a missed heading or dangling internal reference breaks the file's flow. Mitigation: grep `Step [0-9]` under `.claude/` after the edit; no step-number citers exist today.
5. **Medium — fallback WARN cap over-application.** The cap must not demote completed `empty`/`spam` FAILs. Mitigation: preservation item in the regression checklist plus explicit fallback-sentence wording.
6. **Low — honeypot cleanup overreach.** Exactly three citers are known (index, wiring Step 2, reference-index row); inspect any additional grep match before editing it.

## Ordered Execution Structure

1. **Index (`_shared/libraries/formspark/INDEX.md`)** — replace the `honeypot` rules-table row with `botpoison | spam-protection | optional | <official-doc source>`; add the `## botpoison` body between `control-fields` and `status-header`; extend `## status-header` with the `spam` value bullet; delete the `## honeypot` body; keep the source column accurate; leave the header verification date at 2026-07-02.
2. **Schema (`_shared/schemas/forms-config.md`)** — add the `spam_protection` row to `## Per-Form Entry` in the existing presence + "Must" constraint style; add validation rule 4; add `spam_protection: botpoison` to the example entry; `$schema` stays `forms-config-v1`; frontmatter untouched.
3. **Wiring (`_shared/subroutines/forms/formspark.md`)** — add the `botpoison_public_key` input row; insert the new Step 2 with the five-state table (blocking operator question on dashboard Botpoison state; never infer dashboard state from key presence); renumber Steps 2–3 to 3–4; swap the `honeypot` citation for the resolution-conditional `botpoison` citation; add the conditional declaration line to the entry template; add `HALT: CONFLICTING_INPUT` to Return Values; extend Notes; preserve the caller-owned single-writer handoff; frontmatter untouched.
4. **Validation (`_shared/subroutines/validation/form-integration.md`)** — parse `spam_protection` with the rest of the entry in Step 4; insert the declaration gate as Step 5's opening paragraph above the consent question; pin header-first completed-response classification; add the `spam` FAIL branch to the consent-granted interpretation list; extend the fallback FAIL sentence; extend Step 7, `## Output`, Return Values, and Notes; preserve all existing `ok`/`empty`/errored/declined/unanswerable/fallback semantics textually; frontmatter untouched.
5. **Reference index (`.claude/docs/reference-index.md`)** — rewrite the `INDEX.md` row purpose; extend the `form-integration.md` row; re-verify the other two Formspark rows.
6. **Verification** — run the regression checklist below, then `bun run framework:verify`, then review the final five-file diff (`git --no-pager diff`) for scope, rule-ID citation discipline, and accidental unrelated edits.

## Review Addendum

QA reviewer pass (2026-07-09): no implementation findings. The five-file diff
matches the approved contract, preserves the existing naming and placement
patterns, introduces no redundant surface, and is ready for independent
`check-issue` review despite the unrelated aggregate-verification baseline
failure recorded below.

- [x] Contract compliance, missed-file, regression, overscope, duplication,
  naming, abstraction, and placement review completed with no findings.
- [x] Targeted contract assertions and `git --no-pager diff --check` passed;
  the content diff contains exactly the five planned files.
- [x] `bun run test:lens-connector` passed separately (30/30) after the
  aggregate verifier short-circuited.
- [ ] `bun run framework:verify` remains nonzero at
  `bun .claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`:
  fixture `two-round-baseline` expects SHA256
  `a619e34616459cf69578b196190f08e4bee8a3d13fb7d3304fce13d280739587`,
  while the untouched `variant-01-clean.html` is
  `7ddc37cd0fd856eb416a6adf441e08d43b3a52cb3f73fdfe3bfad82f92640d78`.
  Its worktree Git blob and `HEAD` Git blob are both
  `debe3bb494555f5a73bcb180aa74a440add53a96`, confirming this issue did not
  introduce the mismatch.

## Regression Checklist

- [x] `rg -n 'honeypot' .claude` returns zero framework citations (inspect any match before changing it).
- [x] Bounded greps prove official Formspark/Botpoison URLs and provider mechanics appear only in `INDEX.md` — URLs outside the index are restatement by reference.
- [x] Bounded greps prove `botpoison`, `spam_protection`, `HALT: CONFLICTING_INPUT`, and the `spam` classification appear in their intended producer/consumer surfaces.
- [x] `rg -n 'Step [0-9]' .claude` confirms renumbering consistency in `forms/formspark.md` and no dangling step references anywhere.
- [x] Emitted static Botpoison pattern matches the production-proven wiring from the seed evidence (script + attribute shape).
- [x] Five prompt states walk coherently: unanswerable, enabled/missing, enabled/present, disabled/missing, disabled/present.
- [x] Schema cases walk coherently: field absent, `botpoison`, unsupported value, existing pre-change file (valid without migration).
- [x] Validation cases walk coherently: absent + `ok`, absent + `empty`, absent + `spam` (including HTTP 500 + `spam` → FAIL), absent + no usable response, declared Botpoison (no consent prompt, no request, WARN cap), consent declined, prompt unanswerable, fallback mode.
- [x] Fallback mode: completed `empty` and `spam` remain FAIL; only otherwise successful/unverified fallback outcomes are WARN-capped.
- [x] Declared-Botpoison WARN and undeclared-`spam` FAIL are distinguishable in Step 7 reporting, `## Output`, and Return Values; "not asked — Botpoison declared" is distinguishable from consent declined.
- [x] Existing outcomes preserved textually: `ok` recorded-delivery, `empty` FAIL, errored/declined WARN ladder, consent semantics, browser/fallback split.
- [x] Frontmatter `version` fields and the index header verification date are unchanged.
- [x] `reference-index.md` rows for all four touched surfaces describe their live contracts accurately; cross-reference See-blocks between the four surfaces remain consistent.
- [ ] `bun run framework:verify` passes; any failure recorded with its exact command and output.
- [x] `git --no-pager diff --check` clean; final diff touches exactly the five files.

## Rollout Notes

Two deliberate behavior changes ship with this contract and must be presented as intended, not as regressions:

- Unattended builds that previously wired Formspark forms silently will now HALT at the five-state prompt (unanswerable → HALT).
- Legacy sites without the declaration whose dashboards have Botpoison enabled will FAIL re-validation where they previously passed or WARNed.
- Declared-Botpoison forms lose automated delivery-confirmed PASS eligibility (WARN cap) — an honest limitation of the locked no-probe posture.
- Any empirical re-verification of the `spam` behavior happens only in an explicitly consented environment.

## Done Means

All five files carry the extended contract: a build can wire a Botpoison-protected Formspark form from a declared public key through five explicit prompt states with no silent divergence path; pre-deploy validation FAILs on a completed spam-rejected probe for undeclared forms (header-first, even on HTTP 500) and WARN-caps declared forms without prompting or probing; nothing under `.claude/` cites `honeypot`; `bun run framework:verify` passes.

## Judge Synthesis

Both consultants independently produced the same execution order (index → schema → wiring → validation → reference index), the same no-new-files posture, the same parse-once-in-Step-4 placement, and the same branch-above-consent structure. The rebuttal round resolved every difference by concession or evidence; no fork required operator escalation.

1. **Discrete resolution step in the wiring subroutine (Claude adopted).** The five-state prompt becomes its own Step 2 with Steps 2–3 renumbered to 3–4. Codex initially folded the gate into the existing emission step but conceded: no step-number citers exist, and a blocking gate with two HALT exits is easier to audit as its own heading.
2. **Header-first response classification (Codex adopted).** Claude's fourth interpretation branch said "on a completed response" without pinning what "completed" means for a non-2xx response; Codex made the ordering explicit and Claude conceded. Any received response carrying `formspark-status` is completed and classified header-first; the reproduced HTTP 500 + `spam` case is the verification anchor.
3. **No frontmatter version bumps (Codex adopted).** Claude proposed `1.1.0`/`1.1.0`/`2.1.0` as doc-semver hygiene; Codex held that the approved planning decision chose no version bump and the metadata change is extra scope. Planning's letter and the minimal-diff posture win; the bumps are dropped.
4. **No verification-date advance (Codex adopted, sharpening Claude's own never-forge rule).** The index header date qualifies every official-doc fact in the file; a two-page recheck cannot honestly advance it. The date stays 2026-07-02 and the new rule's source cells carry its provenance.
5. **Unopposed judgment calls confirmed:** `optional` severity for the `botpoison` row (Codex accepted), minimal reference-index treatment (Codex adopted), `bun run framework:verify` as the closing step and the `## Output` extension (Claude adopted), Codex's grep superset kept.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; the four Formspark surface rows this issue updates or re-verifies.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` - sole normative home of Formspark provider facts; carries the rules table, `## honeypot`, `## status-header`, and the header verification date this brief constrains.
- `.claude/skills/_shared/subroutines/forms/formspark.md` - three-step process, closed two-HALT Return Values, and declaration-entry template this brief extends.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` - Step 5 consent-first structure and completed-vs-errored classification boundary this brief restructures.
- `.claude/skills/_shared/schemas/forms-config.md` - `forms-config-v1` per-form entry and presence + "Must" constraint style the declaration follows.
- `package.json` - `scripts.framework:verify`, the registered aggregate verification command used as the closing step.

## Doc/Code Tensions

- Confirmed: `form-integration.md` Step 5 splits outcomes into "completed response" vs "request errored or response incomplete" without defining whether a received non-2xx response carrying `formspark-status` is completed; the reproduced symptom (HTTP 500 + `spam`) sits exactly on that boundary. Resolved by pinning header-first classification in this brief.
- Confirmed: `forms/formspark.md` `## Process` has no internal step-number cross-references and no external citers by step number (the validator cites emitted patterns by rule ID only), so the Step 2 insertion and renumbering are safe.
- Confirmed: `INDEX.md`'s opening verification sentence dates the whole index's official-doc facts; it cannot be advanced by a partial recheck. Kept at 2026-07-02.
- Inherited from planning (still true): `## status-header` pins only `ok`/`empty`; `## honeypot` names Botpoison with no rule; wiring Step 2 mandates the unenforced `honeypot` rule; the probe transport and a Botpoison challenge are mutually incompatible; `## Return Values` is a closed two-HALT vocabulary; the `reference-index.md` `INDEX.md` row purpose still names `honeypot`.

## Addendum Log

- 2026-07-09: Scaffold created during portable seed import.
- 2026-07-09: Implementation synthesis — both consultant positions plus both rebuttal addendums merged; adopted Claude's discrete Step 2 / `optional` severity / minimal reference-index treatment and Codex's header-first classification / no version bumps / no verification-date advance. No fork required operator escalation.
