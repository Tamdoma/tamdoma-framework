# Brief 4 (U4): partner.yaml name binding at the Write boundary

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/placeholder-binding-scope-u4`
Base: leaf HEAD after wave 1 lands (`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062`).

## 1. Goal

Plan D5: `.spec/shared/infrastructure/partner.yaml` `name` is a declared required binding owned by `admin-activate-partner` (`SKILL.md` schema at its Input Validation section: lowercase slug `/^[a-z0-9][a-z0-9-]{1,39}$/`, not `master`). HEAD has no write-time check; add one at the Write boundary.

## 2. Acceptance criteria

1. New `.claude/hooks/validation/validate-partner-identity.ts` exporting `validatePartnerIdentity(filePath: string, content: string): { allowed: boolean; message: string }` — same result shape and `normalizeRepoRelative` path match as `validate-deploy-accounts.ts` (copy that module's structure).
   - Non-registry paths → `{ allowed: true }`.
   - Invalid YAML → blocked.
   - `name` absent → blocked naming `name` (unresolved binding).
   - `name` failing `/^[a-z0-9][a-z0-9-]{1,39}$/` or equal to `master`, or a bracket token like `[Client Name]` → blocked naming `name`.
   - `name` a valid slug → allowed. Quoted wording elsewhere in the file → allowed (no lexical scan).
2. `.claude/hooks/index.ts`: call it in `validatePathStateAndBatch` immediately after `validateDeployAccounts` with hook id `partner-identity`, same push/return pattern (unprofiled, like deploy-accounts). Update the header comment's numbered list if it claims a sequence the change affects.
3. New test file `.claude/hooks/tests/validate-partner-identity.test.ts` covering criterion 1 (negative cases name `name`; positive valid slug; non-registry path allowed).
4. `.claude/hooks/tests/hook-syntax.test.ts`: add `validation/validate-partner-identity.ts` to `CRITICAL_HOOKS` and `EXPECTED_EXPORTS` (`['validatePartnerIdentity']`).
5. `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json`: one stdin Write case — `.spec/shared/infrastructure/partner.yaml` with `name: "[Client Name]"` → `exitCode: 2` naming `name`; one with `name: mdc` → `exitCode: 0`.
6. `bun test --isolate ./.claude/hooks/tests` green.

## 3. Read-first

- `.claude/hooks/validation/validate-deploy-accounts.ts` — structure to copy.
- `.claude/hooks/index.ts` — `validatePathStateAndBatch` wiring point.
- `.claude/skills/admin-activate-partner/SKILL.md` — `name` schema and `master` reservation.
- `.claude/hooks/tests/hook-syntax.test.ts`, `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json`, `.claude/hooks/tests/harness/run-hook.ts`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths:
- New: `.claude/hooks/validation/validate-partner-identity.ts`
- New: `.claude/hooks/tests/validate-partner-identity.test.ts`
- Edit: `.claude/hooks/index.ts` (import + call in `validatePathStateAndBatch`)
- Edit: `.claude/hooks/tests/hook-syntax.test.ts` (two entries)
- Edit: `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json` (two cases)

Interface: `validatePartnerIdentity(filePath, content): { allowed: boolean; message: string }`; registry path constant `.spec/shared/infrastructure/partner.yaml`; `load as loadYaml` from `js-yaml`.

## 5. Do-not

- Do not validate `_schema_version` or field-count exclusivity — the skill doc owns the doc schema; this check covers the declared `name` binding only.
- Do not touch `validate-spec-path.ts`, other validators, or files owned by wave-1 units (hook-syntax.test.ts is in your scope as listed).
- Do not profile-gate the check (deploy-accounts runs unprofiled; match that).
- Commits changing existing test-matched files end with `Test-Change: <path> <reason>` trailers; new test files and new fixture cases still take the trailer noting added cases only.
- Scope conflicts return as mismatch with evidence.

## 6. Ordered steps

1. `bun install` in the worktree if needed.
2. Write `validate-partner-identity.test.ts` cases → `bun test --isolate ./.claude/hooks/tests/validate-partner-identity.test.ts` red.
3. Implement the validator, wire `index.ts`, add hook-syntax entries, add the two fixture cases.
4. `bun test --isolate ./.claude/hooks/tests` → green.
5. Section-7 command.
6. Commit on the leaf branch with `Test-Change:` trailers.

Advisory size: ~5 files, under 25 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when

All criteria green, pasted results, commit SHA reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
