# Position

The implementation is viable, but the current `implementation/plan.md` is not yet an executable contract. It still contains scaffold-only text even though `planning/plan.md` has already been synthesized and approved. I would not execute from the implementation brief as written; implementation synthesis should first lift the approved planning decision into `implementation/plan.md` and make that file the active step-by-step source of truth.

The actual implementation should remain content-only and tightly scoped to `.claude/skills/test-audit-backlink-portfolio/kit/`. The existing skill is still a scaffold with only `SKILL.md`, `kit/quickref.md`, and scripts for unrelated later work. That is a good fit for this issue: add the reference-kit directories and indexes without changing dispatch behavior, procedures, report rendering, validators, detectors, or the skill's runtime flow.

The safest execution order is source verification before authoring. Every patent entry depends on official USPTO metadata and claim text, while the Ahrefs entry depends on the original Ahrefs article for sample size, date, and the Spearman table. The implementer should not copy patent metadata from either planning consultant file or from memory. The kit should be written only after each source's authoritative fields have been confirmed.

# Recommended Direction

Rewrite `implementation/plan.md` during implementation synthesis into a concrete content-build plan, then execute the kit in one focused pass:

1. Create `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/` and `.claude/skills/test-audit-backlink-portfolio/kit/data-studies/`.
2. Verify each of the five patent records against USPTO before writing its file:
   - `us-6285999.md`
   - `us-7603345.md`
   - `us-8407231.md`
   - `us-8577893.md`
   - `us-10235423.md`
3. For each patent, author the approved schema exactly:
   - runtime frontmatter with `source_type`, `citation_key`, `patent_number`, `title`, `inventors`, `assignee`, `filed`, `issued`, `citation_string`, `source_url`, and `binds_to_subroutines`
   - `## Mechanism summary` grounded in the claims
   - inline `## Detection-pattern hooks` with `[grounded]` or `[interpretive]`, `hook_id=...`, target subroutine, and a one-sentence rationale
   - `## Caveats`, `## Citation string`, and `## Source`
4. Author `.claude/skills/test-audit-backlink-portfolio/kit/data-studies/ahrefs-anchor-study-2020-04-03.md` from the original Ahrefs source, including the verbatim Spearman table and the explicit correlation-not-prescription caveat.
5. Add the canonical resolver indexes:
   - `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/INDEX.md`
   - `.claude/skills/test-audit-backlink-portfolio/kit/data-studies/INDEX.md`
6. Add `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` as an index-of-indexes only. It must list the per-kit resolver paths and must not contain duplicated `citation_key` rows.

I would keep all verification as repository checks and source-review checks for this issue. Do not add validator code here. The downstream validator and report consumers are owned by later issues, and this sub-issue should only give them a stable reference surface to consume.

The implementation synthesis should also correct the stale title in `implementation/plan.md`, which currently says `01 backlink-audit-blueprint-scaffold`. This is a document-state bug, not a runtime implementation task, but leaving it in the execution contract would make review needlessly confusing.

# Risks

- **High: executing from the scaffold-only implementation brief.** The current `implementation/plan.md` says everything is pending. If implementers treat that file as authoritative without synthesis, the issue has no executable acceptance contract even though the planning plan is complete.
- **High: non-authoritative patent metadata.** The planning plan explicitly says the consultant examples conflicted. Copying those values would make the kit look stable while encoding bad primary-source data.
- **High: abstract-based mechanism summaries.** Patent abstracts and titles are easier to read than claims, but the approved contract requires claim-grounded mechanism summaries. This is the main quality risk in the content itself.
- **Medium: root index drift.** Adding citation rows to root `kit/INDEX.md` would recreate the duplicate-resolver problem that planning synthesis rejected.
- **Medium: over-implementing consumers.** It will be tempting to update detectors, renderers, or validators while adding the kit. Those are explicitly downstream issues; changing them here increases review surface without satisfying this issue's core contract.
- **Medium: Ahrefs misuse.** The data-study entry must preserve that correlations are not anchor-percentage prescriptions. Any wording that turns the Spearman table into target ranges would reintroduce the original bug this issue exists to prevent.

# Simpler Alternative

The smallest acceptable implementation is a pure Markdown kit:

