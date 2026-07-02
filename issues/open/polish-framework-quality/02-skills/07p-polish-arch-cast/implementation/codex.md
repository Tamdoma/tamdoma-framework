# Position

The implementation plan should become a staged, evidence-first execution contract before any polish edits begin. The current implementation brief is still a scaffold, while the synthesized planning brief already names the binding decisions: preserve behavior byte-for-byte, freeze machine-parsed prose and test assertions, run five verification families, and defer behavior defects that would exceed polish scope (`issues/open/polish-framework-quality/02-skills/07p-polish-arch-cast/planning/plan.md`, `.claude/docs/quality-standards.md`).

My position is that implementation should treat this leaf as two different kinds of work sharing one issue: agent Markdown cleanup across mostly prose-heavy `arch-*` skills, and deterministic script cleanup across contract-bearing gate and renderer code. The first kind can move quickly after a frozen-token map exists; the second kind must move in very small batches because live tests match halt codes, section ids, state vocabularies, template fragments, and partial-render behavior (`.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`, `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`).

This means the eventual `implementation/plan.md` should not start from file order or line count. It should start from contract risk: first inventory and baselines, then low-risk free prose, then larger prose dedup, then prose-contract spans, then scripts, then full parity verification (`issues/open/polish-framework-quality/02-skills/07p-polish-arch-cast/planning/plan.md`).

# Recommended Direction

Synthesize implementation around five ordered lanes.

Lane 0 should build the freeze map and baseline. Record every literal that a runner, scanner, gate, or fixture matches: halt codes, `## Subroutines`, gate ids, state names, section ids, version constants, output paths, schema versions, and `resolveRepoPathField` import signatures. Then run the baseline commands exactly as named: `bun run test:cast-pbn-status-report`, `bun run test:section-traceability`, `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test`, `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`, and `bun run skills:scan` (`package.json`, `.claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`).

Lane 1 should polish low-risk agent Markdown first. Start with skills whose live surface is mostly free prose, then move to the larger IA, analytics, and landing-wireframe files. Keep frontmatter values stable except meaning-preserving `description` edits, and avoid cross-skill dedup that belongs to the shared-skills leaf (`.claude/docs/quality-standards.md`, `.claude/docs/llm-context.md`).

Lane 2 should handle scanner-sensitive and prose-contract files last in the prose pass. For `arch-create-wireframe`, remove only the duplicate `### Subroutines` catalog and preserve the exact `## Subroutines` catalog that `scan-skill-shape.ts` parses (`.claude/skills/arch-create-wireframe/SKILL.md`, `.claude/hooks/scripts/scan-skill-shape.ts`). For cast report prose or rendering text, require targeted harness reruns whenever a frozen string or partial-render marker is touched (`.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`).

Lane 3 should polish scripts only where parity is obvious or test-proven. `verify-analytics-apply.js` should remain JavaScript unless the implementation synthesis identifies a substantial restructuring reason; the live gate is CJS, has a direct self-test command, and has no package alias under this skill (`.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`, `package.json`). Cast code candidates such as an `Ajv2020` hoist or catch narrowing should be optional, isolated, and accepted only if the cast fixture harness proves the same pass/halt behavior (`.claude/skills/cast-pbn-status-report/scripts/preflight.ts`, `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`).

Lane 4 should close with parity evidence, not confidence. Re-run the full five-family verification set, check frozen-token diffs, record parity notes for changed files, and list deferred findings without fixing them. The known `isRealString` brace heuristic, non-Error handling in cast preflight, renderer/test string duplication, and tiny `readJson<T>` duplication are out-of-scope behavior or structure findings unless a later issue authorizes them (`.claude/docs/quality-standards.md`, `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`, `.claude/skills/cast-pbn-status-report/scripts/preflight.ts`).

# Risks

- The largest risk is accidentally changing agent-facing prose that is also executable contract. The wireframe fixture runner expects specific halt-code behavior, and the cast fixture runner checks rendered text and partial-render markers (`.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`, `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`).
- The second risk is substituting the wrong verification command. `test:analytics-id-gate` belongs to `dev-build-astro`, while this leaf's analytics self-test is the direct `verify-analytics-apply.js --self-test` command (`package.json`, `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`).
- The third risk is over-promoting Part I code cleanup into behavior repair. Quality Standards Part III allows equivalent restructuring, but behavior changes such as fallback/catch semantics must be recorded as deferred findings unless separately authorized (`.claude/docs/quality-standards.md`).
- The fourth risk is cross-leaf drift. `generate-sitemap.ts` imports `resolveRepoPathField` from hooks infrastructure, so implementation should pin the imported behavior and rerun randomize acceptance if the hooks leaf lands first (`.claude/skills/arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts`, `.claude/hooks/infrastructure/paths.ts`).

# Simpler Alternative

If implementation time or baseline stability is poor, narrow the execution plan to prose-only polish plus the scanner duplicate-table fix. Keep scripts untouched except for comments or formatting, run the same five verification families, and record every script-quality finding as deferred. That still satisfies the issue's behavior-preserving polish intent while avoiding risky local rewrites in cast and analytics code (`issues/open/polish-framework-quality/02-skills/07p-polish-arch-cast/planning/plan.md`, `.claude/docs/quality-standards.md`).

