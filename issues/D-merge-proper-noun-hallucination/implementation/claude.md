# Position

The planning brief converged on four enforcement gates (Step 0.5 mandatory discovery, unit-spec embedding, post-write `test-content-quality` validator, cross-phase `test-verify` subroutine) and left exactly one implementation-phase fork open: validator code home. My position resolves that fork toward a **net-new `test-content-quality` validator family**, not a humanizer-validator rule pack, and treats the four-skill writer-side hardening as a non-uniform pass that must adapt per-skill prep surface rather than a copy-paste rollout.

The reason the validator-home fork resolves toward `test-content-quality` is shape-driven, not preference-driven: every existing rule under `_shared/libraries/humanizer-validator/kit/rules/` is a single-file paragraph scan over a static pattern list (see `chatbot-artifacts.yaml` patterns + `validator-core.ts:13-19`); none ingest external state. The proper-noun validator must ingest the discovered `business_data_path` allowlist, which is a fundamentally different validator shape. `test-content-quality/scripts/content-quality-core.ts` already pairs `validateMarkdownFile` with `validateRenderReadyFields` as two peer scripts called from `runContentQuality` (`content-quality-core.ts:57-60`) — adding a third peer `validateProperNounSources` matches that existing pattern exactly without polluting humanizer-validator's pure single-file purity (`.claude/workflow/skill-shape-contract.md`).

The four-skill writer-side rollout is not a uniform pass. `write-content` has the `prep/extract-unit-specs.md` surface with per-page unit specs and a `units/*` subroutine family that reads only the spec; `write-pbn-content` runs per-site via `phases/per-site.md` with `prep/persona-prompt-fragment.md` and `prep/banned-word-system-prompt.md`; `write-draft-landing-copy` composes inline through `sections/*` plus `prep/voc-research-synthesis.md` with no unit-spec model; `write-draft-pitch-copy` is a flat (non-partitioned) skill where SKILL.md owns the whole flow. The brief's "unit-spec embedding" concept maps cleanly to write-content only — the other three need per-skill adapter passes that achieve the same outcome (the writer subroutine sees `team`/`business` data through a declared input surface) without forcing a unit-spec abstraction onto skills that do not use one.

# Recommended Direction

## Validator code home: new family under `test-content-quality`

Two new files plus one wiring line:

