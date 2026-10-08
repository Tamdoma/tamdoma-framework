# Return — Sub-brief 3 (U3: write-content legal injection)

Commit: faffd1f288263be9f7c5b5a4c926e35574a048b4 (detached HEAD, parent 09f8b8047)

## Diff hunks

### extract-unit-specs.md — Step 2.8 record read + emission rules (criteria 1–3)

```diff
@@ -276,6 +276,24 @@
   - `inputs.legal_source_path`: repo-rooted `<business_data_path>/legal/<unit_id>.md` (leading slash as handed off).
 
+For each `legal-page` unit, also read `<business_data_path>/legal/privacy-context.yaml` (one record shared by all legal pages in the batch, distinct from the per-unit legal text above):
+
+- File absent → omit `inputs.privacy_context`; same zero-hit convention as `legal_source`, not a Step 6.5 data gap.
+- File whitespace-only, unparseable as YAML, or missing any of `governing_law`, `legal_jurisdiction`, `consent_scope.regions`, `territories.operating`, or `territories.targeted` → log a warning naming the missing keys and omit `inputs.privacy_context`. An invalid record is never emitted; the unit falls back to business address/state for jurisdiction.
+- File valid → emit `inputs.privacy_context` as a nested block carrying the record fields verbatim:
+
+  ```yaml
+  inputs:
+    privacy_context:
+      governing_law: "..."
+      legal_jurisdiction: "..."
+      consent_scope:
+        regions: [us, eu, ...]
+      territories:
+        operating: [...]
+        targeted: [...]
+  ```
+
 ### Step 3: Generate Unit Specs
```

### extract-unit-specs.md — :593 emission rule names `inputs.privacy_context` (criterion 4)

```diff
-For `legal-page` units, emit the required inputs `inputs.business.name`, `inputs.business_address`, `inputs.contact_email`, and `inputs.effective_date` (from `business_data_path`, all scopes), and add the Step 2.8 legal fields to `inputs` (all three scope templates use the same shape): `inputs.legal_source` (verbatim file text, byte-identical) and `inputs.legal_source_path` (repo-rooted `<business_data_path>/legal/<unit_id>.md`, provenance only). Omit both fields when the legal file is absent (standard content); omit both and write `status: failed`, `reason: LEGAL_SOURCE_EMPTY` when the file is whitespace-only.
+For `legal-page` units, emit the required inputs `inputs.business.name`, `inputs.business_address`, `inputs.contact_email`, and `inputs.effective_date` (from `business_data_path`, all scopes), and add the Step 2.8 legal fields to `inputs` (all three scope templates use the same shape): `inputs.legal_source` (verbatim file text, byte-identical) and `inputs.legal_source_path` (repo-rooted `<business_data_path>/legal/<unit_id>.md`, provenance only). Omit both fields when the legal file is absent (standard content); omit both and write `status: failed`, `reason: LEGAL_SOURCE_EMPTY` when the file is whitespace-only. When the privacy-context record is present and valid, also emit `inputs.privacy_context` (nested block: `governing_law`, `legal_jurisdiction`, `consent_scope.regions`, `territories.operating`, `territories.targeted`); omit it when the record is absent or invalid.
```

### legal-page.md — Input list + Step 3 jurisdiction (criterion 5)

```diff
 - `inputs.legal_source_path`: Provenance only (optional; never read, never open any file other than the spec)
+- `inputs.privacy_context`: Confirmed privacy-context record (optional; `governing_law`, `legal_jurisdiction`, `consent_scope.regions`, `territories.operating`/`targeted` — absent means fall back to business address)
@@
-- State/jurisdiction
+- State/jurisdiction: `inputs.privacy_context.governing_law` and `inputs.privacy_context.legal_jurisdiction` when present; otherwise derive from `inputs.business_address` (address state)
```

### Versions (criterion 6)

Both files `version: "1.0.0"` → `"1.1.0"`.

## Command results

```
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
bun run hooks:parity      → 17 pass, 0 fail (enforcement-parity.test.ts)
bun run contracts:verify  → contracts: ok (pre-existing warnings on test-audit-backlink-portfolio, unrelated)
```

## Report lines

Changed files and reasons: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 2.8 privacy-context record read + emission rules; :593 legal-page rule names `inputs.privacy_context`; version 1.1.0), `.claude/skills/write-content/subroutines/units/legal-page.md` (`inputs.privacy_context` documented optional; Step 3 jurisdiction uses record fields with business-address fallback; version 1.1.0)

Tests run: `bun run hooks:parity` (17/17 pass), `bun run contracts:verify` (ok; warnings are pre-existing in test-audit-backlink-portfolio, untouched by this unit)

Known limitations: `consent_scope.regions` and `territories` are carried into the spec but consumed by downstream analytics, not by legal-page prose (per brief rule against consent semantics in page copy). No fixture coverage exists for the write-content spec emission; verification is doc-level only.

Unverified criteria: none — all six criteria implemented; criteria are documentation contracts verified by inspection and the command suite above.
