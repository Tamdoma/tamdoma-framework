# Worker brief 3 — U3 routing-and-docs

Worktree: /home/ivan/.akrogon/worktrees/framework/native-ads-tags-u3 (filled at wave creation)
Creation commit: 487a62417f4b060926d86dedf646c6b9ec2a1de7

## 1. Goal

Implement the routing and document half of `native_tags` (plan unit U3): validation in `load-handoff.md`, consent/container halts in `analyze-requirements.md`, the native arm in `declined-import.md` and `execute-run.md`, `SKILL.md` input wiring, the blueprint offer, and the `google-oauth.md` setup rows.

## 2. Acceptance criteria

1. `load-handoff.md` Step 6b accepts method `native_tags` beside `ga4_import`/`none` with validation: `conversion_id` must match `AW-<digits>`, both labels `generate_lead` and `phone_call` non-blank, `source` required; the halt row and validation checklist name these.
2. `analyze-requirements.md` Step 6 halts `ADS_CONSENT_MISSING` for `native_tags` without `advertising: on` in the privacy record (same shape as the `ga4_import` row), and halts `INVALID_CONFIG` for `native_tags` when the container type is not `gtm`; the Error Handling table and Validation list name both.
3. `declined-import.md`: Step 2 reads the `google_ads` record from `/.spec/shared/business/integrations/google-analytics.yaml` on both arms (null when absent); Step 4 names the new native generator step of `generate-desired-state.md`; Step 6 gains a native arm producing `{method: "native_tags", conversion_id, labels}`.
4. `execute-run.md` names the native `outputs.json` shape and the new apply halts `ADS_IMPORT_MISMATCH` and the `DUPLICATE_GOOGLE_TAG` AW cases.
5. `SKILL.md` wires `google_ads` as an input where the planning and CSP steps need it (route lines/inputs only — no other change).
6. `advertising-landing-page.md` names `native_tags` with its fields (`conversion_id` `AW-<digits>`, labels) and the `advertising: on` requirement wherever the `google_ads` record is described (the offer in Phase 1 step 6, the halts section and the `google_ads` reference lines — the file currently says methods are `ga4_import | none` in several places).
7. `google-oauth.md`: the `google_ads` example comment names `native_tags` with its fields, and troubleshooting rows cover `ADS_IMPORT_MISMATCH` and the AW `DUPLICATE_GOOGLE_TAG`.
8. The three contract tests `native_tags consent and container halts are pinned in analyze-requirements`, `native_tags record validation is pinned in load-handoff` and `native_tags is named in the blueprint and the apply-side documents` in `.claude/hooks/tests/analytics-config-contracts.test.ts` pass; the security-hints test stays red because another worker owns that document — expected, never edit the test file or other units' files.

## 3. Read-first list

