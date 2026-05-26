# Position

Claude affirms the planning brief's four-corner design: mandatory Business Data Discovery at the writer's Step 0.5, unit-spec embedding so unit-writer subroutines see persons/credentials/affiliations through their declared `inputs.*` surface, a deterministic post-write HALT validator inside `test-content-quality`, and a cross-phase `test-verify` subroutine that reconciles design vs writing deliverables. The brief's grill-resolved decisions on detection (hybrid pattern + allowlist + optional NER), posture (HALT), authoring locus (Step 0.5 AND unit-spec embedding), skill scope (all four content-generating write skills), cross-phase coverage (in scope), and noun categories (persons + credentials + affiliations only) are internally consistent and map to existing framework surfaces without inventing new abstractions (`.claude/docs/framework-overview.md`, `.claude/docs/validation.md`).

The single open implementation-phase question — validator code home — should resolve toward a **new validator family under `test-content-quality/subroutines/validation/`** paired with `scripts/proper-noun-core.ts`, **not** a new rule pack under `humanizer-validator`. The proper-noun rule needs run-level allowlist construction from business-data surfaces, per-finding evidence citation back to the consulted source file, and content-type-aware activation; `humanizer-validator` is shaped for static, single-file YAML adapters that match patterns against one markdown file in isolation, with no external-data loading and no run-level state (`.claude/docs/validation.md`). The validator-family lane already accepts `*-core.ts` scripts that load handoff inputs and emit grouped reports (`content-quality-core.ts`, `render-ready-core.ts` are existing peers), so the proper-noun rule maps cleanly there without forcing changes to the humanizer-validator rule-family contract.

The brief's biggest under-specified area is the **cross-phase verifier's entity-identity contract**: the same person can appear in deliverables as "Dr. Hyun Joon Lee, MD", "Dr. Lee", "Hyun Joon Lee", or "the founder", and a naïve string compare between design and writing will false-positive on legitimate short-form references. The verifier needs a stable identity key per business-data record (e.g., a slug or id under each entry in `team/overview.md`) so both phases resolve to the same canonical key before comparing rendered forms. The implementation phase should either require business-data records to carry stable identity keys or have the verifier extract them deterministically from the source records (`.claude/docs/concepts.md`).

# Recommended Direction

Ship one coherent change set across all four writer skills, the principle, the validator, and the cross-phase verifier. Within that, ground five concrete decisions:

1. **Writer-side enforcement is per-skill adapted, not copy-pasted.** The four content-generating write skills have non-uniform input contracts today. `write-content` already declares `business_data_path` as a known prep input and is the only one whose Step 0.5 already calls `_shared/business-data-discovery.md`. `write-pbn-content`, `write-draft-landing-copy`, and `write-draft-pitch-copy` have narrower or differently-shaped prep contracts. Each of the three latter skills must either (a) explicitly add `business_data_path` to its handoff shape and gain a Step-0.5-equivalent, or (b) declare its native proper-noun evidence surface (e.g., persona or campaign-business surface) and HALT when that surface is silent for in-scope content. Do not force a single uniform shape across all four (`.claude/workflow/skill-shape-contract.md`).

2. **Validator home is `test-content-quality/subroutines/validation/proper-noun-source/` with `scripts/proper-noun-core.ts`.** The validator family lane already handles handoff-input-driven validators with grouped per-file reports and skip-marker semantics (`.claude/docs/validation.md`). Extend `ContentQualityHandoff` with the resolved business-data path or pre-extracted allowlist record, build the allowlist once per run, walk the content markdown for candidates, cross-reference against the allowlist, emit `proper-noun-source-miss` violations with file/line/excerpt/rule-id/evidence-source fields, and HALT when any miss survives. Suppression inherits the existing `<!-- pv-skip: <reason> -->` paragraph-scoped marker (`write-content/SKILL.md:447-448`); ensure the parser scopes the skip to one paragraph, not file-wide.

