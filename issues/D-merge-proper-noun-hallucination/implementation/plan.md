# Implementation Brief

Synthesized from `planning/plan.md`, `implementation/claude.md`, `implementation/codex.md`, plus both consultant rebuttal addendums. Net convergence at synthesis: ~95%; five substantive deltas and three procedural deltas integrated; no fundamental fork remains.

## Inherited Intent Snapshot

**Requested change.** Implement the planning brief's four-pronged enforcement of "no invented proper nouns" against the four content-generating writer skills (`write-content`, `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`), plus a deterministic `test-content-quality` validator, a cross-phase `test-verify` subroutine, and a `principles-write.md` entry.

**Execution outcome sought.** A single coherent change set in which any consumer-project run hitting an in-scope content type either sources every person/credential/affiliation from the skill's declared proper-noun evidence surface or HALTs with `MISSING_BUSINESS_DATA` (writer-side) / FAILs with a per-paragraph violation (validator-side) / FAILs with a cross-phase divergence finding (verifier-side).

**Why this implementation matters now.** The planning brief documents the real-world failure ("Dr. Desiree Pardi" fabricated and propagated to 136 files) and resolves all six grill forks plus the implementation-shape fork. The framework currently relies on a soft `write-content/SKILL.md:458` self-report checklist line; deterministic enforcement is overdue.

**Constraints and exclusions.** All planning Non-Goals carry forward unchanged: no design-pipeline edits, no consumer-project remediation, no publication-title / brand-name coverage, no NER as a hard dependency, no `write-network-link-plan` extension, no blanket business-data schema migration.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse `content-quality-core.ts` composition, the `_shared/libraries/humanizer-validator` paragraph splitter + skip-marker helpers, and the `test-verify` subroutine dispatch contract. Add new files only where no existing primitive covers the need. Local constants until cross-skill executable reuse exists.

**Execution trigger.** Operator approval of this brief. Then `tamdoma-implement-issue` executes against this brief in the listed slice order.

## Implementation Scope

This issue ships, in one merge, in the slice order below. Slice 1 must complete before Slices 3a/3b/3c start (the validator contract must be proven against the original failure surface first). Slice 2 may run in parallel with Slices 3a/3b/3c. Slices 4 and 5 run last.

- **Slice 1**: `test-content-quality` validator + `write-content` writer-side hardening — end-to-end on the original failure surface.
- **Slice 2**: `test-verify/verify/proper-noun-consistency` cross-phase verifier.
- **Slices 3a/3b/3c**: peer writer-skill hardening for `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy` at each skill's selected native evidence surface.
- **Slice 4**: `_principles/principles-write.md` factual-sourcing principle + reference-index drift.
- **Slice 5**: `framework:verify` wiring + repo regression sweep.

## Non-Goals

