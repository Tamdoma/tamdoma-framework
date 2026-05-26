# Planning Brief

Imported from portable seed report: `issues/P-draft-proper-noun-hallucination.md` (single-issue import; no `### Issue Series Breakdown` declared in the seed and acceptance is naturally coupled across all four resolved acceptance items).

## User Intent Snapshot

**Requested change.** Make the framework's "no invented data" contract enforceable for proper nouns (persons, credentials, affiliations) so that content-generation skills cannot fabricate them when business-data-discovery surfaces either contain the correct value or are silent.

**Outcome sought.** A consumer project running any of `write-content`, `write-pbn-content`, `write-draft-landing-copy`, or `write-draft-pitch-copy` against a populated proper-noun evidence surface produces content where every person name, credential, and affiliation is either sourced verbatim from that surface (typically `team/overview.md` / `business/info.md` via business-data-discovery, or a per-skill alternative) or is a clearly-flagged placeholder. A deterministic post-write gate **FAILs** when a person/credential/affiliation appears in writer output but cannot be traced to that surface. A separate `test-verify` subroutine **FAILs** when design and writing deliverables resolve the same entity to different values.

**Why this matters now.** A real consumer-project run fabricated "Dr. Desiree Pardi" as the practice founder and propagated the name into 136 files (40+ service-page JSON, hub JSON, component defaults, spec deliverables, writing deliverables) before operator detection. The real founder "Dr. Hyun Joon Lee, MD" was correctly documented in two business-data surfaces and had already been correctly resolved by the design pipeline weeks earlier. The framework today relies on a soft `write-content` checklist line ("No invented data for missing inputs", `write-content/SKILL.md:458`) with no enforcement, and `write-content/SKILL.md:307-309` makes Business Data Discovery conditional on `business_data_path` being in handoff inputs.

**Constraints and exclusions.**
- Out of scope: remediation of the specific consumer-project files (already fixed in the consumer repo).
- Out of scope: changes to the design pipeline (design correctly resolved the founder identity).
- Out of scope: general hallucination prevention beyond proper nouns sourced from the writer's declared evidence surface.
- Out of scope: publication titles, media-appearance citations, brand/equipment names, and other non-person/non-affiliation proper nouns.
- Out of scope: `write-network-link-plan` (does not currently generate person-name content; adding contract surface would be inert).
- Out of scope: NER as a hard dependency (NER is an optional augmenter only; the primary detector is deterministic).

**Decision trigger.** Planning grill round resolved six material forks; two rebuttal rounds resolved the remaining planning forks (validator code home / subroutine shape, FAIL/HALT verdict per-surface mapping, cross-phase identity-key contract, per-skill enforcement framing, shared-constants posture, suppression marker parser-level enforcement). No fundamental fork remains. The planning phase is complete pending operator approval; implementation phase can begin against this brief.

## Scope

This issue ships, in one merge:

1. **Writer-side enforcement** in `write-content`, `write-pbn-content`, `write-draft-landing-copy`, and `write-draft-pitch-copy` (the four content-generating write skills). Each receives:
   - Step 0.5 (or its per-skill equivalent) hardening: for in-scope content types, loading the skill's declared proper-noun evidence surface becomes mandatory; the writer HALTs with `MISSING_BUSINESS_DATA` (or per-skill equivalent error) when that surface is absent from the handoff.
   - `prep/extract-unit-specs` (and per-skill equivalents) hardening: discovered persons/credentials/affiliations are embedded into unit specs so unit-writer subroutines see them through their declared `inputs.*` surface.
2. **A new principle** in `.claude/skills/_principles/principles-write.md` covering factual sourcing of proper nouns.
3. **A new deterministic validator** under `test-content-quality` that cross-references persons/credentials/affiliations in writer markdown against the discovered evidence-surface allowlist. Detection is **hybrid**: title-prefix patterns (`Dr.`, `Prof.`, `Mr.`, `Ms.`, `Mrs.`) and credential-suffix patterns (`MD`, `DDS`, `PhD`, `JD`, `RN`) feed candidates; each candidate is cross-referenced against the allowlist; NER is an optional augmenter for unprefixed mentions. Posture: **FAIL** (blocking, exit 1) on any miss. Suppression: inherits the existing `<!-- pv-skip: <reason> -->` paragraph-scoped inline pattern (`write-content/SKILL.md:447-448`), enforced at parser level.
4. **A new `test-verify` subroutine** that cross-references persons/credentials/affiliations between design deliverables and writing deliverables for the same project. **FAILs** when two phases resolve the same canonical identity key to different surface values.
5. **Reference-index drift updates** for every added or renamed framework file, per `tamdoma-implement-issue` contract.