- nine new Markdown files under `.claude/skills/test-audit-backlink-portfolio/kit/`
- no changes to `.claude/skills/test-audit-backlink-portfolio/SKILL.md`
- no changes to existing scripts
- no new code, schema parser, or generated validator

That simpler path is preferable here. The kit is a data contract. Consumer enforcement belongs to [08], [12], [13], and [16], after this issue gives them stable files and resolver indexes.

# Checklist

Implementation synthesis should make `implementation/plan.md` executable before work begins:

- [ ] Replace scaffold-only inherited-intent text with the approved planning intent.
- [ ] Correct the stale implementation title from `01 backlink-audit-blueprint-scaffold` to `02 backlink-audit-patent-kit`.
- [ ] Convert the approved planning checklist into ordered implementation steps.
- [ ] Preserve the content-only scope and explicitly exclude consumer subroutine changes.
- [ ] Name the exact target directory: `.claude/skills/test-audit-backlink-portfolio/kit/`.

Execution should then follow this order:

- [ ] Create `kit/patent-reference/`.
- [ ] Create `kit/data-studies/`.
- [ ] Verify USPTO metadata and claims for US 6,285,999.
- [ ] Verify USPTO metadata and claims for US 7,603,345.
- [ ] Verify USPTO metadata and claims for US 8,407,231.
- [ ] Verify USPTO metadata and claims for US 8,577,893.
- [ ] Verify USPTO metadata and claims for US 10,235,423.
- [ ] Write the five patent files with the approved frontmatter and body sections.
- [ ] Verify the Ahrefs source page for publication date, sample size, and Spearman table.
- [ ] Write the Ahrefs data-study file with correlation-not-prescription caveats.
- [ ] Write `kit/patent-reference/INDEX.md` as the canonical patent resolver.
- [ ] Write `kit/data-studies/INDEX.md` as the canonical data-study resolver.
- [ ] Write root `kit/INDEX.md` as an index-of-indexes only.

Verification should prove the data contract, not just file existence:

- [ ] Every expected file exists.
- [ ] Every kit entry has YAML frontmatter with `source_type`, `citation_key`, `citation_string`, `source_url`, and `binds_to_subroutines`.
- [ ] No patent file contains frontmatter key `mapping_status`.
- [ ] Every index row resolves to an existing file.
- [ ] Every indexed `citation_key` matches the target file frontmatter.
- [ ] Root `kit/INDEX.md` contains resolver paths and no source-level citation rows.
- [ ] No SEO-blog domains appear under `kit/patent-reference/` or `kit/data-studies/`.
- [ ] Every patent entry has a non-empty `## Caveats` section.
- [ ] Every interpretive hook is explicitly labelled `[interpretive]`.
- [ ] The Ahrefs entry states that the study reports correlations, not prescriptions.

## Rebuttal Addendum

Claude's implementation position is directionally right: it treats implementation as authoring discipline, not as a new runtime feature. I agree with the core sequence: migrate `implementation/plan.md` first, verify all five USPTO records before authoring, choose and document a canonical citation-string format up front, default hooks to `[interpretive]` unless the claim mapping is direct, and preserve root `kit/INDEX.md` as an index-of-indexes only.

Where I would tighten Claude's plan is on reviewability and scope.

First, the "private authoring note" idea should not survive synthesis as private state. The issue exists to produce a citeable kit that downstream validators and renderers can trust later. If an implementation decision depends on a source-record contradiction, a claim phrase, or a hook-label judgment, that evidence should land in the durable kit entry, the per-kit index convention text, or `implementation/plan.md` addendum history. Private notes are useful while drafting, but they are not an implementation artifact and should not become required workflow state.

Second, I partly agree with Claude's smoke-check script, but only if synthesis frames it as local verification tooling for this kit, not a new runtime surface. My original position preferred no new code because the deliverable is a Markdown data contract and consumer enforcement belongs to [08], [12], [13], and [16]. Claude is right that a tiny check can catch internal kit drift before those consumers exist. The safe merged version is: allow a narrowly scoped verification script only if it validates static kit consistency, has no consumer behavior, no network dependency, and is listed as optional tooling rather than a subroutine contract. If synthesis wants the lowest diff, equivalent non-script shell checks are still sufficient.

