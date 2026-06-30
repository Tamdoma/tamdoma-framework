# Planning Brief — draft-evidence-format

Seed source: `issues/open/draft-evidence-format.md` (imported as pre-planning source material)

## User Intent Snapshot

- **Requested change:** Make the `test-content-quality` proper-noun validator stop silently producing a useless evidence allowlist when the evidence file uses ordinary markdown formatting (bold field labels, surrounding whitespace) in its name fields. Two minimal, deterministic changes: (1) make the evidence reader tolerate cosmetic markup so an approved name written as `- **Name**: Dr. Jane Smith` parses into the same record as the plain form; (2) make a genuinely unreadable evidence file fail loudly with a diagnostic instead of degrading into a junk allowlist and a wave of false violations.
- **Outcome sought:** "Looser + loud." Looser parsing removes the most common cause of the incident at its source; the loud halt guarantees the rare remaining case is obvious instead of disguised as content violations.
- **Why this matters now:** A live `national-brand-website` blueprint execution flagged 40+ `proper-noun-source` violations across 22 authored pages for an approved person whose evidence was authored correctly and was human-readable. The operator could only diagnose it by reading framework source and tracing the regex. The gate produced a confident wrong answer, which is the failure mode a deterministic checkpoint exists to prevent.
- **Constraints and exclusions:** No LLM or model invocation anywhere in the parse/validate/error path — the skill declares `disable-model-invocation: true` and must stay deterministic and reproducible. Tolerate cosmetic markup noise only; do not relax the structural contract (headings, `key: value` fields, roster tables, frontmatter) into a prose name-extractor, because a too-loose reader can fail open and admit unapproved names. No consumer-project evidence-file remediation in scope. Documentation of the accepted format and upstream write-time guidance are out of scope (deferred follow-up).
- **Decision trigger:** Approve this planning brief to move to implementation planning once both consultant positions and rebuttals exist and the open forks below are resolved.

## Scope

Two framework surfaces inside one file, `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`:

1. The bullet-field reader `markdownField` (`proper-noun-core.ts:286`) and its key normalizer `normalizeFieldKey` (`proper-noun-core.ts:293`) — the surface that decides whether a `- key: value` line yields a field.
2. The fallback record path at `recordsFromMarkdown` (`proper-noun-core.ts:159-160`) — the surface that fabricates a heading-keyed record when real extraction yields nothing, which suppresses the existing zero-record halt at `proper-noun-core.ts:68`.

Plus the diagnostic message at the existing halt (`proper-noun-core.ts:68`) and two new test fixtures under `.claude/skills/test-content-quality/test/fixtures/`.

## Non-Goals

- No LLM-assisted or fuzzy name extraction anywhere in the gate.
- No relaxation of the structural record contract: headings, `key: value` field shape, roster tables, and frontmatter stay as they are. Only cosmetic wrapping is tolerated.
- No remediation of any specific consumer project's evidence file. Restructuring one project's file is a local workaround, not a framework change.
- No new documentation of the accepted evidence format and no upstream write-time format guidance in this issue. (Tracked as deferred follow-up; see `## Doc/Code Tensions`.)
- No change to candidate extraction, surface-form generation, table parsing, or frontmatter parsing beyond what the two changes strictly require.

## Deliverables

- A loosened `markdownField` / `normalizeFieldKey` that strips cosmetic emphasis wrappers (`**`, `*`, `__`, `_`) and surrounding whitespace from the field key so `- **Name**: Dr. Jane Smith` yields the same record as `- Name: Dr. Jane Smith`, while the inner key class stays strict.
- A reshaped fallback at `recordsFromMarkdown:159-160` that returns zero records for a non-empty file that produced no usable record, allowing the existing halt at `:68` to fire.
- An enriched halt diagnostic at `:68` that names the evidence path **and** the expected record format (so the operator sees a format problem, not a phantom content problem).
- A fixture exercising bold/whitespace-tolerant field parsing that PASSES.
- A fixture exercising the zero-usable-records halt that confirms exit code 2 (`MISSING_INPUT`) and the absence of the junk fallback record.

