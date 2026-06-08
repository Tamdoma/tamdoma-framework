# Position

The implementation should treat the planning decision as one payload-boundary change, not as two unrelated script moves. The critical path is: teach the lifecycle config about `grounding.indexed_scopes`, move the two genuinely portable helpers into `issues/.scripts/`, then update every consumer that imports, stamps, invokes, documents, or verifies those helper paths.

I would not start by editing `merge-issue` prose. The current code dependency runs the other way: `audit-reference-index-drift.ts` imports lifecycle from `../../../issues/.scripts/lifecycle`, carries `DEFAULT_SCOPES`, and hardcodes `.claude/docs/reference-index.md`; `classify-merged-issue-roots.ts` imports lifecycle from the same depth and otherwise has no framework vocabulary coupling (`.claude/workflow/scripts/audit-reference-index-drift.ts`; `.claude/workflow/scripts/classify-merged-issue-roots.ts`). The safest implementation order is therefore to make the repo-owned origin scripts correct first, then refresh the stamped payload and update skills against the final command paths.

The implementation plan should also tighten the "skip to LLM-native" boundary. The deterministic audit helper should not produce a success-shaped empty report when `grounding.indexed_scopes` is missing; the `merge-issue` skill should gate whether it invokes the helper, while the helper itself should require a usable index path and scopes whenever it is actually asked to audit without explicit `--scope` overrides. That keeps the planning decision's opt-in behavior while preserving this repo's no-silent-fallback style (`issues/.scripts/lifecycle.ts`; `~/.codex/skills/merge-issue/SKILL.md`).

# Recommended Direction

Implement in six small commits or work chunks, each with its own verification:

1. Extend `IssuesGroundingPaths` with `indexed_scopes?: string[]`, parse it in `parseGrounding`, reject an empty list, and reject `indexed_scopes` without `index`. Add self-test coverage for valid index+scopes, index-only, scopes-without-index, and empty scopes cases. The existing parser already treats empty arrays and malformed grounding as hard errors, so this follows local style instead of adding a new validation layer (`issues/.scripts/lifecycle.ts`).
2. Add this framework repo's current indexed scopes to `issues/config.yaml`. The list should mirror today's audit scope constants only in config, not in the promoted script (`issues/config.yaml`; `.claude/workflow/scripts/audit-reference-index-drift.ts`).
3. Move `audit-reference-index-drift.ts` and `classify-merged-issue-roots.ts` into `issues/.scripts/`, fix their lifecycle imports to `./lifecycle`, and fix `defaultRoot()` from three levels up to two levels up. Keep `auditReferenceIndexDriftFromInputs` pure and explicit; put config resolution at the CLI/worktree boundary (`.claude/workflow/scripts/audit-reference-index-drift.ts`; `.claude/workflow/scripts/classify-merged-issue-roots.ts`).
4. Leave `classify-merge-for-docs-review.ts` under `.claude/workflow/scripts/`, but repoint its type-only `DiffEntry` import to the promoted audit module. Its hardcoded `.claude/*` path prefixes are exactly why it should stay framework-internal (`.claude/workflow/scripts/classify-merge-for-docs-review.ts`).
5. Update payload and verification wiring: extend `PAYLOAD_FILES`, run promoted helper self-tests after copy in the stamped target, repoint `package.json`, and update `test-merge-docs-scripts.ts` imports plus path lists. The current payload refresh script copies only six files and self-tests only `lifecycle.ts`, so helper self-tests from the stamped path are necessary to catch depth/import mistakes (`.claude/workflow/scripts/refresh-init-issues-payload.ts`; `.claude/hooks/tests/test-merge-docs-scripts.ts`; `package.json`).
6. Update the two global `init-issues` stamp lists and the two global `merge-issue` copies. The init lists currently name only the six lifecycle scripts, and the merge skill still describes the audit and SWEEP helpers as optional `.claude/workflow/scripts/` helpers rather than payload-provided `issues/.scripts/` helpers (`~/.claude/skills/init-issues/SKILL.md`; `~/.codex/skills/init-issues/SKILL.md`; `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`).

For the CLI shape, I would keep `--scope` as an explicit override. Without `--scope`, the CLI should read `issues/config.yaml`, use `grounding.index` for the index path and `grounding.indexed_scopes` for scopes, and fail with a specific message if invoked in a config that cannot run the deterministic gate. The LLM-native fallback belongs in `merge-issue`'s decision to not call the helper when the opt-in config is absent, not inside the helper's output.

# Risks

The largest regression risk is a half-moved audit script: if `audit-reference-index-drift.ts` moves but `classify-merge-for-docs-review.ts`, `package.json`, or `test-merge-docs-scripts.ts` still import the old path, verification will fail at runtime rather than at parse time because these are Bun script imports (`.claude/workflow/scripts/classify-merge-for-docs-review.ts`; `.claude/hooks/tests/test-merge-docs-scripts.ts`; `package.json`).

The second risk is stamped-location drift. Byte identity alone proves copied content matches origin, but it does not prove the copied helper runs correctly from `~/.claude/skills/init-issues/payload/issues/.scripts/` or `~/.codex/skills/init-issues/payload/issues/.scripts/`; the refresh script currently only runs `lifecycle.ts --self-test` in those locations (`.claude/workflow/scripts/refresh-init-issues-payload.ts`).

The third risk is prose drift outside the repo. `docs:check-merge-recipe-coverage` checks both `merge-issue` copies, but nothing currently checks both `init-issues` Script Stamp Rules lists against `PAYLOAD_FILES`, so the implementation must include a manual verification line for those two lists unless a very small existing-test extension falls out naturally (`package.json`; `~/.claude/skills/init-issues/SKILL.md`; `~/.codex/skills/init-issues/SKILL.md`).

