# Plan: legal-source-embed

Debate off (`debate: "no"`); synthesized directly from brief + locked design. No brief/design conflicts found. Design's "line 599 area" / "line 351 area" pointers verified against the live files; the contracts.md unit-spec block lands under "Required Unit Spec Fields" (~line 95), not the manifest schema at line 351 — same file, correct section per criterion wording.

## Decisions

- **D1 — Delivery inside the spec.** Legal text travels as `inputs.legal_source` (verbatim body) plus `inputs.legal_source_path` (repo-rooted provenance) inside the unit spec that `spec_path` already names. No new `batch.reads` key; `write-batch/SKILL.md` and `make-batch-handoffs.sh` untouched. (Locked fork A; B foreclosed.)
- **D2 — Discovery row.** Add `Legal text | <business_data_path>/legal/<unit_id>.md | Read` to the structural discovery table in `_shared/business-data-discovery.md`. Absent file is a normal zero-hit (standard content), never a HALT. `legal` is NOT added to write-content SKILL.md Step 0.5's mandatory categories — it is optional data consumed by prep, not a discovery prerequisite.
- **D3 — Prep read point.** New **Step 2.8: Read Legal Sources** in `extract-unit-specs.md` (after Step 2.7 brand voice, before Step 3 generation). For each IA page mapped to `legal-page`, read `<business_data_path>/legal/<unit_id>.md`. Three outcomes:
  - File absent → omit both fields; unit proceeds as standard content. Not a Step 6.5 data gap (zero-hit rule).
  - File exists but whitespace-only → write the spec with `status: failed`, `reason: LEGAL_SOURCE_EMPTY`, both fields omitted.
  - File present with content → emit both fields per D4.
- **D4 — Verbatim embedding mechanics.** Emit `legal_source` as a YAML literal block scalar. Choose the chomping indicator so the parsed scalar is byte-identical to the file: `|` when the file ends in exactly one newline, `|-` when it ends without one, `|+` when it ends in multiple newlines. Indent every source line to the block indent, preserving relative indentation; never rewrap, reformat, or trim. `legal_source_path` is recorded repo-rooted as `<business_data_path>/legal/<unit_id>.md` (leading slash as handed off).
- **D5 — Failure propagation.** The spec's own `status`/`reason` fields carry the prep failure (both already in the contract). The failed unit stays in `_batch-assignments.yaml` and the manifest so it is visibly logged, not silently dropped. `legal-page.md` Step 1 gains: a spec arriving `status: failed` is already failed — batch workers log `unit_id: <reason>` and write nothing; direct dispatch sets manifest `status: failed` with that reason. Step 7 summary gains a `PREP-FAILED UNITS` line listing each `unit_id: reason` so the operator sees it before dispatch.
- **D6 — Unit split.** `legal-page.md` Step 2 becomes **Step 2a: Verbatim Legal Source** (when `inputs.legal_source` is present: page body is the source text unchanged — no rewording, no Step 3 business insertions into the body, no Step 3a paragraph validation or humanizer restructuring; Step 1.5 voice application does not touch the body; continue at Step 3b metadata delimiter) and **Step 2b: Standard Legal Content** (existing Steps 2–3a, unchanged, when the field is absent). `legal_source_path` is provenance only — the unit never reads it or any file other than the spec.
- **D7 — Contract docs.** `kit/contracts.md` gains a `#### For unit_type: legal-page` block under Required Unit Spec Fields: required inputs (`seo.title`, `business.name`, `business_address`, `contact_email`, `effective_date`), optional `legal_source`/`legal_source_path`, and the prep-failure note (`status: failed` + `LEGAL_SOURCE_EMPTY`). `kit/quickref.md` legal rows keep the mapping and gain a short verbatim-source note. `write-content/SKILL.md` catalog row unchanged — optional spec-carried fields are not cataloged (consistent with `effective_date`, `voice` already absent there).
- **D8 — Exclusions.** No change to: `write-batch/SKILL.md` (`batch.reads`, Work section), `make-batch-handoffs.sh`, `check-batch-reads.ts`, `init-manifest.md`, humanizer rules/libraries, non-legal unit types, all frontmatter (`extract-unit-specs.md`, `legal-page.md`, `business-data-discovery.md` has none), `sync-manifest.sh`. The IA mapping row stays `privacy, terms` — that is what IA emits; `disclaimer` works through the same `<unit_id>.md` pattern if IA ever produces it.

## Interfaces

No code interfaces — prep and units are agent prose. The contract surface is the spec shape:

```yaml
unit_id: privacy
unit_type: legal-page
inputs:
  legal_source_path: .spec/shared/business/legal/privacy.md   # only with legal_source
  legal_source: |
    <file text, byte-identical>
status: pending            # or failed
reason: null               # or LEGAL_SOURCE_EMPTY
```

## Read-first