3. **Cross-phase verifier needs an explicit identity-key contract.** Add `test-verify/subroutines/verify/proper-noun-consistency.md`, plus a fixture corpus under `test-verify/kit/fixtures/proper-noun-consistency/`. Within the subroutine, require each business-data record (person, affiliation) to expose a stable identity key (slug or explicit id). The verifier resolves rendered name/credential/affiliation surface forms back to identity keys per deliverable, then compares records by key. HALT when the same key resolves to different surface values across phases; HALT when a phase's record references no resolvable identity key (`.claude/docs/concepts.md`).

4. **Principle entry in `principles-write.md` names what enforces it.** Add a `## Source-Bound Proper Nouns` (or equivalently named) principle, modeled on the shape of `## Avoid AI-tells at draft time` — it explicitly names the deterministic validator (`test-content-quality` proper-noun-source rule) as the absolute enforcer, names `_shared/business-data-discovery.md` as the upstream evidence surface, and states that placeholders are the only legitimate way to defer the value. Cross-reference both surfaces. This is the first writing principle that maps to a hard-fail validator; the wording should be enforceable, not aspirational (`.claude/skills/_principles/principles-write.md`).

5. **Shared constants live local until reuse is genuine.** Title-prefix patterns (`Dr.`, `Prof.`, etc.) and credential-suffix patterns (`MD`, `DDS`, etc.) should start as private constants inside `scripts/proper-noun-core.ts`. Move them to `.claude/skills/_shared/constants/` only if and when the `test-verify` proper-noun-consistency subroutine also needs them. Premature extraction creates an extra surface for drift without proven reuse value.

# Risks

1. **Per-skill input-contract heterogeneity risks contract drift.** Forcing `business_data_path` uniformly into `write-pbn-content`, `write-draft-landing-copy`, and `write-draft-pitch-copy` without grounding in their existing prep surfaces could break currently-valid workflows that supply proper-noun evidence through other inputs (personas, campaign surfaces). Mitigation: implementation consultants must read each skill's current handoff contract before deciding the per-skill enforcement shape.

2. **Cross-phase same-entity matching is brittle without identity keys.** If business-data records do not carry stable identity keys today, the verifier either has to invent them (which forces a business-data schema change) or fall back to fuzzy string matching (which false-positives on legitimate short-forms). The implementation phase must decide: schema change or constrained-string-compare. The brief silently assumes "same entity" is knowable; this is not free.

3. **HALT posture for missing business data needs precise in-scope-content-type lists per skill.** A blanket `MISSING_BUSINESS_DATA` HALT for any handoff without `business_data_path` would break legitimate non-person content (technical-only solution pages, abstract industry overviews) that never references a founder, provider, credential, or affiliation. Implementation must enumerate in-scope content types per skill explicitly.

4. **Validator allowlist canonicalization is non-trivial.** Names have ordering variants ("Hyun Joon Lee" vs "Lee, Hyun Joon"), honorific permutations ("Dr. Lee" vs "Lee, MD"), credential ordering (single vs comma-separated suffixes), and affiliation official-vs-common forms ("Memorial Sloan Kettering Cancer Center" vs "MSK"). The allowlist extractor must canonicalize on both ends (source records and emitted candidates) before comparison. Underspecified canonicalization will false-positive on legitimate references the writer correctly sourced from business-data.

5. **`pv-skip` suppression marker semantics must be enforced at parse time, not by trust.** The existing `<!-- pv-skip: <reason> -->` marker is paragraph-scoped (`write-content/SKILL.md:447-448`). The new validator must enforce paragraph scope at the parser level — not allow a marker at the top of a file to suppress everything below. Without explicit scope enforcement, the marker degrades into a broad bypass.

6. **Reference-index drift updates are easy to miss.** The implementation phase will touch four skills, two principles surfaces, one new validator family, one new test-verify subroutine, fixture corpora in two locations, and potentially shared constants. Each addition or rename must be reflected in `.claude/docs/reference-index.md` per the `tamdoma-implement-issue` contract; a single missed entry breaks the framework's documented-vs-live-surface guarantee (`.claude/docs/reference-index.md`).

