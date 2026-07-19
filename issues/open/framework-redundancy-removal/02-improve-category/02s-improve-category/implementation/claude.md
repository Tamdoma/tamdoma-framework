# Position

The approved planning brief already carries an execution-grade inventory; the implementation question is not *what* to remove but *in what order, with what commit shape, and with what concrete residue-scan mechanics*. My position: execute in the issue worktree as four ordered workstreams (code → tests → schemas → docs/templates), commit per workstream, and gate once at the end — because the only automated gates are whole-repo commands, intermediate per-workstream gating buys nothing except one cheap early `hooks:typecheck` after the code workstream.

Key live-surface confirmations from this pass:

- Both `improve-` branches and both unreachable union members are exactly where planning said: `resolveBranchType` returns `'refactor/'` only from the `improve-` branch (line 23, union at line 17) and `resolveCommitType` returns `'refactor'` only from its `improve-` branch (line 191, union at line 184) `.claude/hooks/infrastructure/git-messages.ts`.
- The prefix-specific test case sits at lines 48-50 and the retarget fixture (`skill: 'improve-perf'`, asserting `refactor: optimize database queries` plus co-author) at lines 141-149 `.claude/hooks/tests/test-git-messages.ts`.
- `improve: 'improvement'` map entries live in both `PREFIX_TO_CATEGORY` copies — `.claude/hooks/validation/validate-spec-path.ts` (line 17) and `.claude/hooks/infrastructure/skill-registry.ts` (line 70), the latter with `SKILL_NAME_PATTERN` (line 63) and both path regexes (lines 109, 111).
- The rule-pack bindings are exactly two: `SKILL.md:44` and `kit/quickref.md:8`; the other `improvement` hits in that skill (`SKILL.md:316`, `kit/qa-report.md:58,63`) are prose-only and fall under the plan's allowed criteria `.claude/skills/test-audit-deliverable/SKILL.md`.
- `hooks:verify` subsumes `hooks:typecheck`: `hooks:verify:core` chains `hooks:typecheck && hooks:typecheck:state-fixtures && hooks:selftest && hooks:parity && hooks:verify-libraries && hooks:verify-mojibake && test:image-prop-wiring` `package.json` (line 84). The three-gate acceptance list stays as approved, but execution can use `hooks:typecheck` alone as the cheap mid-pass smoke check and defer the full chain to the end.
- `hooks:verify-libraries` (`scan-context-loading.ts`) runs inside `hooks:verify` `package.json` (line 79), so deleting `libraries/rules/improvement.md` and removing its two bindings must land in the same commit or the intermediate tree fails the library scan.

# Recommended Direction

Execute via `implement-issue` in the managed issue worktree, in this order:

1. **B first (hook code + tests, one commit).** Code and its pinning tests must move together or `hooks:selftest` fails between commits. Includes union narrowing in `git-messages.ts`, all nine hook files, deletion of the `improve-* => refactor/` case, and the fixture retarget. Retarget the `with summary` fixture to `skill: 'dev-optimize-queries'` expecting `feat: optimize database queries` — `dev-` is a live prefix whose commit type is pinned by `resolveCommitType` line 188 `.claude/hooks/infrastructure/git-messages.ts`; summary and co-author assertions keep their current shape. Run `hooks:typecheck` here as the union-narrowing smoke check.
2. **C (schemas, one commit).** Seven pattern sites across the four schema files. No runtime consumer re-validates existing artifacts at rest, and no `improve-*` artifact exists on disk (planning-confirmed absence), so this commit is independent of B.
3. **A (contract docs + registries, one commit).** Category row, naming row, root `CLAUDE.md`, `creating-components.md`, delete `principles-improve.md`, drop its `reference-index.md` row in the same commit (the index row and the file must move together to keep the grounding index honest).
4. **D (authoring templates + category surfaces + rule pack, one commit).** All meta-create/meta-update/blueprint surfaces, `_template/SKILL.md`, `agents/README.md`, and the rule-pack deletion with both unbindings in this same commit (library-scan coupling above).
5. **Verification pass.** `bun run hooks:verify`, `bun run framework:verify` (which also re-runs the guard chain), then the residue scan.

