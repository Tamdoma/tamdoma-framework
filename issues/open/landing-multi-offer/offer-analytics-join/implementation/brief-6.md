# Brief 6: landing blueprint rewiring + contract tests (C5-blueprint, C6-test)

## 1. Goal

Implement plan D8 (blueprint half): landing-only route replacement plus permanent contract assertions for C5 and C6.

## 2. Numbered acceptance criteria

1. `advertising-landing-page.md`: `analytics-apply-preflight` → route `offer-import-preflight` with `checkpoint: true`; `analytics-apply-execute` → route `offer-import` with `checkpoint: true`; new phase `analytics-apply-verify` (route `offer-import-verify`) before `deployment-go-live`; diagram table rows updated with a new row; Phase Contracts gains the verify-phase handoff rows and replaces the `AAO-LAND-001` `landing-analytics-apply-output` row with an `offer-import-verify` row on `analytics-apply-verify` → `deployment-go-live`. Phase text for the touched phases matches the new routes.
2. `analytics-config-contracts.test.ts`: asserts the three landing routes, their checkpoints, and the replaced gate row; `assertApplyDefaultWiring` keeps asserting `preflight`/`execute` wiring for the three website blueprints and treats landing as the offer-import exception (with a negative case). Website blueprints untouched.
3. Same test file: C6 guide assertions — format `implementation-guide.md.j2` "Loading gtm-container-import.json" section with a sample slug and assert the slug appears in the gate lines (export-first, no-Deleted-rows, ` - <slug>` overwrite rule, `gtm-import-preview.png`, after-export + publish).
4. `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` passes (note: no executable bit issue; use the `./` prefix).

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D8, steps 9/11, N3)
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (frontmatter l.162-176, diagram table l.343-344, Phase Contracts l.1254-1257)
- `.claude/hooks/tests/analytics-config-contracts.test.ts` (`assertApplyDefaultWiring`, template assertions ~l.198)
- `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2` (landed U7 gate lines; read-only)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `advertising-landing-page.md` (phases, checkpoints, diagram, contracts, phase text).
- `analytics-config-contracts.test.ts` (landing assertions + C6 assertions).
- Chunks that must land first: U5 (routes resolve), U7 (template gate lines). Paths owned this wave: the two above.

## 5. Do-not, reasons and exceptions

- Do not touch website blueprints or the skill side; exception: none.
- Do not weaken existing assertions (extend with the landing exception); exception: none.
- Do not edit the template (U7 owns it); exception: none — mismatch if its lines block criterion 3.
- Do not change scope on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: landing blueprint + contracts test only, no weakening, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Blueprint frontmatter phases + checkpoints + new phase (criterion 1, part 1).
2. Diagram table + Phase Contracts + phase text (criterion 1, part 2).
3. Contracts test: landing exception + route/checkpoint/gate-row assertions (criterion 2).
4. Contracts test: C6 guide assertions (criterion 3); run test file green (criterion 4).
5. Run section 7 command.

Advisory size: about 2 files, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted test + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
