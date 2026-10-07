# Sub-brief 3 — write-content legal injection (Unit U3)

## 1. Goal

Implement plan.md decision D8: `extract-unit-specs.md` reads
`<business_data_path>/legal/privacy-context.yaml` and injects `inputs.privacy_context` into
`legal-page` unit specs; `legal-page.md` consumes it for governing law / jurisdiction.
Plus D12 version bumps for these two files.
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-setup/privacy-context-record/plan.md`.

## 2. Acceptance criteria

1. `extract-unit-specs.md` Step 2.8 (Read Legal Sources) also reads
   `<business_data_path>/legal/privacy-context.yaml` for `legal-page` units.
2. When the record is present, the emitted legal-page spec gains `inputs.privacy_context` carrying
   `governing_law`, `legal_jurisdiction`, `consent_scope.regions`, and `territories`.
3. Absent record → field omitted (same zero-hit convention as `legal_source`); a whitespace-only or
   malformed file is not silently treated as present — document the omission behavior consistent
   with the existing `legal_source` rules.
4. The `inputs` emission rule at ~:593 is updated to name `inputs.privacy_context`.
5. `legal-page.md` documents `inputs.privacy_context` (optional) in its Input list and Step 3's
   "State/jurisdiction" insertion uses `privacy_context.governing_law`/`legal_jurisdiction` when
   present, falling back to business address/state when absent.
6. Versions bumped: `extract-unit-specs.md` 1.0.0→1.1.0, `legal-page.md` 1.0.0→1.1.0.

## 3. Read-first list

- `plan.md` — D8.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Input table ~:60-80,
  Step 2.8 :269-280, Step 3 spec template :282-300, legal fields paragraph :593.
- `.claude/skills/write-content/subroutines/units/legal-page.md` — Input list :85-96, Step 3
  :131-140.
- `.claude/skills/_shared/business-data-discovery.md` — file layout conventions under
  `<business_data_path>/legal/` (do not edit it; U1 owns it).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/write-content/subroutines/units/legal-page.md`

Interface (match the locked shape):
```yaml
inputs:
  privacy_context:
    governing_law: "..."
    legal_jurisdiction: "..."
    consent_scope:
      regions: [us, eu, ...]
    territories:
      operating: [...]
      targeted: [...]
```
The field is a nested block on `inputs.`, parallel to `inputs.business` / `inputs.legal_source`.
`business_data_path` is already a declared optional input of `extract-unit-specs`; no new manifest
keys are needed. Nothing else consumes `privacy_context` — do not add plumbing beyond the two files.

Dependencies: none (Wave 1).

## 5. Do-not, reasons and exceptions

- Do NOT touch `analytics-config` files, blueprints, or `business-data-discovery.md` — other units
  own them.
- Do NOT make `privacy_context` required or halt when it is absent — the record is collected during
  info-gathering, which runs before content writing; absent stays a legal-source-style zero hit.
- Do NOT inject consent/CSP semantics into page copy — legal pages only get governing law,
  jurisdiction, territories; they do not describe consent scope in prose rules.
- Do NOT rewrite the `legal_source` logic — only add the parallel record read.
- If the spec emission shape at :593 can't carry the new field cleanly, return a mismatch with
  evidence.
- Restated: exclusions protect locked scope and parallel-unit ownership; the exception is a revised
  brief from A.

## 6. Ordered steps

1. `extract-unit-specs.md` Step 2.8: add the record read + `inputs.privacy_context` emission rules
   (criteria 1-3).
2. `extract-unit-specs.md` :593 paragraph: name `inputs.privacy_context` in the legal-page emission
   rule (criterion 4). Bump version.
3. `legal-page.md`: Input list gains `inputs.privacy_context` (optional); Step 3 jurisdiction line
   names `privacy_context.governing_law`/`legal_jurisdiction` precedence (criterion 5). Bump version.
4. Run the changed-tests command.

Advisory size: ~2 files, under 15 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`
with `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062` exported.

## 8. Done-when, evidence and report

- Both files committed in one commit on your worktree branch; return the commit ID.
- Paste the diff hunks for the added `inputs.privacy_context` block and command results.
- Report the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
