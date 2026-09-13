# Plan: sanctioned-register

Debate is off (`debate: "no"`); synthesized directly from brief and locked design.

## Decisions

- **D1 — Register file.** `.spec/workspaces/<workspace>/sanctions.yaml` (falls back to `.spec/sanctions.yaml` when no workspace is active), hand-written only. Shape: `$schema: sanctions-v1`, `sanctions: [{rule_id, scope, authority, justification, date}]`. `scope` matching is exact-string or the literal `*` wildcard only — no globs, no prefix matching. Modeled on the impeccable-exceptions waiver semantics: findings are produced first, entries downgrade matches to WARN, nothing is suppressed.
- **D2 — Schema doc.** `.claude/skills/_shared/schemas/sanctions.md` with the same frontmatter/table format as `team-data.md` and `forms-config.md` (`name: sanctions-v1`, `type: schema`, version, description, field tables, full example).
- **D3 — Resolver.** `.claude/skills/_shared/libraries/sanctions-register/index.js`, plain CommonJS so node gate scripts can `require` it and bun can run it. Spec root resolution mirrors `repo-paths`: `TAMDOMA_TEST_SPEC_ROOT` env override, else walk-up for `.claude/workflow/orchestrator.md` → `<root>/.spec`. Workspace name read from `<specRoot>/orchestrator/state.md` frontmatter `workspace:` key. Missing register file → empty register (no sanctions). Malformed file → throw `SANCTIONS_REGISTER_INVALID` with the parse/shape detail. Exports `loadSanctions()` and `matchSanction(register, ruleId, scope)`. CLI mode for agent-executed gates: `node index.js check --rule-id <id> --scope <s>` prints `{matched, entry}` JSON; exit 2 on malformed register.
- **D4 — composition-coverage.** In `verify-composition-coverage.js`, after all violations are collected and before the report/exit block: load the register once, partition `violations` into sanctioned and unsanctioned. Only violations carrying an extractable `UPPER_SNAKE_CASE` code token are eligible (rule_id = code, scope = the `custom/<slug>` / `template/<type>` / `TS binding/<family>` prefix); free-text violations can never be sanctioned. Sanctioned violations move to `warnings` prefixed `[SANCTIONED <rule_id> <scope> — <authority>: <justification>]` and are recorded in `.render-coverage-report.json` under `sanctions.applied[]`. Malformed register pushes a violation (fail-closed).
- **D5 — test-verify.** `SKILL.md` gains a sanctions step between findings collection and verdict: for each finding, run the resolver CLI with `rule_id` = subroutine id (e.g. `verify/render-coverage`), `scope` = cited artifact path; matched findings downgrade to WARN citing the entry; `FAIL` verdict requires at least one unsanctioned finding. Subroutine files unchanged — the skill-level step governs every route.
- **D6 — impeccable audit.** (Post-rebase: upstream `247b6640f` deleted the subroutine; the consult now lives in `test-audit-design-impeccable/SKILL.md` Process step 8.) Step 8/9 extended: after the existing `impeccable-exceptions.md` waiver pass, consult the register (`rule_id` = impeccable rule id, `scope` = artifact path); matched hard-fail findings downgrade to WARN and are recorded under `sanctions` in `impeccable-audit.json` beside `waivers`. `RULE_SCHEMA_MISMATCH`, pass-2 HALTs, and `MISSING_INPUT` are hard contract errors and are never downgraded. Malformed register → `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: sanctions register invalid`. One checklist line added to `test-audit-design-impeccable/SKILL.md`. Existing per-skill waiver file stays untouched (migration is an explicit exclusion).
- **D7 — Precedence doc.** `.claude/workflow/orchestrator/verification.md` gains a short "Sanctions" section: a hard contract error always blocks; a matching register entry downgrades a gate finding to WARN citing the entry; absent an entry the gate default applies; no entry suppresses a finding; a malformed register fails validation.
- **D8 — Fixtures.** `.claude/skills/_shared/libraries/sanctions-register/scripts/verify-fixtures.js` (plain node, spawns the real gate): (a) temp spec root + minimal project producing one coded composition-coverage violation + matching entry → exit 0, WARN line cites the entry; (b) same project, no entry → exit 1; (c) malformed `sanctions.yaml` → non-zero with `SANCTIONS_REGISTER_INVALID`. Add `test:sanctions-register` script to `package.json` beside the sibling fixture tests.

## Read-first

- `issues/open/verification-semantics/sanctioned-register/brief.md`, `design.md`
- `.claude/skills/_shared/libraries/impeccable-design-contract/exceptions.md` and `fixtures/05-waived-finding/impeccable-exceptions.md` (model semantics)
- `.claude/docs/workspace-impeccable-exceptions.md` (existing waiver contract)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (spec-root + `TAMDOMA_TEST_SPEC_ROOT` convention)
- `.claude/hooks/infrastructure/paths.ts` (`activeWorkspace()` reads `.spec/orchestrator/state.md` frontmatter)
- `.claude/skills/_shared/schemas/team-data.md`, `forms-config.md` (schema doc format)
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (violation strings, exit path)
- `.claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` (fixture harness pattern)
- `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md`
- `.claude/workflow/orchestrator/verification.md`

## Interfaces

```yaml
# .spec/workspaces/<workspace>/sanctions.yaml
$schema: sanctions-v1
sanctions:
  - rule_id: ORPHAN_KEY            # gate check code, subroutine id, or impeccable rule id
    scope: custom/homepage         # exact scope string or "*"
    authority: operator            # who approved
    justification: "..."           # why the deviation is accepted
    date: 2026-09-12               # ISO date
```

```js
// _shared/libraries/sanctions-register/index.js
loadSanctions(): { entries: Sanction[], path: string | null }  // throws SANCTIONS_REGISTER_INVALID
matchSanction(register, ruleId, scope): Sanction | null
// CLI: node index.js check --rule-id <id> --scope <s> → stdout {"matched":bool,"entry":{...}?}
```

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `.claude/skills/_shared/schemas/sanctions.md` (new) | 1 |
| 2 | `.claude/skills/_shared/libraries/sanctions-register/index.js` (new) | 2 |
| 3 | `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` | 2 |
| 4 | `.claude/skills/test-verify/SKILL.md` | 2 |
| 5 | `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md`, `test-audit-design-impeccable/SKILL.md` | 2 |
| 6 | `.claude/workflow/orchestrator/verification.md` | 3 |
| 7 | `.claude/skills/_shared/libraries/sanctions-register/scripts/verify-fixtures.js` (new), `package.json` | 4 |

## Verification

- `node .claude/skills/_shared/libraries/sanctions-register/scripts/verify-fixtures.js` — all three fixture cases pass.
- `bun run hooks:parity && bun run contracts:verify` — configured checks stay green.
- `bun run skills:scan` — edited SKILL.md files still satisfy the shape contract.
- `bun run hooks:selftest` — guards against verbatim-pinned wording in edited docs (per learnings/LESSONS.md 2026-09-12 doc-rewrite lesson).

## Open limitation

test-verify and the impeccable audit are agent-executed markdown; the sanctions consult is instructed by the skill text, not mechanically enforced — an executor that skips the step silently keeps gate-default severity. Only the composition-coverage gate enforces the register in code.