- `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md` — declarative subroutine doc, modeled on `subroutines/validation/run-content-quality.md`'s shape (`.claude/workflow/skill-shape-contract.md`).
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` — TypeScript core with `validateProperNounSources(file, contentRoot, allowlist)`, peer to `content-quality-core.ts:1` and `render-ready-core.ts`.
- Wire into `run-test-content-quality.ts` and `content-quality-core.ts:57-60` as the third validator concern, sorted into the same per-file `violations[]` array so the existing `report.json`/`report.md` emission picks it up with no schema change.

Allowlist source: the validator reads the same `business_data_path` directory the writer used. The handoff for `test-content-quality` already carries `content_root` (`content-quality-core.ts:35-49`); add an optional `business_data_path` input to the handoff schema and HALT with `MISSING_INPUT: business_data_path` when the writer's content includes in-scope file types and the handoff omits it. Allowlist extraction reads `team/overview.md` and `business/info.md` first per the discovery algorithm (`.claude/skills/_shared/business-data-discovery.md`), then any supplementary discovered records.

Detection follows the hybrid contract from the brief: title-prefix regex (`Dr.`, `Prof.`, `Mr.`, `Ms.`, `Mrs.`) + credential-suffix regex (`MD`, `DDS`, `PhD`, `JD`, `RN`) feed candidates; each candidate normalizes through the **identity-key derivation algorithm** below and is checked against the allowlist; NER stays out of v1 (the brief explicitly excludes NER as a hard dependency).

## Identity-key derivation algorithm (the synthesis-required fixture's contract)

A single function `deriveIdentityKey(rawNameString)`:

1. Strip honorifics (`Dr.`, `Prof.`, `Mr.`, `Ms.`, `Mrs.`) and credential suffixes (`MD`, `DDS`, `PhD`, `JD`, `RN`, `Esq.`).
2. Lowercase and Unicode-NFKC normalize.
3. Split on whitespace into tokens.
4. Key = `family-token + "|" + sorted(first-name-tokens).join(",")`. Family token = last token after honorific/credential strip; first-name tokens = everything else.

This makes `"Dr. Lee"` derive to `lee|` (empty first-name set) and `"Dr. Hyun Joon Lee, MD"` derive to `lee|hyun,joon`. Both must match the same allowlist entry for the synthesis-required `pass-convergence` fixture. The allowlist record for the founder is stored as the **derived key + the full canonical display string + a set of accepted short-forms** rather than a string-equality scan. When the writer emits `"Dr. Lee"`, the validator builds key `lee|`, looks up `lee|*` in the allowlist (prefix match on the family-token side), and accepts the record because the founder record's full key (`lee|hyun,joon`) starts with `lee|`. This is the "derivation-first" implementation guard the planning brief named.

The second guard is observable failure: the `fail-brittleness` synthesis-required fixture changes the founder's full display string in `team/overview.md` from "Dr. Hyun Joon Lee, MD" to "Dr. Hyun-Joon Lee, MD" (hyphenated). With derivation-first, the derived key changes from `lee|hyun,joon` to `lee|hyun-joon` and the validator FAILs (the writer's content still says "Dr. Lee" but the allowlist record now keys differently). That FAIL is the contract: identity-key derivation is brittle by design so that source-of-truth edits force re-validation.

## Step 0.5 mandatory discovery — per-skill placement

Each of the four skills gets a Step 0.5 amendment scoped to its in-scope content types. The mandatory-category override (zero-hit HALT for `team`/`business`) lives **inside each skill's Step 0.5 block**, not as an additive note inside `.claude/skills/_shared/business-data-discovery.md`. Reason: the discovery doc is shared across many skills, including ones that don't generate person content; mutating its default zero-hit behavior would HALT skills that aren't in scope (`.claude/skills/_shared/business-data-discovery.md`).

The per-skill Step 0.5 blocks read like:

> For in-scope content types listed below (`homepage`, `about`, `service-page`, `location-page`, ...), `business_data_path` is required. HALT with `MISSING_BUSINESS_DATA` when absent. During discovery, `team` and `business` categories are mandatory: zero hits for either category HALTs with `MISSING_BUSINESS_DATA: team` or `MISSING_BUSINESS_DATA: business` (overrides the shared default `proceed without it`).

This places the override at the per-skill consumer, not the shared default — illegal-state-unrepresentable for the discovery shared doc (it stays correct for sparse-business-folder Direct-mode skills), and explicit-at-call-site for the four affected skills.

## Per-skill writer-side adaptation

Per-skill prep surface mapping:

- **`write-content`**: amend `prep/extract-unit-specs.md` Step 2 (Read Business Data) to also read `team/overview.md` and emit `inputs.team` as a new top-level block on each unit spec, paralleling the existing `inputs.business` block (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:104-127`). Update `units/core-about.md`, `units/service-page.md`, `units/location-page.md`, `units/core-homepage.md`, and `units/case-study-page.md` Allowed Reads / Input tables to declare `inputs.team.*` as the source of person/credential/affiliation data. Mark `Business info files` and `Team overview` as Forbidden Reads in those unit specs' tables, consistent with the existing Forbidden Reads contract (`.claude/skills/write-content/subroutines/units/core-about.md:30-36`).
- **`write-pbn-content`**: amend `phases/per-site.md` to read and embed the allowlist into the per-site spec consumed by the page-kind targeted subroutines. Add a `team_allowlist[]` field on the per-site spec; per-page-kind subroutines (`page-kind-about.md`, `page-kind-provider_review.md`, etc.) declare the new input.
- **`write-draft-landing-copy`**: amend `prep/voc-research-synthesis.md` to embed team/business allowlist into the section composition context; declare it on the `sections/hero.md`, `sections/benefits.md` input surface.
- **`write-draft-pitch-copy`**: amend the SKILL.md draft-time inputs section directly (flat skill — no prep subroutine to amend); the SKILL.md becomes the single owner of the allowlist surface.

