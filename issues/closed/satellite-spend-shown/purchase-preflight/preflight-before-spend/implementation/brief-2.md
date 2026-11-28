# Brief 2 — U2: delete the unrun prose preflight and its data file

Worktree: `/home/ivan/.akrogon/worktrees/framework/preflight-before-spend-u2` (created detached at `42827a6b33`).
Leaf plan: `plan.md` decision D8 (and D9: `EMPIRICAL_VERIFICATION_ACCOUNT_MISMATCH` stays). Owned paths: `.claude/skills/dev-cf-domain-purchase/subroutines/validation/preflight.md`, `.claude/skills/dev-cf-domain-purchase/data/empirical-verification-decisions.json`, `.claude/skills/dev-cf-domain-purchase/data/empirical-verification-decisions.schema.json`, `.claude/skills/dev-cf-domain-purchase/SKILL.md`, `.claude/skills/dev-cf-domain-purchase/kit/quickref.md`, `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md`, `.claude/skills/dev-cf-domain-purchase/subroutines/connectors/cf-zone-resolve.md`, `.claude/hooks/tests/validate-handoff-schema.test.ts`. No shared test resource; no prerequisite unit.

## 1. Goal

Delete the prose preflight the route never ran (issue #853): the `validation/preflight` subroutine file, its SKILL.md catalog row and checklist line, the `LEAF_DECLARED_INPUTS` row, the empirical-verification-decisions data file + schema, and the cf-zone-resolve sentence naming it. Prose that promised other pre-purchase verification now names the code step (the purchase command's run-start preflight inside `purchase-domains.ts`). D8.

## 2. Acceptance criteria

- `git rm` deletes: `subroutines/validation/preflight.md`, `data/empirical-verification-decisions.json`, `data/empirical-verification-decisions.schema.json`.
- `grep -rn "MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE\|empirical-verification-decisions" .claude/` → no output.
- `grep -rn "validation/preflight" .claude/skills/dev-cf-domain-purchase/` → no output.
- `validate-handoff-schema.test.ts` keeps passing (it loads every subroutine file still declared, so a leftover row/path fails it).
- `purchase-domains.test.ts`'s existing `C6` test stays green: cf-zone-resolve.md must still contain `scripts/domain-ready.ts`; SKILL.md must still contain `scripts/domain-ready.ts`.

## 3. Read-first list

- `dev-cf-domain-purchase/SKILL.md` — catalog table row `validation/preflight`, Validation Checklist line `- [ ] Account preflight completes before registration.`, Step 1 paragraph mentioning preflight verification.
- `subroutines/phases/per-network.md` — "The purchase command" numbered list; the Halts paragraph.
- `kit/quickref.md` — "Approval And Spend" section.
- `subroutines/connectors/cf-zone-resolve.md` — first line `Read data/empirical-verification-decisions.json at startup.` plus its Limitation line.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` line ~4158 — `{ skill: 'dev-cf-domain-purchase', entry: 'validation/preflight', required: ['network_config_path', 'ledger_path'] },`.
- `.claude/skills/implement-issue` folder's `ponytail.md` — minimum edit that satisfies the criteria.

## 4. Change list

1. `git rm` the three files above.
2. `SKILL.md`: delete the catalog row `| validation/preflight | … |`; delete the checklist line `- [ ] Account preflight completes before registration.`; in Step 1 replace the promise of other pre-purchase verification with the code step, e.g. the purchase command runs the registered-approval check and the early domain check plus spend-cap totals inside its lock before the first POST — keep it one sentence, no new invented verification.
3. `kit/quickref.md`: under "Approval And Spend" (or wherever pre-purchase verification is promised) name the code step: the purchase command re-quotes the work set through `checkEarlyDomains` and checks prior spend plus quotes against the recorded caps before the first POST.
4. `per-network.md`: in "The purchase command" list, add/revise the step so it names the run-start preflight: after the approval check, inside the lock before the site loop, when the work set holds a pending `new` site it halts `PURCHASE_CAPS_MISSING` on missing caps, runs `checkEarlyDomains` (`EARLY_CHECK_FAILED`, every site `not_run`), then checks registration total incl. prior spend and yearly renewal total via `assertPurchaseTotalsWithinCaps` (`NETWORK_TOTAL_SPEND_CAP_EXCEEDED`). In the Halts paragraph, note `EARLY_CHECK_FAILED` is thrown before the loop with `site_outcomes` filled (it is not in the run-scoped list).
5. `cf-zone-resolve.md`: delete `Read data/empirical-verification-decisions.json at startup.` Keep the `auto`/`explicit` bullets and the Limitation paragraph intact.
6. `validate-handoff-schema.test.ts`: delete the one `LEAF_DECLARED_INPUTS` row `{ skill: 'dev-cf-domain-purchase', entry: 'validation/preflight', required: ['network_config_path', 'ledger_path'] },` — nothing else.

Commit as ONE commit on the detached HEAD, message `docs(preflight-before-spend): delete the unrun prose preflight and empirical-verification data` plus trailer `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts removes the dev-cf-domain-purchase validation/preflight declared-inputs row; no existing expectation changed` — a `.test.` file is covered by the trailer rule.

## 5. Do-not, reasons and exceptions

- Do not remove `EMPIRICAL_VERIFICATION_ACCOUNT_MISMATCH` from `HALT_CODES` or its fixture-list entry — only `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` is in scope, and U1 owns the code files.
- Do not edit `purchase-domains.ts`, `run-fixtures.ts`, or `purchase-domains.test.ts` — U1 owns them.
- Do not touch `purchase-log.schema.json`'s `preflight_notes` field — out of scope.
- Do not delete other skills' `validation/preflight` subroutines or rows — the ban is scoped to this skill's surface.
- Do not run `git stash` — shared stash; use WIP commit + `git reset --soft 42827a6b33` instead.
- A planned criterion that cannot be shown (e.g. another hidden reference you cannot remove) returns as a mismatch with evidence — do not widen scope. Exception: none.

## 6. Ordered steps

1. `git rm` the three files.
2. Edit `SKILL.md` (row, checklist line, Step 1 sentence).
3. Edit `cf-zone-resolve.md` (sentence only).
4. Edit `kit/quickref.md` and `per-network.md` (code-step sentences).
5. Edit `validate-handoff-schema.test.ts` (one row).
6. Run the greps and the targeted test command (section 7).
7. One commit with the trailer above.

Advisory size: ~8 files, under 30 turns.

## 7. Commands

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line in your report.

- `grep -rn "MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE\|empirical-verification-decisions" .claude/` → expect empty
- `grep -rn "validation/preflight" .claude/skills/dev-cf-domain-purchase/` → expect empty
- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` (install deps first: `bun install --frozen-lockfile --backend=copyfile` if `node_modules` absent)

## 8. Done-when, evidence and report

Three files deleted, all named strings gone, prose names the code step, validate-handoff-schema green, one commit, report filled with pasted `check` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