## Inputs Reviewed

- `issues/open/draft-evidence-format.md` — imported seed report.
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` — re-read in full this turn; all cited line anchors confirmed.
- `.claude/skills/test-content-quality/scripts/preflight.ts` — confirmed it only validates handoff + content root and never parses evidence.
- `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md` — confirmed Evidence Formats section names the heading-plus-bullet-field format but does not exemplify it.
- `.claude/skills/test-content-quality/SKILL.md` — `disable-model-invocation: true` confirmed.
- `issues/config.yaml` — grounding active (`grounding.index`, docs, surfaces).

## Findings

1. **The bold marker breaks the key, and broadening the class alone does not fix it.** `markdownField` (`:286`) is `/^[-*]\s+([A-Za-z_ -]+):\s*(.+)$/`. For `- **Name**: Dr. Jane Smith`, the bullet marker `[-*]` consumes `-`, then the key class `[A-Za-z_ -]+` hits `*` and fails — no field. Critically, even if the class admitted `*`, the captured key `**Name**` would pass through `normalizeFieldKey` (`:293`, lowercase + whitespace→`_`) as `**name**`, which still is not `name`. The fix must *strip* the emphasis wrappers, not merely admit them.
2. **The fallback is provably junk-only.** `recordsFromMarkdown` (`:147-161`) reaches the fallback at `:159-160` only when `frontmatterRecords.length + records.length === 0`. Tracing `markdownSections` (`:198-214`) and `fieldBlocks` (`:216-236`): every non-blank line, including pre-heading preamble, lands in a section; `fieldBlocks` pushes any accumulated fields at end-of-section, so a section containing even one `- key: value` line yields a block and a record. Therefore `records` is empty only when the file has **zero** parseable field lines — in which case the fallback's `fieldMap(body)` also finds nothing and fabricates a record from the first heading alone (`display_name = heading`). The fallback can never produce a useful field-based record the section path missed; it only ever fabricates a heading shell. Returning `[]` here is safe and is exactly what trips the halt at `:68`.
3. **The existing halt under-describes the failure.** `:68` throws `MISSING_INPUT` with `No proper-noun evidence records found under: ${evidencePath}`. It names the path but not the expected format, so even once it fires, the operator still cannot tell a format problem from a genuinely empty file without reading source. The acceptance criteria require the diagnostic to name the expected format.
4. **Directory vs. single-file halt semantics.** `loadEvidenceRecords` (`:63-70`) flatMaps records across all files when `evidencePath` is a directory and halts only when the grand total is zero. After the fallback removal, one cosmetic-only file inside a directory of otherwise-good files will not trip the halt (total > 0) — which is correct. The halt fires only when nothing across the whole path is usable. The incident was a single-file path, where the file *is* the offending surface.
5. **`preflight.ts` is not on the fix path.** It validates the handoff and content root only and never parses evidence (confirmed). The seed's original "add a preflight zero-record check" framing is superseded — the check already exists at `:68` and is the one being defeated.

## Judge Synthesis

Inherited operator-locked decisions (settled, not re-opened): no LLM in the gate; cosmetic-only looseness (no prose extractor, no fail-open); no consumer-file remediation; docs/upstream deferred.

Both consultants reached the same recommended shape independently and held it through two rebuttal rounds plus an operator-requested deeper round; no decision fork remains. The three forms below are now resolved decisions, and the deeper round added two implementation constraints that neither first-round position stated.

### Fork A — resolved: wrap-and-strip a complete cosmetic wrapper on the `markdownField` path (was A1)

Loosen `markdownField` (`:286`) to optionally consume a **balanced** emphasis wrapper (`**`, `*`, `__`, `_`) and surrounding whitespace around the key, with the inner key class held strict (`[A-Za-z_ -]+`) and the wrapper stripped before it reaches `normalizeFieldKey` (`:293`). Both consultants confirmed this is a *strip* problem, not an *admit* problem: broadening the key class alone (A2) sends `**Name**` into `normalizeFieldKey` as `**name**`, which still is not `name` (Finding 1). A2 is additionally rejected on live-code blast-radius grounds — `normalizeFieldKey` (`:293`) is shared by `tableFieldBlocks` (`:243`), so stripping inside the normalizer would silently change roster-table-header normalization, a scope leak A1's `markdownField`-local strip avoids. The wrapper must be **balanced**: `**Name**`, `*Name*`, `__Name__`, `_Name_` normalize like `Name`, while an asymmetric run such as `**Name*` must fail to parse rather than half-strip. A small private wrapper-strip helper on the `markdownField` path is acceptable for clarity; "future reuse for bolded table headers" is explicitly **not** an implementation requirement and stays out of scope.

### Fork B — resolved: separator stays `:`; em-dash is cosmetic/value-side only

Keep `:` as the only `key/value` separator. The value side already consumes the rest of the line (`(.+)`), so value-internal em/en-dashes already parse and require no change. Admitting `—`/`–` as an alternate separator would be a **structural** widening of the evidence grammar and the most likely fail-open regression — out of scope unless the operator explicitly reopens it. "Em-dash tolerant" is pinned to value-side/cosmetic meaning, and the tolerated cosmetic set is defined by the PASS fixture rather than prose.

### Fork C — resolved: `return []` at the final fallback, preserve the evidence-heading path, enrich the halt

Replace the final fallback at `recordsFromMarkdown` (`:159-160`) with exactly `return []` — no residual `fieldMap(body)` salvage, because any retained salvage re-creates the junk-allowlist path this issue exists to remove. The fallback is provably junk-only (Finding 2): it fires only when frontmatter, section field blocks, table field blocks, and the evidence-heading section path all produced nothing, so it can only ever fabricate a heading shell, never recover a real record. Enrich the existing `MISSING_INPUT` halt at `loadEvidenceRecords` (`:68`) to name the evidence path **and** the three accepted record shapes (heading + bullet fields, frontmatter business/brand name, roster table); keep the `MISSING_INPUT` code and exit 2.

### Deeper-round constraints (both adopted into the checklist)

1. **Edit `:159-160` only; leave the `:155` evidence-heading branch intact.** `recordsFromMarkdown` has two heading paths: the section-level `isEvidenceHeading(section.heading)` record at `:155` (a supported shape for headings that are themselves person/credential records, e.g. `# Dr. Hyun Joon Lee, MD`) and the final fallback at `:159-160`. They are mutually exclusive — the fallback runs only when `frontmatterRecords.length + records.length === 0` (`:158`), so a `:155` record makes `records.length > 0` and the fallback never executes. `return []` at `:159-160` therefore preserves the `:155` path by construction; the implementer must not touch `:155`.
2. **The HALT fixture heading must fail `isEvidenceHeading`.** Because `:155` fabricates a record whenever the heading itself satisfies `isEvidenceHeading` (`:309-310`: a `TITLE_PREFIXES` prefix such as `Dr. ` or a `CREDENTIAL_SUFFIXES` match such as `, MD`), the zero-usable-records HALT fixture must use a plain non-evidence heading — e.g. `# Team`, not `# Dr. Jane Smith`. Otherwise `:155` produces a record, `records.length > 0`, the file does not halt, and the fixture silently exercises the wrong path.

