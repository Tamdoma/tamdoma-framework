# Position

Codex agrees with the planning brief's core diagnosis: the framework currently has a prose promise against invented facts, but the real safety boundary needs to be encoded in handoff inputs, unit-spec plumbing, deterministic content-quality validation, and cross-phase verification. The framework already separates skill execution, deterministic deliverable checks, content-quality gates, and explicit `test-verify` phases, so the proper-noun contract should use those existing surfaces instead of adding a hidden hook or a second validation lane (`.claude/docs/validation.md`, `.claude/docs/phase-lifecycle.md`, `.claude/workflow/orchestrator/verification.md`).

The planning direction is sound, with one implementation-shaping correction: the invariant should be "no person, credential, or affiliation can be emitted unless it is sourced from the skill's declared evidence surface or explicitly marked as a placeholder", not "every write skill must behave as though `business_data_path` is already native to that skill." `write-content` already has `business_data_path` as a known prep input and the framework dependency map declares `/.spec/shared/business/` as its exact shared-business source. `write-draft-landing-copy`, `write-draft-pitch-copy`, and `write-pbn-content` have different source surfaces today, so implementation should either add `business_data_path` to their contracts and blueprint handoffs explicitly, or name their native proper-noun evidence surfaces and fail when those are absent for in-scope content (`.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/docs/reference-index.md`).

The validator should live as a `test-content-quality` validator family backed by a script, not as another static `humanizer-validator` YAML rule. The existing humanizer validator is optimized for one-file static pattern rules with fixed rule families; the proper-noun check needs run-level allowlist loading from business data or an equivalent evidence surface, then per-file paragraph reporting. `test-content-quality` already owns the handoff, content root, report aggregation, render-ready extension point, skip-marker behavior, and blocking checkpoint posture, so extending that core is the smaller and more framework-native change (`.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`).

# Recommended Direction

Proceed with the single-issue plan, but make the implementation brief precise on three ownership boundaries.

1. **Authoring boundary:** each in-scope write skill must load a declared proper-noun evidence source before writing content that may mention persons, credentials, or affiliations. For `write-content`, that means making `business_data_path` mandatory for in-scope content and upgrading `team` plus `business` discovery from optional to blocking. For parallel page writing, `prep/extract-unit-specs` must embed the resolved evidence into the unit spec so units do not reread shared files or invent missing facts (`.claude/workflow/patterns.md`, `.claude/workflow/skill-shape-contract.md`).

2. **Post-write boundary:** add a proper-noun validator inside `test-content-quality`, for example `scripts/proper-noun-core.ts` plus fixture cases under `test/fixtures/proper-noun-*`. Extend the `ContentQualityHandoff` shape with the required source path for this rule, build an allowlist once per run, and append `proper-noun-source-miss` violations into the existing report shape with file, line, excerpt, rule id, and evidence. Reuse the existing paragraph-body and skip-marker semantics so `<!-- pv-skip: <reason> -->` remains paragraph-scoped and does not become a broad bypass (`.claude/docs/validation.md`, `.claude/skills/_principles/principles-test.md`).

3. **Cross-phase boundary:** add `test-verify/subroutines/verify/proper-noun-consistency.md` and a small fixture runner that compares normalized proper-noun records from design and writing deliverables. In `test-verify` vocabulary, mismatched resolved values should be a blocking `FAIL` verdict, while invalid handoffs or missing required source artifacts should be `HALT`; both block progression, but the distinction matches the existing verifier contract (`.claude/docs/concepts.md`, `.claude/workflow/orchestrator/verification.md`).

For shared constants, prefer a narrow constants file only if both the `test-content-quality` validator and `test-verify` subroutine consume the same title-prefix or credential-suffix lists. Otherwise keep the constants local to the new validator script until reuse is real. That keeps the change small without weakening the contract.

The writing principle should be added to `principles-write.md` as an authoring rule: persons, credentials, and affiliations are source-bound facts, not style choices. It should point writers to business-data discovery or the skill's declared evidence surface, and should make placeholders explicit when the source is silent (`.claude/docs/llm-context.md`, `.claude/skills/_principles/principles-write.md`).

# Risks

1. **Forcing identical inputs onto unlike skills could break valid workflows.** `write-pbn-content` is a replayable satellite content weaver with persona/sitemap/link-plan inputs, while pitch copy uses a source manifest and landing copy uses campaign/business inputs. If implementation blindly requires `business_data_path` everywhere, it may create false missing-input failures outside the website-writing lane. The safer plan is to require an explicit proper-noun evidence surface per skill, adding `business_data_path` where that is the right surface (`.claude/docs/reference-index.md`, `.claude/workflow/orchestrator/handoff-drafting.md`).

2. **Putting the rule inside `humanizer-validator` would overfit the wrong abstraction.** The static rule adapter only knows fixed rule families, static pattern lists, and one markdown file at a time. Proper-noun validation needs run-level external data and allowlist comparison, so placing it there would require broad type and CLI changes before the rule can do its real job (`.claude/docs/validation.md`).

