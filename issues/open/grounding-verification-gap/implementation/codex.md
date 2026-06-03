# Position

Codex's implementation position is that this should be executed as one acceptance-coupled grounding-contract repair, not as independent partial fixes. The live issue state is `I-draft`, the planning decision is synthesized, and the implementation brief is still a skeleton; so the first implementation-synthesis duty is to rewrite `implementation/plan.md` from the planning decision before execution, not to treat the skeleton as execution-ready.

The narrowest safe implementation is:

1. Update the shared grounding contract text in the six substantive issue lifecycle skills across both runtimes.
2. Add `grounding.surfaces?: string[]` to the local lifecycle parser and self-test lane.
3. Populate this repo's `issues/config.yaml` with repo-local always-verify surfaces.
4. Align `.claude/docs/llm-context.md` vocabulary so "grounding" and "verification" stop colliding.

That order matches the planning dependencies: WS6 and WS3 define the vocabulary and config surface first; WS1 and WS2 then consume those concepts in the skills; WS5 lands in the same shared grounding-contract text. The framework docs explicitly define config-grounded issue skills as reading `issues/config.yaml`, with configured `index` and `docs` currently supplying grounding surfaces, so the parser/config change is the right local primitive to reshape rather than inventing a parallel registry (`.claude/docs/llm-context.md`). The lifecycle module is also the registered durable law/config surface that verification-safe self-tests may exercise without reading mutable live issue data (`.claude/docs/framework-overview.md`).

# Recommended Direction

Implement the planning decision directly, with one important execution guard: do not use the current `implementation/plan.md` skeleton as the final execution checklist. The implementation synthesis should first replace that skeleton with an execution-grade brief derived from `planning/plan.md`, then move to `I-ready` only after both implementation consultant files and rebuttals are complete.

Recommended work order:

1. **Lifecycle parser and config first.** Add `surfaces?: string[]` to `IssuesGroundingPaths`, parse it with the same typed boundary style as `docs`, widen the missing-field predicate to include `surfaces`, reject `surfaces: []`, and preserve `grounding: none`, docs-only configs, `{}` hard-fail, and current present-but-malformed hard errors (`issues/.scripts/lifecycle.ts`). Then add repo-local surfaces to `issues/config.yaml`.
2. **Self-tests in the same parser lane.** Extend `fixtureConfigYaml` and `runSelfTest()` with surfaces-only, index/docs/surfaces, empty-surfaces failure, `{}` failure, docs-only, and `none` cases. This keeps verification in the existing fixture-only lifecycle self-test lane (`issues/.scripts/lifecycle.ts`; `.claude/docs/framework-overview.md`).
3. **Shared skill text next.** Replace the docs-only `Grounding:` footer exclusion rule in `consult-issue`, `seed-issue`, `check-issue`, `implement-issue`, `explain-issue`, and `merge-issue` under both `~/.claude/skills/` and `~/.codex/skills/`. Use one canonical wording block so the only legitimate differences remain consultant identity and runtime-specific paths.
4. **Seed import rule inside consult-issue.** Add the import-time anchor re-verification step to both consult-issue skill copies. It should require inherited seed anchors to be re-resolved against live surfaces and recorded as confirmed/diverged in `## Doc/Code Tensions` before the canonical planning brief is trusted.
5. **Vocabulary alignment.** Update `.claude/docs/llm-context.md` so configured docs are entry points, not the boundary of grounding, and define verification as the live-surface check that produces confirmed/diverged outcomes.
6. **Targeted comparison and verification last.** Use `rg` to prove the old exclusion sentence is gone from all twelve substantive skill files and the new footer/tag contract is present. Run `bun issues/.scripts/lifecycle.ts --self-test`.

I would not add a new schema file, a separate verifier command, or a framework:verify hook for this issue. The planning brief explicitly keeps live `issues/open/` out of `framework:verify`, and the existing parser plus skill text are enough to satisfy the acceptance criteria (`.claude/docs/framework-overview.md`).

# Risks

- **Skeleton brief risk.** `implementation/plan.md` is still marked "not execution-ready." Implementation synthesis must normalize it before execution or the workflow could appear approved while the canonical execution contract is empty.
- **Home-directory write risk.** The main behavioral contract lives in global skills under `~/.claude/skills/` and `~/.codex/skills/`, not just repo files. Missing one runtime or one skill would leave the grounding contract split.
- **Text drift risk.** The footer rule appears as repeated prose across twelve substantive files. Hand-editing near-identical paragraphs can create small semantic differences; use targeted search after edits.
- **Overreach risk.** The planning decision leaves grill posture, lifecycle CLI `transition` divergence, absent grill-lineage sibling, and `index: ""` out of scope. Implementation should not fold them in while touching nearby text.
- **Parser compatibility risk.** `IssuesGroundingPaths` currently has only `index` and `docs`. The new field is low-risk because it is optional and parsed at the same boundary, but self-tests should lock the exact allowed and rejected shapes before execution is considered complete (`issues/.scripts/lifecycle.ts`).

# Simpler Alternative