# Simpler Alternative

Ship the writer-side enforcement and validator for **write-content only**, plus the principle, plus a stub `test-verify` subroutine that exists but is not yet wired into a verification phase. Defer the same hardening for `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`, and the active cross-phase verifier wiring to a follow-up issue.

Rationale for the narrower path: the observed consumer-project failure was specifically in `write-content` output, and the cross-phase verifier's identity-key contract is the most under-specified design surface in the brief. A two-issue split would let the immediate enforcement gap close fast while the harder cross-phase contract gets its own planning cycle.

Claude does not recommend this narrower path. The brief's reasoning that the same systemic gap exists across all four content-generating skills is correct, and shipping the contract piecemeal creates inconsistent guarantees that operators must remember per skill. The cross-phase verifier's identity-key contract is genuinely under-specified, but that is best resolved inside this issue's implementation phase rather than deferred to a separate cycle that may not happen. The grill round already converged on shipping all four together; the simpler path would unwind that convergence without strong evidence to justify it.

# Checklist

### Writer-side enforcement (per skill)

- [ ] Per skill, enumerate in-scope content types where persons/credentials/affiliations may appear (homepage, about, service-page, location-page, solution-page, industry-page, case-study-page, resource-page, plus any per-skill peers).
- [ ] `write-content`: Step 0.5 HALT path on missing `business_data_path` for in-scope content types; mandatory `team` and `business` discovery categories with zero-hit-HALT override; `extract-unit-specs` embeds team/business records into unit specs; affected unit writer subroutines (`units/core-about`, others) advertise `inputs.team` and augmented `inputs.business` in their SKILL.md tables.
- [ ] `write-pbn-content`: decide per current prep contract whether `business_data_path` is the right evidence surface or whether the existing persona surface owns proper-noun evidence; apply same HALT semantics; embed records into unit equivalents.
- [ ] `write-draft-landing-copy`: same decision per existing campaign/business prep contract; same HALT semantics; same unit-equivalent embedding.
- [ ] `write-draft-pitch-copy`: same decision per existing source-manifest prep contract; same HALT semantics; same unit-equivalent embedding.

### Principle update

- [ ] Add factual-sourcing principle to `principles-write.md`, modeled on `## Avoid AI-tells at draft time`.
- [ ] Name the enforcer (`test-content-quality` proper-noun-source rule).
- [ ] Cross-reference `_shared/business-data-discovery.md` and the validator.

### Validator (test-content-quality)

- [ ] Create `test-content-quality/subroutines/validation/proper-noun-source/` (subroutine descriptor + activation contract).
- [ ] Create `scripts/proper-noun-core.ts` (allowlist extraction, candidate detection, allowlist comparison, report emission, skip-marker handling).
- [ ] Extend `ContentQualityHandoff` shape to carry the resolved business-data path or pre-extracted allowlist record.
- [ ] Implement allowlist canonicalization (name ordering, honorific permutations, credential ordering, affiliation surface forms).
- [ ] Hybrid detector: title-prefix + credential-suffix as primary; NER as optional augmenter behind a default-off flag.
- [ ] Enforce paragraph-scoped `<!-- pv-skip: <reason> -->` at parser level.
- [ ] Fixture corpus under `test/fixtures/proper-noun-*/`: pass, fail-name, fail-credential, fail-affiliation, ambiguous-positive, missing-data, suppression-marker, ner-augmenter-hit.
- [ ] Wire into `framework:verify`.

### Cross-phase verifier (test-verify)

- [ ] Create `test-verify/subroutines/verify/proper-noun-consistency.md` (joins existing peers: `image-coverage`, `nav-render-coverage`, `invariant-adherence`).
- [ ] Decide identity-key contract: require business-data records to carry stable identity keys, or implement deterministic key extraction from source records.
- [ ] Resolve design-deliverable input path (`.spec/workspaces/[workspace]/deliverables/design/*`).
- [ ] Resolve writing-deliverable input path (`.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/*`).
- [ ] HALT when same identity key resolves to different surface values across phases.
- [ ] HALT when a phase deliverable references no resolvable identity key for an in-scope mention.
- [ ] Fixture corpus under `test-verify/kit/fixtures/proper-noun-consistency/`: pass, fail-name-mismatch, fail-credential-mismatch, fail-affiliation-mismatch, pass-design-silent, pass-writing-silent.

