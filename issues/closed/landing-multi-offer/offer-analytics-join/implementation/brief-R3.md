# Brief R3: preflight import-input preparation (B-F1 remainder)

## 1. Goal

Repair review finding B-F1's remainder per plan note R5: bridge plan-mode desired-state output to the serializer at the preflight boundary with a tested preparation script.

## 2. Numbered acceptance criteria

1. New `scripts/prepare-offer-import.js` implements the R5 CLI and precedence exactly: backup to `gtm-desired-state.plan.json` only if absent; in-place prepared `gtm-desired-state.json` with `measurement_id` and `_metadata.import_requirements`; halt codes `OFFER_IMPORT_MISSING_MEASUREMENT`, `OFFER_IMPORT_MISSING_PUBLIC_ID`, `OFFER_IMPORT_MISSING_CLARITY` (the last naming the `--clarity-project-id` operator action).
2. `--self-test` with `fixtures/offer-import/prepare-*` fixtures proves the full chain per case: plan-mode desired state (mode plan, no `import_requirements`, no `measurement_id`) → prepare → `serialize-gtm-import.js` with offer flags → `verify-gtm-import.js` gate on the dir passes. Cases: first-offer (empty before-export, IDs from integrations), second-offer (integrations values, shared dropped), clarity-enabled via before-export fallback (pass), missing measurement everywhere (halt naming it), clarity-enabled with no project ID anywhere (halt naming the operator action), rerun idempotence (second prepare keeps the original backup byte-identical and still passes).
3. `verify-gtm-import.js --self-test` spawns the prepare self-test (runner hook only; no gate-behavior change); `bun run test:gtm-import-gate` green.
4. `apply/offer-import-preflight.md`: prepare becomes Step 4 (exact command with `--deliverable-dir`, `--offer-slug`, `--integrations` pointing at the workspace `google-analytics.yaml`), serializer stays Step 5 reading the prepared state; frontmatter gains `plan_backup_path` output. Blueprint Phase 6a action list + SKILL.md preflight catalog row updated. `analytics-config-contracts.test.ts` asserts the preflight doc invokes `prepare-offer-import.js` with `--deliverable-dir` and `--integrations`; test file passes.
5. Zero API names in touched docs (grep); existing suites unaffected.

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D4, R1, R5), `review-B.md` (F1 remainder with verbatim reproduction)
- `.claude/skills/arch-create-analytics-config/scripts/serialize-gtm-import.js` (`requiredImportValues`: the exact required inputs)
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` (self-test runner + spawn pattern to copy)
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-second-offer/` (desired/before shapes to derive plan-mode fixtures from)
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` (Integrations Config Format: `gtm.container_public_id`, `ga4.measurement_id`)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/offer-import-preflight.md`, blueprint Phase 6a text, `.claude/hooks/tests/analytics-config-contracts.test.ts` (assertion style)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `scripts/prepare-offer-import.js` (new), `scripts/fixtures/offer-import/prepare-*/` (new dirs).
- `scripts/verify-gtm-import.js` (runner hook only), `subroutines/apply/offer-import-preflight.md`, `SKILL.md` (preflight catalog row), `advertising-landing-page.md` (6a text only), `analytics-config-contracts.test.ts` (wiring assertions).
- Chunks that must land first: none. Single-worker wave; paths owned exclusively.

## 5. Do-not, reasons and exceptions

- Do not change the serializer, gates, or locked decisions; exception: none.
- Do not perform a real import or live run (C11); exception: none.
- Do not name any API call in touched docs; exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: preparation bridge only, no contract changes, no live runs, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Reproduce B's failure first (plan-mode desired without requirements through the serializer → `MISSING_IMPORT_INPUT`); paste red.
2. Prepare script (criterion 1).
3. `prepare-*` fixtures + chain self-test (criterion 2); runner hook, gate suite green (criterion 3).
4. Preflight doc + blueprint + SKILL.md + contracts assertions (criterion 4); API grep (criterion 5).
5. Run section 7 command.

Advisory size: about 7 files plus fixtures, under 20 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
node .claude/skills/arch-create-analytics-config/scripts/prepare-offer-import.js --self-test
node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test
bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted red-then-green + tests + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