# Checklist

- [ ] Rewrite `implementation/plan.md` from the planning synthesis before execution, replacing scaffold placeholders with an ordered execution contract.
- [ ] Add a Lane 0 freeze-map step that names frozen strings, prose-contract spans, gate ids, schema versions, output paths, and imported helper signatures.
- [ ] Baseline all five verification families with exact commands from the planning brief and `package.json`.
- [ ] Order prose work from lowest contract risk to highest contract risk: low-risk free prose, larger free prose, landing-wireframe restatement trim, wireframe/cast contract-bearing prose.
- [ ] Preserve `## Subroutines` in `arch-create-wireframe/SKILL.md` and prove the scanner still parses it with `bun run skills:scan`.
- [ ] Keep `verify-analytics-apply.js` as JavaScript unless implementation synthesis proves substantial restructuring is necessary.
- [ ] Treat cast script changes as optional isolated candidates, each accepted only after `bun run test:cast-pbn-status-report` proves unchanged behavior.
- [ ] Rerun randomize acceptance after generator edits or after hooks path-helper drift.
- [ ] Leave fixture assertions byte-frozen; use them as the parity instrument.
- [ ] Record parity notes per changed file and a deferred-findings list for behavior defects and rejected structural cleanup.

## Rebuttal Addendum

Claude's implementation position improves the scaffold in three material ways that should survive synthesis. First, the baseline must be fresh in the managed worktree, not inherited from a previous series run. Second, the leaf-01 coupling is no longer hypothetical because `polish-hooks-infrastructure` is already `D-merge`, so the freeze map should pin the current `resolveRepoPathField` behavior rather than wait on a future hooks merge (`issues/open/polish-framework-quality/state.yaml`, `.claude/hooks/infrastructure/paths.ts`). Third, the red-baseline hard stop is correct: if one of the five families fails before this leaf edits anything, the issue cannot prove behavior preservation and should record the failing command as blocked instead of continuing under ambiguous blame (`issues/open/polish-framework-quality/02-skills/07p-polish-arch-cast/planning/plan.md`, `.claude/docs/quality-standards.md`).

I would not adopt Claude's execution order exactly as written. Moving the whole script lane before the low-risk prose lane spends the riskiest change budget too early, even though the planning synthesis deliberately risk-ordered free prose ahead of contract-bearing surfaces. The safer merged order is: fresh baseline, freeze map, low-risk free prose, large free prose and landing-wireframe trim, then script candidates under their strongest harnesses before the final prose-contract pass. That preserves Claude's useful idea of running cast scripts before cast prose-contract edits, while avoiding an early sweep through 12 top-level cast scripts and 7 `lib/` modules before the easy Part II wins have retired (`.claude/skills/cast-pbn-status-report/scripts/`, `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`, `issues/open/polish-framework-quality/02-skills/07p-polish-arch-cast/planning/plan.md`).

The proposed `implementation/freeze-map.md` is acceptable only as a subordinate evidence artifact. The implementation synthesis must keep `implementation/plan.md` as the execution contract, link the map from the checklist, and avoid treating the map as a second plan. It also should not hard-code "control root" write mechanics for implement-time evidence unless the later `implement-issue` workflow explicitly does that; consult artifacts stay in the control root, while actual implementation work follows the issue worktree rules (`C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, `.claude/docs/framework-overview.md`).

I agree with Claude's mechanical rerun mapping and commit granularity as a default, but synthesis should phrase it as evidence checkpoints rather than a rigid commit-count promise. The essential invariant is smaller than the commit policy: every change that touches a frozen literal, scanner-sensitive heading, or prose-contract span must be paired with the targeted runner that proves it. `scan-skill-shape.ts` really does parse the exact `## Subroutines` H2, `package.json` really does expose the analytics near-miss alias under `dev-build-astro`, and the randomize acceptance runner really is direct-only, so those command traps belong in the final execution plan (`.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/skills/arch-create-wireframe/SKILL.md`, `package.json`, `.claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`).

On script candidates, I prefer the stricter gate from my independent position: cast Part I edits are optional, isolated, and accepted only when the harness proves unchanged pass/halt behavior. Claude's Ajv-hoist caution is especially important because hoisting `Ajv2020` changes instance lifetime; it is not automatically behavior-neutral just because it looks like cleanup (`.claude/skills/cast-pbn-status-report/scripts/preflight.ts`, `.claude/docs/quality-standards.md`). If synthesis keeps the script lane, it should explicitly say that the first sign of behavioral ambiguity defers the candidate instead of expanding the polish scope.

## Addendum Log

- Scaffold created at series materialization.
- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding docs, and live contract-bearing surfaces; peer implementation file intentionally not read.
- Codex implementation rebuttal written against Claude's independent implementation position only; Claude's rebuttal addendum was intentionally not read or answered.
