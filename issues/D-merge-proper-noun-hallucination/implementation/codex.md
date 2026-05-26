# Position

Codex's implementation position is to ship this as a narrow enforcement change built on the existing validation and verification routes, not as a parallel content-quality framework.

The current `implementation/plan.md` is still a scaffold, so the implementation synthesis should first rewrite it from the synthesized `planning/plan.md` before execution. The inherited planning decision is strong enough to evaluate implementation shape: the work belongs in four writer skill contracts, `test-content-quality`, `test-verify`, `principles-write.md`, and `reference-index.md`.

The cleanest implementation path is:

1. Extend the existing `test-content-quality` runner with a proper-noun rule backed by `scripts/proper-noun-core.ts`.
2. Add a separate two-segment `test-verify` subroutine for cross-phase consistency.
3. Harden each in-scope writer skill at its native evidence surface.
4. Keep `_shared/business-data-discovery.md`'s sparse-folder default intact, with the mandatory-category override local to the write skills.

This fits the framework hierarchy: skills own deliverable classes, subroutines are two-segment procedures inside a parent skill, and explicit cross-phase checks belong in `test-verify` phases rather than hidden hook behavior (`.claude/docs/llm-context.md`; `.claude/workflow/skill-shape-contract.md`; `.claude/docs/validation.md`; `.claude/workflow/orchestrator/verification.md`).

# Recommended Direction

## 1. Normalize the implementation brief before coding

Before `tamdoma-implement-issue` executes this issue, rewrite `implementation/plan.md` from the synthesized planning brief. The current file still says "Pending - depends on planning synthesis" in every operative section, while `planning/plan.md` now contains the resolved implementation contract.

That rewrite should not reopen planning decisions. It should turn the already-resolved decision into an ordered execution plan with concrete files, fixture names, and verification commands.

## 2. Prefer integration into `validation/run-content-quality`

Implement `scripts/proper-noun-core.ts` as a pure core module and call it from `scripts/content-quality-core.ts`, the same way `render-ready-core.ts` is currently appended to each file report. This keeps one content-quality handoff, one report writer, one CLI, one fixture runner, and one `test:content-quality` script.

Add `validation/proper-noun-source` documentation only if implementation synthesis decides the framework needs an explicit target in the `## Subroutines` catalog. If it does, it must be a file at `subroutines/validation/proper-noun-source.md`, not a nested directory, because subroutine IDs are exactly `<partition>/<name>` and map to `subroutines/<partition>/<name>.md` (`.claude/workflow/skill-shape-contract.md`).

Recommended handoff shape:

```ts
inputs: {
  content_root?: string;
  output_path?: string;
  proper_noun_evidence_path?: string;
  proper_noun_allowlist_path?: string;
}
```

Use exactly one evidence source per run. `proper_noun_evidence_path` is the preferred source for framework-authored handoffs; `proper_noun_allowlist_path` can be added only if fixture work proves pre-extracted records are needed for a non-business-data skill surface. Do not add both as mandatory inputs.

## 3. Build the validator as deterministic record matching

`proper-noun-core.ts` should expose small pure functions for:

- loading evidence records from the declared evidence surface;
- deriving canonical source-record keys from source-relative path plus heading or record label;
- generating allowed surface forms for names, credentials, and affiliations;
- extracting emitted candidates from markdown paragraphs;
- applying paragraph-scoped `<!-- pv-skip: <reason> -->` behavior through the existing markdown-body and skip-marker semantics;
- producing normal `Violation` objects that merge into the existing content-quality report.

Keep title and credential patterns local to `proper-noun-core.ts` at first. Move them to `_shared/constants/` only if the new `test-verify` implementation actually imports the same values. That honors the planning decision without introducing premature shared state.

Verdicts should follow the existing runner:

- absent emitted violation after valid handoff: PASS, exit 0;
- emitted proper noun absent from a valid allowlist: FAIL, exit 1;
- malformed handoff, unreadable content root, unreadable evidence surface, empty skip reason, or ambiguous source contract: HALT, exit 2.

