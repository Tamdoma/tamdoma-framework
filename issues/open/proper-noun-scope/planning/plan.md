# Planning Brief

Seed: `issues/open/proper-noun-scope.md`

## User Intent Snapshot

- **Requested change**: Make the `proper-noun-source` content-quality check adjudicate only authored writer deliverables and stop misclassifying product/brand proper nouns as people.
- **Outcome sought**: An operator can clear the `content-quality-check` checkpoint on a project whose deliverables mix newly authored units with verbatim-preserved client copy, without inventing evidence, registering a brand as a person, or bypassing the gate.
- **Why this matters now**: The gate is currently unsatisfiable for this real project shape: it flags `Dr. <Brand>` product names and third-party citations in preserved editorial, while never inspecting the authored copy the check exists to protect.
- **Constraints and exclusions**: Do not weaken validation for genuinely authored copy; do not regress existing evidence formats or `proper-noun-*` fixtures; no consumer-app remediation is part of this issue.
- **Decision trigger**: Planning is approved once the team picks the authoring-provenance mechanism (gate input vs. manifest contract vs. directory-fallback-only) and the person-vs-brand disambiguation approach, and confirms the conditional-evidence relaxation does not open a bypass.

## Scope

In scope (framework software under `/.claude/`):

1. **Person-candidate classification** so product/brand proper nouns shaped like `Dr. <Word>` are not treated as persons (`proper-noun-core.ts` `TITLE_PATTERN`, `extractCandidatesFromMarkdown`).
2. **An authoring-provenance signal** the content-quality gate honors, so `proper-noun-source` inspects only authored writer deliverables rather than every unit under a hardcoded directory list (`proper-noun-core.ts` `INSCOPE_PATH_PARTS` / `isInScope`; `content-quality-core.ts` handoff inputs).
3. **Conditional evidence requirement / halt semantics** so a missing evidence surface passes when no authored person/credential/affiliation claim exists, instead of HALTing (`content-quality-core.ts` `hasInScopeMarkdown` + `resolveProperNounEvidencePath`).

## Non-Goals

- Any consumer project's content remediation, evidence files, or per-project gate waivers.
- Rewriting or re-classifying the verbatim-preserved editorial itself.
- Changing the non-proper-noun content-quality rules (humanizer-contract pass-1, paragraph-structure, render-ready leak, content-depth advisories).

## Deliverables

- A `content_origin: authored | preserved` enum field added to the unit-spec contract (`content-depth-core.ts` `UnitSpec` / `readUnitSpec`), emitted upstream by `write-content`'s `prep/extract-unit-specs`. Required at the producer; optional at the parser (absent → directory fallback; present-but-malformed → `INVALID_UNIT_SPECS` when `unit_specs_path` is supplied).
- `proper-noun-source` scope threaded through the spec index the gate already builds, with `INSCOPE_PATH_PARTS` / `isInScope` demoted to fallback and explicit `preserved` winning over directory inference at the file level.
- A reordered `runContentQuality` that builds the spec index before computing the evidence requirement, and an authored-candidate predicate replacing `hasInScopeMarkdown` as the evidence gate.
- Tightened person-candidate extraction so `Dr. <single capitalized token>` is not auto-classified as a person without a supporting signal.
- New and preserved fixtures under `test/fixtures/proper-noun-*` proving each acceptance criterion.
- Doc-surface alignment so the proper-noun contract is documented where `reference-index.md` points (see Doc/Code Tensions).

## Inputs Reviewed

- Seed report: `issues/open/proper-noun-scope.md` (observed symptom, expected behavior, violated framework intent, recommended direction).
- Both planning consultant files: `planning/claude.md` and `planning/codex.md` (independent positions, rebuttal addendums, and one operator-requested deeper-debate round each).
- Live framework surfaces enumerated in `## Framework Anchors`.

## Findings