- `subroutines/prep/load-handoff.md` Step 6b — current validation block, Error Handling table, Validation checklist.
- `subroutines/prep/analyze-requirements.md` Step 6 — the existing `ADS_CONSENT_MISSING` row for `ga4_import` to mirror.
- `subroutines/apply/declined-import.md` Steps 2, 4, 6; `subroutines/apply/execute-run.md` Step 3b/3c prose.
- `.claude/hooks/tests/analytics-config-contracts.test.ts` lines 436-500 — the exact assertions your work must satisfy (read-only; never edit).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` lines ~460-500, ~807-830, ~1110-1130, ~1420-1475 — every `google_ads` mention.
- `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md` lines ~100-115 (the yaml example) and the Troubleshooting table.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly: `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`, `subroutines/prep/analyze-requirements.md`, `subroutines/apply/declined-import.md`, `subroutines/apply/execute-run.md`, `.claude/skills/arch-create-analytics-config/SKILL.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md`. No other file.

Binding facts (copy these exactly where validation is pinned):

- Record shape: `google_ads: {method: native_tags, conversion_id: "AW-<digits>", labels: {generate_lead: <nonblank>, phone_call: <nonblank>}, source: <nonblank>}`. `native_tags` needs `advertising: on` in the privacy record and a `gtm` container; it is exclusive with `ga4_import`/`none` — exactly one method.
- Native apply halts to name in `execute-run.md`/`google-oauth.md`: `ADS_IMPORT_MISMATCH` — the import file's Ads tags disagree with the record (missing/duplicate `dest_aw`/`gclidw`, wrong AW ID or digits, wrong label, wrong trigger, extra parameter key), remedy: rebuild the import through the documented steps or fix the record; `DUPLICATE_GOOGLE_TAG` for AW — a foreign unpaused config tag (`dest_aw`/`googtag`) for the same AW ID or a foreign unpaused `awct` with the same conversion ID and label exists, remedy: remove it in Tag Manager, then rerun. Also `ADS_EVENT_MISSING` — a label's event has no goal/`gaawe` tag (planning halt).
- The contract test windows: `native_tags` within 3 lines of `ADS_CONSENT_MISSING` and of `advertising: on` in analyze-requirements; within 3 lines of `INVALID_CONFIG` and of `gtm`; within 3 lines of `conversion_id` and of `AW-` in load-handoff, and within 3 lines of `labels` and `generate_lead`; in the blueprint `native_tags` within 6 lines of `conversion_id`, `AW-` and `advertising: on`; the three apply-side documents must each contain the literal `native_tags` at least once.
- `declined-import.md` Step 2 currently reads the analytics config only; extend it per criterion 3 — the record read is `ParseYAML(Read(...)).google_ads` with a missing file meaning null, same idiom as load-handoff Step 6b. Step 6's native arm: `google_ads_output = {method: "native_tags", conversion_id: {google_ads.conversion_id}, labels: {google_ads.labels}}` and the api-log note names the manual-import caveat honestly (the import file already holds the owned `dest_aw` first; whether the console adds a second one is unproven).
- `SKILL.md`: only where route/input lines pass inputs to `planning/generate-desired-state` and `output/security-hints` — `google_ads` must reach both steps (they are other workers' files to consume it; you only wire SKILL.md). Keep the diff minimal.
- deps: `bun install --frozen-lockfile --backend=copyfile` before tests.

## 5. Do-not, reasons and exceptions

- Do not edit any file outside the seven owned paths — scripts, templates, `generate-desired-state.md`, `security-hints.md`, `kit/contracts.md` and all tests belong to other units or are locked; the exception is a revised brief from A.
- Do not edit `.claude/hooks/tests/analytics-config-contracts.test.ts` — tests are locked; a red or wrong expectation returns as a mismatch.
- Do not change existing `ga4_import`/`none` behavior or wording beyond adding the third method — existing contract tests must stay green; exception: none.
- Do not weaken a locked fact (the exclusive methods, both labels required, consent requirement) to fit prose — return a mismatch instead.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no waiting on a human, no poll or sleep loops, slow commands once in the foreground with the timeout above the expected run time. Re-express harness denials inside the same grant, never around `.env` or secrets; unanswerable denials return as a mismatch with the denial text verbatim. Name no env file path on a command line.
- Restated: scope collision with parallel workers, locked tests as the contract, locked record semantics, and shared-stash corruption; the only exceptions are a revised brief from A and the WIP-commit replacement.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `load-handoff.md` Step 6b + error table + validation list. Criterion 1.
3. `analyze-requirements.md` Step 6 + error table + validation list. Criterion 2.
4. `declined-import.md` Steps 2/4/6 and `execute-run.md` native shape and halts. Criteria 3-4.
5. `SKILL.md` input wiring. Criterion 5.
6. Blueprint `google_ads` lines. Criterion 6.
7. `google-oauth.md` example + troubleshooting. Criterion 7.
8. Run the test command in §7; iterate until the three named tests pass (security-hints stays red — correct).
9. Commit one commit with all work.

Advisory size: 7 files, under 32 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts -t "native_tags"
```

The three tests named in criterion 8 must pass. Keep output through `akrogon run-check --name u3-contract-tests -- <cmd>` and cite the printed `check u3-contract-tests: <exit> <path>` line. Run no other suite.

## 8. Done-when, evidence and report

The three named contract tests pass, one commit holds all changes. End the report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the run-check log path>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
