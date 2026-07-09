# Position

The seed's diagnosis is correct and the brief's four-surface repair is the right shape: this is an index-first contract extension, and every downstream change should be derivable from the two index edits (add `botpoison`, extend `status-header` with `spam`) plus one index deletion (`honeypot`). The failure was not a wiring bug — it was a vocabulary gap in the sole normative home of provider facts, which by design blinds every downstream surface (`.claude/skills/_shared/libraries/formspark/INDEX.md`). The `observed-behavior` source category with its re-verify-empirically instruction already exists on `status-header`, so pinning `spam` is the sanctioned mechanism, not a new one (`.claude/skills/_shared/libraries/formspark/INDEX.md`).

The one place I want planning to be strict: the ordering inside the work. The index changes are load-bearing for everything else because both subroutines are forbidden from restating provider facts and cite rule IDs only (`.claude/skills/_shared/subroutines/forms/formspark.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`). Implementation must land the index rules first and write the downstream text purely as citations, or the sole-normative-home invariant erodes exactly the way the `honeypot` prose ("Botpoison or Turnstile are the provider-recommended stronger options") already eroded it — a fact acknowledged in prose but never made citable.

# Recommended Direction

Adopt the brief as sharpened, with these planning-level commitments:

1. **Index as single source, written first.** The `botpoison` rule body must carry everything downstream surfaces need to cite without restating: static pattern (async `@botpoison/browser` script + `data-botpoison-public-key`), AJAX pattern (client-side solve, `_botpoison` key in the JSON payload), and the non-secret nature of the public key. The AJAX pattern's interaction with `ajax-json-body` (token travels as a JSON key, like `control-fields` do) should be stated in the rule so the wiring subroutine needs zero mechanics (`.claude/skills/_shared/libraries/formspark/INDEX.md`).
2. **`spam` extends the existing outcome ladder, not a new one.** `form-integration` Step 5 already has a three-branch interpretation (recorded / dropped-empty FAIL / errored WARN) plus a fallback-mode WARN cap; `spam` slots in as a fourth completed-response branch and the Botpoison-declared marker reuses the existing `delivery-unverified` WARN machinery (`.claude/skills/_shared/subroutines/validation/form-integration.md`). No new verdict states.
3. **Declaration drives classification.** The FAIL/WARN split keys entirely off the `forms-config-v1` entry's new optional spam-protection field: absent or `none` → completed `spam` response is FAIL; declared Botpoison → marker + WARN cap. This keeps the validator consuming the declaration file it already parses in Step 4, no new inputs (`.claude/skills/_shared/subroutines/validation/form-integration.md`).
4. **Prompt HALT posture is the correct asymmetry.** Wiring (build-time, operator present by construction of the intake flow) HALTs on an unanswerable spam-protection question; validation (possibly unattended, CI-style) degrades to WARN. These postures differ because the cost of being wrong differs: keyless wiring against a Botpoison-enabled dashboard is a guaranteed 100% silent drop, while a skipped probe is merely unverified delivery. The `HALT: MISSING_INPUT` shape already exists in the subroutine's Return Values (`.claude/skills/_shared/subroutines/forms/formspark.md`).
5. **Honeypot removal must be citation-complete.** Exactly three surfaces reference `honeypot` today: the index itself, `forms/formspark.md` Step 2, and the `INDEX.md` row purpose in `.claude/docs/reference-index.md`. All three are in scope; the regression grep in Workstream E is the enforcement (`.claude/docs/reference-index.md`).

# Risks

- **Restatement creep (highest).** The Botpoison emission patterns are concrete markup/JS shapes; the temptation is to inline them in `forms/formspark.md` Step 2. Mitigation: the rule body carries the patterns; the subroutine cites `botpoison` by ID exactly as it cites `static-post` today (`.claude/skills/_shared/subroutines/forms/formspark.md`).
- **HALT posture breaks previously-green unattended builds.** Any existing automated flow that wires a Formspark form without answering the new prompt will now HALT where it previously proceeded. This is intended (the silent-proceed path is the bug), but rollout notes must call it out as a deliberate behavior change, not a regression.
- **Absent-field = FAIL semantics on legacy sites.** Old `forms.yaml` files lack the declaration; a re-validation of an existing site whose dashboard has Botpoison enabled will now FAIL where it previously WARNed/passed. Correct per the operator's lock (absent = none), but check-phase reviewers should expect changed verdicts on legacy projects.
- **Evidence staleness.** The `spam` behavior detail (HTTP 500 JSON / 302 static) is `observed-behavior`, one production reproduction. The rule text should pin what was observed and keep the index's existing re-verify-empirically instruction covering it (`.claude/skills/_shared/libraries/formspark/INDEX.md`).

# Simpler Alternative

The genuinely simpler cut — extend only `status-header` with `spam` and make validation FAIL on it, skipping the `botpoison` rule, the prompt, and the schema field — was considered and is insufficient: it makes the failure *visible* but not *fixable* (no sanctioned wiring pattern exists to repair a FAILing form), and it makes every correctly-Botpoison-wired form un-probeable with no defined posture, turning the probe into a false-FAIL generator. The brief's scope is already the minimal coherent contract. Within that scope, the simplification worth keeping: one optional schema field pair at most (`spam_protection` + key), no nested structures, no v2.

# Checklist

- [ ] Index first: `botpoison` rule (both mode patterns + non-secret key note), `status-header` + `spam` with observed evidence shape, `honeypot` row and body deleted, rules table consistent.
- [ ] `forms/formspark`: optional public-key input; Step 2 cites `botpoison` instead of `honeypot`; blocking prompt with HALT-when-unanswerable and `HALT: MISSING_INPUT` when enabled-without-key; Step 3 entry carries the declaration; Return Values updated.
- [ ] `forms-config.md`: optional field(s) within v1, absent = none documented, example updated, validation rules extended.
- [ ] `form-integration`: Step 5 fourth branch (completed `spam` + no declared Botpoison = FAIL, both modes, fallback included); Botpoison-declared → defined marker + WARN cap; Step 7 reporting and Return Values updated.
- [ ] `reference-index.md`: `INDEX.md` row purpose drops honeypot, mentions Botpoison/spam vocabulary; other touched rows re-checked.
- [ ] Regression grep: zero `honeypot` citations under `.claude/`; no provider mechanics restated outside the index; existing `ok`/`empty`/errored/declined/fallback semantics untouched.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-07-09: Scaffold created during portable seed import.
- 2026-07-09: Independent planning position written against the grill-sharpened `planning/plan.md` (operator-directed same-invocation write).
