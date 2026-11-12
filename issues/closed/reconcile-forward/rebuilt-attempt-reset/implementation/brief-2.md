# Brief 2 — U2: doc surfaces for reset-and-debt reconcile

## 1. Goal

Update four doc surfaces to describe the reset-with-debt behavior and drop the removed `DEPLOY_RECONCILE_DIST_CHANGED` code (plan D8 + checklist step 5).

## 2. Acceptance criteria

1. `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` — the `DEPLOY_RECONCILE_DIST_CHANGED` bullet line is deleted; every other code line stays.
2. `.claude/skills/dev-cf-pages-deploy/SKILL.md` — the network-route paragraph (~line 187) describes: every `deploy_pending.json` holder reconciles in config order; an activated attempt whose dist or build record changed resets through `resetPendingAttempt` writing a `DEPLOY_RESET_SUPERSEDED:<attempt>` failed `09-deploy` entry and removing the holder; a site owing a deploy (marker after its last completed `09-deploy` entry) deploys in this and later runs including outside `affectedSites`, behind the same `domainReadyForDeploy`/`DEPLOYABLE_STATES` guards; neither hash-identical shortcut applies to it; a fully-recorded live site with no open cycle gets holder removal only. Keep it one paragraph, matching the existing voice; name the actual mechanisms.
3. `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md` — the sentence at ~line 48 gains the same reset/debt/debt-deploy facts in its own compressed style.
4. `.claude/skills/admin-satellite-discard/SKILL.md` — the two refusal lists (~line 6 and ~line 36) gain "the site owes a deploy" alongside the deploy_pending.json wording, same refusal code (`DEPLOY_PENDING_RECONCILIATION`).

## 3. Read-first list

- The four files above.
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` and `deploy-core.ts` — the behavior being documented (reconcile loop, `siteOwesDeploy` debt rule, `resetPendingAttempt`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: the four doc files only.
- Marker text is `DEPLOY_RESET_SUPERSEDED:<attempt_id>`; the refusal code is `DEPLOY_PENDING_RECONCILIATION` (a new ledger error value, not a new halt code).
- Needs landed first: nothing (docs describe the planned behavior). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit code or tests; docs only. The `DEPLOY_RECONCILE_UNRELATED_VERSION` and `DEPLOY_RECONCILE_UNRESOLVED` lines stay — they are unchanged behavior.
- Do not rewrite paragraphs outside the named spots; keep diffs minimal.
- Do not name `DEPLOY_RECONCILE_DIST_CHANGED` as current behavior anywhere — it is removed by a sibling unit; describe reset/debt as the current rule.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons restated: code/test files belong to other units; unchanged codes must stay documented.

## 6. Ordered steps

1. quickref.md: delete the one bullet (→ criterion 1).
2. SKILL.md network paragraph: rewrite to the reset/debt facts (→ criterion 2).
3. per-network.md sentence: same facts compressed (→ criterion 3).
4. discard SKILL.md: extend both refusal lists (→ criterion 4).

Advisory size: 4 files, under 16 turns.

## 7. Commands

- `akrogon run-check --name u2-quickref -- grep -n "DEPLOY_RECONCILE_DIST_CHANGED" .claude/skills/dev-cf-pages-deploy/kit/quickref.md` (expected exit 1 — absent)
- `akrogon run-check --name u2-skilldoc -- grep -n "DEPLOY_RESET_SUPERSEDED" .claude/skills/dev-cf-pages-deploy/SKILL.md .claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md` (expected present)

## 8. Done-when, evidence and report

All four files carry the new wording; `DEPLOY_RECONCILE_DIST_CHANGED` appears in none of them. Commit on the detached HEAD of your worktree (message like `docs(rebuilt-attempt-reset): reset-with-debt reconcile in deploy and discard docs`) and return the commit id, check lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