## Cross-phase verifier subroutine

New file `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md`, modeled on `verify/invariant-adherence.md`'s shape (read inputs, cross-reference, emit PASS/FAIL with path-level citations) (`.claude/skills/test-verify/subroutines/verify/invariant-adherence.md`).

Path resolution:

- Design deliverables: `.spec/workspaces/[workspace]/deliverables/design/**/*.json` (mockups, components, compositions). Scan JSON values for proper-noun matches via the same hybrid detector.
- Writing deliverables: `.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/**/*.md` (writer markdown).
- For every entity that appears in BOTH surfaces, compute the derived identity-key from each surface. FAIL when the derived keys for the same canonical record diverge (e.g., design says "Dr. Hyun Joon Lee" and writing says "Dr. Pardi"). PASS when both surfaces produce the same derived key or when one surface is silent.

Add a row to `test-verify`'s SKILL.md Subroutines table at `.claude/skills/test-verify/SKILL.md:93-105`. The Subroutines table currently lists 11 verify-family subroutines; adding `verify/proper-noun-consistency` does not break the dispatch contract because the table is non-exhaustive and `handoff.subroutines` non-emptiness drives execution (`.claude/workflow/skill-shape-contract.md`).

## Shared constants

`.claude/skills/_shared/constants/proper-noun-patterns.json` ships the title-prefix list and credential-suffix list. Both `test-content-quality/scripts/proper-noun-core.ts` and `test-verify/subroutines/verify/proper-noun-consistency.md` read from it. This follows the existing shared-constants pattern (`writer-content-attributes.json`, `render-ready-prohibitions.json`) so the proper-noun rule does not invent a parallel placement (`.claude/docs/reference-index.md`).

## Principle entry

New section in `.claude/skills/_principles/principles-write.md` titled "Source proper nouns from business data". Modeled on `principles-design.md`'s "Avoid AI-slop at design time" reference-to-shared-library pattern (`.claude/skills/_principles/principles-design.md:20-25`). The principle cross-references `_shared/business-data-discovery.md` and `test-content-quality/subroutines/validation/proper-noun-source.md`.

## Suppression marker

Reuse the existing `<!-- pv-skip: <reason> -->` parser-level marker. The validator emits violations from paragraphs that have no preceding skip marker; skip marker scope is exactly one paragraph. Already implemented in `_shared/libraries/humanizer-validator/scripts/lib/skip-marker.ts` and consumed by `test-content-quality/subroutines/validation/run-content-quality.md`. No new parser is needed; `proper-noun-core.ts` reuses the same `splitParagraphs` + `skip-marker` machinery by importing the shared helpers.

## Reference-index drift

One Skills-table edit per added file:

- New row: `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`.
- New row: `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md`.
- New row: `.claude/skills/_shared/constants/proper-noun-patterns.json`.
- Edit existing row for `test-content-quality/` to list the new validator alongside humanizer-validator and render-ready.
- Edit existing row for `_principles/principles-write.md` Related Docs to list `_shared/business-data-discovery.md`.

# Risks

1. **Identity-key derivation false negatives.** Edge cases like `"H.J. Lee"` (initials), `"Dr Lee"` (no period), `"Lee, MD"` (no honorific), Asian name-order conventions (family name first), or non-ASCII characters can derive keys that don't match the allowlist even when the entity is legitimate. Mitigation: ship the `pass-convergence` and `fail-brittleness` synthesis-required fixtures plus ambiguous-positive corpus from day 1; add cases as real-project hits surface. Do NOT add fuzzy-match as a fallback — that would silently defeat the purpose.

