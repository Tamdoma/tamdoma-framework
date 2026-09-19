# Review A: legal-source-embed

Base: `2eb1853642f01131b633efaa1c8d46a9b0d9360c`
Reviewed head: `3576ca852` on branch `legal-source-embed`
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts, expected.

## Diff scope

Five files, matching the plan checklist exactly: `business-data-discovery.md`, `extract-unit-specs.md`, `legal-page.md`, `contracts.md`, `quickref.md`. `write-batch/SKILL.md`, `make-batch-handoffs.sh`, `check-batch-reads.ts`, `init-manifest.md`, `sync-manifest.sh`, all frontmatter and `write-content/SKILL.md` absent from the diff (D8 verified). No `AREA.md` files in the diff; the AREA path-listing check does not apply.

## Criteria verification

1. **Discovery row + zero-hit** — `Legal text | <business_data_path>/legal/<unit_id>.md | Read` added to the structural table; Zero-Hit Handling gains the absent-file line. `legal` correctly absent from write-content Step 0.5 mandatory categories (D2). PASS.
2. **Prep fields** — Step 2.8 documents all three outcomes (absent → omit both; whitespace-only → `status: failed` + `LEGAL_SOURCE_EMPTY`; present → verbatim literal scalar + repo-rooted path). Chomping rules `|`/`|-`/`|+` match D4. Step 3 note covers all three scope templates (verified three `unit_id:` templates at lines 382/494/772). Step 7 gains `PREP-FAILED UNITS`. PASS.
3. **Unit + contracts** — legal-page.md: both optional inputs listed, `legal_source_path` marked provenance-only; Step 1 pre-failed check; Step 1.5 verbatim exemption; Step 2a/2b split with 2a skipping Step 3 insertions and 3a, continuing at 3b (D6); Step 3a scoped to 2b. contracts.md `#### For unit_type: legal-page` block under Required Unit Spec Fields with the five required inputs, two optional fields, prep-failure note (D7). quickref.md verbatim note on all three legal rows. PASS.
4. **batch.reads unchanged; no extra readable file** — `write-batch/SKILL.md` not in diff. legal-page.md Allowed Reads still names only the spec YAML and the direct-dispatch manifest; grep confirms no other file path is made readable. PASS.
5. **Dry run** — independently re-verified `implementation/dry-run/`: parsed `privacy.yaml` with js-yaml, `inputs.legal_source` is byte-identical to the scratch source (`Buffer.equals` → true, single trailing newline preserved via `|`); `terms.yaml` carries `status: failed`, `reason: LEGAL_SOURCE_EMPTY`, both fields absent. PASS.

## Checks

- `AKROGON_BASE=2eb1853… bun run hooks:parity` → 17 pass, 0 fail (re-run by me).
- `bun run contracts:verify` → `contracts: ok` (re-run; 24 pre-existing test-audit-backlink-portfolio warnings, unrelated).
- `bun run hooks:selftest` → 1538 pass per report (B's run); prose-only diff, no re-run needed.

## Observations (non-blocking)

- Manifest stays `pending` for prep-failed units in batch mode (sync-manifest derives status from output-file existence). Plan L2 explicitly accepts this: the spec and batch log carry the failure. Matches the plan, not a defect.
- Step 2.8 references the Step 4 mapping table before it runs; matches the plan's own wording, harmless forward reference.
- Checklist item 2's "two template fields" landed as a single Step 3 note covering all three scope templates rather than edits inside each YAML template. The note carries the full semantics and is the DRY-er choice; criterion 2 satisfied.

## Findings

None.

## Verdict

**ready**

## Merge evidence (slot A)

- Rebase target: `origin/main` @ `2eb185364` — rebase no-op, reviewed head `3576ca852` unchanged. `AKROGON_BASE` after refresh: `2eb1853642f01131b633efaa1c8d46a9b0d9360c` (unchanged).
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (24 pre-existing test-audit-backlink-portfolio warnings, unrelated).
- `test` (parity + contracts) → green.
- `test_changed` (AKROGON_BASE set; parity + contracts) → green.
- `bun run hooks:selftest` → 1538 pass, 0 fail.