This is the existing `test-content-quality` FAIL/HALT split, and it should stay visible in the implementation plan (`.claude/docs/validation.md`).

## 4. Add one `test-verify` peer subroutine for cross-phase consistency

Add `test-verify/subroutines/verify/proper-noun-consistency.md` beside the existing `verify/content-writing-coverage`, `verify/mockup-content-coverage`, and `verify/nav-render-coverage` files. The subroutine should define a deterministic cross-reference over phase handoffs and resolved artifacts, then return `PASS` or `FAIL` in the normal `test-verify` log shape.

The cross-phase verifier should compare canonical source-record keys, not raw strings. This avoids false failure when "Dr. Lee" and "Dr. Hyun Joon Lee, MD" are both legitimate surfaces for the same source record. Missing or malformed handoff paths HALT; a real same-key value mismatch FAILs after the handoff is valid (`.claude/workflow/orchestrator/verification.md`; `.claude/docs/validation.md`).

If there is no existing test-verify fixture harness for this exact subroutine family, add the smallest runner needed under `test-verify/scripts/` and fixture cases under `test-verify/kit/fixtures/proper-noun-consistency/`. Do not make the content-quality fixture runner responsible for cross-phase behavior.

## 5. Harden writers locally, not by changing shared discovery defaults

For `write-content`, make `business_data_path` mandatory for in-scope content types and require the team/business categories during Step 0.5. The shared discovery guide currently permits zero-hit sparse Direct Mode folders; the new mandatory behavior should be a local writer override for in-scope content, not a global change to `_shared/business-data-discovery.md`.

For `write-pbn-content`, `write-draft-landing-copy`, and `write-draft-pitch-copy`, first name the native proper-noun evidence surface in each skill's own handoff contract. The planning brief leaves those choices to implementation because the skills have different input shapes. Use each skill's existing source of truth where it already exists:

- `write-pbn-content`: likely `persona_path` plus sitemap/page anatomy rather than forcing `business_data_path`;
- `write-draft-landing-copy`: likely its campaign, offer, and customer-research inputs unless a business-data path is already normal for that workflow;
- `write-draft-pitch-copy`: likely `source_manifest_path`, because the skill already drafts from approved outline plus source evidence.

Only add `business_data_path` to a peer skill when its current handoff lacks a usable evidence surface. The implementation should avoid making all write skills pretend to be `write-content`.

## 6. Keep unit-spec changes scoped

For `write-content/subroutines/prep/extract-unit-specs.md`, add a proper-noun evidence block under `inputs`, but do not reshape unrelated spec fields. A good target shape is:

```yaml
proper_noun_sources:
  records:
    - key: "team/overview.md#hyun-joon-lee"
      kind: "person"
      display_name: "Dr. Hyun Joon Lee, MD"
      aliases: ["Dr. Lee", "Hyun Joon Lee"]
      credentials: ["MD"]
      affiliations: []
      source_path: "team/overview.md"
      source_heading: "Dr. Hyun Joon Lee, MD"
```

Affected unit writers should advertise the new `inputs.proper_noun_sources` or equivalent field only where those units can emit people, credentials, or affiliations. Avoid a blanket edit to every unit if a unit cannot reasonably produce in-scope proper nouns.

# Risks

1. The biggest implementation risk is trying to solve every name-matching case at once. Keep the first pass deterministic: headings, title prefixes, credential suffixes, aliases generated from source records, and fixture-proven canonicalization. NER stays optional and default-off.

2. The second risk is handoff churn across four writer skills. Each skill should declare one native evidence surface and one HALT behavior. Adding a uniform `business_data_path` everywhere would look simple, but it would fight existing skill contracts.

3. The third risk is report fragmentation. If `validation/proper-noun-source` becomes a separate CLI/report path too early, operators may get two content-quality reports for the same content root. Reusing `content-quality-core.ts` keeps content violations grouped.

4. The fourth risk is identity-key brittleness. Deriving keys from headings is acceptable only if fixtures prove both convergence and brittleness. If a real fixture cannot resolve uniquely, add the smallest explicit source-record `id` requirement for that record category.

