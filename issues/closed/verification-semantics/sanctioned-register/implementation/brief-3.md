# Sub-brief 3: gate docs — test-verify, impeccable audit, verification.md

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/sanctioned-register

## 1. Goal

Instruct the two agent-executed gates to consult the register and document precedence. Plan decisions D5, D6, D7. Resolver CLI (built in brief-1): `node .claude/skills/_shared/libraries/sanctions-register/index.js check --rule-id <id> --scope <s>` prints `{"matched":bool,"entry":{...}|null}`; exit 2 + `SANCTIONS_REGISTER_INVALID:` on stderr for a malformed register.

## 2. Acceptance criteria

1. `.claude/skills/test-verify/SKILL.md` gains a sanctions step between findings collection (Step 2) and the verification log/verdict (Step 3): for each finding, run the resolver CLI with `rule_id` = the subroutine id (e.g. `verify/render-coverage`) and `scope` = the cited artifact path; a matched finding downgrades to WARN citing `authority`/`justification`/`date`; `FAIL` verdict requires at least one unsanctioned finding; a malformed register (exit 2) fails the verification. Subroutine files under `subroutines/verify/` are NOT edited — the skill-level step governs all routes.
2. `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` step 9 extended: after the existing `impeccable-exceptions.md` waiver pass, consult the register with `rule_id` = impeccable rule id and `scope` = artifact path; matched hard-fail findings downgrade to WARN and are recorded under a `sanctions` array in `impeccable-audit.json` beside `waivers`, staying visible in both JSON and Markdown. `RULE_SCHEMA_MISMATCH`, pass-2 HALTs, and `MISSING_INPUT` are hard contract errors — never downgraded. Malformed register → `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: sanctions register invalid`. Add one line to the subroutine's Verification checklist and one line to `test-audit-design-impeccable/SKILL.md`'s Validation Checklist.
3. `.claude/workflow/orchestrator/verification.md` gains a short "Sanctions" section: a matching `.spec/workspaces/<workspace>/sanctions.yaml` entry downgrades a gate finding to WARN citing the entry; a hard contract error always blocks; absent an entry the gate default applies; no entry suppresses a finding; a malformed register fails validation. Keep it under ~10 lines, matching the file's existing style.

## 3. Read-first

- `.claude/skills/test-verify/SKILL.md` — Step 2/Step 3 area.
- `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` — Procedure steps 9–11, Verification checklist, HALT Conditions.
- `.claude/skills/test-audit-design-impeccable/SKILL.md` — Validation Checklist.
- `.claude/workflow/orchestrator/verification.md` — whole file, match its voice.
- `.claude/docs/workspace-impeccable-exceptions.md` — existing waiver wording to stay consistent with.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

- Edit `test-verify/SKILL.md` (one new step + verdict rule).
- Edit `anti-ai-design-smell.md` (step 9, checklist, HALT conditions).
- Edit `test-audit-design-impeccable/SKILL.md` (one checklist line).
- Edit `verification.md` (new Sanctions section).

## 5. Do-not

- Do not edit the 14 `subroutines/verify/*.md` files — skill-level step only.
- Do not remove or deprecate `impeccable-exceptions.md` — migration is excluded by design.
- Do not invent suppression wording — every sanctioned finding stays visible.
- Do not let a register entry touch hard contract errors.
- Mismatch → return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Edit `verification.md` (criterion 3).
2. Edit `test-verify/SKILL.md` (criterion 1).
3. Edit `anti-ai-design-smell.md` + `test-audit-design-impeccable/SKILL.md` (criterion 2).
4. Run `bun run skills:scan` to confirm SKILL.md shape still validates.

Advisory size: 4 files, under 16 turns.

## 7. Commands

`AKROGON_BASE=f64ac900b7534813c950a98f776d4aea72f36696 && bun run hooks:parity && bun run contracts:verify`

Plus: `bun run skills:scan`.

## 8. Done-when, evidence and report

Four files edited per criteria; `skills:scan` and configured checks green; pasted outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