2. **Allowlist staleness in long-running phases.** If the writer runs, then `business_data_path` is edited between writer and validator runs, the validator's allowlist diverges from what the writer composed against. Mitigation: validator computes the allowlist fresh from disk at every invocation (no cache); the planning brief's "validator reads the same prep surface the writer used" already implies this.

3. **Per-skill prep-surface divergence.** Four skills × non-uniform prep means four serial implementation passes; copying the write-content pattern verbatim into write-draft-pitch-copy would invent abstraction (unit specs) where none existed. Mitigation: each per-skill pass has its own verification step; the implementation orchestration ships per-skill, not as one mega-edit.

4. **`test-content-quality` handoff schema addition.** Adding `business_data_path` to the handoff is a real schema delta; downstream callers that produce that handoff (blueprint phases, Direct Mode callers) need to plumb the new input. Mitigation: the field is optional at the schema level but mandatory at the validator level for any handoff whose content_root contains in-scope page types — same conditional-mandatory pattern as `business_data_path` on write-content today.

5. **Cross-phase verifier requires a workspace context.** The verifier scans `.spec/workspaces/[workspace]/...` paths; Direct Mode without a workspace cannot run it. Mitigation: subroutine HALTs with `NO_ACTIVE_WORKSPACE` rather than silently passing — same posture as `verify/invariant-adherence.md`'s no-workspace branch (`.claude/skills/test-verify/kit/fixtures/invariant-adherence/direct-no-workspace/case.json`).

6. **`write-draft-pitch-copy` is a flat skill.** Adding Step 0.5 hardening to a non-partitioned SKILL.md inflates a file that the skill-shape contract pressures toward narrower SKILL.md scope (`.claude/workflow/skill-shape-contract.md`). Mitigation: keep the addition to the smallest possible block (in-scope page types list + MISSING_BUSINESS_DATA HALT path); do not refactor write-draft-pitch-copy into a partitioned skill in this issue.

7. **NER opt-in posture.** The planning brief left NER as an optional augmenter. If a real-project hit surfaces an unprefixed mention (e.g., bare "Pardi" without `Dr.`), the v1 deterministic detector misses it. Mitigation: the cross-phase verifier still catches it when design has a different name; long-term, NER ships as a separate optional rule pack with its own opt-in handoff flag, not as a v1 dependency.

# Simpler Alternative

**Drop the cross-phase verifier (acceptance item 4) from the first ship.** Keep writer-side Step 0.5 + unit-spec embedding + post-write `test-content-quality` validator + principle. Ship the cross-phase verifier as a follow-on.

Tradeoff: the post-write validator alone catches the original real-world failure ("Dr. Desiree Pardi" is not in the allowlist, FAIL on first writer output, prevents propagation to 136 files). The cross-phase verifier catches a narrower class of failure (design and writing each resolve the same entity to different but individually-allowed values). The original failure scenario was a fabrication, not a divergence — the post-write validator handles it.

Why I recommend against the simpler alternative: the planning synthesis already weighed and rejected the split (acceptance item 4 is "in scope, ship together"), and the cross-phase verifier reuses 80% of the same identity-key derivation machinery from `proper-noun-core.ts`. Splitting would mean shipping the same algorithm twice in two PRs — higher net complexity, not lower (`.claude/workflow/skill-shape-contract.md`).

# Checklist

## Phase 1 — Shared primitives