5. The implementation plan must not add tests under `issues/`; `framework:verify` fixtures belong under `.claude/` or tracked `.spec/` fixture paths, not mutable issue folders (`.claude/docs/framework-overview.md`).

# Simpler Alternative

The simplest viable implementation is:

1. Update `write-content` only.
2. Add `proper_noun_evidence_path` to `test-content-quality`.
3. Implement `proper-noun-core.ts` inside the existing content-quality run.
4. Add fixtures for pass, fail-name, fail-credential, missing-data, and suppression-marker.

I do not recommend stopping there because the planning acceptance criteria explicitly include all four writer skills and cross-phase `test-verify`. It is useful as a slice order, though: implement `write-content` plus content-quality first, prove the validator shape, then extend the writer contract to the other three skills and add the cross-phase verifier.

# Checklist

## Implementation plan migration

- [ ] Rewrite `implementation/plan.md` from the synthesized `planning/plan.md`.
- [ ] Replace every pending scaffold field with executable scope, deliverables, ordered steps, risks, verification, and done criteria.
- [ ] Carry forward `## Framework Anchors` and `## Doc/Code Tensions`.
- [ ] Record that the implementation phase begins from the planning synthesis and does not reopen resolved planning forks.

## Content-quality validator

- [ ] Add `proper_noun_evidence_path` to `ContentQualityHandoff.inputs`.
- [ ] Add `scripts/proper-noun-core.ts` with typed record loading, canonicalization, candidate extraction, allowlist comparison, and `Violation` emission.
- [ ] Integrate `validateProperNounSources(...)` into `runContentQuality(...)` next to `validateRenderReadyFields(...)`.
- [ ] Preserve existing report format and grouped per-file output.
- [ ] Add fixture cases under `.claude/skills/test-content-quality/test/fixtures/proper-noun-*`.
- [ ] Extend `.claude/skills/test-content-quality/test/run-fixtures.ts` for pass, FAIL, and HALT cases.
- [ ] If a separate advertised subroutine is still chosen, add only `subroutines/validation/proper-noun-source.md` and update the `## Subroutines` table.

## Writer contracts

- [ ] `write-content/SKILL.md`: make `business_data_path` mandatory for in-scope content types and document `MISSING_BUSINESS_DATA`.
- [ ] `write-content/subroutines/prep/extract-unit-specs.md`: project discovered people, credentials, and affiliations into unit specs.
- [ ] Affected `write-content` unit subroutines: advertise the proper-noun source input where relevant.
- [ ] `write-pbn-content/SKILL.md`: declare its native proper-noun evidence surface and HALT path.
- [ ] `write-draft-landing-copy/SKILL.md`: declare its native proper-noun evidence surface and HALT path.
- [ ] `write-draft-pitch-copy/SKILL.md`: declare its native proper-noun evidence surface and HALT path.

## Cross-phase verifier

- [ ] Add `test-verify/subroutines/verify/proper-noun-consistency.md`.
- [ ] Implement or reuse a fixture runner for `proper-noun-consistency`.
- [ ] Add pass, fail-name-mismatch, fail-credential-mismatch, fail-affiliation-mismatch, pass-design-silent, pass-writing-silent, pass-convergence, and fail-brittleness fixtures.
- [ ] Ensure the final verifier log line is `PASS` or `FAIL`, with citations.

## Principles and index

- [ ] Add a source-bound proper-nouns principle to `.claude/skills/_principles/principles-write.md`.
- [ ] Update `.claude/docs/reference-index.md` for every added or renamed framework file and every new fixture corpus.

## Verification

- [ ] `bun run test:content-quality`
- [ ] New `test-verify` proper-noun fixture runner command.
- [ ] `bun run skills:scan --json` or the repo-supported equivalent.
- [ ] `bun run hooks:typecheck`
- [ ] `bun run hooks:verify`
- [ ] `bun run framework:verify`

## Rebuttal Addendum

Claude and I agree on the core implementation shape: the proper-noun validator belongs in `test-content-quality`, the cross-phase check belongs in `test-verify`, writer hardening must adapt to each write skill's native surface, and the current implementation brief must be rewritten before execution. That convergence is strong enough for synthesis to keep the main architecture simple.