- No design-pipeline edits.
- No consumer-project remediation.
- No coverage of publication titles, media-appearance citations, brand/equipment names.
- No extension to `write-network-link-plan`.
- No NER as a hard dependency (NER stays an optional augmenter behind a default-off flag).
- No blanket business-data schema migration (identity-key derivation from existing evidence surfaces is the default).
- No change to `_shared/business-data-discovery.md` (the sparse-folder default is correct for Direct-mode skills that don't generate person content; mandatory-category overrides live per-skill).
- No promotion of title-prefix / credential-suffix patterns to `_shared/constants/` until both executable consumers (validator + verifier) actually import the same lists.
- No refactor of `write-draft-pitch-copy` into a partitioned skill.

## Deliverables

1. `test-content-quality/scripts/proper-noun-core.ts` — pure-function core: `loadEvidenceRecords()`, `deriveSourceRecordKey()`, `generateAllowedSurfaceForms()`, `extractCandidatesFromMarkdown()`, `validateProperNounSources()`.
2. `test-content-quality/subroutines/validation/proper-noun-source.md` — advertised two-segment subroutine doc visible in the `## Subroutines` catalog. Required for input-dependency visibility (the new `proper_noun_evidence_path` handoff input is otherwise invisible to operators reading the catalog).
3. `test-content-quality/scripts/content-quality-core.ts` — `validateProperNounSources()` wired in at lines 57-60 as third per-file validator concern (peer to `validateMarkdownFile` + `validateRenderReadyFields`).
4. `ContentQualityHandoff.inputs.proper_noun_evidence_path?: string` — schema extension. HALT `MISSING_INPUT: proper_noun_evidence_path` (exit 2) when the handoff omits it AND `content_root` contains in-scope file types.
5. `test-content-quality/test/fixtures/proper-noun-*/` — eight single-file validator fixtures (`pass`, `fail-name`, `fail-credential`, `fail-affiliation`, `ambiguous-positive`, `missing-data`, `suppression-marker`, `ner-augmenter-hit`) + updated `run-fixtures.ts`.
6. `write-content/SKILL.md` Step 0.5 — in-scope content types listed; mandatory `business_data_path`; `MISSING_BUSINESS_DATA` HALT; mandatory `team`/`business` discovery categories (zero-hit HALT for those categories only — shared discovery default unchanged).
7. `write-content/subroutines/prep/extract-unit-specs.md` — `inputs.team` block on unit specs (parallel to existing `inputs.business`).
8. Five `write-content` unit-writer subroutines (`units/core-about.md`, `units/service-page.md`, `units/location-page.md`, `units/core-homepage.md`, `units/case-study-page.md`) — Allowed/Forbidden Reads + Input tables declare `inputs.team.*`; `Team overview` marked Forbidden Read.
9. `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy` — per-skill writer-side hardening at the skill's selected native evidence surface (Slices 3a/3b/3c).
10. `test-verify/subroutines/verify/proper-noun-consistency.md` — cross-phase verifier doc modeled on `verify/invariant-adherence.md`.
11. `test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` — fixture runner paralleling `verify-invariant-adherence-fixtures.ts`.
12. `test-verify/kit/fixtures/proper-noun-consistency/` — eight fixtures (`pass`, `pass-design-silent`, `pass-writing-silent`, `fail-name-mismatch`, `fail-credential-mismatch`, `fail-affiliation-mismatch`, `pass-convergence`, `fail-brittleness`). The last two are the planning-mandated synthesis fixtures.
13. `test-verify/SKILL.md` Subroutines table (line 93-105) — new `verify/proper-noun-consistency` row.
14. `_principles/principles-write.md` — new "Source proper nouns from business data" section modeled on `principles-design.md:20-25`.
15. `.claude/docs/reference-index.md` — drift updates for every added or renamed file.
16. `framework:verify` wiring + blueprint integration for the cross-phase verifier.

## Complexity Posture

See Inherited Intent Snapshot.

## Risks

1. **Identity-key derivation false negatives.** Edge cases — initials (`H.J. Lee`), no-period honorific (`Dr Lee`), trailing comma + credential without honorific (`Lee, MD`), Asian family-first name order, non-ASCII characters — can derive source-record keys that don't match against the allowlist even when the entity is legitimate. Mitigation: synthesis fixtures `pass-convergence` + `fail-brittleness` ship from day 1; ambiguous-positive validator fixture also ships day 1; add cases as real-project hits surface. No fuzzy-match fallback (silently defeats the purpose).

2. **Allowlist staleness across long-running phases.** If the writer composes against `evidence@T0`, then evidence is edited, then the validator runs at `T1`, the allowlist diverges from what the writer used. Mitigation: validator computes allowlist fresh from disk every invocation (no cache); planning brief already implies this.

3. **Per-skill prep-surface divergence.** Four skills × non-uniform prep means four serial-or-parallel passes; copy-paste of write-content's unit-spec embedding into write-draft-pitch-copy would invent a unit-spec abstraction that the flat skill does not use. Mitigation: each per-skill slice has its own verification step; implementation ships per-skill, not as one mega-edit.

4. **`ContentQualityHandoff` schema addition.** Adding `proper_noun_evidence_path` is a real schema delta; downstream callers that produce that handoff need to plumb the new input. Mitigation: optional at schema level, mandatory at validator level for in-scope content_root types (same conditional-mandatory pattern as `business_data_path` on write-content today).

5. **Cross-phase verifier needs workspace context.** The verifier scans `.spec/workspaces/[workspace]/...` paths; Direct Mode without a workspace cannot run it. Mitigation: HALT `NO_ACTIVE_WORKSPACE` rather than silent pass — same posture as `verify/invariant-adherence.md` no-workspace branch.

6. **`write-draft-pitch-copy` is a flat skill.** Adding Step 0.5 hardening inflates a SKILL.md the contract pressures toward narrower scope. Mitigation: keep the addition to the smallest possible block (in-scope page types + MISSING-evidence HALT); no refactor.

7. **NER opt-in posture.** v1 deterministic detector misses unprefixed bare mentions (e.g., bare "Pardi"). Mitigation: cross-phase verifier still catches them when design has the correct name; NER ships later as a separate opt-in rule pack with its own handoff flag.

8. **Handoff-input naming visibility.** Operators reading `test-content-quality/SKILL.md`'s `## Subroutines` catalog must see the new `proper_noun_evidence_path` input dependency. Mitigation: ship the advertised `validation/proper-noun-source` subroutine row even though the executable call site lives inside `content-quality-core.ts` via `runContentQuality()`. The catalog row is the input-visibility surface; the call site is the execution surface; both ship.

## Ordered Execution Structure

### Slice 1 — Validator + `write-content` (end-to-end on the original failure surface)

1. Create `test-content-quality/scripts/proper-noun-core.ts` with the five pure functions in Deliverables item 1. Import `splitParagraphs` + `skip-marker` from `_shared/libraries/humanizer-validator/scripts/lib/` directly (no copy). Title-prefix list (`Dr.`, `Prof.`, `Mr.`, `Ms.`, `Mrs.`) and credential-suffix list (`MD`, `DDS`, `PhD`, `JD`, `RN`, `Esq.`) live as local module constants. Source-record key derivation:
   - input: source-relative path + source heading or record label, plus the record's `display_name`, `aliases[]`, `credentials[]`, `affiliations[]`
   - process: strip honorifics + credentials → lowercase NFKC → tokenize → key = `family-token` + `|` + `sorted(first-name-tokens).join(",")`
   - output: stable source-record key + the set of allowed surface forms generated from the record (full display, short forms, alias permutations, with-credentials variants)
   - matching contract: emitted text matches when "candidate ∈ generated allowed surface form set" for some record; the source-record key attached to that record is what cross-phase consistency compares (not the emitted string itself)
2. Create `test-content-quality/subroutines/validation/proper-noun-source.md` documenting the validator's inputs, outputs, HALT vs FAIL behavior, and fixture corpus location. Match the existing `validation/run-content-quality.md` shape.
3. Extend `ContentQualityHandoff.inputs` with `proper_noun_evidence_path?: string`. Update the schema parser at the boundary; do not add runtime null-guards inside the validator body — the validator trusts the parsed types.
4. Amend `content-quality-core.ts` lines 57-60 to call `validateProperNounSources(file, contentRoot, allowlist)` as the third per-file validator concern. Violations merge into the existing `violations[]` array; `report.json`/`report.md` emission picks them up with no schema change.
5. Amend `test-content-quality/SKILL.md` `## Subroutines` table to add the `validation/proper-noun-source` row. Document the new optional handoff input + `MISSING_INPUT: proper_noun_evidence_path` HALT code.
6. Build fixture corpus at `test-content-quality/test/fixtures/proper-noun-*/`: eight cases (Deliverables item 5). Each pairs a `content/` markdown sample with a `business-data/` evidence source and an `expected.json`.
7. Extend `test-content-quality/test/run-fixtures.ts` to include the proper-noun fixtures in the deterministic sweep.
8. Amend `write-content/SKILL.md` Step 0.5 (around line 307-313) with:
   - in-scope content types: `homepage`, `about`, `service-page`, `location-page`, `solution-page`, `industry-page`, `case-study-page`, `resource-page`
   - mandatory `business_data_path` for in-scope types → HALT `MISSING_BUSINESS_DATA`
   - mandatory `team` + `business` discovery categories during Step 0.5 (zero-hit HALT `MISSING_BUSINESS_DATA: team` or `MISSING_BUSINESS_DATA: business`)
   - the override is local to write-content; `_shared/business-data-discovery.md` is unchanged
9. Amend `write-content/subroutines/prep/extract-unit-specs.md` Step 2 (Read Business Data) to also read `team/overview.md` and emit `inputs.team` as a new top-level unit-spec block paralleling existing `inputs.business`.
10. Amend the five unit-writer subroutines' Allowed/Forbidden Reads + Input tables (Deliverables item 8).
11. Verify Slice 1 end-to-end: run `bun .claude/skills/test-content-quality/test/run-fixtures.ts` → all proper-noun fixtures PASS; run a fixture write-content invocation against an evidence folder containing the documented founder → no fabrication FAIL; mutate the fixture to introduce a fabricated name → validator FAIL on the affected paragraph.

### Slice 2 — `test-verify` cross-phase verifier (may run parallel to Slices 3a/3b/3c)

1. Create `test-verify/subroutines/verify/proper-noun-consistency.md` modeled on `verify/invariant-adherence.md`. Document the design/writing input path resolution, source-record-key-based matching, PASS/FAIL/HALT branches, and the `NO_ACTIVE_WORKSPACE` HALT.
2. Add row to `test-verify/SKILL.md` Subroutines table (line 93-105).
3. Build fixture runner `test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` paralleling `verify-invariant-adherence-fixtures.ts`.
4. Build fixture corpus at `test-verify/kit/fixtures/proper-noun-consistency/`: eight cases (Deliverables item 12).
   - `pass-convergence`: "Dr. Lee" in writing + "Dr. Hyun Joon Lee, MD" in design, both resolving to the same source-record key `lee|hyun,joon` from the founder record because both surface forms are generated from the same record's `display_name` + aliases.
   - `fail-brittleness`: starts identical to `pass-convergence`, then mutates the founder record's heading from "Dr. Hyun Joon Lee, MD" to "Dr. Hyun-Joon Lee, MD"; the source-record key shifts from `lee|hyun,joon` to `lee|hyun-joon`; the writing surface "Dr. Lee" no longer resolves to the same key as the design surface; the verifier FAILs (this brittleness is the contract — heading edits force re-validation).
5. Verify Slice 2: run the new fixture runner → all eight cases produce expected verdict.

### Slice 3a — `write-pbn-content` writer-side hardening (parallel after Slice 1)

1. Read the live `write-pbn-content/SKILL.md` handoff contract + `phases/per-site.md` + all `page-kind-*.md` subroutines.
2. Select the native proper-noun evidence surface — candidate `persona_path` plus sitemap/page anatomy if a usable proper-noun source already exists there; otherwise `business_data_path`. Document the decision inline in `SKILL.md`.
3. Amend `phases/per-site.md` to read the selected evidence and embed `team_allowlist[]` (candidate field name; implementation pass confirms or overrides against the live spec shape) into the per-site spec.
4. Amend each affected `page-kind-*.md` (`page-kind-about.md`, `page-kind-provider_review.md`, `page-kind-home.md`, `page-kind-service.md`) to declare the new input in its Allowed/Forbidden Reads + Input tables.
5. Verify Slice 3a: run an existing `write-pbn-content` fixture → no regression; mutate to force a fabricated name → validator FAIL.

### Slice 3b — `write-draft-landing-copy` writer-side hardening (parallel after Slice 1)

1. Read the live `write-draft-landing-copy/SKILL.md` handoff contract + `prep/voc-research-synthesis.md` + all `sections/*.md` subroutines.
2. Select the native proper-noun evidence surface — candidate campaign / offer / customer-research inputs if a usable proper-noun source already exists there; otherwise `business_data_path`. Document inline.
3. Amend `prep/voc-research-synthesis.md` (or add `prep/business-data-embed.md` if VOC prep is overloaded) to embed allowlist into the section composition context.
4. Amend `sections/hero.md` and `sections/benefits.md` Input tables.
5. Verify Slice 3b: run an existing `write-draft-landing-copy` fixture → no regression; mutate to force a fabricated name → validator FAIL.

### Slice 3c — `write-draft-pitch-copy` writer-side hardening (parallel after Slice 1)

1. Read the live `write-draft-pitch-copy/SKILL.md` (flat skill — no prep subroutine).
2. Select the native proper-noun evidence surface — candidate `source_manifest_path` (the skill already drafts from approved outline + source evidence); otherwise `business_data_path`. Document inline.
3. Amend `SKILL.md` draft-time inputs section directly — smallest possible block (in-scope page types list + MISSING-evidence HALT). No refactor of the flat skill into a partitioned skill.
4. Verify Slice 3c: run an existing `write-draft-pitch-copy` fixture → no regression; mutate to force a fabricated name → validator FAIL.

### Slice 4 — Principle + reference-index drift

1. Amend `_principles/principles-write.md`: add "Source proper nouns from business data" section modeled on `principles-design.md:20-25`. Cross-reference `_shared/business-data-discovery.md` and `test-content-quality/subroutines/validation/proper-noun-source.md`. State that placeholders are the only legitimate way to defer the value when the source is silent.
2. Amend `.claude/docs/reference-index.md`:
   - new Skills row for `test-content-quality/subroutines/validation/proper-noun-source.md`
   - new Skills row for `test-verify/subroutines/verify/proper-noun-consistency.md`
   - edit existing `test-content-quality/` row (mention the new validator alongside humanizer + render-ready)
   - edit existing `test-verify/` row (mention the new verifier)
   - edit existing `_principles/principles-write.md` Related Docs (link the new validator)
   - do NOT add the validator to `_shared/business-data-discovery.md` Related Docs (see Doc/Code Tensions item 4)

### Slice 5 — `framework:verify` wiring + regression sweep

1. Confirm `test-content-quality`'s preflight + `run-test-content-quality.ts` invocation fails-closed on the new validator's HALT codes.
2. Add `verify/proper-noun-consistency` to any blueprint that already runs `test-verify` against writing deliverables (review the blueprint files; do not invent a new blueprint).
3. Run: `bun run hooks:typecheck`.
4. Run: `bun run hooks:verify`.
5. Run: `bun .claude/skills/test-content-quality/test/run-fixtures.ts` — all fixtures including the eight new proper-noun cases PASS.
6. Run: the new `test-verify` proper-noun-consistency fixture runner — all eight cases PASS.
7. Run: `bun run framework:verify`.
8. Run: existing `write-content`, `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy` fixture corpora — no regression.
9. Run: existing humanizer-validator + render-ready fixtures — no regression (validator-core composition preserved).

## Review Addendum

- Last review date: 2026-05-26
- Checked by agents: Codex (initial check), Claude Opus 4.7 (independent re-check), Codex (repair QA), Claude Opus 4.7 (independent repair verification), Codex (final contract review)
- Addendum authored by: Claude Opus 4.7; final review evidence updated by Codex
- Issue state: D-merge-proper-noun-hallucination
- Summary: Final contract review confirms both prior findings are fixed in the live worktree. Multi-record parsing now scopes markdown evidence by `markdownSections` + `fieldBlocks` (one `EvidenceRecord` per record block); credential normalization uses `(?=$|[\s,.;:)])` lookahead in place of `\b` so punctuation-ending suffixes such as `Esq.` strip cleanly through `stripCredentials` and `credentialsFrom`. Twenty-seven content-quality fixtures PASS, eight cross-phase verifier fixtures PASS, `hooks:typecheck` PASS, `hooks:verify` PASS, `skills:scan` PASS (60 compliant, 0 failures), and `framework:verify` PASS. Issue is merge-ready.

### Fix Checklist

- [x] Fix `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` so markdown evidence files can produce one `EvidenceRecord` per approved person or record instead of collapsing all fields in one file into the first record.
  - Original review citations: `proper-noun-core.ts:126-141` (`recordsFromMarkdown` hard-returned `[record]`); `proper-noun-core.ts:143-154` (`fieldMap` flattened markers file-wide instead of scoping by heading/sub-heading); `proper-noun-core.ts:130` (`display_name` took index `[0]`, dropped siblings); `proper-noun-core.ts:137-138` (`credentials`/`affiliations` merged across every documented person).
  - Repair verified at: `proper-noun-core.ts:127-139` (`recordsFromMarkdown` now flatMaps `markdownSections`, splits per `fieldBlocks`, falls back to file-wide only when no scoped records emerge); `proper-noun-core.ts:164-202` (`markdownSections` + `fieldBlocks` split blocks on record-starting keys `display_name`/`name`/`label`); `proper-noun-core.ts:213-219` (`startsRecord`/`hasRecordStart` boundary helpers).
  - [x] Add a content-quality fixture where one `team/overview.md` contains at least two documented people and a page using the second person passes.
  - [x] Verify credentials and affiliations stay attached to the correct person record and do not leak across records.
- [x] Fix credential normalization for punctuation-ending suffixes such as `Esq.` so stripping and source-record-key derivation treat it as a credential, not the family token.
  - Original review citations: `proper-noun-core.ts:162` (`credentialsFrom` regex `(?:,\s*|\s+)Esq\.\b`); `proper-noun-core.ts:174` (`stripCredentials` regex `,?\s*Esq\.\b`). The `\b` after `\.` did not match at end-of-string because both `.` and the boundary itself are non-word; the suffix did not strip and ended up as the family token through `deriveSourceRecordKey` at lines 54-61.
  - Repair verified at: `proper-noun-core.ts:9` (`CREDENTIAL_SUFFIX_PATTERN` constant uses `(?=$|[\s,.;:)])` lookahead); `proper-noun-core.ts:231` (`credentialsFrom` regex now `(?:,\\s*|\\s+)${escapeRegExp(credential)}(?=$|[\\s,.;:)])`); `proper-noun-core.ts:243` (`stripCredentials` regex now `,?\\s*${escapeRegExp(credential)}(?=$|[\\s,.;:)])`).
  - [x] Add fixture coverage or focused executable coverage for an `Esq.` credential case.

### Prior Independent Re-Check Evidence

- `bun .claude/skills/test-content-quality/test/run-fixtures.ts` PASS (23/23) — confirms only that the current fixture corpus does not exercise the two unfixed defects.
- `bun .claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` PASS (8/8) — same.
- `bun run hooks:typecheck` PASS.
- `bun run hooks:verify` PASS (32/32).
- `bun run skills:scan` PASS (60 compliant, 0 failures).
- `bun run framework:verify` PASS end to end.
- `git --no-pager diff HEAD -- .claude/skills/_shared/business-data-discovery.md` returned no diff (regression invariant preserved).
- Code citations above were inspected directly in the live worktree file.

### Repair QA Evidence

- `bun .claude/skills/test-content-quality/test/run-fixtures.ts` PASS, including `proper-noun-multi-record-pass`, `proper-noun-multi-record-leak`, `proper-noun-esq-pass`, and `proper-noun-esq-normalization`.
- `bun .claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` PASS (8/8).
- Direct allowlist probe emitted `lee|hyun,joon` with `MD`/`Northstar Clinic` and `patel|ana` with `DDS`/`Eastside Dental Group`; `Ana Patel, MD` and `Northstar Clinic` did not appear on the Patel record.
- Direct `Esq.` probe emitted `smith|jane`, retained `Jane Smith, Esq.`, and did not emit `Jane Smith, Esq., Esq.`.
- `bun run hooks:typecheck` PASS.
- `bun run hooks:verify` PASS.
- `bun run framework:verify` PASS.
- `git --no-pager diff --check` and `git --no-pager diff --cached --check` PASS, with line-ending warnings only.

### Final Codex Review Evidence

- `bun .claude/skills/test-content-quality/test/run-fixtures.ts` PASS (27/27), including all proper-noun fixtures and repaired multi-record / `Esq.` cases.
- `bun .claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` PASS (8/8).
- `bun run test:proper-noun-consistency` PASS (8/8).
- `bun run hooks:typecheck` PASS.
- `bun run hooks:verify` PASS after removing stale ignored local hook-parity backup files under `.spec/orchestrator/`.
- `bun run framework:verify` PASS end to end; existing `contracts: warn` lines for `test-audit-backlink-portfolio` remain unrelated and non-blocking.
- `git --no-pager diff --check` and `git --no-pager diff --cached --check` PASS, with line-ending warnings only.

## Regression Checklist

- [x] `test-content-quality` existing humanizer-validator fixture corpus passes unchanged.
- [x] `test-content-quality` existing render-ready fixture corpus passes unchanged.
- [x] `test-content-quality` existing paragraph-structure fixture corpus passes unchanged.
- [x] `test-content-quality`'s `report.json` / `report.md` format is unchanged (proper-noun violations merge into the existing per-file `violations[]` array; no new top-level report fields).
- [ ] Every existing `write-content` fixture corpus passes unchanged.
- [x] Every existing `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy` fixture corpus passes unchanged.
- [x] Existing `test-verify` subroutines (invariant-adherence, image-coverage, nav-render-coverage, mockup-content-coverage, etc.) PASS their existing fixtures.
- [x] `_shared/business-data-discovery.md` content is byte-identical to pre-change (the sparse-folder default must not regress for Direct-mode skills).
- [x] No directory-as-third-segment subroutine layout is introduced anywhere.
- [x] `bun run hooks:typecheck` PASS.
- [x] `bun run hooks:verify` PASS.
- [x] `bun run framework:verify` PASS.

## Rollout Notes

This change is contract-additive at every consumer boundary:

- `ContentQualityHandoff.inputs.proper_noun_evidence_path` is optional at schema level → existing producers compile and run unchanged.
- The validator HALTs only when `content_root` contains in-scope file types AND the handoff omits the new field; consumers that never hit those file types see no behavior change.
- Each writer-side Step 0.5 HALT is gated on in-scope content types; writers invoked on out-of-scope types behave identically.
- The cross-phase verifier is a new opt-in subroutine; existing blueprints that don't list it run unchanged. New blueprints that list it gain the check.

No execution-order fork is required to absorb existing in-flight consumer-project runs.

## Done Means

All five slices complete; all eight `test-content-quality` proper-noun fixtures PASS; all eight `test-verify` proper-noun-consistency fixtures PASS; all four write-* skills HALT correctly on in-scope content types with missing evidence; the reference-index drift is current; `framework:verify` PASS; no regression in existing fixture corpora; `_principles/principles-write.md` factual-sourcing principle is present and cross-references the validator + the discovery doc. The phase advances to `C-ready` after `tamdoma-implement-issue` completes execution.

## Addendum Log

- `2026-05-26` — Implementation brief scaffold created during portable seed import.
- `2026-05-26` — Implementation synthesis written. Net convergence ~95%. Five substantive deltas integrated from the rebuttal rounds: (a) validator handoff input is `proper_noun_evidence_path` (skill-agnostic) rather than `business_data_path`; (b) per-skill native evidence surface candidates named explicitly in Slices 3a/3b/3c as starting hypotheses; (c) writer-first slice order — Slice 1 proves the contract on `write-content` + validator end-to-end before peer skills extend it; (d) `pass-convergence` and `fail-brittleness` fixtures placed under `test-verify/kit/fixtures/proper-noun-consistency/` (cross-phase property); (e) merged catalog-row-plus-call-site integration for the validator. Three procedural deltas integrated: (f) implementation plan migration IS this synthesis-pass output, not a separate Phase 0 of `tamdoma-implement-issue`; (g) source-record-key matching (path + heading + label, with generated allowed surface forms) instead of family-token prefix match on the emitted string; (h) no additive cross-reference to `_shared/business-data-discovery.md` Related Docs. No fundamental fork remains. Brief awaits operator approval before `tamdoma-implement-issue` runs.
- `2026-05-26` - Implementation completed with degraded QA pass, verification evidence recorded, and issue advanced for independent check.
- `2026-05-26` - Review by Codex / GPT-5 Codex (current session) found validator evidence-record parsing and punctuation-ending credential normalization fixes required; issue routed to `C-fix`.
- `2026-05-26` - Independent re-check by Claude Opus 4.7 confirmed both prior findings remain unfixed in the live `proper-noun-core.ts`. Inline code citations added under each Fix Checklist item. `framework:verify` and all existing fixture corpora still PASS only because no current fixture exercises multi-person evidence files or the `Esq.` credential case. State stays at `C-fix`; both findings still block merge.
- `2026-05-26` - Repair QA by Codex verified the multi-record parser, credential/affiliation scoping, and `Esq.` normalization fixes with focused fixtures, direct allowlist probes, `hooks:typecheck`, and `hooks:verify`.
- `2026-05-26` - Independent repair verification by Claude Opus 4.7. Live `proper-noun-core.ts` re-read; both fixes confirmed at `proper-noun-core.ts:127-139,164-202,213-219` (multi-record parsing) and `proper-noun-core.ts:9,231,243` (`Esq.` lookahead). Verification sweeps: `bun .claude/skills/test-content-quality/test/run-fixtures.ts` PASS (23 cases including `proper-noun-multi-record-pass`, `proper-noun-multi-record-leak`, `proper-noun-esq-pass`, plus inline `proper-noun-esq-normalization` focused-coverage assertion in the runner); `bun .claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` PASS (8/8); `bun run hooks:typecheck` PASS; `bun run skills:scan` PASS (60 compliant, 0 failures); `_shared/business-data-discovery.md` byte-identical to HEAD. The hooks parity harness (`hooks:verify`/`framework:verify`) exhibited intermittent flake across three sequential runs (32/32, 29/32, 32/32) in `pretool-task-baseline` / `pretool-task-contract-canonical` cases unrelated to any surface this implementation touches; the only hook-adjacent diff is a structurally-correct 3-line snapshot addition to `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` syncing the new "Source proper nouns from business data" principle. State advances `C-ready -> D-merge`.
- `2026-05-26` - Final contract review by Codex / GPT-5 Codex (current session) found no blocking implementation, framework-anchor, reference-index, or verification findings. Focused proper-noun suites, `hooks:typecheck`, `hooks:verify`, and full `framework:verify` PASS after clearing stale ignored local hook-parity backup files. State remains `D-merge`.

## Framework Anchors

### Skills

- `.claude/skills/write-content/` — Step 0.5 hardening; `prep/extract-unit-specs.md` unit-spec embedding; five affected unit-writer subroutines.
- `.claude/skills/write-pbn-content/` — Slice 3a writer-side hardening at the selected native evidence surface.
- `.claude/skills/write-draft-landing-copy/` — Slice 3b writer-side hardening at the selected native evidence surface.
- `.claude/skills/write-draft-pitch-copy/` — Slice 3c writer-side hardening at the selected native evidence surface.
- `.claude/skills/test-content-quality/` — new validator family + handoff schema extension + advertised subroutine row.
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` — FAIL/HALT verdict vocabulary anchor.
- `.claude/skills/test-verify/` — new `verify/proper-noun-consistency` subroutine + Subroutines-table row.
- `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` — shape model for the new verifier subroutine.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/` — `paragraph-splitter.ts` + `skip-marker.ts` imported directly by `proper-noun-core.ts`.
- `.claude/skills/_principles/principles-write.md` — new "Source proper nouns from business data" section.
- `.claude/skills/_principles/principles-design.md` — shape model for the new principle entry.

### Documentation

- `.claude/docs/reference-index.md` — required first lookup; mandatory drift updates in Slice 4.
- `.claude/docs/framework-overview.md` — vocabulary anchor.
- `.claude/docs/llm-context.md` — vocabulary anchor.
- `.claude/docs/validation.md` — FAIL/HALT verdict vocabulary anchor.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — two-segment subroutine ID contract for both new subroutines.
- `.claude/workflow/orchestrator/verification.md` — verification-phase semantics for the cross-phase verifier.

### Principles

- `.claude/skills/_principles/principles-write.md` — target for the new principle entry.

### Root Artifacts

- `.claude/skills/_shared/business-data-discovery.md` — discovery algorithm; unchanged by this issue; the mandatory-category override lives per-skill (not in this shared doc).
- `.claude/skills/_shared/constants/` — possible future home for proper-noun pattern constants only when both validator + verifier executable code consume the same lists.

## Doc/Code Tensions

1. **Step 0.5 conditionality vs the seed's claim.** `write-content/SKILL.md:307-309` currently makes Business Data Discovery conditional on `business_data_path` in handoff. Slice 1 resolves this for in-scope content types by upgrading the conditional to a mandatory HALT.

2. **Validation-layer vocabulary.** Per-page check goes in `test-content-quality` (`validation/proper-noun-source`); cross-phase check goes in `test-verify` (`verify/proper-noun-consistency`). The seed's single "validation layer" phrasing is split correctly here.

3. **"Validation hook" wording.** The validator is a subroutine inside `test-content-quality`; the verifier is a subroutine inside `test-verify`; neither is a hook at `.claude/hooks/`.

4. **Zero-hit handling vs mandatory-category requirement.** `_shared/business-data-discovery.md:36` is unchanged. The override lives in each in-scope writer skill's Step 0.5 block. `_shared/business-data-discovery.md` Related Docs do NOT gain a row pointing at the validator — adding one would mislead future readers into thinking the shared doc carries mandatory-category posture (it does not).

5. **HALT-everywhere vs FAIL/HALT verdict vocabulary.** Brief uses the per-surface FAIL/HALT map consistently: writer-side `MISSING_BUSINESS_DATA` HALT (writer's own exit); validator-side FAIL exit 1 on allowlist miss + HALT exit 2 on handoff/source errors; verifier-side FAIL on cross-phase divergence + HALT on missing workspace/source artifact.

6. **Subroutine on-disk shape.** Both new subroutines use single-file two-segment shape per `skill-shape-contract.md:36`. No directory-as-third-segment.

7. **Identity-key contract: source-record key + generated surface forms.** Not a family-token prefix match on the emitted string. The source-record key derives from the source's path + heading + label and stays attached to the resolved record across phases. The validator matches emitted text against allowed surface forms generated from the record. The verifier compares source-record keys across phases. Both consultants' independent positions converged toward this after the rebuttal round.

8. **Handoff field name: `proper_noun_evidence_path` (validator-side, skill-agnostic) vs `business_data_path` (writer-side, `write-content`-specific).** The validator's input is named neutrally because the validator is skill-agnostic. Each writer skill maps its native surface (different per skill) into the validator's neutral input. The writer-side `MISSING_BUSINESS_DATA` error code stays for `write-content` because its native surface is `business_data_path` specifically; peer skills emit per-surface HALT codes aligned to their selected native surface.