- [ ] Create `.claude/skills/_shared/constants/proper-noun-patterns.json` with `title_prefixes[]`, `credential_suffixes[]`. Add reference-index Shared-table row.
- [ ] Create `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` with `deriveIdentityKey()`, `extractAllowlist(businessDataPath)`, `validateProperNounSources(file, contentRoot, allowlist)`. Re-use `_shared/libraries/humanizer-validator/scripts/lib/skip-marker.ts` and `paragraph-splitter.ts` via direct import (no copy).
- [ ] Write fixture corpus under `.claude/skills/test-content-quality/test/fixtures/proper-noun-*/`: `pass`, `pass-convergence`, `fail-name`, `fail-credential`, `fail-affiliation`, `fail-brittleness`, `ambiguous-positive`, `missing-data`, `suppression-marker`. Each fixture pairs a `content/` markdown sample with a `business-data/` allowlist source and an `expected.json`.

## Phase 2 — `test-content-quality` integration

- [ ] Create `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md` documenting the validator's inputs, outputs, HALT vs FAIL behavior, and fixture corpus location. Match the existing `validation/run-content-quality.md` shape.
- [ ] Amend `.claude/skills/test-content-quality/scripts/content-quality-core.ts:57-60` to add `validateProperNounSources(file, contentRoot, allowlist)` as a third per-file call, sorted into the existing `violations[]` array.
- [ ] Amend `.claude/skills/test-content-quality/SKILL.md` Subroutines table to add `validation/proper-noun-source` row. Document the new optional handoff input `business_data_path` and the `MISSING_INPUT: business_data_path` HALT path.
- [ ] Update `.claude/skills/test-content-quality/test/run-fixtures.ts` to include the proper-noun fixtures in the deterministic fixture sweep.
- [ ] Verify: `bun .claude/skills/test-content-quality/test/run-fixtures.ts` PASSes for every proper-noun fixture; `report.md` groups the new violations alongside humanizer + render-ready violations.

## Phase 3 — `test-verify` cross-phase subroutine

- [ ] Create `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md` modeled on `verify/invariant-adherence.md`. Document input path resolution, identity-key derivation reuse from `proper-noun-core.ts`, PASS/FAIL thresholds, and `NO_ACTIVE_WORKSPACE` HALT branch.
- [ ] Amend `.claude/skills/test-verify/SKILL.md` Subroutines table (line 93-105) to add `verify/proper-noun-consistency` row.
- [ ] Write fixture corpus under `.claude/skills/test-verify/kit/fixtures/proper-noun-consistency/`: `pass`, `pass-design-silent`, `pass-writing-silent`, `fail-name-mismatch`, `fail-credential-mismatch`, `fail-affiliation-mismatch`.
- [ ] Add a fixture runner at `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` paralleling `verify-invariant-adherence-fixtures.ts`.

## Phase 4 — Writer-side hardening, per skill

### 4a — `write-content`