The only acceptable fallback is WS1 plus WS2 plus WS5 skill-text changes without WS3, and only if implementation discovers a real `parseGrounding` consumer break that was not visible in the current scan. I do not recommend that path now because the planning acceptance criteria explicitly require `grounding.surfaces` round-trip behavior, and the current parser has a small, direct extension point (`issues/.scripts/lifecycle.ts`).

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis from the synthesized `planning/plan.md`; do not execute from the current skeleton.
- [ ] In `issues/.scripts/lifecycle.ts`, add `surfaces?: string[]` to `IssuesGroundingPaths`.
- [ ] In `parseGrounding`, parse `surfaces` as a string array at the config boundary.
- [ ] Widen the absent-field check to `index === undefined && docs === undefined && surfaces === undefined`.
- [ ] Add a `surfaces.length === 0` hard error mirroring the existing `docs` empty-array guard.
- [ ] Preserve `grounding: none`, docs-only configs, `{}` hard-fail, missing-grounding hard-fail, and present-but-malformed hard-error behavior.
- [ ] Add self-test coverage for `none`, docs-only, surfaces-only, index/docs/surfaces, `{ surfaces: [] }` hard-fail, and `{}` hard-fail.
- [ ] Add repo-local `grounding.surfaces` entries to `issues/config.yaml`: `issues/.scripts/lifecycle.ts` and `issues/config.yaml`.
- [ ] Replace the docs-only footer-exclusion rule in `~/.claude/skills/{consult,seed,check,implement,explain,merge}-issue/SKILL.md`.
- [ ] Mirror the same replacement in `~/.codex/skills/{consult,seed,check,implement,explain,merge}-issue/SKILL.md`.
- [ ] Ensure the new `Grounding:` rule permits configured entry docs, live framework code, framework markdown, and configured `surfaces`, each tagged `(read)`, `(confirmed)`, or `(diverged)`.
- [ ] Ensure the binding proof remains in `## Doc/Code Tensions`, with per-contract confirmed/diverged detail against named live paths.
- [ ] Add consult-issue import-flow text requiring seed framework anchors to be re-verified before import trust.
- [ ] Update `.claude/docs/llm-context.md` vocabulary: grounding = files actually read; verification = live-surface contract check with confirmed/diverged result.
- [ ] Record index completeness as `complete`, `partial: <omitted area and reason>`, or `not consulted`; do not make line count contractual.
- [ ] Verify old exclusion text is absent from all twelve substantive skill files with `rg`.
- [ ] Verify the new footer/tag wording is present in all twelve substantive skill files with `rg`.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Do not change grill posture, lifecycle `transition` CLI behavior, absent grill-lineage sibling references, consuming app files, or `index: ""` handling.

## Rebuttal Addendum

Claude's independent implementation position is strong on the part my first pass understated: the largest practical risk is not the parser change, it is the unversioned twelve-file skill mirror. I agree with that weighting. `parseGrounding` is a small local boundary extension with an existing fixture-only `--self-test` lane; the skill text is repeated across `~/.claude/skills/` and `~/.codex/skills/`, outside this repo's normal git safety net. Implementation synthesis should therefore treat mirror verification as a first-class acceptance gate, not as a cleanup check.

I would keep the same overall scope from my independent position, but adjust the execution order in three ways:

1. Prove WS3 before broad prose edits. Add `surfaces?: string[]`, the widened absent-field predicate, the empty-surfaces hard error, and self-test coverage first, then run `bun issues/.scripts/lifecycle.ts --self-test` before touching the twelve skill files. This front-loads the only locked contingency from planning: if a hidden parser consumer break exists, it appears while the dirty set is still small.
2. Parse the real `issues/config.yaml` after adding repo-local `grounding.surfaces`. Claude is right that fixture self-tests do not prove the live config edit is valid for every issue skill invocation. The synthesis checklist should include a direct `parseIssuesConfig` check against the real file, in addition to `--self-test`.
3. Move WS6 vocabulary before WS1 wording. My first pass put `.claude/docs/llm-context.md` alignment after the shared skill text. Claude's order is better: define grounding versus verification before writing the footer contract that uses those terms. That avoids the skills pointing at vocabulary that is still stale.

I also agree with folding WS5 into the same canonical skill-text replacement pass as WS1. The old footer format sentence, the live-code exclusion sentence, stale inline `Grounding:` examples, and the index-completeness rule should be updated in one traversal of the twelve substantive skill files. Touching those files twice only increases mirror drift risk.

The one place I would phrase the implementation guard more narrowly than Claude is "byte-identical" verification. The shared grounding/footer block should be byte-identical where it carries no role or runtime-specific token, but the final acceptance gate should be expressed as targeted equality over the shared block plus old/new occurrence counts, not whole-file identity. Whole-file identity would be wrong because the surrounding skill files legitimately differ by skill role, workflow steps, and consultant identity.

I would adopt Claude's additional checks into the synthesis plan:

- Confirm the old exclusion sentence is absent from all twelve substantive skill files.
- Confirm the new shared footer/tag contract is present in all twelve substantive skill files.
- Confirm stale example footer lines, especially consult-issue import/materialization wording, no longer contradict the new single-line `Grounding:` rule.
- Confirm whether any existing typecheck covers `issues/.scripts/lifecycle.ts`; if none does, record `--self-test` plus review of the typed parser edit as the available gate instead of inventing a new verifier.

No scope expansion follows from this rebuttal. Grill posture, lifecycle `transition` CLI divergence, absent grill-lineage sibling references, consuming app files, `framework:verify` over live `issues/open/`, and the pre-existing `index: ""` soft spot remain out of scope.

## Addendum Log

- 2026-06-03 - Scaffold created during seed import from `issues/open/grounding-verification-gap.md`.
- 2026-06-03 - Wrote Codex independent implementation position from the implementation skeleton, synthesized planning decision, configured grounding docs, and live lifecycle/parser surfaces; did not read Claude's implementation position.
- 2026-06-03 - Wrote Codex implementation rebuttal after reading Claude's independent implementation position only; adopted the WS3-first proof order, live-config parse gate, WS6-before-WS1 ordering, and stronger twelve-file mirror verification.