My pushback is on four implementation details where Claude's position gets too specific too early.

First, the validator handoff input should stay evidence-surface-generic. Claude proposes adding `business_data_path` directly to `test-content-quality`. That is right for `write-content`, but the planning decision explicitly keeps `write-pbn-content`, `write-draft-landing-copy`, and `write-draft-pitch-copy` on native evidence surfaces until implementation inspects their actual handoffs. A generic `proper_noun_evidence_path` keeps the content-quality runner aligned with the skill boundary instead of making every writer pretend its source of truth is business data. Skills own deliverable-specific handoff contracts, and subroutines sit inside that skill boundary rather than imposing one upstream data name across unrelated writers (`.claude/docs/llm-context.md`; `.claude/workflow/skill-shape-contract.md`).

Second, I would not ship `_shared/constants/proper-noun-patterns.json` in phase 1 just because both `test-content-quality` and `test-verify` discuss title prefixes and credentials. The live `test-verify` subroutines are markdown procedures, while the first executable code home is TypeScript under `test-content-quality/scripts/`. A shared JSON constant is warranted only if both executable implementations actually import the same list. Otherwise it is a premature shared surface and another reference-index row to maintain. The lower-risk implementation remains local constants in `proper-noun-core.ts`, promoted to `_shared/constants/` only when the verifier has real code consuming the same data (`.claude/docs/reference-index.md`).

Third, Claude's concrete identity-key algorithm is a useful fixture sketch but should not become the execution contract as written. A family-token prefix match accepts "Dr. Lee" against any `lee|*` record unless ambiguity is explicitly handled, and the proposed hyphen brittleness example could fail for formatting noise rather than a real identity mismatch. The planning synthesis chose source-record keys first: derive a key from source-relative path plus source heading or record label, then generate allowed surface forms from that record. Emitted text should match one allowed surface form; cross-phase consistency should compare the source-record key attached to the resolved record, not derive identity from the emitted string alone. Deterministic cross-reference checks belong in the earliest verification phase with the artifact, but the key must be stable enough to separate real mismatches from typography drift (`.claude/workflow/orchestrator/verification.md`; `.claude/docs/validation.md`).

Fourth, Claude's per-skill adaptation list is directionally useful but over-committed. The live surfaces confirm the skills differ: `write-content` has unit specs, `write-pbn-content` has per-site/page-kind flow, `write-draft-landing-copy` has prep plus section subroutines, and `write-draft-pitch-copy` is mostly flat. The synthesis should preserve that audit requirement without locking exact new field names like `team_allowlist[]` or exact landing-copy sections before implement-issue reads each file in full. The implementation plan should require each skill to declare one native proper-noun evidence surface and prove the relevant writer subroutine can see it through declared inputs, not mandate the same internal data shape across all four skills.

I accept Claude's strongest corrections:

- Reuse `content-quality-core.ts` and the existing report path instead of creating a parallel report stream.
- Reuse the existing paragraph splitter and `pv-skip` machinery where feasible.
- Add `verify/proper-noun-consistency` as a normal two-segment `test-verify` peer subroutine.
- Keep `business-data-discovery.md`'s sparse-folder default intact and put mandatory-category overrides in the consuming write skills.

The synthesis should merge these positions as: implement the content-quality validator in the existing runner; use a generic proper-noun evidence handoff input; keep constants local until shared executable consumption exists; define identity matching as source-record-key plus generated allowed surface forms; and make the per-skill writer work an audit-driven adaptation pass rather than a pre-baked field rollout.

## Addendum Log

- `2026-05-26` - Codex independent implementation position written from the scaffolded implementation brief, synthesized planning plan, framework docs, and live surfaces for `test-content-quality`, `test-verify`, `write-content`, peer write skills, business-data discovery, principles, and package verification scripts.
- `2026-05-26` - Codex rebuttal addendum written against Claude's restored independent implementation position from the primary checkout; no Claude rebuttal addendum read or answered.