- [ ] Amend `.claude/skills/write-content/SKILL.md` Step 0.5 (around line 307-313) to declare in-scope content types, the `MISSING_BUSINESS_DATA` HALT path, and the mandatory-category override for `team`/`business`.
- [ ] Amend `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 2 to read `team/overview.md` and emit `inputs.team` as a top-level unit-spec block paralleling `inputs.business`.
- [ ] Amend each affected unit-writer file's Allowed/Forbidden Reads and Input tables: `units/core-about.md`, `units/service-page.md`, `units/location-page.md`, `units/core-homepage.md`, `units/case-study-page.md`. Declare `inputs.team.*`; mark `Team overview` as Forbidden Read.

### 4b — `write-pbn-content`

- [ ] Amend `.claude/skills/write-pbn-content/subroutines/phases/per-site.md` to read team/business allowlist and embed `team_allowlist[]` into the per-site spec.
- [ ] Amend per-page-kind subroutines that may emit person/credential/affiliation content (`page-kind-about.md`, `page-kind-provider_review.md`, `page-kind-home.md`, `page-kind-service.md`) to declare the new input surface.

### 4c — `write-draft-landing-copy`

- [ ] Amend `.claude/skills/write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md` (or add a new prep subroutine `prep/business-data-embed.md` if the VOC prep is overloaded) to embed allowlist into the section composition context.
- [ ] Amend `sections/hero.md`, `sections/benefits.md` Input surface to declare allowlist availability.

### 4d — `write-draft-pitch-copy`

- [ ] Amend `.claude/skills/write-draft-pitch-copy/SKILL.md` draft-time inputs section to declare team/business allowlist as a mandatory input when person/credential/affiliation content is in scope.

## Phase 5 — Principle + reference-index drift

- [ ] Amend `.claude/skills/_principles/principles-write.md` to add a new section "Source proper nouns from business data" modeled on `principles-design.md:20-25`. Cross-reference `_shared/business-data-discovery.md` and `test-content-quality/subroutines/validation/proper-noun-source.md`.
- [ ] Amend `.claude/docs/reference-index.md`:
  - New row under Skills: `test-content-quality/subroutines/validation/proper-noun-source.md`.
  - New row under Skills: `test-verify/subroutines/verify/proper-noun-consistency.md`.
  - New row under Shared: `_shared/constants/proper-noun-patterns.json`.
  - Edit row for `test-content-quality/` to mention the new validator alongside humanizer + render-ready.
  - Edit row for `_principles/principles-write.md` Related Docs.

## Phase 6 — `framework:verify` wiring + regression sweep

- [ ] Confirm `test-content-quality`'s preflight + `run-test-content-quality.ts` invocation continues to fail-close on the new validator's HALT codes.
- [ ] Add `test-verify` proper-noun-consistency to the verification-phase invocation list in any blueprint that already runs `test-verify` against writing deliverables.
- [ ] Run full repo: `bun run hooks:typecheck`, `bun run hooks:verify`, full fixture sweep across both skills.
- [ ] Regression: write-content, write-pbn-content, write-draft-landing-copy, write-draft-pitch-copy each still PASS their existing fixture corpora.
- [ ] Regression: humanizer-validator + render-ready fixtures still PASS (validator-core composition did not regress).

## Phase 7 — Acceptance-criteria verification

- [ ] Each acceptance criterion in the planning brief is verifiable against a concrete fixture or a documented runtime path.
- [ ] The `pass-convergence` and `fail-brittleness` synthesis-required fixtures are present and asserting the documented derivation behavior.
- [ ] No invented data flagged by the validator across all four write-* skills' existing fixture corpora (no regressions).

## Rebuttal Addendum

Codex's position lands ~80% convergent with Claude's. The dominant shape is shared: validator code home in `test-content-quality` (not humanizer-validator), `proper-noun-core.ts` as a peer to `content-quality-core.ts` / `render-ready-core.ts`, per-skill local enforcement (not changing `_shared/business-data-discovery.md`'s zero-hit default), derivation-first identity keys with a documented algorithm and convergence/brittleness fixtures, paragraph-scoped `pv-skip` parser-level enforcement, and local constants until reuse is proven. Both positions also agree the four write-* skills have non-uniform prep surfaces and need per-skill adaptation rather than copy-paste.

Three points where Claude adopts Codex's framing as the sharper one for synthesis:

1. **Handoff field name: `proper_noun_evidence_path`, not `business_data_path`.** Codex's framing aligns with the planning synthesis decision (per-skill native evidence surface — `business_data_path` is write-content-specific; other skills may use persona, campaign, or source-manifest surfaces) (`.claude/workflow/skill-shape-contract.md`). Claude's Recommended Direction (validator code home + Phase 2 checklist) used `business_data_path` for the validator's handoff input, which would force every consumer skill to pretend to be write-content. The validator should carry the resolved evidence-surface path (or pre-extracted allowlist record) under one neutral name; each writer skill maps its native surface into that field. Synthesis: rename the validator handoff input to `proper_noun_evidence_path` with `MISSING_INPUT: proper_noun_evidence_path` HALT code. The per-skill `MISSING_BUSINESS_DATA` writer-side HALT keeps its current name because the writer's surface is named `business_data_path` for `write-content` specifically; the validator's input is the neutral name because the validator is skill-agnostic.

2. **Per-skill native surface enumeration with concrete candidate names.** Codex names concrete candidate evidence surfaces per skill: `persona_path` (and sitemap/page anatomy) for `write-pbn-content`; campaign/offer/customer-research inputs for `write-draft-landing-copy`; `source_manifest_path` for `write-draft-pitch-copy`. Claude's Phase 4b/c/d items deferred surface naming to the per-skill rollout pass. Codex's named candidates are useful planning anchors that the implementation passes should validate or override against the actual skill contracts, rather than re-discover from scratch. Synthesis: each Phase 4b/c/d checklist item carries the candidate native surface as a stated starting hypothesis, with the explicit instruction that the per-skill pass may select `business_data_path` only when no usable native surface already exists in the skill's handoff.

3. **Slice order: write-content + content-quality validator first, then extend to peers.** Codex's Simpler Alternative is right as an execution sequencing strategy even when not used as a scope cut. Implementing the validator against `write-content` first proves the `proper-noun-core.ts` shape end-to-end against the original real-world failure surface before the same evidence-surface plumbing extends into the other three skills (`.claude/docs/framework-overview.md`). Claude's Phase 1-7 was organized by primitive (shared → validator → verifier → writers → principles), which works but front-loads code with no real-input proof. Synthesis: Phase 4a (`write-content`) runs immediately after Phase 2 (`test-content-quality` integration) with an end-to-end verify step against a fixture business folder; Phases 4b/c/d then run in parallel against the proven contract. The Phase 3 (`test-verify`) work is independent and can run in parallel with Phase 4.

Two points where Claude holds against Codex's framing:

4. **Subroutine catalog entry IS warranted even with integration into `validation/run-content-quality`.** Codex's preferred path is to integrate the rule into `content-quality-core.ts` and add `subroutines/validation/proper-noun-source.md` *only if* implementation synthesis decides the framework needs an explicit catalog target. Claude's position is: ALWAYS add the two-segment subroutine doc, because the rule introduces a NEW INPUT DEPENDENCY on the handoff (`proper_noun_evidence_path` is not currently in `ContentQualityHandoff`). Hiding that input dependency under the same `validation/run-content-quality` advertised id misleads operators reading the `## Subroutines` catalog — they will not see that adding the proper-noun rule requires new handoff plumbing (`.claude/workflow/skill-shape-contract.md`). The integration is fine (call site in `content-quality-core.ts`); the catalog row is non-negotiable for input-dependency visibility. This is a merge, not a fork: keep Codex's call-site integration AND Claude's catalog row. Synthesis: ship both.