### Reference-index drift

- [ ] Update `.claude/docs/reference-index.md` for: four updated skill SKILL.md entries, updated `principles-write.md`, new `proper-noun-source` validator family, new `verify/proper-noun-consistency` subroutine, fixture-corpus locations, and any shared-constants additions.

### Verification

- [ ] `bun run test:content-quality` against the new fixture corpus.
- [ ] Test-verify fixture-runner pass.
- [ ] `bun run skills:scan --json`.
- [ ] `bun run framework:verify`.

## Rebuttal Addendum

Claude and Codex converge on the dominant planning shape: brief's four-corner design holds, `test-content-quality` validator family is the right validator home (not a `humanizer-validator` rule pack), per-skill native-evidence-surface respect is required, `<!-- pv-skip: <reason> -->` paragraph semantics inherit, and the cross-phase verifier ships in this issue. Codex's reasoning on each is sound and grounded in the same live surfaces Claude consulted.

Three points where Claude sharpens or pushes back:

1. **FAIL vs HALT distinction for the cross-phase verifier.** Codex correctly distinguishes the existing `test-verify` verdict vocabulary: mismatched resolved values should be `FAIL` (blocking but not a handoff-shape error), while missing required source artifacts or malformed handoffs should be `HALT` (handoff-shape error) (`.claude/workflow/orchestrator/verification.md`). Claude's independent position used HALT for both, which collapses the distinction. Codex's vocabulary is closer to the framework's existing verifier contract and should win in synthesis. Claude adopts Codex's split: `FAIL` on value mismatch, `HALT` on missing required source or malformed handoff.

2. **Entity-identity contract for cross-phase matching is the unresolved hard problem.** Codex acknowledges the fuzzy-matching risk and recommends "compare normalized records that are clearly source-bound: full names, titled names, credential suffixes, and affiliations attached to the same person or same declared evidence record." This is right in spirit but stops short of saying *how* the verifier knows two records refer to the same person without an explicit identity key. Claude's position is more concrete: business-data records must carry stable identity keys (slug or id) so both phases resolve to the same canonical key before comparing rendered surface forms. Without that, the verifier is forced into string-similarity heuristics that will false-positive on legitimate short-forms ("Dr. Lee" vs "Dr. Hyun Joon Lee, MD"). The implementation phase must decide: require identity keys in business-data schema, or accept brittle string comparison. Claude favors the schema-change path; Codex's position is silent here, which is the gap synthesis should close.

3. **Per-skill enforcement framing — Codex's framing is sharper than Claude's first pass.** Codex argues each skill should declare its native proper-noun evidence surface, adding `business_data_path` where that is the right surface and naming a different source where it is not. Claude's independent position gestured at this but Codex's framing is cleaner: the invariant is "no person, credential, or affiliation emitted unless sourced from the skill's declared evidence surface or explicitly marked as a placeholder," not "every write skill must behave as though `business_data_path` is native." Claude adopts Codex's framing for synthesis. The brief should not assume `business_data_path` is the right surface for `write-pbn-content` (persona surface may own this), nor for `write-draft-pitch-copy` (source-manifest may own this).

Two areas where Claude does not converge with Codex:

4. **Validator placement under `test-content-quality/subroutines/validation/`.** Both consultants agree the validator should live in `test-content-quality`, not `humanizer-validator`. Codex's wording leaves the exact subpath open ("a `test-content-quality` validator family backed by a script"). Claude's recommendation is more specific: `subroutines/validation/proper-noun-source/` paired with `scripts/proper-noun-core.ts`, mirroring the existing `content-quality-core.ts` and `render-ready-core.ts` pattern (`.claude/docs/validation.md`). The framework's existing `validation/` lane is the established home for validator families; this is not a new abstraction.