- **Inspection scope is directory-based, not provenance-based.** `proper-noun-core.ts:14` hardcodes `INSCOPE_PATH_PARTS`; `isInScope` (`proper-noun-core.ts:360`) and `hasInScopeMarkdown` (`proper-noun-core.ts:140`) decide what gets adjudicated purely by path. The framework has no authored-vs-preserved provenance contract: the `content-quality` handoff (`content-quality-core.ts:10-24`) carries `content_root`, `proper_noun_evidence_path`, and `unit_specs_path`, but no per-unit authored/preserved status. The consumer project's `content_mode` manifest field is app-local, not framework vocabulary (see Doc/Code Tensions).
- **Person detection ignores proper-noun class.** `TITLE_PATTERN` (`proper-noun-core.ts:11`) matches any honorific (`Dr.|Prof.|Mr.|Ms.|Mrs.`) plus one-to-four capitalized tokens and emits a `person` candidate (`proper-noun-core.ts:97-116`). A microneedling-device brand named `Dr. <Word>` is therefore reported as an un-sourced person, because nothing distinguishes a product/brand proper noun from a clinician.
- **Missing evidence HALTs unconditionally for in-scope content.** `resolveProperNounEvidencePath` (`content-quality-core.ts:103-107`) throws `MISSING_INPUT` whenever `hasInScopeMarkdown` is true and no `proper_noun_evidence_path` is supplied — even when the in-scope copy contains no person/credential/affiliation claim at all.
- **The evidence predicate runs before the spec index exists.** Confirmed in `runContentQuality`: line 67 computes `requiresProperNounEvidence = hasInScopeMarkdown(contentRoot)`, then line 68-69 resolve/load evidence, and only line 70-71 build `specIndex` (`content-quality-core.ts:67-71`). Any provenance-aware or candidate-aware evidence predicate must move below the spec-index build. `validateProperNounSources` (line 75) currently takes only `(file, contentRoot, allowlist)` — no spec index — so threading provenance into proper-noun scope means passing the index into both `validateProperNounSources` and `hasInScopeMarkdown`.
- **Brand identity is unreachable without an evidence path.** `inputs.business.name` / `inputs.brand.name` are read only inside `frontmatterRecordsFromMarkdown` (`proper-noun-core.ts:160-170`), reached only via `loadEvidenceRecords`, which throws `MISSING_INPUT` the instant no evidence path is supplied (`proper-noun-core.ts:60-67`). In the exact no-evidence case the relaxation exists to unblock, brand identity from the evidence channel cannot be consulted — and those frontmatter names currently become **person** allowlist records, not a distinct brand channel. So an evidence-channel brand guard is both circular and unsound on the current surface.
- **The defect is framework-owned.** All four failure points live inside `/.claude/` skill scripts and the advertised subroutine contract. The consumer project is evidence, not scope; the only app-local element (a per-unit authored/preserved marker) is an absence the framework must supply, not a contract to honor.

## Judge Synthesis

Both consultants ran independent passes, one rebuttal round each, and one operator-requested deeper-debate round. They converged on every load-bearing decision; the prose below records the merged result through the six planning lenses (QA, Systems, Security, Scale, Intent, DRY).

- **Provenance mechanism (Systems, DRY).** Both independently rejected a new parallel manifest or a second handoff input and landed on the existing `unit_specs_path` lane. The gate already builds `Map<output_relpath, UnitSpec>` via `buildSpecIndex` and feeds it to content-depth (`content-quality-core.ts:71,76`); proper-noun scope keys off the same `relative(contentRoot, file)` path. The host-codebase reuse rule is decisive: there is exactly one `UnitSpec`, one `readUnitSpec`, one `buildSpecIndex`. No absence-of-primitive justification exists for a new input or a sibling parser, so both the seed's "new handoff input" option and Codex's "or add a sibling parser" escape hatch are dropped.
- **Provenance field shape (QA, Intent).** Merged on `content_origin: authored | preserved` (enum, not boolean) — provenance is a state to name, and the enum makes the illegal third value unrepresentable at parse time. Producer-required / parser-optional: `extract-unit-specs` must emit it; `readUnitSpec` treats absence as `unknown → directory fallback` and a present-but-out-of-enum value as `INVALID_UNIT_SPECS` only when `unit_specs_path` is supplied. This is the correction both sides reached: making the field unconditionally required in `readUnitSpec` would halt the gate on every legacy spec and regress the fixtures the brief says must stay green.
- **Scope precedence (Systems).** Merged ordered rule: explicit `authored` is checked; explicit `preserved` is skipped (and must not be silently re-included by directory inference just because it sits under `core-pages`/`resource-pages`); absent provenance or no matched spec uses the legacy directory fallback; no `unit_specs_path` keeps current behavior. Explicit metadata is authoritative at the file level, not merely at the run level.
- **Conditional evidence + reorder (QA, Scale).** Replace `hasInScopeMarkdown` as the evidence-requirement predicate with an authored-candidate predicate that runs without loading evidence records: scope to authored units, extract candidates, and require `proper_noun_evidence_path` only if at least one authored person/credential/affiliation candidate survives. Confirmed implementation consequence: `runContentQuality` must build the spec index before computing the predicate (`content-quality-core.ts:67-71`). An authored claim present but un-sourced still HALTs/FAILs, preserving `principles-write.md`'s "never invent a proper noun."
- **Person-vs-brand (Security, Intent).** Pattern-tightening is the **primary, non-circular** repair: `Dr. <single capitalized token>` must not become a `person` candidate without an additional signal (credential suffix, affiliation, multi-token name, or an evidence allowlist hit). Claude's deeper-debate round conceded — against live code (`proper-noun-core.ts:60-67,160-170`) — that an evidence-channel brand guard is circular for the no-evidence case and unsound (brand names land in the person allowlist today), and **withdrew** it. So brand exclusion is not part of the primary repair.