5. **No additive cross-reference to `_shared/business-data-discovery.md`.** Codex's position allows a "cross-reference note in `business-data-discovery.md`" as an option for placing the mandatory-category override. Claude opposes any change to the shared doc beyond what the planning brief already requires (none). Even a passive cross-reference could be read by future readers as "shared discovery has mandatory-category posture" — which it does not, and must not, because the doc's sparse-folder default is correct for Direct-mode skills that do not generate person content (`.claude/skills/_shared/business-data-discovery.md`). Synthesis: restrict the change strictly to per-skill placement. The shared doc is unchanged.

Two procedural notes on Codex's checklist:

6. **Implementation plan migration is the synthesis-pass output, not a separate Phase 0 of execution.** Codex's first checklist item is "Rewrite `implementation/plan.md` from the synthesized `planning/plan.md`." Claude's checklist omitted this because the implementation phase work itself produces the rewrite as a synthesis output — the implementation synthesis pass of `tamdoma-consult-issue` will rewrite `implementation/plan.md` from `planning/plan.md` plus both implementation positions plus both rebuttal addendums. This is not Phase 0 of `tamdoma-implement-issue`; it is the synthesis-pass output that precedes execution. Both consultants converge here once labeled correctly: synthesis writes the executable implementation brief; the Phase 1+ checklist below is the execution of that brief.