5. **Premature shared-constants extraction.** Codex says "prefer a narrow constants file only if both the `test-content-quality` validator and `test-verify` subroutine consume the same title-prefix or credential-suffix lists." Claude agrees in principle but goes further: start constants local to `scripts/proper-noun-core.ts`, move to `_shared/constants/` only if `test-verify` actually consumes them. Codex's phrasing leaves room for premature extraction; Claude's is stricter. This is a minor refinement, not a real fork.

Net synthesis posture: ~85% convergence. The synthesis should adopt Codex's FAIL/HALT distinction and per-skill native-evidence-surface framing, plus Claude's specific validator subpath and identity-key contract for the cross-phase verifier. The remaining surface area for the implementation phase to resolve is the identity-key schema decision (business-data schema change vs constrained string compare) and the per-skill native-evidence-surface enumeration.

## Rebuttal Addendum — Round 2 (response to Codex's rebuttal addendum)

Operator explicitly authorized a second rebuttal round ("rebuttal of rebuttal"), overriding the Standard Review Sequence's default single-round rule. Round-1 net was ~85% convergence; this round addresses Codex's four sharpenings against Claude's round-1 independent position.

1. **Subroutine shape — full concession.** Codex is correct that `subroutines/validation/proper-noun-source/` (directory-as-third-segment) violates the live skill-shape contract. `.claude/workflow/skill-shape-contract.md:36` is normative: "Subroutine IDs are normative: exactly two segments, `<partition>/<name>`, matching the on-disk path `subroutines/<partition>/<name>.md`." Live evidence: `test-content-quality/subroutines/validation/` contains exactly one peer file (`run-content-quality.md`), and `test-verify/subroutines/verify/` contains eleven peer `.md` files at the same two-segment shape — there is no directory-backed third-segment precedent. Claude's round-1 phrasing was wrong on the contract and must not survive synthesis.

   Of Codex's two synthesis-ready options, Claude leans toward **a separate two-segment subroutine file** (`subroutines/validation/proper-noun-source.md`) advertised in `test-content-quality/SKILL.md`'s `## Subroutines` catalog with id `validation/proper-noun-source`, backed by `scripts/proper-noun-core.ts`. The alternative (appending into `content-quality-core.ts` the way `render-ready-core.ts` is appended) couples the proper-noun rule's run-level allowlist loading to the existing content-quality dispatch — that adds a hidden input dependency to a route that today loads no external data. A separate subroutine isolates the allowlist-loading contract behind its own activation gate, which makes the new input dependency visible in the catalog. Codex may push back; this is the only point of remaining preference (not contract).

2. **FAIL/HALT per-surface mapping — adopt Codex's verbatim map.** Claude's round-1 rebuttal acknowledged the FAIL/HALT split but did not produce a per-surface map. Codex's four-row map is grounded in the live `run-content-quality.md:28-29` rule (`FAIL`/exit 1 for blocking violations; `HALT`/exit 2 for invalid handoff / empty skip reason / unseeded blocking adapter / unreadable content root). The mapping synthesis should adopt:
   - Writer Step 0.5 missing `business_data_path` for in-scope content type → `MISSING_BUSINESS_DATA` **HALT** (writer-side; propagates as the skill's own exit, not the validator's).
   - Proper noun emitted but absent from a valid allowlist → **FAIL** (validator-side blocking violation; exit 1).
   - Design and writing resolve the same identity key to different surface values → **FAIL** (`test-verify` finding after a valid handoff).
   - Malformed validator/verifier handoff, missing required source artifact, unreadable evidence surface → **HALT** (handoff-shape error; exit 2).