3. **Cross-phase "same entity" matching can become fuzzy too quickly.** The first implementation should compare normalized records that are clearly source-bound: full names, titled names, credential suffixes, and affiliations attached to the same person or same declared evidence record. Avoid broad fuzzy matching until fixtures prove the deterministic cases are stable.

4. **Hard-fail posture needs good operator evidence.** A blocking report must name the emitted candidate, the file and line, the source surfaces consulted, and whether the source was missing or silent. Without that evidence, operators will see false positives as arbitrary.

5. **The discovery default conflicts with the new mandatory category rule by design.** `_shared/business-data-discovery.md` currently allows zero-hit categories to proceed. The implementation must make the override local and explicit for in-scope proper-noun content, instead of weakening the shared discovery default for all skills (`.claude/docs/reference-index.md`).

# Simpler Alternative

The narrow alternative is to fix only `write-content` plus `test-content-quality` for website page copy, leaving landing, pitch, PBN, and cross-phase consistency for later. That would address the observed consumer-project failure with less surface area.

Codex does not recommend that narrower path as the planning default. The real failure propagated because a source-bound fact became reusable content without a deterministic stop, and the current brief already resolved the operator's intent to cover all four content-generating write skills and the design-vs-writing mismatch. The implementation can still stay small by adapting each skill through its existing evidence surface rather than forcing a parallel mechanism.

# Checklist

- [ ] Keep the planning scope as persons, credentials, and affiliations only; do not expand into publication titles, media outlets, brand names, or equipment names.
- [ ] In `write-content`, change Step 0.5 from conditional discovery to mandatory discovery for in-scope content types, with `MISSING_BUSINESS_DATA` when the handoff lacks the required source.
- [ ] In `write-content/subroutines/prep/extract-unit-specs.md`, add `inputs.team` and proper-noun evidence fields to unit specs for unit types that may mention founders, providers, credentials, or affiliations.
- [ ] For `write-draft-landing-copy`, `write-draft-pitch-copy`, and `write-pbn-content`, decide explicitly whether the evidence source is `business_data_path` or the skill's current native source surface; do not rely on implicit folder discovery.
- [ ] Add the `principles-write.md` factual-sourcing principle and cross-reference the source-loading rule plus validator.
- [ ] Implement proper-noun validation in `test-content-quality` core/reporting, with pass, fail-name, fail-credential, fail-affiliation, ambiguous-positive, missing-source, suppression-marker, and optional-NER fixture cases.
- [ ] Keep `humanizer-validator` focused on static body/paragraph rules unless a shared helper can be reused without changing its rule-family model.
- [ ] Add `test-verify/subroutines/verify/proper-noun-consistency.md`, its fixture corpus, and a fixture runner if the implementation adds script-backed verification.
- [ ] Update `test-verify/SKILL.md` and `test-content-quality/SKILL.md` subroutine tables and validation checklists for any new advertised route or handoff input.
- [ ] Update `.claude/docs/reference-index.md` for every added, renamed, or newly significant framework surface.
- [ ] Verify with `bun run test:content-quality`, the new verifier fixture runner, `bun run skills:scan --json`, and `bun run framework:verify` once the implementation lands.

## Rebuttal Addendum

Codex and Claude substantially converge. Claude correctly backs the four-part planning shape: writer-side source loading, unit-spec evidence plumbing, a `test-content-quality` proper-noun validator, and a `test-verify` cross-phase consistency check. Claude also agrees that this should not be a static `humanizer-validator` YAML rule, and that each write skill needs a declared evidence surface rather than a blind `business_data_path` copy-paste.

Codex would sharpen synthesis in four places.

1. **Do not create a nested `subroutines/validation/proper-noun-source/` directory unless the implementation deliberately changes the skill-shape pattern.** The live skill-shape contract says subroutine IDs are exactly two segments, `<partition>/<name>`, backed by `subroutines/<partition>/<name>.md`; `test-content-quality` currently advertises `validation/run-content-quality`, and the live file is `subroutines/validation/run-content-quality.md` (`.claude/workflow/skill-shape-contract.md`). Claude's proposed `test-content-quality/subroutines/validation/proper-noun-source/` shape reads like a directory-backed third segment. The safer synthesis is either:
   - integrate `scripts/proper-noun-core.ts` into the existing `validation/run-content-quality` route, matching how `render-ready-core.ts` is already appended inside `content-quality-core.ts`; or
   - add a separate two-segment subroutine file, `subroutines/validation/proper-noun-source.md`, and advertise it in `test-content-quality/SKILL.md`.

