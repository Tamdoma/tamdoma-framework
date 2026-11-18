# U1: ad_signals derivation, schema, template, mirror

Worktree: `/home/ivan/.akrogon/worktrees/framework/consent-ad-signals-u1` (created at leaf HEAD `c3028100d2`, detached).

## 1. Goal

Plan decisions D1, D2, D3, D4: the privacy-context record's optional `advertising: on | off` (absent = off) derives `privacy.consent.ad_signals` as a record-owned boolean, `ad_signals: true` makes consent required, and the emitted config carries the key. The `run-fixtures.ts` mirror implements the same derivation so the committed fixture suite goes green.

## 2. Acceptance criteria

1. `load-handoff.md` documents `advertising` in the record shape (optional, `on | off`) and validates a present value; invalid → `HALT: MISSING_INPUT: [privacy_context_path]`. Absent is never checked.
2. `analyze-requirements.md` Step 0c: record-derived base gains `consent.ad_signals: (privacy_context.advertising == "on")`; `consent.ad_signals` joins the recognized overlay key list and the record-owned set (a differing overlay value logs `HANDOFF_CONFLICT ... (record wins)`).
3. `analyze-requirements.md` Step 2: `consent_required` gains `ad_signals_risk = analytics_requirements.consent?.ad_signals == true`, parallel to `clarity_risk`. `mode: none` + `ad_signals: true` reaches the existing `INVALID_CONFIG` halt; the doc states mode: none never carries it.
4. `test/run-fixtures.ts` mirror: `PrivacyContextRecord` gains `advertising?: 'on' | 'off'`; `loadRecord` validates a present value is on/off else MISSING_INPUT; `buildEffectiveRequirements` base sets `consent.ad_signals` from the record; `consent.ad_signals` in `RECOGNIZED_KEYS` and `RECORD_OWNED_KEYS`; `ConsentOutcome` type gains `ad_signals: boolean`; `ad_signals_risk` feeds `required`; output `consent` objects carry `ad_signals`. Result: all 17 cases pass.
5. `config-schema.yaml` `privacy.consent` documents `ad_signals` (boolean, record-owned from the record's `advertising`, `true` requires deny-first consent); the `example:` block carries `ad_signals: false` under `privacy.consent` (the example's `mode: none` must not carry `ad_signals: true`).
6. `kit/templates/analytics-config.yaml.j2` emits `ad_signals: {consent_ad_signals}` as a boolean line inside `privacy.consent` (after `regions:`).
7. `kit/contracts.md`: record shape documents `advertising`; the Analytics Requirements Contract's recognized overlay keys and record-owned list name `consent.ad_signals`; template-variable table (write-deliverables) gains `{consent_ad_signals}`.
8. `kit/quickref.md` consent guidance names `ad_signals` where consent mode/default is described.
9. `_shared/business-data-discovery.md` record shape lists optional `advertising: on | off`.
10. `subroutines/output/write-deliverables.md` template-variable table gains `{consent_ad_signals}` (in contracts.md or the subroutine file where the table lives).

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` (Step 0c, Step 2 — copy the `clarity`/`clarity_risk` pattern exactly)
- `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts` (the mirror — same three edits as the doc)
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` (privacy.consent block + example)
- `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`, `kit/contracts.md`, `kit/quickref.md`
- `.claude/skills/_shared/business-data-discovery.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` (template-variable table)
- `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts`
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`
- `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`
- `.claude/skills/arch-create-analytics-config/kit/contracts.md`
- `.claude/skills/arch-create-analytics-config/kit/quickref.md`
- `.claude/skills/_shared/business-data-discovery.md`

Wave: 1. Landed-first chunks: none. Shared test resource: `bun run test:consent-jurisdiction` (yours alone).

Interface: `ConsentOutcome` in run-fixtures.ts gains `ad_signals: boolean` — keep `consent` output objects `{ mode, default, regions, required, ad_signals }` (expected.json order is canonicalized, field order doesn't matter). The record key is `advertising` (top level, like `clarity`); the requirements key is `consent.ad_signals`.

## 5. Do-not, reasons and exceptions

- Do not edit fixture `record.yaml`/`expected.json`/`requirements.json` files — committed tests, already correct; a test you believe is wrong returns a mismatch, never an edit.
- Do not add `ad_signals` handling to `verify-consent-lifecycle.js`, `verify-script-execution.js`, or `scripts/fixtures/**` — owned by other units.
- Do not write or edit any test, including `test/run-fixtures.ts` *fixture* files (the mirror source itself is yours; its fixture dirs are not).
- Do not run `git stash` (any subcommand) — one stash per repo; a pop can lift a sibling worker's edit. To compare against base, use a second worktree. To set work aside: commit it as a WIP commit and before returning `git reset --soft c3028100d2` and make the unit's single returned commit.
- Do not change scope or interfaces — return a mismatch with evidence instead; the exception is a revised brief from A.
- Do not touch `consent-lifecycle.md`, `gtm.md`, `apply-config.md`, `ga4-direct.md`, `consent-patterns.md`, `analytics-tracking.md`, `consent-mode-tag.json` — another unit owns them.

Restated: edits stay inside the owned paths; red planned tests return a mismatch, never a test edit; scope changes return a mismatch, never a workaround.

## 6. Ordered steps

1. `run-fixtures.ts`: mirror edits (record field, validation, base, recognized/record-owned keys, `ConsentOutcome`, `ad_signals_risk`, output field). Run `bun run test:consent-jurisdiction` — expect the 13 case mismatches to clear; only doc-marker and template-render lines remain red.
2. `load-handoff.md`: `advertising` in the record-shape block + Step 5 validation line.
3. `analyze-requirements.md`: Step 0c base/recognized/record-owned additions, Step 2 `ad_signals_risk`, note that mode: none never carries ad_signals: true.
4. `analytics-config.yaml.j2`: `ad_signals: {consent_ad_signals}` line.
5. `config-schema.yaml`, `contracts.md`, `quickref.md`, `write-deliverables.md`, `business-data-discovery.md`: doc edits.
6. Rerun `bun run test:consent-jurisdiction` → green.
7. Commit once on the detached HEAD.

Advisory: ~9 files, under 40 turns.

## 7. Commands

Keep output via `akrogon run-check --name <label> -- <cmd>` from the worktree (deps are installed):
- `akrogon run-check --name u1-consent-jurisdiction -- bun run test:consent-jurisdiction`

## 8. Done-when, evidence and report

`bun run test:consent-jurisdiction` exits 0 with all cases + markers + render check PASS. One commit on HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