## Decision

Implement the narrow repair in `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` plus content-quality fixtures, exactly as resolved above: (A) wrap-and-strip a balanced cosmetic emphasis wrapper around the strict bullet-field key on the `markdownField` path, leaving `normalizeFieldKey` and table-header parsing untouched; (B) hold the separator at `:`; (C) `return []` at the `:159-160` fallback while preserving the `:155` evidence-heading path, and enrich the `:68` `MISSING_INPUT` exit-2 halt to name the path and the three accepted record shapes. Prove both halves of the contract with two fixtures in the existing `run-fixtures.ts` harness — a PASS fixture pinning the balanced cosmetic set plus at least one list-like field, and a HALT fixture (single-file or all-malformed path, non-evidence heading) asserting exit 2, `MISSING_INPUT`, the evidence path, and expected-format substrings rather than exact prose. No model invocation, no structural grammar change, no consumer-file remediation, no docs/upstream work. No residual fork; planning is ready for approval to move to implementation planning.

## Detailed Checklist

### Workstream 1 — Loosen the field reader (Fork A1 + Fork B recommended scope)

- [ ] In `proper-noun-core.ts`, update `markdownField` (`:286`) so the key may be wrapped by a **balanced** cosmetic emphasis run (`**`, `*`, `__`, `_`) and surrounding whitespace, while the captured inner key remains `[A-Za-z_ -]+`. An asymmetric run such as `**Name*` must fail to parse, not half-strip.
- [ ] Ensure the captured key is stripped of any emphasis wrapper before `normalizeFieldKey` (`:293`) so `**Name**` → `name`, `*Display Name*` → `display_name`. Do the strip on the `markdownField` path; do **not** move it into the shared `normalizeFieldKey`, which would leak into table-header normalization.
- [ ] A small private wrapper-strip helper on the `markdownField` path is fine for clarity; do not generalize it for future table-header reuse in this issue.
- [ ] Confirm the value side is unchanged (`\s*(.+)$`) so existing values, including value-internal punctuation and dashes, parse identically.
- [ ] Verify the loosening applies uniformly through `fieldMap` (`:175`) and `fieldBlocks` (`:216`) since both call `markdownField`; confirm no second reader needs the same change.
- [ ] Confirm `tableFieldBlocks` (`:238`)/`normalizeFieldKey` (`:243`) and frontmatter parsing (`:163`) are untouched — they do not route through `markdownField`.
- [ ] Do not admit em-dash/en-dash as a `key: value` separator (Fork B); keep the separator `:`.

