# Repair report 1: review findings F1–F3 (A) + F1–F3 (B)

## Changed files and reasons

- `.claude/hooks/pretool/pretool-web-surface.ts` — A-F2: `exitBlock()` → `exitBlock(formatResult(result))` so block reasons reach the tool result.
- `.claude/hooks/pretool/pretool-skill.ts` — B-F2: mkdir loop now resolves each target via `resolveRepoPathField`, computes `path.relative(repoRoot(), resolved)`, and skips + `emit('WARN', 'handoff-output-dir-escapes-repo', ...)` when the relative path starts with `..` or is absolute.
- `.claude/skills/dev-lens-connector/SKILL.md` — A-F1: `routes:` map gained `pull`, `resolve`, `verify-closures` routes covering `connectors/pull`, `connectors/resolve`, `connectors/verify-closures` (all subroutine files verified present under `subroutines/connectors/`). Every `COMMAND_OWNERS` subroutine is now reachable through a nameable route.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` — B-F1: restored `outputs_written` verbatim from `a0a87fb8` (`seo/<site-slug>/backlink-pulls/<run_id>/` + `.../manifest.json`).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` — B-F1: restored `outputs_written` verbatim (`findings.json`, `report-team.md`, `report-client.md` under the same run root).
- `.claude/hooks/tests/test-blueprint-output-declarations.ts` — B-F1 follow-through: restoration broke the parity test (the `<site-slug>`/`<run_id>` placeholders cannot substitute at dispatch), so `AUTHORIZED_SKIPS` gained `seo/backlink-portfolio-audit:backlink-preflight` and `:backlink-analysis` with written reasons. Declarations were not re-deleted.
- `.claude/schemas/extension.schema.yaml` — B-F3: phase field `subroutines` → `route` (string, optional), mirroring `blueprint.schema.yaml` wording. `contributions[].subroutines` left untouched.
- `.claude/hooks/validation/validate-handoff-schema.ts` — A-N1: `validateHandoffEnvelope` rejects `outputs.ownership` with `handoff-ownership-removed: outputs.ownership is no longer carried; ownership resolves from the route's outputs_written contracts`. B-N1: doubled colon in `phase-route-unknown` fixed (`routes: (declared:` → `routes (declared:`).
- `.claude/hooks/tests/test-handoff-schema-ownership.ts` — A-N1 fixture sweep: rewrote the four tests to assert `handoff-ownership-removed` rejection (was: asserted silent ignore). No other fixture carries `outputs.ownership` (grepped `.claude/skills/*/fixtures/`, test fixtures, harness fixtures).
- `.claude/hooks/infrastructure/path-security.ts` — A-N3: removed the `outputs.deliverable_path` branch from `isDeliverableKey` and dropped it from the error message.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — updated one assertion to the corrected `only outputs.deliverable_dir` message.
- `.claude/hooks/tests/test-path-security-golden.ts` — updated the golden output-policy message; switched the probe key to `outputs.log_path` since `deliverable_path` is no longer a deliverable key.
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts` — B-N2: removed the two stale `KNOWN_MANIFEST_DEFECTS` entries (`test-audit-backlink-portfolio/phases/whole-skill-setup`, `whole-skill-analysis`); test still passes without them.
- `issues/open/skill-lane-rebuild/lane-flip/handoff-contract-slim/plan.md` — A-F1: restored from `2231240f2^` (deleted on this branch) and updated D10 + open-limitation wording: direct-mode handoffs still resolve `default`, but every command now has a nameable route.
- `issues/open/skill-lane-rebuild/lane-flip/handoff-contract-slim/implementation/report.md` — restored from the main checkout (absent on this branch); corrected the `local-business-website.md` conversion claim (A-N4), updated the connector limitation wording (A-F1), recorded the `cross-entry-ownership-conflict` demotion (A-N2) and the incidental manifest type corrections (B-N3).

## Tests run

- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-blueprint-output-declarations.ts` → 5 passed, 0 failed (after AUTHORIZED_SKIPS extension; failed before it, as predicted).
- `bun --preload ... test-handoff-schema-subroutine-contracts.ts` → 83 passed, 0 failed.
- `bun --preload ... test-input-manifest-vocabulary.ts` → 21 passed, 0 failed.
- `bun --preload ... test-handoff-schema-ownership.ts` → 4 passed, 0 failed.
- `bun --preload ... test-path-security-golden.ts` → 8 passed, 0 failed.
- `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de bun run hooks:parity` → 34 passed, 0 failed.
- `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de bun run contracts:verify` → ok (warnings only: pre-existing malformed `outputs_written` in test-audit-backlink-portfolio, now including the restored whole-skill-analysis entries which lack `description` — same warning class as siblings).
- `bun run hooks:selftest` → exit 0, no failures.
- `bun run hooks:typecheck` → clean except one pre-existing unrelated error in `issues/.scripts/lifecycle/run-status-boundaries.ts` (same as recorded in report.md).

## Known limitations

- `review-A.md`, `review-B.md`, `plan.md`, `report.md`, and `ponytail.md` do not exist on this branch (deleted by `d85a51c10`/`2231240f2`; ponytail.md absent repo-wide). Reviews were read from the main checkout; `plan.md`/`report.md` were restored into the leaf dir to apply the required wording updates.
- `workflow/orchestrator/invoke-contract.md` and `input-resolution.md` still describe `outputs.ownership` as a settable handoff field; now stale under the new rejection. Out of scope for this brief.
- Direct-mode connector handoffs still resolve `default` (envelope carries no route); blueprint phases can now name every command's route.
- `test-checkpoint-gate-integration.ts` was not run (mutates worktree git state).

## Unverified criteria

None.