2. **Use framework verdict vocabulary precisely.** Claude's independent position says the proper-noun validator and cross-phase verifier should HALT on source misses and value mismatches. The live `test-content-quality` subroutine distinguishes blocking content violations as `FAIL`, while invalid handoffs, empty skip reasons, unseeded blocking adapters, and unreadable content roots are `HALT`. `test-verify` likewise returns `PASS` or `FAIL` for findings after a valid handoff (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`). Synthesis should preserve the operator intent of a hard block, but map it as:
   - writer missing required evidence before authoring: `MISSING_BUSINESS_DATA` HALT;
   - proper noun emitted but absent from a valid allowlist: blocking `FAIL` / source-miss violation;
   - design and writing disagree for the same resolved entity: blocking `FAIL`;
   - malformed handoff or missing required source artifact: `HALT`.

3. **Claude's identity-key concern is real, but requiring a business-data schema change should not be the default planning decision.** A stable identity key is useful for avoiding string-matching false positives, especially for "Dr. Lee" versus "Dr. Hyun Joon Lee, MD". The lower-complexity implementation path is to derive a canonical source-record key from the evidence surface already loaded by the skill, such as source file plus record heading/name, and only require an explicit `id` or slug if the existing business-data shape cannot support deterministic derivation. A mandatory schema change would widen the issue beyond the observed failure unless live business-data surfaces already carry that field.

4. **Claude's local-constants posture is the right default.** Start title prefixes, credential suffixes, and affiliation patterns inside `scripts/proper-noun-core.ts`. Move them to `.claude/skills/_shared/constants/` only if both `test-content-quality` and `test-verify` actually import the same lists. That keeps the first implementation small and avoids a shared surface created only for hypothetical reuse.

Net: Codex recommends synthesis adopt Claude's concrete attention to identity matching and allowlist canonicalization, but keep the implementation aligned to today's two-segment subroutine contract and today's `FAIL`/`HALT` distinction. The merged plan should say "blocking" when speaking at the product level, then spell out exact framework verdicts per surface.

### Rebuttal Of Rebuttal Addendum

Claude's rebuttal closes most of the gap: it adopts the `FAIL`/`HALT` distinction for cross-phase verification, adopts the native-evidence-surface framing for unlike write skills, and agrees that constants should start local. Codex agrees those points are now synthesis-ready.

Two details still need a firmer synthesis call.

1. **Validator placement should name a framework-valid execution shape, not a directory-shaped shorthand.** If Claude's `test-content-quality/subroutines/validation/proper-noun-source/` means "a validator family conceptually under the validation lane," the intent is fine. If it means an on-disk subroutine directory, it conflicts with the live skill-shape contract: subroutine IDs are exactly `<partition>/<name>` and resolve to `subroutines/<partition>/<name>.md` (`.claude/workflow/skill-shape-contract.md`). The strongest merged wording is: add `scripts/proper-noun-core.ts` and invoke it from the existing `validation/run-content-quality` route unless implementation proves a separate advertised target is needed; if a separate target is needed, it must be `subroutines/validation/proper-noun-source.md`, not a nested directory. That preserves Claude's validator-family intent while keeping dispatch load paths valid.

2. **Identity matching should require a canonical source-record key, but not default to a business-data schema change.** Claude is right that pure string comparison is too brittle. Codex's pushback is only against making explicit `id` fields the default planning decision before implementation has inspected the live source shape. The merged contract should require every in-scope mention to resolve to one canonical source record. That key can be explicit when the business-data record already carries an `id` or slug, or derived deterministically from existing evidence such as relative source file, heading slug, and normalized source name. If the implementation cannot derive exactly one source-record key from the current evidence surface, then it should HALT as an unresolvable source contract and add the smallest explicit-key requirement needed. This avoids fuzzy matching without widening the issue into a blanket schema migration up front.

One vocabulary cleanup should also survive synthesis: Claude's rebuttal explicitly adopts `FAIL` for cross-phase value mismatch, but the same distinction should be applied to the post-write validator. A proper noun emitted from a valid allowlist context but absent from that allowlist is a blocking content-quality `FAIL`; missing or malformed validator inputs are `HALT`; missing writer evidence before authoring is the writer-side `MISSING_BUSINESS_DATA` HALT. The user-facing promise can still say "hard block," but the plan should not call every hard block a HALT (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`).

Net after the deeper pass: no user choice is needed before synthesis. The merged plan should combine Claude's identity-key insistence with Codex's lower-complexity derivation-first route, and combine Claude's validator-family intent with the current two-segment subroutine contract.

## Addendum Log

- `2026-05-26` - Consultant scaffold created during portable seed import. First independent position deferred pending planning grill round.
- `2026-05-26` - Codex independent planning position written from the sharpened planning brief, framework docs, and live write/test surfaces. Peer consultant file was not read during this pass.
- `2026-05-26` - Codex rebuttal addendum written against Claude's independent planning position. Sync check found the primary checkout copy of `planning/claude.md` still scaffolded while the active worktree copy contained Claude's substantive position, so no main-to-worktree copy was performed.
- `2026-05-26` - Operator-requested rebuttal-of-rebuttal addendum written against Claude's rebuttal. Codex reaffirmed the two-segment subroutine contract, extended the verdict-vocabulary cleanup to the post-write validator, and recommended derivation-first canonical source-record keys before requiring explicit business-data schema IDs.