## Non-Goals

- Does not cover general hallucination prevention (out-of-scope per seed).
- Does not modify the design pipeline.
- Does not change the consumer-project remediation pattern (already addressed).
- Does not cover publication titles, media-appearance citations, brand/equipment names.
- Does not extend the contract to `write-network-link-plan`.
- Does not require NER as a hard dependency; NER is an optional augmenter only.
- Does not force a blanket business-data schema migration; identity-key derivation from the existing evidence surface is the default, with an optional explicit `id`/slug field added only if a fixture case proves derivation cannot resolve uniquely.

## Deliverables

1. `.claude/skills/write-content/SKILL.md` — Step 0.5 hardened; in-scope content types listed; `MISSING_BUSINESS_DATA` HALT path defined; `business_data_path` declared as the native proper-noun evidence surface.
2. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (and the corresponding script if it exists) — embeds discovered team/business data into unit specs; updates the advertised `inputs.*` surface for unit writer subroutines that may reference persons.
3. `.claude/skills/write-pbn-content/` — same Step 0.5 and unit-spec changes adapted to its prep surface; implementation phase decides whether the native evidence surface is `business_data_path` or the existing persona/sitemap surface.
4. `.claude/skills/write-draft-landing-copy/` — same Step 0.5 and unit-spec changes adapted to its prep surface; implementation phase decides between `business_data_path` and the existing campaign/business surface.
5. `.claude/skills/write-draft-pitch-copy/` — same Step 0.5 and unit-spec changes adapted to its prep surface; implementation phase decides between `business_data_path` and the existing source-manifest surface.
6. `.claude/skills/_principles/principles-write.md` — new factual-sourcing principle naming the deterministic validator as the enforcer. Shape modeled on `principles-design.md`'s reference-to-shared-libraries pattern.
7. New validator: `test-content-quality/subroutines/validation/proper-noun-source.md` (two-segment subroutine; advertised in `test-content-quality/SKILL.md`'s `## Subroutines` catalog with id `validation/proper-noun-source`), backed by `scripts/proper-noun-core.ts`. Ships with a fixture corpus under `.claude/skills/test-content-quality/test/fixtures/proper-noun-*/` (pass, fail-name, fail-credential, fail-affiliation, ambiguous-positive, missing-data, suppression-marker, NER-augmenter-hit). Implementation phase may instead collapse the rule into the existing `validation/run-content-quality` route via `content-quality-core.ts` if integration proves cleaner; either shape is contract-clean as long as the two-segment subroutine ID contract holds (`.claude/workflow/skill-shape-contract.md:36`).
8. New `test-verify` subroutine: `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md` plus fixture corpus under `.claude/skills/test-verify/kit/fixtures/proper-noun-consistency/`.
9. `.claude/docs/reference-index.md` — Skills/Principles/Shared tables updated for every added or renamed file.
10. `framework:verify` wiring for the validator (hard-fail content rule) and the cross-phase verifier (verification phase output).

## Inputs Reviewed

- `issues/P-draft-proper-noun-hallucination.md` (portable seed report; consumed for translation into this brief).
- `.claude/skills/write-content/SKILL.md` (Step 0.5 conditionality on `business_data_path` confirmed; "no invented data" checklist line 458 confirmed; `pv-skip` suppression pattern at lines 447-448 confirmed).
- `.claude/skills/_shared/business-data-discovery.md` (discovery algorithm and structural paths confirmed; `team/overview.md`, `business/info.md` are the seed's named sources of truth; zero-hit default at line 36).
- `.claude/skills/_principles/principles-write.md` (absence of any factual-sourcing principle confirmed).
- `.claude/skills/test-content-quality/SKILL.md` (deterministic gate shape confirmed; current rule packs are humanizer-validator + paragraph-structure + render-ready-fields; no proper-noun rule today).
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` (FAIL/HALT verdict vocabulary confirmed at lines 28-29: FAIL exit 1 for blocking content violations; HALT exit 2 for invalid handoff / empty skip reason / unseeded blocking adapter / unreadable content root).
- `.claude/workflow/skill-shape-contract.md` (line 36 normative: two-segment subroutine IDs `<partition>/<name>` matching on-disk path `subroutines/<partition>/<name>.md`).
- `.claude/skills/test-verify/subroutines/verify/` (eleven peer two-segment subroutines confirm no directory-as-third-segment precedent).
- `.claude/docs/reference-index.md` (relevant Skills, Principles, Shared entries scanned; `test-verify` already has cross-artifact subroutines for image-coverage, nav-render, invariant-adherence, so adding `proper-noun-consistency` fits the existing shape).

## Findings

1. **Step 0.5 is conditional on `business_data_path`.** `write-content/SKILL.md:307-309` makes Business Data Discovery conditional. If a handoff omits `business_data_path`, Step 0.5 silently no-ops. The synthesis fix upgrades this to mandatory for in-scope content types via a `MISSING_BUSINESS_DATA` HALT path.

2. **Unit writers do not advertise team data as an input.** `units/core-about` declares `inputs.business.name`, `inputs.business.usps` — there is no `inputs.team`. Even when Step 0.5 discovers `team/overview.md` at the parent level, the unit writer subroutine cannot see it through its declared input contract. The synthesis fix updates `prep/extract-unit-specs` to embed team and business-info data into unit specs and updates the advertised `inputs.*` surface for affected unit writer subroutines.

3. **"No invented data" line 458 is a self-report contract.** It is in the Validation Checklist, executed after content is written. The synthesis fix replaces this self-report with the new deterministic FAIL validator in `test-content-quality`.

4. **`test-content-quality` is purely deterministic with no business-data awareness today.** The new validator must ingest both the writer's emitted markdown AND the resolved evidence-surface allowlist. This is a net-new input dependency for `test-content-quality`. `ContentQualityHandoff` must be extended to carry the resolved evidence-surface path or pre-extracted allowlist record so the validator can build the allowlist once per run.

5. **`test-verify` already has cross-artifact subroutines.** `image-coverage`, `nav-render-coverage`, `invariant-adherence`, `mockup-content-coverage` are existing two-segment peers under `subroutines/verify/`. The new `verify/proper-noun-consistency` subroutine fits the established shape and reuses the test-verify dispatch contract.

6. **Cross-phase verifier inputs need locating.** Design deliverables for proper nouns live at `.spec/workspaces/[workspace]/deliverables/design/*` (mockups, components, compositions). Writing deliverables live at `.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/*`. The cross-phase verifier must reconcile the two surfaces; implementation phase will own the exact input path resolution.

7. **Across-skill scope amplifies the build.** Applying the same Step 0.5 + unit-spec hardening to all four write skills means four parallel edits with per-skill prep surfaces that may not be identical. `write-pbn-content` has a satellite-network-shaped prep contract; `write-draft-landing-copy` and `write-draft-pitch-copy` have narrower input contracts. The synthesis decision (per-skill native evidence surface declaration, not uniform `business_data_path`) absorbs this asymmetry into the implementation phase: each skill explicitly declares its native proper-noun evidence surface and applies HALT semantics to that surface.

8. **Subroutine on-disk shape is contract-bound.** `.claude/workflow/skill-shape-contract.md:36` is normative: subroutine IDs are exactly two segments `<partition>/<name>`, matching on-disk path `subroutines/<partition>/<name>.md`. Live evidence: `test-content-quality/subroutines/validation/` has one peer file (`run-content-quality.md`); `test-verify/subroutines/verify/` has eleven peer two-segment `.md` files. A directory-as-third-segment shape (`subroutines/validation/proper-noun-source/`) would violate the contract.

9. **FAIL/HALT verdict vocabulary is distinct.** `validation/run-content-quality.md:28-29` distinguishes blocking content violations (`FAIL`, exit 1) from invalid handoff / empty skip reason / unseeded blocking adapter / unreadable content root (`HALT`, exit 2). `test-verify` returns `PASS`/`FAIL` findings after a valid handoff and `HALT` on invalid handoff or missing required source artifact. The synthesis preserves operator intent of a hard block while mapping each surface to its correct verdict.

10. **Identity-key derivation avoids a blanket schema migration.** A canonical source-record key can be derived from the evidence surface already loaded by the skill (source file path + record heading, with documented case-folding / honorific-stripping / credential-suffix-stripping algorithm). An explicit `id`/slug field is required only if a fixture case proves derivation cannot resolve uniquely for some legitimate input. This narrows the original schema-change-first framing to a fixture-driven fallback.

## Decision

The planning phase finalizes the following synthesized decisions. Each is RESOLVED for the implementation phase to execute:

1. **Validator code home and subroutine shape.** Add `test-content-quality/subroutines/validation/proper-noun-source.md` as a new two-segment subroutine, advertised in `test-content-quality/SKILL.md`'s `## Subroutines` catalog with id `validation/proper-noun-source`, backed by `scripts/proper-noun-core.ts`. The implementation phase may instead collapse the rule into the existing `validation/run-content-quality` route via `content-quality-core.ts` (mirroring how `render-ready-core.ts` is appended) if integration proves cleaner; either shape is contract-clean. The decisive constraint is that on-disk shape must satisfy `.claude/workflow/skill-shape-contract.md:36` — no directory-as-third-segment.

2. **FAIL/HALT verdict per-surface map.** Apply these verdicts exactly:
   - Writer Step 0.5 missing the declared proper-noun evidence surface for in-scope content type → writer-side `MISSING_BUSINESS_DATA` **HALT** (propagates as the skill's own exit, not the validator's).
   - Proper noun emitted but absent from a valid allowlist → validator-side **FAIL** (exit 1).
   - Design and writing resolve the same canonical identity key to different surface values → `test-verify` **FAIL** (after valid handoff).
   - Malformed validator/verifier handoff, missing required source artifact, unreadable evidence surface → **HALT** (exit 2).

3. **Identity-key contract for cross-phase matching.** Default: derive a canonical source-record key from the existing evidence surface (source file path + record heading). Fallback (fixture-driven, not blanket): optional explicit `id`/slug on the affected business-data record category, added only if implementation discovers a legitimate input where derivation cannot resolve uniquely. Two implementation guards are required and must not be skipped:
   - The derivation algorithm must be documented and deterministic. The spec must name: whether the heading text is case-folded, whether leading honorifics (`Dr.`, `Prof.`) are stripped before keying, whether credential suffixes (`MD`, `DDS`) are stripped, and how a rendered candidate in writer output is matched back to the source heading (e.g., longest-common-substring, token-set overlap).
   - The fixture corpus must prove both the convergence case and the brittleness case: (a) two different rendered surface forms ("Dr. Lee" and "Dr. Hyun Joon Lee, MD") in different deliverables resolve to the same derived identity key from the same source record (convergence works); (b) a record-heading edit between phases shifts the derived key and the verifier catches the resulting **FAIL** (brittleness is observable, not silent).

4. **Per-skill enforcement framing.** Each in-scope write skill declares its native proper-noun evidence surface. The framework-wide invariant is "no person, credential, or affiliation may be emitted unless sourced from the skill's declared evidence surface or explicitly marked as a placeholder." Per skill:
   - `write-content`: `business_data_path` is the native surface (already a known prep input). Step 0.5 becomes mandatory for in-scope content types; `team` and `business` discovery categories become mandatory (zero-hit-HALT override for these categories).
   - `write-pbn-content`: implementation phase decides between persona/sitemap surface vs `business_data_path`. Same HALT semantics apply to the chosen surface.
   - `write-draft-landing-copy`: implementation phase decides between campaign/business surface vs `business_data_path`. Same HALT semantics apply.
   - `write-draft-pitch-copy`: implementation phase decides between source-manifest surface vs `business_data_path`. Same HALT semantics apply.

5. **Shared-constants posture.** Title-prefix patterns (`Dr.`, `Prof.`, etc.) and credential-suffix patterns (`MD`, `DDS`, etc.) start as private constants inside `scripts/proper-noun-core.ts`. Move them to `.claude/skills/_shared/constants/` only if and when `test-verify/subroutines/verify/proper-noun-consistency` actually consumes the same lists.

6. **Suppression marker parser-level enforcement.** `<!-- pv-skip: <reason> -->` (inherited from `write-content/SKILL.md:447-448`) is paragraph-scoped. The new validator must enforce paragraph scope at the parser level — a marker at the top of a file must not suppress everything below. Empty or whitespace-only `<reason>` is a HALT (consistent with `run-content-quality.md:29`'s empty-skip-reason posture).

7. **Mandatory category override placement.** `_shared/business-data-discovery.md:36` (zero-hit-proceed default) conflicts with the new mandatory rule for in-scope content types. The override is local to the writer's Step 0.5 enforcement (per-content-type), not a change to the shared discovery default. An additive cross-reference note in `business-data-discovery.md` is permitted but not required; the operative override lives in each skill's Step 0.5.

## Decision Framing (Grill-Resolved Forks)

All six grill-resolved forks (retained for traceability):

1. **Detection heuristic.** RESOLVED → Hybrid: title-prefix patterns (`Dr.`, `Prof.`, `Mr.`, `Ms.`, `Mrs.`) and credential-suffix patterns (`MD`, `DDS`, `PhD`, `JD`, `RN`) feed candidates; cross-referenced against the allowlist; NER is an optional augmenter for unprefixed mentions.
2. **Validator posture.** RESOLVED → Operator intent is "hard block." Framework-mapped verdict: **FAIL** (exit 1) on any miss in the post-write validator. Symmetric with humanizer-validator's `chatbot-artifacts` / `knowledge-cutoff` blocking violations.
3. **Cross-phase consistency in scope.** RESOLVED → **In scope, ship together** with the other three acceptance items.
4. **Authoring-side locus.** RESOLVED → **Both** Step 0.5 hardening AND `prep/extract-unit-specs` embedding (belt-and-braces; fixes the contract AND the data plumbing gap).
5. **Write-\* skill scope.** RESOLVED → All four content-generating skills: `write-content`, `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`. Excludes `write-network-link-plan`.
6. **Noun-category scope.** RESOLVED → Persons + credentials + affiliations (institution names: universities, hospitals, professional memberships). Excludes publication titles, media outlets, brand/equipment names.

All planning-phase open questions are now resolved through synthesis (see `## Decision`). No fork remains open for planning.

## Detailed Checklist

### Writer-side enforcement (per skill: write-content, write-pbn-content, write-draft-landing-copy, write-draft-pitch-copy)

- [ ] Per skill, enumerate in-scope content types where persons/credentials/affiliations may appear (homepage, about, service-page, location-page, solution-page, industry-page, case-study-page, resource-page, plus any per-skill peers).
- [ ] Per skill, declare the native proper-noun evidence surface in the skill's SKILL.md handoff contract:
  - `write-content`: `business_data_path` (existing prep input).
  - `write-pbn-content`: implementation decides; declared explicitly in handoff shape.
  - `write-draft-landing-copy`: implementation decides; declared explicitly in handoff shape.
  - `write-draft-pitch-copy`: implementation decides; declared explicitly in handoff shape.
- [ ] Step 0.5 (or per-skill equivalent): for in-scope content types, HALT with `MISSING_BUSINESS_DATA` (or per-skill equivalent error code) when the declared evidence surface is absent from the handoff.
- [ ] `write-content` Step 0.5: mandatory `team` and `business` discovery categories with zero-hit-HALT override for in-scope content types. Override lives in `write-content/SKILL.md`, not in `_shared/business-data-discovery.md`.
- [ ] `write-content/subroutines/prep/extract-unit-specs.md`: embed discovered team and business-info data into unit specs (new keys under `inputs.team`, augmenting `inputs.business`).
- [ ] Affected `write-content` unit writer subroutines (`units/core-about`, `units/service-page`, etc.): advertise the new `inputs.team` surface in their SKILL.md table.
- [ ] Per-skill adaptation: `write-pbn-content` prep surface, `write-draft-landing-copy` prep surface, `write-draft-pitch-copy` prep surface each embed their declared evidence surface into unit equivalents.

### Principle update

- [ ] Add `## Source-Bound Proper Nouns` (or equivalently named) principle to `principles-write.md`, modeled on the shape of an existing enforcement-bound principle (e.g., `## Avoid AI-tells at draft time`).
- [ ] The principle explicitly names the deterministic validator (`test-content-quality` `validation/proper-noun-source` rule) as the absolute enforcer.
- [ ] Cross-reference `_shared/business-data-discovery.md` (or the per-skill declared evidence surface) and the new validator from the principle.
- [ ] State that placeholders are the only legitimate way to defer the value when the source is silent.

### Validator (test-content-quality)

- [ ] Create `test-content-quality/subroutines/validation/proper-noun-source.md` (two-segment subroutine; on-disk path matches the two-segment contract at `skill-shape-contract.md:36`). Implementation may instead append the rule into `validation/run-content-quality` via `content-quality-core.ts` if integration proves cleaner; both are contract-clean.
- [ ] Advertise `validation/proper-noun-source` in `test-content-quality/SKILL.md`'s `## Subroutines` catalog with the new input dependency visible.
- [ ] Create `scripts/proper-noun-core.ts` (allowlist extraction, candidate detection, allowlist comparison, report emission, skip-marker handling).
- [ ] Extend `ContentQualityHandoff` shape to carry the resolved evidence-surface path or pre-extracted allowlist record.
- [ ] Implement allowlist canonicalization (name ordering, honorific permutations, credential ordering, affiliation surface forms). Apply canonicalization on both ends (source records and emitted candidates) before comparison.
- [ ] Hybrid detector: title-prefix + credential-suffix as primary; NER as optional augmenter behind a default-off flag.
- [ ] Enforce paragraph-scoped `<!-- pv-skip: <reason> -->` at parser level. Empty or whitespace-only `<reason>` HALTs (consistent with existing empty-skip-reason posture).
- [ ] Emit grouped per-file violation reports with file, line, excerpt, rule id, evidence source consulted.
- [ ] Fixture corpus under `test/fixtures/proper-noun-*/`: `pass`, `fail-name`, `fail-credential`, `fail-affiliation`, `ambiguous-positive`, `missing-data`, `suppression-marker`, `ner-augmenter-hit`.
- [ ] Wire into `framework:verify`.

### Cross-phase verifier (test-verify)

- [ ] Create `test-verify/subroutines/verify/proper-noun-consistency.md` (joins existing peers: `image-coverage`, `nav-render-coverage`, `invariant-adherence`, `mockup-content-coverage`).
- [ ] Document the canonical-key derivation algorithm explicitly: source file path + record heading, with named transformations (case-folding rule, honorific-stripping rule, credential-suffix-stripping rule, candidate-to-heading match algorithm).
- [ ] Resolve design-deliverable input path (`.spec/workspaces/[workspace]/deliverables/design/*`).
- [ ] Resolve writing-deliverable input path (`.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/*`).
- [ ] FAIL when the same canonical identity key resolves to different surface values across phases (after valid handoff).
- [ ] FAIL when a phase deliverable references no resolvable identity key for an in-scope mention.
- [ ] HALT on malformed handoff or missing required source artifact (per `test-verify` vocabulary).
- [ ] Fixture corpus under `test-verify/kit/fixtures/proper-noun-consistency/`: `pass`, `fail-name-mismatch`, `fail-credential-mismatch`, `fail-affiliation-mismatch`, `pass-design-silent`, `pass-writing-silent`, **plus the two synthesis-required fixtures**: `pass-convergence` ("Dr. Lee" and "Dr. Hyun Joon Lee, MD" in different deliverables resolve to the same derived identity key from the same source record) and `fail-brittleness` (record-heading edit between phases shifts the derived key; verifier emits FAIL).
- [ ] If a legitimate fixture case in implementation proves derivation cannot resolve uniquely, add the smallest explicit-key requirement needed (optional `id`/slug on the affected business-data record category) rather than a blanket schema change.

### Reference-index drift

- [ ] Update `.claude/docs/reference-index.md` Skills/Principles/Shared tables for: four updated skill SKILL.md entries, updated `principles-write.md`, new `validation/proper-noun-source` subroutine + script + handoff-shape extension, new `verify/proper-noun-consistency` subroutine, fixture-corpus locations in both `test-content-quality/test/fixtures/proper-noun-*/` and `test-verify/kit/fixtures/proper-noun-consistency/`, and any shared-constants additions.

### Verification

- [ ] `bun run test:content-quality` against the new fixture corpus.
- [ ] Test-verify fixture-runner pass.
- [ ] `bun run skills:scan --json`.
- [ ] `bun run framework:verify`.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` (per project CLAUDE.md).

## Acceptance Criteria

- [ ] All four content-generating write skills (`write-content`, `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`) HALT with `MISSING_BUSINESS_DATA` (or per-skill equivalent error code) when the handoff for an in-scope content type omits the declared proper-noun evidence surface. For `write-content` specifically, when `business_data_path` is present, `team` and `business` categories become mandatory during discovery (zero-hit escalates to HALT for these categories).
- [ ] Each of the four skills embeds discovered proper-noun records (persons, credentials, affiliations) into unit specs so unit writer subroutines see them through declared `inputs.*` surfaces.
- [ ] `test-content-quality` runs a deterministic `validation/proper-noun-source` rule that FAILs (exit 1) when any person, credential, or affiliation in writer markdown is not present in the discovered evidence-surface allowlist. Detection uses the hybrid pattern + allowlist + optional-NER heuristic. The `<!-- pv-skip: <reason> -->` inline marker suppresses one paragraph at a time and is parser-enforced.
- [ ] `test-verify` runs a `verify/proper-noun-consistency` subroutine that FAILs when the same canonical identity key resolves to different surface values between design and writing deliverables. The convergence and brittleness fixture cases both pass.
- [ ] `.claude/skills/_principles/principles-write.md` contains an explicit factual-sourcing principle covering persons, credentials, and affiliations, with cross-references to the upstream evidence surface and the new validator.
- [ ] `.claude/docs/reference-index.md` is updated for every added or renamed framework file.
- [ ] All on-disk subroutine paths satisfy the two-segment contract at `.claude/workflow/skill-shape-contract.md:36`.
- [ ] Fixture corpora exist for both the validator and the cross-phase verifier; the corpora cover pass, fail, ambiguous-positive, missing-data, suppression, cross-phase mismatch, convergence, and brittleness cases.

## Done Means

Planning is done — both consultants converged on the synthesized brief above with ~95% convergence and no fundamental fork.

The implementation phase can now pick this up and ship a single coherent change set covering:
1. Per-skill writer-side enforcement (Step 0.5 HALT contract + unit-spec embedding + per-skill declared evidence surface).
2. The validator (`validation/proper-noun-source` subroutine + `scripts/proper-noun-core.ts` + `ContentQualityHandoff` extension + fixtures).
3. The cross-phase verifier (`verify/proper-noun-consistency` subroutine + canonical-key derivation algorithm + fixtures including convergence and brittleness).
4. The principle entry in `principles-write.md`.
5. The reference-index drift updates.

## Addendum Log

- `2026-05-26` — Issue scaffold created from portable seed import. Grounded against `write-content/SKILL.md`, `_shared/business-data-discovery.md`, `_principles/principles-write.md`, `test-content-quality/SKILL.md`. Planning grill round initiated by operator signal "Grill me if needed." First independent planning positions deferred pending grill.
- `2026-05-26` — Planning grill round 1 complete. Six material forks resolved (validator posture: HALT/operator-intent-mapped-later-to-FAIL; authoring locus: Step 0.5 + unit-spec embedding; skill scope: all four content-generating write skills; cross-phase consistency: in scope; detection: hybrid pattern + allowlist + optional NER; noun categories: persons + credentials + affiliations). Brief sharpened in place; no remaining material fuzz threatens any of the five consequence surfaces. Grill self-attested complete.
- `2026-05-26` — Both initial independent planning positions written. Claude proposed `subroutines/validation/proper-noun-source/` (directory-shaped); HALT-uniformly for both validator and verifier; identity-key as a business-data schema field. Codex proposed two-segment validator placement; FAIL/HALT verdict per-surface map; derivation-first identity key.
- `2026-05-26` — Round-1 rebuttal addendums written by both consultants. Convergence reached ~85%. Claude adopted Codex's FAIL/HALT split and per-skill native-evidence-surface framing; Codex affirmed Claude's local-constants posture.
- `2026-05-26` — Operator-authorized round-2 rebuttal addendums. Claude conceded subroutine shape (two-segment contract verified against `skill-shape-contract.md:36`), adopted Codex's per-surface FAIL/HALT map verbatim, partially conceded identity-key contract (derivation-first with two implementation guards), and affirmed convergence on local constants. Codex extended the FAIL/HALT cleanup to the post-write validator and reaffirmed derivation-first identity-key. Net convergence ~95%; no fundamental fork remains.
- `2026-05-26` — Planning synthesis written. All synthesis-resolved decisions integrated into `## Decision`. The planning phase is complete pending operator approval; implementation phase can begin.

## Framework Anchors

### Skills

- `.claude/skills/write-content/` — Step 0.5 Business Data Discovery (conditional today, mandatory for in-scope content types after fix), "no invented data" checklist line 458, unit-writer input contracts.
- `.claude/skills/write-pbn-content/`, `.claude/skills/write-draft-landing-copy/`, `.claude/skills/write-draft-pitch-copy/` — peer content-generating write skills; receive the same Step 0.5 + unit-spec hardening adapted to their declared native evidence surface.
- `.claude/skills/write-network-link-plan/` — explicitly out of scope (does not generate person-name content).
- `.claude/skills/test-content-quality/` — deterministic post-write gate; current rule packs are humanizer-validator + paragraph-structure + render-ready-fields; new `validation/proper-noun-source` subroutine joins this surface.
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` — FAIL/HALT verdict vocabulary anchor (lines 28-29).
- `.claude/skills/test-verify/` — existing cross-artifact verification (mockup content coverage, image-slot coverage, nav-render coverage, invariant adherence); new `verify/proper-noun-consistency` subroutine joins this surface.

### Documentation

- `.claude/docs/reference-index.md` — required first lookup; mandatory drift update during implementation.
- `.claude/docs/framework-overview.md` — vocabulary anchor (skills, subroutines, handoffs, validation gates, verification phases).
- `.claude/docs/llm-context.md` — vocabulary anchor.
- `.claude/docs/validation.md` — validation-layer documentation; the seed's "validation layer" claim is tested against this surface.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — line 36 normative for two-segment subroutine IDs; required contract for the new validator subroutine and the new test-verify subroutine.

### Principles

- `.claude/skills/_principles/principles-write.md` — current writing principles (no factual-sourcing principle present today). Target for one acceptance item.
- `.claude/skills/_principles/principles-test.md` — referenced by `test-content-quality`; reviewed if the validator's behavior couples to test-domain standards.

### Root Artifacts

- `.claude/skills/_shared/business-data-discovery.md` — discovery algorithm and structural path patterns; `team/overview.md` and `business/info.md` are the seed's named sources of truth.
- `.claude/skills/_shared/libraries/humanizer-validator/` — current home of static-pattern deterministic content rules; **not** the home for the new proper-noun rule (rejected; needs run-level allowlist loading).
- `.claude/skills/_shared/constants/` — possible future home for shared proper-noun pattern constants (title prefixes, credential suffixes) only if `test-verify/subroutines/verify/proper-noun-consistency` also consumes them.

## Doc/Code Tensions

1. **Step 0.5 conditionality vs the seed's claim.** `write-content/SKILL.md:307-309` makes Business Data Discovery conditional on `business_data_path` being in handoff inputs. The seed's framing ("the skill is required to discover business data per business-data-discovery.md before writing") elides this conditionality. Framework-true statement: *when* `business_data_path` is provided, discovery is required; if the handoff omits it, Step 0.5 is silently skipped. RESOLVED by the planning brief: for in-scope content types, Step 0.5 becomes mandatory and the handoff HALTs with `MISSING_BUSINESS_DATA` when the declared evidence surface is absent.

2. **Validation-layer vocabulary.** The seed says "the validation layer has no proper-noun consistency check." The framework actually distinguishes two surfaces: (a) **content-quality gates** (`test-content-quality`, `test-audit-*`) which run deterministic rule packs on emitted artifacts, and (b) **verification phases** (`test-verify` subroutines) which verify cross-artifact handoff shape and coverage. The seed conflates these. RESOLVED framework-native wording in this brief: the per-page proper-noun check lives in `test-content-quality` as a `validation/proper-noun-source` subroutine; the cross-phase consistency check lives in `test-verify` as a new `verify/proper-noun-consistency` subroutine.

3. **"Validation hook" wording.** The seed uses "validation hook" once. The framework's literal hook surface is `.claude/hooks/{validation,pretool,infrastructure}/`. The proposed proper-noun gate is not a hook; it is a subroutine inside `test-content-quality` or inside `test-verify`. RESOLVED: brief uses "validator subroutine" and "verification subroutine" throughout.

4. **Zero-hit handling vs mandatory-category requirement.** `_shared/business-data-discovery.md` line 36 says: *"If both return nothing, proceed without it. Do not HALT. The business folder may be sparse in Direct mode."* This conflicts with the brief's requirement that team and business categories become mandatory (zero-hit must HALT) for in-scope content types. RESOLVED: the override lives locally in each in-scope write skill's Step 0.5 (per-content-type), not as a change to the shared discovery default. An additive cross-reference note in `business-data-discovery.md` is permitted but not required.

5. **HALT-everywhere wording vs FAIL/HALT verdict vocabulary.** Earlier draft of this brief used "HALT" for both writer-side missing-evidence cases and post-write validator violations. `validation/run-content-quality.md:28-29` distinguishes FAIL (exit 1, blocking content violations) from HALT (exit 2, handoff-shape errors). RESOLVED: the brief now uses the per-surface FAIL/HALT map from `## Decision` item 2 throughout. Operator-facing language can still say "hard block" at the product level.

6. **Subroutine on-disk shape: directory vs two-segment file.** Earlier draft of this brief proposed `test-content-quality/subroutines/validation/proper-noun-source/` (directory-as-third-segment shape). `.claude/workflow/skill-shape-contract.md:36` is normative: subroutine IDs are exactly two segments, matching on-disk path `subroutines/<partition>/<name>.md`. RESOLVED: the brief now uses `subroutines/validation/proper-noun-source.md` (single file) or integration into `validation/run-content-quality`; either is contract-clean.

7. **Identity-key contract: mandatory schema field vs derivation.** Earlier draft of this brief framed the identity-key concern as requiring a business-data schema change. The lower-complexity path is to derive a canonical source-record key from the existing evidence surface, with optional explicit `id`/slug as a fixture-driven fallback. RESOLVED: derivation-first with two implementation guards (documented deterministic algorithm + convergence/brittleness fixtures).