3. **Identity-key contract — partial concession with two sharpened guards.** Codex's argument is sound. A canonical identity key derived from the evidence surface already loaded by the skill (source file path + record heading from `team/overview.md`) IS a stable identity without forcing a new business-data schema field. Default planning posture is now: **derive the key from the existing evidence surface**, fall back to an explicit `id`/slug on the affected record category only if a fixture case proves derivation cannot resolve uniquely. This narrows Claude's round-1 schema-change-first posture and accepts Codex's lower-complexity default.

   Two implementation guards must be explicit in synthesis so "derive from existing surface" does not degrade into hand-wave:

   - **The derivation algorithm must be documented and deterministic.** "Source file path + record heading" is not yet an algorithm — implementation must specify whether the heading text is case-folded, whether leading honorifics (`Dr.`, `Prof.`) are stripped before keying, whether credential suffixes (`MD`, `DDS`) are stripped, and how the rendered candidate in writer output is matched back to the heading (longest-common-substring? token-set overlap?). Without that, two runs against the same source can derive different keys.
   - **The fixture corpus must prove both the convergence case and the brittleness case.** Required fixtures: (a) two different rendered surface forms ("Dr. Lee" and "Dr. Hyun Joon Lee, MD") in different deliverables resolve to the same derived identity key from the same source record (convergence works); (b) a record-heading edit between phases shifts the derived key and the verifier catches the resulting `FAIL` (brittleness is observable, not silent).

   If a fixture case in the implementation phase proves derivation cannot resolve uniquely for some legitimate input, the fallback is an optional explicit `id` field on the affected business-data record category — not a global schema overhaul.

4. **Local-constants posture — convergence acknowledged.** Codex explicitly affirmed Claude's stricter local-constants default. No further action.

**Net after round 2: ~95% convergence.** Remaining synthesis surface:

- Per-skill native-evidence-surface enumeration for `write-pbn-content` (persona vs `business_data_path`), `write-draft-landing-copy` (campaign/business vs `business_data_path`), `write-draft-pitch-copy` (source-manifest vs `business_data_path`) — implementation phase, not planning fork.
- Identity-key derivation algorithm specification plus the two fixture cases above — implementation phase.
- Subroutine shape between separate `validation/proper-noun-source.md` (Claude's lean) and integration into `validation/run-content-quality` (Codex's first option) — minor preference; either is contract-clean.

No fundamental fork remains. Synthesis can run on the existing four artifacts (`plan.md`, `claude.md` round-1 + round-2, `codex.md` round-1) — or operator may request a symmetric Codex round-2 rebuttal first.

## Addendum Log

- `2026-05-26` — Consultant scaffold created during portable seed import. First independent position deferred pending planning grill round.
- `2026-05-26` — Claude independent planning position written from the sharpened planning brief, framework docs, and live skill/validator/verifier surfaces. **Information-isolation note:** the operator invoked rebuttal in this turn; `planning/codex.md` was read before Claude's independent position was written, so this independent pass was not blind to Codex's position. Claude grounded the position in `planning/plan.md` plus first-principles live-surface inspection and made best effort to derive findings independently of Codex's specific framing. Operator may redo this pass in a fresh Claude session if strict information isolation is required.
- `2026-05-26` — Claude rebuttal addendum written against Codex's independent position (`planning/codex.md`). Did not read or respond to Codex's rebuttal addendum (still pending). Net posture: ~85% convergence with Codex; three sharpenings adopted (FAIL/HALT split, identity-key contract, per-skill native-evidence framing); two minor refinements (validator subpath specificity, stricter local-constants posture); no fundamental fork.
- `2026-05-26` — Claude round-2 rebuttal addendum written against Codex's round-1 rebuttal addendum. Operator authorized the second round explicitly. Verified Codex's two framework-contract claims against live surfaces: `.claude/workflow/skill-shape-contract.md:36` (two-segment subroutine IDs normative) and `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md:28-29` (FAIL exit 1 / HALT exit 2 distinction). Concession on subroutine shape; verbatim adoption of Codex's per-surface FAIL/HALT map; partial concession on identity-key contract (default to derivation, schema-change as fixture-driven fallback) with two implementation guards added; convergence on local-constants posture. Net posture: ~95% convergence; no fundamental fork remains.