**The one residual.** Pattern-tightening alone cannot distinguish a brand `Dr. Sennova` from a real person `Dr. Lee` carrying no credential, affiliation, or evidence — they are the identical bare-honorific shape. Suppressing the brand false-positive therefore also stops flagging a bare un-sourced `Dr. <Surname>` person claim. That is a narrow loosening of the "authored un-sourced person still fails" criterion, and it brushes the explicit user constraint "do not weaken validation for genuinely authored copy." Both consultants recommend accepting it as a documented limitation (path a) rather than expanding scope; the alternative (path b) is to thread brand identity through an evidence-path-free surface (unit spec / handoff metadata, never the evidence frontmatter) so the bare-honorific case stays fully detectable. This was the only decision not closed by the consultants; because it trades against a stated constraint it was escalated, and the user chose to accept it as a documented limitation (path a). See `## Decision` item 6.

## Decision

Resolved decisions (no remaining Claude-vs-Codex fork):

1. **Provenance carrier** — Reuse `unit_specs_path` / `UnitSpec`. Add `content_origin: authored | preserved` to the unit-spec contract; do not add a new handoff input or a manifest. (`content-depth-core.ts`, `content-quality-core.ts:10-24`)
2. **Field shape** — Enum, not boolean. Required at `extract-unit-specs`; optional at `readUnitSpec` (absent → `unknown`/directory fallback; malformed → `INVALID_UNIT_SPECS` when `unit_specs_path` supplied). Extend the single existing parser in place; no sibling parser. (`content-depth-core.ts`, `extract-unit-specs.md`)
3. **Scope precedence** — explicit `authored` checked → explicit `preserved` skipped (directory inference may not re-include it) → absent/no-match → directory fallback → no `unit_specs_path` → current behavior. Thread the spec index into `validateProperNounSources` and `hasInScopeMarkdown`; demote `INSCOPE_PATH_PARTS` / `isInScope` to fallback. (`proper-noun-core.ts`)
4. **Conditional evidence** — Replace `hasInScopeMarkdown` with an authored-candidate predicate computed after scope filtering and without loading evidence; reorder `runContentQuality` to build the spec index first. Missing evidence still HALTs when an authored candidate survives. (`content-quality-core.ts:67-71`, `proper-noun-core.ts`)
5. **Person-vs-brand** — Tighten candidate extraction so `Dr. <single token>` is insufficient as a person on its own; allow short honorific forms when a credential/affiliation/evidence signal is present. The evidence-channel brand guard is withdrawn as circular. (`proper-noun-core.ts:11,97-116`)
6. **Bare-honorific limitation (user-decided: accept)** — A bare `Dr. <Surname>` carrying no credential, affiliation, or evidence is treated as ambiguous and not flagged; multi-token, credentialed, affiliated, and evidence-backed forms still FAIL when un-sourced. This is a documented, intentional limitation: the no-evidence relaxation cannot consult brand identity (it is gated behind the evidence path), so pattern-tightening is the only non-circular repair and it cannot separate a bare `Dr. <Brand>` from a bare `Dr. <Person>`. The follow-up surface (threading brand identity through evidence-path-free metadata) is explicitly out of scope for this issue. Workstream D documents the limitation in `proper-noun-source.md`.

`## Decision` is finalized; the planning phase is complete and awaits the user's approval to begin implementation planning.

## Detailed Checklist

