# Position

Codex recommends keeping this leaf as a behavior-preserving polish pass, but the implementation plan should treat the `test-*` family as a set of audit contracts before it treats it as prose to edit. The live scope is nine `test-*` skill folders, and the family is uneven: `test-audit-backlink-portfolio` is much larger than the other eight folders, while `test-audit-design-impeccable`, `test-content-quality`, `test-audit-pbn-network`, and `test-verify` carry the package-script parity runners named by the planning brief. `.claude/skills/test-*`, `package.json`

The planning brief is directionally sound because it freezes verdict vocabulary, thresholds, report shapes, schema keys, halt codes, gate names, and fixture assertions before any rewrite starts. That matches the behavior-preserving protocol: machine-parsed strings and fixture expectations are parity instruments, not copy-editing targets. `.claude/docs/quality-standards.md`, `issues/open/polish-framework-quality/02-skills/11p-polish-test-skills/planning/plan.md`

The main adjustment I would make during synthesis is to require an explicit frozen-token inventory as the first implementation deliverable. That inventory should be per skill, not one family-level checklist, because each folder has different contract surfaces: `test-audit-pbn-network` owns deploy-readiness payloads and many halt codes, `test-content-quality` owns grouped violation/advisory report shapes, `test-verify` owns PASS/FAIL verifier logs and proper-noun fixture coverage, and `test-review-code` owns severity and verdict language that may overlap with the global quality standards. `.claude/skills/test-audit-pbn-network/`, `.claude/skills/test-content-quality/`, `.claude/skills/test-verify/`, `.claude/skills/test-review-code/`

I would not create a new shared audit-polish abstraction in this leaf. The series says shared skill/library exports are frozen by the already-separate shared-skills leaf, and the quality standards only permit restructuring inside the reviewed boundary when parity is proved. Within-leaf dedup is fine for exact repeated prose or local helper cleanup, but cross-family shared validator extraction should be deferred unless the synthesis explicitly narrows it to files wholly inside this leaf and every importer is in scope. `issues/open/polish-framework-quality/SERIES.md`, `.claude/docs/quality-standards.md`

# Recommended Direction

Plan the implementation in four ordered passes.

First, baseline the audit contracts. Enumerate each skill folder, its SKILL frontmatter, advertised subroutines, report outputs, halt/error/status tokens, schema keys, threshold constants, fixture expectations, and package-script runners. This pass should produce the frozen-token inventory and identify files that are documentation-only versus script-bearing. `.claude/skills/test-*`, `package.json`

Second, polish agent-facing Markdown under Part II. Prioritize SKILL.md descriptions, startup contracts, dispatch rules, subroutine tables, and validation/report sections. The edits should use one term per concept, imperative steps, explicit run commands, and fewer self-referential or duplicated explanations, while preserving skill IDs, subroutine IDs, tool lists, frontmatter keys other than allowed `description` edits, and return templates. `.claude/docs/quality-standards.md`, `.claude/skills/test-*/SKILL.md`

Third, apply Part I only to in-scope harness and verify scripts where the change is provably mechanical. The plan should prefer local simplification, stronger types, and clearer pure helpers only when fixture outputs and assertions stay unchanged. It should explicitly defer root-cause behavior fixes for broad catches, guards, or fallback-like patterns if changing them would alter audit results. `.claude/docs/quality-standards.md`, `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`, `.claude/skills/test-audit-pbn-network/test/run-fixtures.ts`, `.claude/skills/test-content-quality/test/run-fixtures.ts`, `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts`

Fourth, verify with the leaf runners plus the relevant framework gates. The minimum parity set should include `bun run test:audit-design-impeccable`, `bun run test:audit-pbn-network`, `bun run test:content-quality`, `bun run test:proper-noun-consistency`, and a focused frozen-token diff against the inventory. Full `bun run framework:verify` is appropriate if the implementation touches package scripts, cross-skill references, or indexed contracts. `package.json`, `.claude/docs/reference-index.md`

# Risks