Residue scan mechanics (making the plan's criteria executable): run from repo root, excluding `issues/`,

- `rg -n --hidden -g '!issues/**' -g '!.git/**' '\bimprove-' .` — must return only the classified prose exceptions (expected: zero hits, since the fake examples die with their rows).
- `rg -n --hidden -g '!issues/**' -g '!.git/**' 'improvement' .` — every hit must classify as allowed prose per the plan's criteria; record the surviving list in `implementation/plan.md`'s rollout notes.
- `rg -n 'principles-improve|\.spec/improvement' .` with the same excludes — must be zero.

The classified-exception record belongs in the execution brief, not scattered in commit messages.

# Risks

- **Intermediate broken trees.** If the rule-pack file deletion and its bindings split across commits, `hooks:verify-libraries` fails on the intermediate tree `package.json` (line 79). Mitigation: coupling rule in workstream D; same coupling for `principles-improve.md` + its index row in A.
- **Line drift is already proven** (twice in two days per planning). All edits locate by token/symbol; the line numbers above are this-pass confirmations, not edit instructions.
- **Hidden prefix-set assertions in tests.** The plan's sweep item (checklist B-tests) is the mitigation; the sweep is a bounded `rg 'improve' .claude/hooks/tests/` classification, not a broad scan.
- **`framework:verify` breadth.** It wraps a root-state guard plus `framework:verify:core` `package.json` (line 70); if it fails on something unrelated to this leaf, the failure must be triaged before merge, not waived — record any such finding in the execution brief rather than expanding scope.

# Simpler Alternative

One single squashed commit for all four workstreams. Rejected as the primary path only for reviewability: per-workstream commits give `check-issue` a layer-by-layer diff at zero extra cost. If the operator prefers a single commit, nothing in the ordering above breaks — the coupling constraints (rule pack + bindings, principles file + index row, code + tests) are trivially satisfied inside one commit.

# Checklist

- [ ] Enter the issue worktree via `implement-issue`; all edits there, consult artifacts stay in the control root.
- [ ] Workstream B commit: nine hook files + `test-git-messages.ts` surgery (delete 48-50 case, retarget 141-149 fixture to `dev-optimize-queries`/`feat:`), union narrowing; `bun run hooks:typecheck` green before commit.
- [ ] Workstream C commit: seven schema pattern sites across four files.
- [ ] Workstream A commit: four registry docs edited; `principles-improve.md` deleted with its `reference-index.md` row.
- [ ] Workstream D commit: six authoring-template surfaces, `skill-gap-analysis.md`, `agents/README.md`, rule pack deleted with both bindings removed.
- [ ] Bounded test sweep: `rg 'improve' .claude/hooks/tests/` — classify every hit against the plan's blocking/allowed criteria.
- [ ] `bun run hooks:verify` green.
- [ ] `bun run framework:verify` green.
- [ ] Residue scan commands above return zero blocking hits; allowed prose hits recorded in the execution brief.
- [ ] Preservation check: `git diff` shows only removed tokens/rows on every multi-entry surface (other alternation members, map entries, and rows byte-identical).

## Rebuttal Addendum

Codex's independent position and mine describe the same execution: four workstreams, symbol/token-based edit location, union narrowing with the branch deletions, both rule-pack bindings removed with the file, no new abstractions, three gates. Three points of divergence, one of which I concede outright:

1. **Fixture retarget target — concede to Codex.** Codex retargets the `with summary` fixture to `meta-*` => `chore`; I proposed `dev-optimize-queries` => `feat`. Both are live mappings (`meta-` => `'chore'` at the same `resolveCommitType` branch as `admin-`), but Codex's choice is better: `meta` is the category that absorbs framework-improvement semantics, so the retargeted fixture is self-documenting about where the old `improve-perf` example went `.claude/hooks/infrastructure/git-messages.ts`. Adopt `meta-*` => `chore` (e.g. `meta-optimize-queries`).
2. **Pre-synthesis `plan.md` rewrite — push back.** Codex's checklist opens with "Rewrite `implementation/plan.md` from the approved planning decision before implementation synthesis." That inserts an extra migration step the workflow does not have: the synthesis pass itself is what replaces the scaffold with the merged execution brief, using both positions plus both rebuttals as input. A pre-synthesis rewrite would either duplicate that work or bias the synthesis toward one consultant's framing. The scaffold staying pending during `I-draft` is the normal state, not drift; Codex's underlying concern (execution must not start against a scaffold) is already guaranteed by the `I-synth` -> `I-ready` approval gate.
3. **Commit shape and gate ordering — minor, either works.** Codex plans one implementation patch with the structural scan before the gates; I proposed per-workstream commits with an early `hooks:typecheck` smoke and gates before the final scan. The coupling constraints (code+tests together, rule pack+bindings together, principles file+index row together) are satisfied under both shapes. I still prefer per-workstream commits for `check-issue` diff readability, but this is a reviewability preference, not a correctness fork — synthesis can pick either without risk. One small correction to Codex's verification list either way: `hooks:verify` already chains `hooks:typecheck` inside `hooks:verify:core`, so listing typecheck as a separate final gate is redundant (harmless, but the execution brief should present typecheck as the mid-pass smoke check and the chain as the final gate) `package.json`.

No other disagreements; Codex's risk list and preservation posture match mine.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; independent position pending.
- 2026-07-19: Independent implementation position written from the approved planning brief; live-surface confirmations for git-messages.ts, test-git-messages.ts, validate-spec-path.ts, skill-registry.ts, test-audit-deliverable bindings, and package.json gate composition performed in this pass.
- 2026-07-19: Rebuttal round 1 written against Codex's independent implementation position; conceded the meta-* fixture retarget, pushed back on a pre-synthesis plan rewrite, flagged commit-shape/gate-ordering as a non-blocking preference.