### Workstream 2 — Make zero usable records fail loud (Fork C)

- [ ] Reshape `recordsFromMarkdown` (`:159-160`) so that when `frontmatterRecords.length + records.length === 0`, it returns exactly `[]` — no residual `fieldMap(body)` salvage — instead of fabricating `recordFromFields(..., fieldMap(body))`.
- [ ] Edit `:159-160` only; leave the section-level `isEvidenceHeading(section.heading)` record at `:155` intact. The two are mutually exclusive at `:158`, so `return []` preserves `:155` by construction.
- [ ] Confirm via trace/test that the only inputs reaching this branch are field-less files (Finding 2), so no legitimate record is lost.
- [ ] Enrich the halt diagnostic at `loadEvidenceRecords` (`:68`) to name the evidence path **and** the expected record format. Keep the `MISSING_INPUT` code and exit 2.
- [ ] Confirm directory semantics: a directory whose grand total of records is zero still halts; a directory with at least one good record does not (Finding 4).

### Workstream 3 — Fixtures and verification

- [ ] Add a PASS fixture under `.claude/skills/test-content-quality/test/fixtures/proper-noun-*` containing an approved name written as `- **Name**: Dr. Jane Smith` under a non-evidence heading; assert the page passes.
- [ ] Extend the PASS fixture (or add a sibling) to exercise the full balanced cosmetic set (`**`, `*`, `__`, `_`, surrounding whitespace) and include at least one list-like field (`Aliases`, `Credentials`, or `Affiliations`) so value-splitting stays covered.
- [ ] Add a HALT fixture: a non-empty evidence file with no usable name record. The heading must **fail** `isEvidenceHeading` (`:309-310`) — use a plain non-evidence title such as `# Team`, not `# Dr. Jane Smith` — so the `:155` branch does not fabricate a record. Assert exit 2, `MISSING_INPUT`, the evidence path, expected-format substrings (not exact prose), and the absence of any fabricated `display_name = heading` record.
- [ ] Wire both fixtures into `.claude/skills/test-content-quality/test/run-fixtures.ts`.
- [ ] Run `bun run hooks:typecheck` and the content-quality fixture suite; confirm green.

### Preservation constraints (must not regress)