### Workstream A — Person-vs-brand candidate classification
- [ ] Tighten `extractCandidatesFromMarkdown` / `TITLE_PATTERN` (`proper-noun-core.ts:11,97-116`) so `Dr. <single capitalized token>` is not emitted as `person` without an additional signal (credential suffix, affiliation, multi-token name, or evidence allowlist hit).
- [ ] Preserve credential and affiliation candidate behavior (`CREDENTIAL_PATTERN`, `AFFILIATION_PATTERN`) and multi-token personal names.
- [ ] Allow short honorific forms when a credential/affiliation/evidence signal is present (covers legitimate `Dr. Lee`).
- [ ] Add fixtures: brand `Dr. <Word>` not flagged; real multi-token / credentialed `Dr. <Person>` still validated against evidence; bare `Dr. <Surname>` with no credential/affiliation/evidence not flagged (accepted limitation).

### Workstream B — Authoring-provenance scope
- [ ] Add `content_origin: authored | preserved` to `UnitSpec` and parse it in `readUnitSpec` (`content-depth-core.ts:139-157`): absent → `unknown`/directory fallback; present-but-out-of-enum → `INVALID_UNIT_SPECS` when `unit_specs_path` is supplied; never halt on legacy specs lacking the field.
- [ ] Wire `write-content/prep/extract-unit-specs` (`extract-unit-specs.md`) to emit `content_origin` per generated unit spec.
- [ ] Thread `specIndex` into `validateProperNounSources` (`proper-noun-core.ts:118-130`) and `hasInScopeMarkdown` (`proper-noun-core.ts:140-142`); apply the scope-precedence rule (authored checked, preserved skipped, absent/no-match → directory fallback).
- [ ] Demote `INSCOPE_PATH_PARTS` / `isInScope` to the no-index fallback; ensure explicit `preserved` is not re-included by directory inference.
- [ ] Update subroutine contracts (`proper-noun-source.md`, `run-content-quality.md`) to advertise the provenance input.
- [ ] Add fixtures: matched authored file checked; matched preserved file skipped; unmatched/no-spec legacy file handled by directory fallback.

### Workstream C — Conditional evidence requirement
- [ ] Reorder `runContentQuality` (`content-quality-core.ts:67-71`) so the spec index is built before the evidence-requirement predicate.
- [ ] Replace `hasInScopeMarkdown(contentRoot)` as `requiresProperNounEvidence` with an authored-candidate predicate (content root + markdown files + spec provenance + candidate extraction; **not** the evidence allowlist).
- [ ] Keep missing evidence a `MISSING_INPUT` HALT when an authored person/credential/affiliation candidate survives scope + tightening.
- [ ] Update `proper-noun-source.md` Halt/Fail section to match.
- [ ] Add fixtures: authored copy with no person-claim passes with no evidence path; authored copy with an un-sourced (qualifying) person-claim still fails.

### Workstream D — Documentation alignment
- [ ] Resolve the doc tension so the proper-noun evidence + provenance contract is documented at the surface `reference-index.md` links (`validation.md`) or correct the link/routing.
- [ ] Document the accepted bare-honorific limitation in `proper-noun-source.md` (a bare `Dr. <Surname>` with no credential/affiliation/evidence is ambiguous and not flagged).
- [ ] Update `test-content-quality/SKILL.md` if it advertises the handoff/unit-spec contract.
- [ ] Confirm `principles-write.md` "Source proper nouns from business data" still reads true after the scope change.

### Verification & regression
- [ ] All existing `proper-noun-*` fixtures continue to pass.
- [ ] `bun run hooks:typecheck` and the content-quality fixture harness (`test/run-fixtures.ts`) pass.
- [ ] No regression to evidence formats: heading + bullet records, table rosters, frontmatter business/brand identity.
- [ ] A fixture proves the authored flag actually narrows scope (producer + consumer landed together, not directory fallback masking a no-op).

## Acceptance Criteria

- Running the gate on a project containing verbatim-preserved units emits no `proper-noun-source` violations for those non-authored units.
- A product/brand name shaped like `Dr. <Word>` is not reported as an un-sourced person.
- Authored units asserting a person, credential, or affiliation are still validated against the declared evidence surface and still fail when un-sourced. **(Documented limitation, accepted: a bare `Dr. <Surname>` with no credential, affiliation, or evidence is ambiguous and not flagged; multi-token, credentialed, affiliated, and evidence-backed forms still FAIL.)**
- When authored content contains no person/credential/affiliation claim, the gate does not halt for a missing evidence surface.
- Existing `proper-noun-*` fixtures continue to pass.

## Done Means

The content-quality gate validates authored writer deliverables for invented proper nouns — and only those — classifying product/brand names correctly, scoping by authoring provenance carried on the unit spec with directory as fallback, and degrading gracefully when no authored person-claim exists, with fixtures proving each acceptance criterion and no regression to existing evidence formats.