- The highest risk is semantic drift hidden inside prose edits. Audit skills often encode behavior in natural language, so "clearer" wording can accidentally change how a future agent classifies a finding, emits a report, or decides a halt. `.claude/docs/quality-standards.md`, `.claude/skills/test-*/SKILL.md`
- `test-audit-backlink-portfolio` is too large to polish as one casual sweep. Its implementation plan needs sub-slices by setup, pull, analysis, validation, report, and review surfaces, or the parity review will become noisy. `.claude/skills/test-audit-backlink-portfolio/`
- The package runners do not cover every test skill equally. The plan should distinguish runner-backed surfaces from prose-only or manually verifiable surfaces and require parity notes for both. `package.json`, `.claude/skills/test-*`
- `test-review-code` and `quality-standards.md` both describe review severity and coding-standard expectations. The synthesis should keep that as an explicit tension to inventory, not silently rewrite one source to match the other during this leaf. `.claude/skills/test-review-code/`, `.claude/docs/quality-standards.md`
- Frontmatter `description` edits are allowed by the brief, but discovery metadata is a trigger surface. Any description change should be checked against the reference index and skill-selection intent instead of being treated as harmless wording. `.claude/docs/reference-index.md`, `.claude/docs/quality-standards.md`

# Simpler Alternative

If synthesis wants a smaller implementation, restrict the executable change to Part II Markdown polish plus frozen-token inventory, and leave script cleanup as deferred findings unless a runner-backed mechanical improvement is obvious. This still satisfies the user's main audit-quality intent because ambiguous criteria prose is the stated pain point, while reducing the chance that harness cleanup changes verdict behavior. `issues/open/polish-framework-quality/02-skills/11p-polish-test-skills/planning/plan.md`, `.claude/docs/quality-standards.md`

# Checklist

- [ ] Require an implementation-stage frozen-token inventory before edits begin.
- [ ] Classify the nine skill folders by risk and verification coverage.
- [ ] Preserve all verdict tokens, halt codes, status values, schema keys, report section names, threshold constants, fixture expectations, subroutine IDs, and package script names.
- [ ] Limit frontmatter edits to `description`, and verify changed descriptions against discovery/index wording.
- [ ] Apply Part II to criteria prose, startup contracts, dispatch instructions, validation sections, and report-shape descriptions.
- [ ] Apply Part I to harness scripts only when the change is local, mechanical, and runner-backed.
- [ ] Record deferred findings for behavior defects, broad error handling, fallback-like behavior, or global shared-library changes that would exceed this leaf.
- [ ] Run `bun run test:audit-design-impeccable`.
- [ ] Run `bun run test:audit-pbn-network`.
- [ ] Run `bun run test:content-quality`.
- [ ] Run `bun run test:proper-noun-consistency`.
- [ ] Run a frozen-token diff against the inventory.
- [ ] Run `bun run framework:verify` when implementation touches package scripts, indexed contracts, or cross-skill surfaces.

## Rebuttal Addendum

Claude's position improves the planning surface by turning "freeze verdict vocabulary" into a concrete verdict-vocabulary ledger, and I agree synthesis should carry that forward. The live reference index confirms the family has multiple audit/report contracts, and package scripts confirm the four runner-backed parity lanes the brief already names. `.claude/docs/reference-index.md`, `package.json`

I also agree with the frozen-map expansion. Claude's examples are live, not hypothetical: `test-audit-pbn-network/scripts/audit-core.ts` has the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel, `resolveRepoPathField` hook import, `normalizeOrigin` workspace import, silent pass-shaped `runNamedCheck` fallthrough, and network-comparison `INSUFFICIENT_SITES` skip/block output path; `test-audit-design-impeccable/test/run-fixtures.ts` fixture-matches the pass-2 blocked string; and `quality-standards.md` says machine-parsed strings and fixture expectations are byte-frozen. `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`, `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`, `.claude/docs/quality-standards.md`

Where I would narrow Claude's recommendation is execution scope. The planning brief asks for behavior-preserving polish, not for turning every discovered audit defect into this leaf's work. The silent `runNamedCheck` fallthrough, `minSites` skip behavior, heuristic vector/hash/sentence logic, `review-needed` vocabulary orphan, and pass-2 runtime limits should be recorded as deferred findings unless an implementation step can prove byte-for-byte parity. That distinction matters because Part III permits logging behavior defects, but it does not permit fixing them during polish. `.claude/docs/quality-standards.md`, `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`

I would also be more cautious than Claude about "three copies -> one canonical + pointers" for `test-audit-deliverable`. The duplicate verdict/report templates are real, but `SKILL.md`, `subroutines/reporting/qa-report.md`, and `kit/qa-report.md` can be loaded through different execution contexts. Pointerizing is only safe after implementation proves every prior context still receives the exact verdict table it needs; otherwise the lower-risk planning decision is to preserve duplicate tokens and record the duplication as debt. `.claude/skills/test-audit-deliverable/SKILL.md`, `.claude/skills/test-audit-deliverable/subroutines/reporting/qa-report.md`, `.claude/skills/test-audit-deliverable/kit/qa-report.md`