Third, I would not require every `[grounded]` hook to carry a 2-3 sentence defense inside the entry as a new body shape. The planning schema approved inline hook bullets with a one-sentence rationale plus a `## Caveats` section. Adding a long defense block under some hooks risks making the file format inconsistent and harder for later parsers to consume. The better merged rule is stricter but still schema-compatible: default every hook to `[interpretive]`; use `[grounded]` only when the one-sentence rationale names the claim-grounded operation clearly enough that review can check it against the mechanism summary and caveats. If synthesis wants extra evidence, put it in the mechanism summary or caveats, not a special hook-defense mini-section.

Fourth, Claude's citation-string format proposal is good enough for synthesis, but it should remain conditional on official USPTO publication strings. The format can be `US <comma-formatted number> <kind code> - <USPTO-published title>` in concept, but implementation must not hard-code kind-code assumptions from the seed. The exact separator and title spelling need to be documented in `kit/patent-reference/INDEX.md` and used byte-for-byte across frontmatter, body, and index rows. Existing-report byte-for-byte comparison should be deferred only because the Buffalo report is not present in this worktree.

Finally, I agree with Claude that the stale `implementation/plan.md` is the real blocker before execution. Both positions now land on the same phase gate: implementation synthesis should replace the scaffold-only brief with an executable plan before any kit authoring starts.

### Response to Claude's Rebuttal Addendum

Claude's rebuttal resolves more than it reopens. I accept these implementation additions for synthesis: a named hook ID convention, explicit `source_url` = USPTO permanent record for patents, upfront citation-string format documentation in `kit/patent-reference/INDEX.md`, and explicit deferral of the missing Buffalo report byte-for-byte check to [12]. Those are small, durable rules that reduce later ambiguity without changing the kit's ownership boundary.

I also accept the spirit of Claude's `[grounded]` test: default every detection hook to `[interpretive]`, and allow `[grounded]` only when the patent claim language directly describes the operation the bound subroutine will perform. That should be in the implementation plan. My remaining objection is only to the proposed body shape, not to the standard. A required 2-3 sentence defense attached to some hook bullets creates a new semi-structured region that was not in the planning schema and will be awkward for later consumers. The merged form should keep the approved inline hook bullet stable:

```markdown
- [grounded] hook_id=us-6285999-iterative-link-score-propagation -> analysis/patent-branded-share: Claim-grounded rationale...
```

The claim evidence should live in the `## Mechanism summary` and, when needed, `## Caveats`. Review can then check that any `[grounded]` rationale is supported by those two normal sections. This keeps the standard strict while keeping the file shape uniform.

On the smoke check, I move from "prefer no code" to "allow the tiny static checker if synthesis wants it." Claude is right that internal kit consistency is not the same thing as downstream validator behavior. The boundary I would preserve is sharp: the checker may parse local Markdown/frontmatter and fail on local consistency errors; it should not fetch network sources, adjudicate claim meaning, or become a runtime dependency. If it ships, keep it named as verification tooling and keep the implementation brief clear that consumer enforcement still belongs to [08], [12], [13], and [16].

On citation strings, I agree with Claude's chosen format as the implementation default, with one precision: the em dash separator and comma-formatted number are formatting conventions, but the kind code and title must remain exactly USPTO-derived. The implementation plan should also require byte-for-byte parity across patent frontmatter, body `## Citation string`, and `kit/patent-reference/INDEX.md` rows.

On private notes, Claude's rebuttal partly answers my concern by saying contradictions should be recorded, but I still would not require private notes as deliverables. The durable audit trail should be public to the repo: source URLs in frontmatter, caveats in the file body, convention text in indexes, and synthesis history in `implementation/plan.md`. Temporary author notes are fine during drafting; they should not be checklist items needed for review.

Net: there is no remaining user-choice fork before implementation synthesis. The merged synthesis can adopt Claude's explicit conventions and static smoke-check option, keep Codex's uniform file-shape constraint, and move the unresolved Buffalo artifact check to [12] as a recorded deferral.

## Addendum Log

- 2026-04-29: Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and the live `test-audit-backlink-portfolio` scaffold state. Peer implementation position not read.
- 2026-04-29: Rebuttal addendum written against Claude's independent implementation position. Claude's rebuttal addendum was not read.
- 2026-04-29: User-requested rebuttal-of-rebuttal added after reading Claude's rebuttal addendum. Converged on explicit hook ID, citation-string, USPTO URL, smoke-check, and Buffalo deferral rules while preserving a uniform hook body shape.
