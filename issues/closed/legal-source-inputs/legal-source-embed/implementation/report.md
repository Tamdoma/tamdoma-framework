# Implementation report: legal-source-embed

Base: `2eb1853642f01131b633efaa1c8d46a9b0d9360c`
Head: `3576ca852` on branch `legal-source-embed`
Mode: subagents (one worker, brief-1)

## Changed files and reasons

- `.claude/skills/_shared/business-data-discovery.md` — `Legal text` discovery row (`<business_data_path>/legal/<unit_id>.md`, Read) plus zero-hit note that an absent file means standard content. Criterion 1, D2.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Step 2.8 reads the legal file per `legal-page` unit (absent → omit both fields; whitespace-only → `status: failed` + `LEGAL_SOURCE_EMPTY`; present → verbatim literal block scalar with chomping indicator preserving trailing newline, plus repo-rooted `legal_source_path`); Step 3 legal-page field note covering all three scope templates; Step 7 `PREP-FAILED UNITS` summary line. Criterion 2, D3–D5.
- `.claude/skills/write-content/subroutines/units/legal-page.md` — optional `inputs.legal_source`/`inputs.legal_source_path` (path is provenance, never read); Step 1 honors a pre-failed spec; Step 1.5 voice exemption for verbatim bodies; Step 2 → 2a verbatim / 2b standard split; Step 3a scoped to 2b output. Criterion 3, D5–D6.
- `.claude/skills/write-content/kit/contracts.md` — `#### For unit_type: legal-page` unit-spec block with required inputs, the two optional fields, and the prep-failure note. Criterion 3, D7.
- `.claude/skills/write-content/kit/quickref.md` — verbatim-source note on all three legal mapping rows. Criterion 3, D7.

Excluded per D8 and verified absent from the diff: `write-batch/SKILL.md` (`batch.reads` unchanged), `make-batch-handoffs.sh`, `check-batch-reads.ts`, `init-manifest.md`, `sync-manifest.sh`, all frontmatter, humanizer libraries, non-legal units, `write-content/SKILL.md` catalog row. Criterion 4.

## Commands run

- `AKROGON_BASE=2eb1853642f01131b633efaa1c8d46a9b0d9360c bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (24 pre-existing test-audit-backlink-portfolio `outputs_written` warnings, unrelated).
- `bun run hooks:selftest` → 1538 pass, 0 fail (full suite, run by B).
- Dry run (criterion 5): scratch business folder with `legal/privacy.md` (multi-paragraph, single trailing newline) and `legal/terms.md` (whitespace only). Privacy spec `inputs.legal_source` parsed byte-identical to the file (`byte-identical`); terms spec carries `status: failed`, `reason: LEGAL_SOURCE_EMPTY`, zero legal_source keys. Artifacts: `implementation/dry-run/privacy.yaml`, `terms.yaml`, `evidence.txt`.
- `git diff --name-only` → exactly the five files above.

## Known limitations

- L1 (plan): CRLF sources cannot round-trip byte-identical through YAML block scalars; dry-run source was LF.
- L2 (plan): manifest carries no `reason` field; `LEGAL_SOURCE_EMPTY` lives in the spec and batch log. A prep-failed unit still flows through the batch lane to be logged failed — intended visibility.
- L3 (plan): byte-identity and verbatim rules are enforced by agent compliance plus the recorded dry run; no runner validates spec content.

## Unverified criteria

None. All five done-criteria verified with evidence above.