7. **`pass-convergence` and `fail-brittleness` fixtures belong under `test-verify/`, not `test-content-quality/`.** Codex's checklist correctly lists `pass-convergence` and `fail-brittleness` under the cross-phase verifier (`test-verify`) fixture corpus. Claude's Phase 1 listed both under `test-content-quality/test/fixtures/proper-noun-*/`. Per the planning brief Decision item 3, the brittleness case is "observable when a record-heading edit between phases shifts the derived key and the verifier catches the resulting FAIL" — this is a CROSS-PHASE property, observable only in `test-verify/proper-noun-consistency` runs (`.claude/skills/test-verify/SKILL.md`). Convergence is similarly a cross-phase property (two deliverables, one source record). Synthesis: move both synthesis-required fixtures to `test-verify/kit/fixtures/proper-noun-consistency/`; the `test-content-quality` fixture corpus keeps only the single-file validator fixtures (`pass`, `fail-name`, `fail-credential`, `fail-affiliation`, `ambiguous-positive`, `missing-data`, `suppression-marker`, `ner-augmenter-hit`). Phase 1 and Phase 3 of the checklist above are adjusted in the synthesis brief.

Net posture: ~95% convergence; no fundamental fork remains. Synthesis can run against `plan.md` + both consultant files + Codex's upcoming rebuttal addendum. Five substantive deltas to integrate: (a) handoff field name (`proper_noun_evidence_path`); (b) per-skill native surface candidates named explicitly in Phase 4b/c/d; (c) writer-first slice order in Phase 4 execution; (d) fixture-placement correction (convergence + brittleness under `test-verify/`); (e) merged catalog-row-plus-call-site integration for the validator.

## Addendum Log

- `2026-05-26` — Consultant scaffold created during portable seed import.
- `2026-05-26` — Initial independent implementation position written from `implementation/plan.md` (pending-scaffold) plus inherited `planning/plan.md` decision context. Grounded against `.claude/docs/reference-index.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/_shared/business-data-discovery.md`, `.claude/skills/_principles/principles-write.md`, `.claude/skills/_principles/principles-design.md`, `.claude/skills/test-content-quality/SKILL.md`, `.claude/skills/test-content-quality/scripts/content-quality-core.ts`, `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`, `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md`, `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`, `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/validator-core.ts`, `.claude/skills/_shared/libraries/humanizer-validator/kit/rules/chatbot-artifacts.yaml`, `.claude/skills/write-content/SKILL.md`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/write-content/subroutines/units/core-about.md`, `.claude/skills/write-content/subroutines/units/service-page.md`, plus prep-surface inventories of `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`.
- `2026-05-26` — Rebuttal addendum written against Codex's independent implementation position in `implementation/codex.md`. Did not read or respond to Codex's rebuttal addendum (still pending). Net convergence ~95% with five substantive deltas adopted from Codex's framing for synthesis (handoff field name, per-skill native surface candidates, writer-first slice order, fixture-placement correction, merged catalog-row-plus-call-site integration). Two points held against Codex (subroutine catalog entry is always warranted for input-dependency visibility; no additive cross-reference to `_shared/business-data-discovery.md`). Grounded against `.claude/workflow/skill-shape-contract.md`, `.claude/skills/_shared/business-data-discovery.md`, `.claude/skills/test-verify/SKILL.md`, `.claude/docs/framework-overview.md`.
- `2026-05-26` — Implementation synthesis pass executed against `planning/plan.md`, `implementation/plan.md` (pending scaffold), `implementation/claude.md` (this file), and `implementation/codex.md` (both substantive position + substantive rebuttal addendum). All five substantive deltas + three procedural deltas integrated into the rewritten `implementation/plan.md`. No fundamental fork remains. Issue root advances `I-draft → I-synth` in both worktree and main checkout; brief awaits operator approval before `tamdoma-implement-issue` execution.
