# Repair brief 1: review findings F1–F3 (A) + F1–F3 (B)

## 1. Goal

Repair the six concrete defects from review-A.md and review-B.md without weakening any criterion. Read both review files in the leaf dir first.

## 2. Acceptance criteria

1. **A-F1**: `dev-lens-connector` SKILL.md `routes:` map gains routes so every `COMMAND_OWNERS` subroutine is reachable: add `resolve: [connectors/resolve]`, `pull: [connectors/pull]`, `verify-closures: [connectors/verify-closures]` (verify those subroutine files exist under `subroutines/connectors/`). Update the recorded limitation in `plan.md` (leaf dir) and `implementation/report.md`: direct-mode handoffs still resolve `default`, but every command now has a nameable route.
2. **A-F2**: `pretool-web-surface.ts` line ~32 `exitBlock()` → `exitBlock(formatResult(result))` (`formatResult` already imported).
3. **B-F1**: Restore the deleted `outputs_written` declarations verbatim in `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` (`seo/<site-slug>/backlink-pulls/<run_id>/` + `.../manifest.json`) and `whole-skill-analysis.md` (`findings.json`, `report-team.md`, `report-client.md` under the same run root). Get the exact original text via `git show a0a87fb8f3b5ea84efe91636503cd30ae62b98de:<path>`. If restoring breaks `test-blueprint-output-declarations.ts`, extend `AUTHORIZED_SKIPS` for those phases with a reason — do not re-delete declarations.
4. **B-F2**: `pretool-skill.ts` mkdir loop must skip any target whose resolved path escapes the repo root: resolve via `resolveRepoPathField`, then `path.relative(repoRoot(), resolved)` — skip + `emit('WARN', ...)` when it starts with `..` or is absolute. `repoRoot` is exported from `../infrastructure/paths`.
5. **B-F3**: `.claude/schemas/extension.schema.yaml` phase field `subroutines` → `route` (string, optional), mirroring `blueprint.schema.yaml` wording. Leave `contributions[].subroutines` — `coerceContribution` still parses it (pre-existing dead surface, not this leaf).
6. **A-N1**: reject `outputs.ownership` in `validateHandoffEnvelope` with `handoff-ownership-removed: outputs.ownership is no longer carried; ownership resolves from the route's outputs_written contracts` — consistent with the other removed-field errors. Grep fixtures/tests for `ownership` first; update any fixture that carries it.
7. **A-N3**: `path-security.ts` `isDeliverableKey` — remove the `deliverable_path` branch and fix the error message that names it.
8. **A-N2/N4, B-N2/N3**: record the `cross-entry-ownership-conflict` demotion (validation error → promotion-time warning) and correct the report's blueprint-conversion claim in `implementation/report.md`; remove the two stale `KNOWN_MANIFEST_DEFECTS` entries (`test-audit-backlink-portfolio/phases/whole-skill-setup`, `whole-skill-analysis`) from `test-input-manifest-vocabulary.ts` if the test still passes without them — if it fails, leave them and say why.
9. **B-N1**: fix the doubled colon in the `phase-route-unknown` message (`routes: (declared:` → `routes (declared:`).

## 3. Read-first list

- `../review-A.md`, `../review-B.md` (leaf dir)
- `.claude/hooks/pretool/pretool-web-surface.ts`, `pretool-skill.ts`
- `.claude/skills/dev-lens-connector/SKILL.md` routes block; `subroutines/connectors/` listing
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` `COMMAND_OWNERS`
- `.claude/hooks/infrastructure/path-security.ts` `isDeliverableKey`
- `.claude/schemas/extension.schema.yaml` phase fields
- `.claude/hooks/validation/validate-handoff-schema.ts` `validateHandoffEnvelope`
- ponytail.md in the implement-issue skill folder

## 5. Do-not

- Do not weaken or delete tests; extend `AUTHORIZED_SKIPS` only with a written reason.
- Do not touch `contributions[].subroutines`, blueprint `subroutines:` lists, or `pretool-agent.ts`/`posttool-agent.ts` deletion.
- Do not run `test-checkpoint-gate-integration.ts` — it mutates the worktree git state.
- Mismatch → return evidence to B.

## 6. Ordered steps

1. A-F2 + B-F2 (hooks). 2. A-F1 routes + limitation wording. 3. B-F1 restore declarations, run `test-blueprint-output-declarations.ts`. 4. B-F3 schema. 5. A-N1 rejection + fixture sweep. 6. A-N3 + B-N1 messages. 7. Nits + report updates.

Advisory: ~10 files, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de`. Plus `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-blueprint-output-declarations.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts` (run each file separately).

## 8. Done-when, evidence and report

All criteria verified; commands green. Write report to `implementation/report-fix-1.md`:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