## Addendum Log

- Imported from seed `issues/open/proper-noun-scope.md` and translated into the canonical planning brief. Single-issue import (no `### Issue Series Breakdown`; the three recommended changes are acceptance-coupled around one gate). Claude's first independent planning position written; Codex pending.
- Claude rebuttal, Codex independent position, Codex rebuttal, and one operator-requested deeper-debate round each were written into the consultant files.
- Planning synthesis: both positions converged on the unit-spec `content_origin` enum mechanism, parser-optional shape, scope precedence, candidate-driven evidence predicate (with the confirmed `runContentQuality` reorder), and pattern-tightening as the sole non-circular brand repair. The evidence-channel brand guard was withdrawn as circular, confirmed against `content-quality-core.ts:67-71` and `proper-noun-core.ts:60-67,160-170`. One residual — the bare-honorific detection trade-off — was escalated to the user, who chose to accept it as a documented limitation (option a). `## Decision` is finalized; planning is complete and awaits approval to begin implementation planning.

## Framework Anchors

### Skills
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` — person/credential/affiliation candidate regexes (`TITLE_PATTERN`, `CREDENTIAL_PATTERN`, `AFFILIATION_PATTERN`), `INSCOPE_PATH_PARTS` / `isInScope` directory scoping, `hasInScopeMarkdown`, `validateProperNounSources`, `loadEvidenceRecords` / `frontmatterRecordsFromMarkdown` evidence-path gating.
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — `ContentQualityHandoff` contract, `runContentQuality` ordering (`requiresProperNounEvidence` at line 67 before `buildSpecIndex` at line 71), and `resolveProperNounEvidencePath` HALT.
- `.claude/skills/test-content-quality/scripts/content-depth-core.ts` — `UnitSpec`, `readUnitSpec` required-field validation, `buildSpecIndex` `Map<output_relpath, UnitSpec>`.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — unit-spec producer (must emit `content_origin`).
- `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md` — advertised evidence-input and HALT/FAIL contract.
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` — gate procedure and HALT behavior.

### Documentation
- `.claude/docs/reference-index.md` — grounding index / lookup map for the surfaces above.
- `.claude/docs/framework-overview.md` — skill / subroutine / handoff / `Step 0: Load Handoff` vocabulary.
- `.claude/docs/llm-context.md` — execution-hierarchy and handoff-input vocabulary.

### Workflow
- None consulted this turn.

### Principles
- `.claude/skills/_principles/principles-write.md` — "Source proper nouns from business data" (the violated framework intent).

### Root Artifacts
- `issues/config.yaml` — configured grounding index/docs/surfaces for this issue lifecycle.

## Doc/Code Tensions

- **Linked contract doc does not carry the contract.** `reference-index.md` lists `.claude/docs/validation.md` as the Related Doc for `proper-noun-core.ts`, `run-content-quality.md`, and `proper-noun-source.md`, but `validation.md` documents only the validation *system*. The authoritative proper-noun evidence contract lives only in the subroutine `.md` files and `principles-write.md`, so it is undocumented at its own linked doc surface. Workstream D must resolve this when the contract changes.
- **Intent targets authored copy; code scopes by directory.** `principles-write.md:20-21` scopes the check to writer-authored deliverables ("never invent a proper noun"), but `proper-noun-core.ts:14,360` scopes by a hardcoded directory list with no authored-vs-preserved provenance, so it adjudicates verbatim-preserved copy the principle never targeted. This is the core defect.
- **`content_mode` is app-local, not framework vocabulary.** The originating bug referenced a `content_mode` manifest field as framework-recorded provenance. Verified against live surfaces: it appears in the consumer project's writer manifest but in no `write-content` or `content-quality` framework contract. Resolved term: the framework has **no** authored-vs-preserved provenance contract today; the recommended direction introduces one (`content_origin` on the unit spec) rather than assuming it exists.
- **Evidence-requirement predicate precedes the spec index, and brand identity is gated behind the evidence path.** Confirmed: `runContentQuality` computes `requiresProperNounEvidence` at `content-quality-core.ts:67` before `buildSpecIndex` at line 71, and business/brand identity is read only via `loadEvidenceRecords` (`proper-noun-core.ts:60-67,160-170`). Both must be honored by implementation — the evidence predicate must move below the spec-index build, and no evidence-path-free relaxation may depend on the evidence-channel brand identity.