# Simpler Alternative

The only credible simpler alternative is to promote `classify-merged-issue-roots.ts` first and leave the audit for a later issue. I do not recommend it because the planning decision trigger requires both deterministic gates to be portable, and the audit's needed config addition is bounded to one parser field plus caller wiring. Keeping the audit behind `.claude/workflow/scripts/` would leave the core portability gap open.

# Checklist

- [ ] Add `grounding.indexed_scopes` to `IssuesGroundingPaths`, `parseGrounding`, fixture config, and lifecycle self-tests.
- [ ] Add this repo's indexed scopes to `issues/config.yaml`.
- [ ] Move `classify-merged-issue-roots.ts` into `issues/.scripts/`; fix import depth, `defaultRoot()`, tests, package references, and self-test invocation.
- [ ] Move `audit-reference-index-drift.ts` into `issues/.scripts/`; remove `DEFAULT_SCOPES` and `REFERENCE_INDEX_PATH` constants in favor of config-derived values at the CLI/worktree boundary.
- [ ] Preserve `auditReferenceIndexDriftFromInputs` as the pure testable core with explicit `referenceIndexContent`, diff entries, and scopes.
- [ ] Keep `--scope` as an explicit override path and make missing config-derived scopes a specific invocation error when the helper is called without overrides.
- [ ] Repoint `classify-merge-for-docs-review.ts`'s type-only `DiffEntry` import to the promoted audit module.
- [ ] Extend `PAYLOAD_FILES` and run both promoted helper self-tests from each stamped payload target after copy.
- [ ] Update `package.json`, `test-merge-docs-scripts.ts`, `check-merge-recipe-coverage` expectations only if filename-token coverage actually fails, and `.claude/docs/reference-index.md`.
- [ ] Update both global `init-issues` Script Stamp Rules lists.
- [ ] Update both global `merge-issue` copies to call `issues/.scripts/audit-reference-index-drift.ts` and `issues/.scripts/classify-merged-issue-roots.ts`, while preserving LLM-native behavior when the audit opt-in config is absent.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`, both promoted helper `--self-test` commands from origin, `bun run issues:refresh-init-payload`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run docs:check-merge-recipe-coverage`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- [ ] Manually verify both stamped payload trees contain byte-identical copies of `lifecycle.ts`, `audit-reference-index-drift.ts`, and `classify-merged-issue-roots.ts`, and both init-issues skill stamp lists name the same promoted helpers.

## Rebuttal Addendum

Claude's implementation position improves the execution brief in four concrete places, and I would adopt those refinements into synthesis.

First, the schema-first ordering is right. `lifecycle.ts` is already in the stamped payload list and the refresh script copies from `issues/.scripts/` into both global init-issues payload trees, so changing the grounding parser creates a payload re-stamp obligation before the moved audit can be trusted in consumer repos (`.claude/workflow/scripts/refresh-init-issues-payload.ts`). Claude's advice to add focused inline parser self-tests for `index` + `indexed_scopes`, `indexed_scopes` without `index`, and empty `indexed_scopes` is more precise than my original "fixture config" wording because it avoids perturbing all existing fixture assertions while still proving the new parser contract (`issues/.scripts/lifecycle.ts`).

Second, Claude is correct that the audit genericization needs its own config-resolution self-test. The current audit self-test parses a `grounding: none` fixture and exercises the pure drift classifier with explicit or default scopes; it does not prove that a real config carrying `grounding.index` and `grounding.indexed_scopes` resolves into the CLI/worktree audit path (`.claude/workflow/scripts/audit-reference-index-drift.ts`; `package.json`). That should become a named implementation requirement, not just an implied coverage item.

Third, I accept Claude's sharper relocation details for the hook regression file. The imports and the `readRepoFile` path lists must move, but the `.claude/workflow/...` strings that are deliberately fixture data should remain so the tests still exercise framework-path changes instead of accidentally weakening their scenarios (`.claude/hooks/tests/test-merge-docs-scripts.ts`).

Fourth, Claude's "clear all three scope-default sites" note should be carried verbatim into the synthesized checklist. `DEFAULT_SCOPES` currently feeds the pure function default, CLI option initialization, and parsed `--scope` fallback; missing any one of those leaves either a hidden `.claude/*` default or a split-brain config path (`.claude/workflow/scripts/audit-reference-index-drift.ts`).

The one place I would tighten Claude's wording is the fallback boundary. "Run the deterministic audit only when both are present, and otherwise exit to LLM-native" is correct for `merge-issue` as the caller, but it should not become success-shaped behavior inside the promoted helper. If `merge-issue` decides the audit opt-in is absent, it should not call the helper and should do the LLM-native check itself; if the helper is invoked without explicit `--scope` overrides and cannot resolve both the index and scopes from config, it should fail with a specific setup/invocation error. That preserves the planning decision's index-only validity while avoiding a deterministic helper that exits cleanly without doing the deterministic work (`issues/.scripts/lifecycle.ts`; `~/.codex/skills/merge-issue/SKILL.md`).

So my synthesis recommendation is: adopt Claude's schema-first ordering, new audit config-sourcing self-test, precise hook-test path guidance, and three-site default cleanup, while retaining Codex's caller-vs-helper split for LLM-native fallback ownership.

## Addendum Log

- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live grounding surfaces; peer implementation position intentionally not read.
- Codex rebuttal addendum written against Claude's independent implementation position; accepted the added verification precision and retained the stricter helper invocation boundary.