On `audit-core.ts`, I agree it is the strongest script-polish candidate, but I would frame the split as a gated option rather than a mandatory deliverable. A module split is appropriate only if it stays inside `test-audit-pbn-network`, preserves the current pass-shaped fallthrough and insufficient-sites output semantics, and runs `bun run test:audit-pbn-network` after each step. If that proof gets noisy, the synthesis should prefer local Part I cleanup plus deferred findings over a large structural move. `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`, `package.json`

For synthesis, my merged recommendation is: adopt Claude's Workstream A ledger/frozen-map/detail level, keep my caution against new shared abstractions, stage anti-AI prose last because it is fixture-matched, and require deferred-findings output for every discovered behavior defect or cross-leaf dependency. That gives the implementer sharp evidence without letting the planning brief quietly expand from polish into audit-contract redesign. `.claude/docs/reference-index.md`, `.claude/docs/quality-standards.md`

**Round 2 - response to Claude's counter-rebuttal (operator-requested deeper debate).**

Claude is right that the discovered defects should not be left unnamed in execution steps. My narrower point is not "appendix only"; it is "name at the worksite, preserve behavior, and defer the fix." For `audit-core.ts`, that means the implementation plan should explicitly call out the pass-shaped `runNamedCheck` fallthrough and the network-comparison insufficient-sites path before any cleanup begins. One correction matters: the live insufficient-sites path is not just a silent skip; it writes empty `pairwise`, `overall_status: 'skipped'`, and `halt_code: 'INSUFFICIENT_SITES'`, so the frozen behavior to preserve is that whole output shape. `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`, `.claude/skills/test-audit-pbn-network/test/run-fixtures.ts`

On `test-audit-deliverable`, I accept Claude's verify-then-consolidate attempt as a synthesis candidate, but not as a presumed-safe default. The live duplicate table copies are real, and drift is a real risk, but the three files are distinct load surfaces: parent skill instructions, reporting subroutine instructions, and kit template. The merged plan should first map those load paths, then choose "canonicalize plus pointers" only for copies whose consumers still receive the verdict table; otherwise it should keep the duplicate text byte-frozen and record the debt. `.claude/skills/test-audit-deliverable/SKILL.md`, `.claude/skills/test-audit-deliverable/subroutines/reporting/qa-report.md`, `.claude/skills/test-audit-deliverable/kit/qa-report.md`

On `audit-core.ts`, I still reject making a module split mandatory. Part III permits in-boundary restructuring when parity is proved, but it does not require decomposition just because a file is large. The plan should make `audit-core.ts` a named required workstream with a decision gate: attempt a stepwise split only if each step preserves exported behavior, imports, fixture outputs, and the current fallthrough/insufficient-sites semantics; if proof becomes noisy, keep the proven local cleanup and log the remainder. That is not skipping the highest-risk code target; it is making the proof burden explicit before moving a 1,100-line audit gate. `.claude/docs/quality-standards.md`, `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`, `package.json`

One more synthesis correction: `framework:verify` should not replace the four leaf runners. It currently includes `test:content-quality` and `test:audit-design-impeccable`, but not `test:audit-pbn-network` or `test:proper-noun-consistency`. I would accept unconditional `framework:verify` as additional standing insurance only if the plan still lists all four leaf runners independently. `package.json`

After this deeper round, I think the real synthesis default should be: one ledger with per-skill sections plus a cross-skill appendix; named `audit-core.ts` preservation traps at the worksite; deliverable verdict consolidation attempted only after load-path proof; `audit-core.ts` split attempted only while parity proof remains clean; and all discovered behavior defects recorded as deferred findings rather than repaired in this polish leaf. `.claude/docs/reference-index.md`, `.claude/docs/quality-standards.md`

## Addendum Log

- Scaffold created at series materialization; no consultant pass had run yet.
- Codex independent planning position written from `planning/plan.md`, configured grounding docs, and live `test-*` codebase surfaces without reading the peer consultant file.
- Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read.
- Codex round-2 response written against Claude's operator-requested counter-rebuttal; lifecycle already stood at `P-synth`.
