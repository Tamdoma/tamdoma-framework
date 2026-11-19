# Brief 5: R1 evidence TTL resolves the schema default (check.fix, review A F1)

## 1. Goal

An attestation on a schema-valid network config that omits `strategy.audit_evidence_ttl_days` gets the config schema's own default window (30 days today) instead of halting `MISSING_INPUTS`. Plan decision D8, corrected 2026-11-19 (`plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/attested-dilutor-sources/attested-dilutor-sources/`), and the finding `review-A.md` F1 in the same folder.

## 2. Acceptance criteria

1. `satelliteConfigSchemaDefault(field)` in `satellite-ledger.ts` accepts a dotted path (`'strategy.audit_evidence_ttl_days'`). It walks `properties` one segment at a time and returns that node's `default`. A plain top-level name behaves exactly as before. The existing caller `audit-core.ts:333` is unchanged.
2. `attestationTtlDays(config)` in `audit-core.ts`:
   - When `config.strategy?.audit_evidence_ttl_days` is `undefined`, it uses `satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days').value`.
   - It throws `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')` when the resolved value is not a positive integer. That covers a present 0 or 1.5, and a schema without the default.
   - The number 30 appears nowhere in TS.
3. The subroutine doc line in `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` that names `strategy.audit_evidence_ttl_days` says an omitted value uses the config schema's default.
4. Planned tests pass: `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`, all cases, including the new "an omitted audit_evidence_ttl_days uses the config schema default" and "a present audit_evidence_ttl_days that is not a positive integer halts MISSING_INPUTS". Do not edit tests.

## 3. Read first

- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:341-356`: `satelliteConfigSchemaDefault` and its "one default definition" comment.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:320-340`: `resolveOverlapThreshold`, the existing schema-default pattern. Also `:1224-1228`: `attestationTtlDays`.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:200-230`: the `strategy` node.
- The test file above: the two cases named in criterion 4.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Changes and interfaces

- `satelliteConfigSchemaDefault`: same signature and return type. The body reduces `field.split('.')` over `node.properties?.[segment]`. Widen the local schema type cast to a recursive `{ properties?: Record<string, Node>; default?: unknown; const?: unknown }`.
- `attestationTtlDays`: a single expression for the resolved value, then the existing positive-integer check.
- Doc: one clause.

Owned paths: `satellite-ledger.ts`, `audit-core.ts` and `check-dilutor-liveness.md`. Must land first: A's test commit `a85c5db6b` (on your base). Shared test resource: none. Worktree created at commit: a85c5db6ba308f1a10107a0adadd6add7ca3c5c3 (worktree /home/ivan/.akrogon/worktrees/framework/attested-dilutor-sources-r1).

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Tests are locked. Return a mismatch with output instead.
- Do not copy the default number into TS, and do not turn on Ajv `useDefaults`. There is one default definition (the repo rule at `satellite-ledger.ts:341`), and `useDefaults` would change every config reader.
- Do not touch `resolve-gate.ts`. It is outside this leaf (review A N2).
- Never run any `git stash` subcommand. Set work aside with a WIP commit, then `git reset --soft <creation commit>` and make the one returned commit.
- Never stop a process by pattern.

Reasons and exceptions restated: tests are locked (exception: none), one default definition (exception: none), resolve-gate is out of scope (exception: a revised brief), and the stash is shared (exception: none).

## 6. Steps

1. Run `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `satelliteConfigSchemaDefault` (criterion 1).
3. Edit `attestationTtlDays` (criterion 2).
4. Edit the doc clause (criterion 3).
5. Run the commands below. Commit once.

Advisory size: 3 files, under 8 turns.

## 7. Commands

- `akrogon run-check --name r1-audit -- bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`. All cases must pass.
- `akrogon run-check --name r1-typecheck -- bun run skills:typecheck`. Must be clean.

## 8. Done when, evidence and report

Every criterion holds. Paste the `check` lines and a short excerpt. Commit message: `fix(audit-dilutor-liveness): an omitted evidence TTL resolves the config schema default`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