- [ ] Existing PASS fixtures `proper-noun-pass/` and `proper-noun-frontmatter-table-pass/` continue to pass unchanged.
- [ ] The gate stays deterministic: identical input yields identical PASS/FAIL/HALT. No model invocation introduced.
- [ ] The structural contract is unchanged: a line that is not a cosmetically-wrapped `key: value` field is still not a field.
- [ ] No fail-open: a name that is genuinely absent from evidence is still flagged.

## Acceptance Criteria

- [ ] A bullet field with bold markers (`- **Name**: Dr. Jane Smith`) under a non-evidence heading parses into the same evidence record as the unbolded form, and the page passes.
- [ ] A fixture exercises bold/whitespace-tolerant (and any Fork-B-locked em-dash) field parsing and passes.
- [ ] When a non-empty evidence file yields no usable name record, the validator halts (`MISSING_INPUT`, exit 2) with a message naming the file and the expected format, instead of emitting `proper-noun-source` violations.
- [ ] A fixture exercises the zero-usable-records halt and confirms the junk-fallback record is no longer produced.
- [ ] The `markdownField` change tolerates cosmetic markup only; heading, field, roster-table, and frontmatter structural formats are otherwise unchanged.
- [ ] `bun run hooks:typecheck` passes and the existing proper-noun fixtures still pass.

## Done Means

The proper-noun gate reads an approved name written with ordinary bold/whitespace markup as the same record as the plain form, and a genuinely unreadable evidence file stops the checkpoint with an exit-2 diagnostic that names the file and the expected format — with no model in the loop and no widening of the structural contract.

## Grounding Anchors

- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
- `.claude/skills/test-content-quality/scripts/preflight.ts`
- `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`
- `.claude/skills/test-content-quality/SKILL.md`
- `issues/config.yaml`

## Doc/Code Tensions

1. **Seed framing "yields zero records / empty allowlist" vs. live code — confirmed diverged, resolved.** `recordsFromMarkdown` (`proper-noun-core.ts:147-161`) always returns at least the fallback record at `:159-160`, so the `:68` zero-record halt cannot fire on a present-but-unreadable file. The true mechanism is "one junk fallback record," not "empty allowlist." Root cause is held at the fallback. (confirmed this turn against live code.)
2. **Seed's original preflight-check fix vs. live code — confirmed diverged, superseded.** `preflight.ts` only validates handoff + content root and never parses evidence; the record-count halt the seed proposed already exists at `proper-noun-core.ts:68` and is the check being defeated. The fix is relocated from preflight to the fallback. (confirmed.)
3. **`proper-noun-source.md` names accepted formats but does not exemplify the heading-plus-bullet-field format.** Lines 27-34 list formats by name; the real contract lives implicitly in `markdownField` (`:286`) and `isEvidenceHeading` (`:309`). Noted; documentation is out of scope per operator intent (deferred follow-up).
4. **`disable-model-invocation: true` — confirmed, no tension.** `SKILL.md:12` honors the deterministic-gate constraint; the recommended direction keeps all parsing deterministic. `framework-overview.md` carries no centralized "deterministic verification" vocabulary entry; the constraint is grounded in the skill manifest.

## Addendum Log

- 2026-06-30 — Imported seed `issues/open/draft-evidence-format.md` into single-issue planning brief; re-resolved all grounding anchors against live `proper-noun-core.ts` (all confirmed); recorded the wrap-and-strip nuance (Finding 1) and the provably-junk-only fallback (Finding 2) that sharpen the seed's recommended direction. No grill pass requested.
- 2026-06-30 — Planning synthesis. Both consultants converged across two rebuttal rounds plus an operator-requested deeper round with no decision fork. Replaced the open Fork A/B/C framing with resolved decisions (`## Judge Synthesis` + `## Decision`): A1 balanced-wrapper strip on the `markdownField` path, separator held at `:`, `return []` at `:159-160` with the `:155` evidence-heading path preserved, enriched `:68` halt. Folded the two deeper-round constraints into the checklist (edit `:159-160` only / leave `:155` intact; HALT fixture heading must fail `isEvidenceHeading`). Phase stays `P-synth` pending approval to begin implementation planning.
