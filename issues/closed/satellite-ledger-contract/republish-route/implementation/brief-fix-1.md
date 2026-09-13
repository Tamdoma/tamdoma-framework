# Repair brief: republish-route check.fix round 1

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/republish-route` — edit only here.

## 1. Goal

Repair the three review findings against head `e76645a78`: A-F1 (status nav), A-F2 (intent vocabulary), B-F1 (index count). Do not weaken criteria or tests.

## 2. Acceptance criteria

1. `.claude/skills/cast-satellite-status-report/scripts/render-network-header.ts` `operatorCommands` (:7-18) includes `'/satellite-republish'` — insert after `'/satellite-publish-cadence'` to match the runbook/help ordering.
2. `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` `$defs.operator_intent_record.properties.intent_id.enum` gains `"republish"` (append after `"teardown"`).
3. `.claude/workspaces/seo/satellite-network/README.md` Operator Intent Vocabulary table gains a `republish` row after `mark_handoff`: `| \`republish\` | Return a live site to built for rebuild and redeploy. | live site states | site states, phase_log | \`{from: "live", to: "built", scope: "site"}\` | Target site is live; operator confirms. |`
4. `docs/reference-index.md` :5 reads `79 skills` (verified: `ls .claude/skills/*/SKILL.md | grep -v '/_'` → 79; `_template` is not counted, matching the "plus `_shared`, `_principles`, `_template`" wording).

## 3. Read-first

- `render-network-header.ts` :7-18 — the array.
- `ledger.schema.json` `operator_intent_record` — the enum.
- `README.md` :131-143 — the vocabulary table format.
- `docs/reference-index.md` :5.

## 4. Change list

Four files, one edit each. No interface changes.

## 5. Do-not, reasons and exceptions

- Do not touch `test-satellite-network-blueprint.ts` enumerations — recorded as Nit N1, coverage gap only, out of repair scope.
- Do not change any other count, command list, or enum.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Restated: keep the diff to the four named lines; the only exception is a revised brief from B.

## 6. Ordered steps

1. Apply the four edits.
2. `bun test ./.claude/hooks/tests/republish.test.ts` — still green (schema enum change is additive; the test's ajv validation covers it).
3. `bun run hooks:typecheck` — clean.
4. `bun run skills:scan` — `admin-satellite-republish` stays COMPLIANT.

Advisory size: 4 files, under 15 turns.

## 7. Commands

`AKROGON_BASE=3f9dc807d0169a5d8935e3ebb640a45f71e66833` then `bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Criteria 1–4 verified; commands pass; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