- `.claude/skills/_shared/business-data-discovery.md` — whole file (51 lines)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Steps 2–3 (~lines 95–580), Step 4 table (~line 599), Steps 6.5–7 (~lines 630–700)
- `.claude/skills/write-content/subroutines/units/legal-page.md` — whole file
- `.claude/skills/write-content/kit/contracts.md` — Required Unit Spec Fields (~lines 40–200)
- `.claude/skills/write-content/kit/quickref.md` — decision tree (~lines 25–55)
- `.claude/skills/write-batch/SKILL.md` — `batch.reads` + Work section (read-only; do not edit)
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` — how spec status reaches the manifest (read-only)
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` + `check-batch-reads.ts` — confirms no new read key is needed (read-only)
- `.claude/skills/write-content/SKILL.md` — Step 0.5 mandatory categories (read-only; confirms `legal` stays optional)

## File checklist (ordered, mapped to done-criteria)

1. `.claude/skills/_shared/business-data-discovery.md` — add the `Legal text` row to the structural table; one line in Zero-Hit Handling that an absent legal file means standard content, not a halt. → criterion 1
2. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — add Step 2.8 (D3); in Step 3 add the legal-page field note + the two template fields with the verbatim/repo-rooted/omitted-when-absent rules; add the `PREP-FAILED UNITS` line to the Step 7 summary template. → criterion 2
3. `.claude/skills/write-content/subroutines/units/legal-page.md` — Input section lists `inputs.legal_source` (optional) and `inputs.legal_source_path` (optional, provenance only); Step 1 pre-failed check (D5); Step 1.5 verbatim exemption; Step 2 → 2a/2b split (D6); Step 3a scoped to 2b output. → criterion 3
4. `.claude/skills/write-content/kit/contracts.md` — `legal-page` unit-spec block (D7). → criterion 3
5. `.claude/skills/write-content/kit/quickref.md` — verbatim-source note on the legal row (D7). → criterion 3
6. Confirm `write-batch/SKILL.md` absent from the diff; grep edited `legal-page.md` for any readable path other than the spec — none allowed. → criterion 4
7. Recorded dry run (below). → criterion 5

## Verification

Prep is agent prose with no runner; the check is a recorded dry run:

1. Create a scratch business folder outside the worktree (e.g., `$(mktemp -d)/business/`) with `legal/privacy.md` holding distinctive multi-paragraph text and `legal/terms.md` holding only whitespace.
2. Execute prep Step 2.8 + Step 3 by hand for a `privacy` unit and a `terms` unit.
3. Parse the produced privacy spec (`bun -e` + `js-yaml`) and compare `inputs.legal_source` to the file byte-for-byte (`Buffer.equals` or `diff`); confirm `legal_source_path` is repo-rooted.
4. Confirm the terms spec carries `status: failed`, `reason: LEGAL_SOURCE_EMPTY`, and neither field.
5. Paste the produced spec(s) and the comparison output into the implementation report.
6. `bun run contracts:verify` and `bun run hooks:parity` pass.
7. `git diff` shows only the five files in the checklist; `write-batch/SKILL.md`, `make-batch-handoffs.sh`, all frontmatter unchanged.

## Acceptance criteria

1. Discovery doc lists the `legal` category with path pattern and Read method; absent file = zero-hit.
2. Prep documents `inputs.legal_source`/`inputs.legal_source_path` for `legal-page`: verbatim copy, repo-rooted path, both omitted when absent, `LEGAL_SOURCE_EMPTY` failure when blank.
3. Unit writes body verbatim from `inputs.legal_source` (metadata/frontmatter only around it) and keeps the standard-content path when absent; contracts.md carries both fields.
4. `batch.reads` unchanged; injected legal-page subroutine names no readable file other than `spec_path`.
5. Dry run evidence: byte-identical `legal_source`, `LEGAL_SOURCE_EMPTY` on blank, both checks green.

## Open limitations

- **L1 — CRLF sources.** YAML block scalars normalize line breaks to LF on parse, so a CRLF source cannot round-trip byte-identical. Markdown sources are LF by convention; if a CRLF source appears, flag it in the dry run rather than silently embedding.
- **L2 — Reason channel.** The manifest has no `reason` field; `LEGAL_SOURCE_EMPTY` lives in the spec and the batch log. A prep-failed unit still flows through the batch lane to be logged failed — that is the intended visibility, not a gap.
- **L3 — Prose enforcement.** Byte-identity and the verbatim rule are enforced by agent compliance plus the recorded dry run; no runner or hook validates spec content.

## Operator actions

None. Design: no auth or secrets; brief: no credentials.

## Dependencies

None.

## Implementation notes

2026-09-19:
- Dry-run evidence (scratch specs + comparison output) is preserved under `implementation/dry-run/` in the registered checkout's leaf folder; the scratch business folder itself stays in `mktemp` and is not committed.
- No file under `issues/` may be written in the worktree (requireCodeOnly gate); all leaf artifacts land only in the registered checkout.
- The dry run is the changed-test equivalent: prep is agent prose, so the worker's own spec emission exercises the new Step 2.8/Step 3 rules; `hooks:parity` + `contracts:verify` cover the mechanical checks.
