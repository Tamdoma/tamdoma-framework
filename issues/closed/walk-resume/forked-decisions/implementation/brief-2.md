# Worker brief 2: skill contract text

Worktree: `/home/ivan/.akrogon/worktrees/framework/forked-decisions-u2`

## 1. Goal

Remove `AskUserQuestion` from both forked skills' frontmatter and replace every instruction that tells the fork to ask the operator with a report-or-HALT or parent-collected mechanism (plan D3, D6-D9). This is doc-only work: no `.ts` files.

## 2. Acceptance criteria

1. `dev-cf-workers-setup/SKILL.md` and `dev-cf-domain-purchase/SKILL.md` list no `AskUserQuestion` in `tools` or `allowed-tools`.
2. Neither file instructs the fork to ask the operator; operator items are described as readiness-report output, HALT output the parent recovers, or a parent-recorded approval file.
3. `per-network.md` legacy contract step 4 reads: fork shapes the approval matrix through `prep/operator-approve.md`, HALTs `PURCHASE_APPROVAL_MISSING`, the parent writes `legacy-purchase-approval.json` beside the ledger file, and the re-dispatched fork registers through `scripts/register-legacy-domain.ts` only against a record matching the recomputed plan (domain, account, price, currency, caps).
4. `cf-registrar-register.md` says: for legacy-contract new-mode registrations call `bun .claude/skills/dev-cf-domain-purchase/scripts/register-legacy-domain.ts <input-json>`; the connector never builds the registration POST itself. The 0.4.0 contract's `runRendererPurchase` path is named as the renderer lane.
5. `prep/operator-approve.md` describes shaping the matrix and the record fields it carries (per-site domain, account, price, currency; network and account caps) without telling the fork to present it interactively.
6. `interaction-checkpoints.md` Mid-Execution Question Protocol gains one line scoping `AskUserQuestion` to inline skills; fork skills report or HALT.
7. `bun .claude/hooks/tests/scan-skill-shape.test.ts` passes fully on this worktree (no `forked_tools` violations once your edits land, assuming the scanner check exists — see step order; if the sibling check is not present yet, the live-tree case stays red and that is expected, record it).

## 3. Read-first

- The six files in the change list.
- `.claude/workflow/orchestrator/halt.md` — the HALT signal format prose should cite.
- `.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` — the committed `legacy 0.3.0:` tests name the record file and the halt codes the docs must match (`PURCHASE_APPROVAL_MISSING`, `PURCHASE_APPROVAL_STALE`, `PURCHASE_CAPS_MISSING`, `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (no other unit touches these):
- `.claude/skills/dev-cf-workers-setup/SKILL.md`
- `.claude/skills/dev-cf-domain-purchase/SKILL.md`
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md`
- `.claude/skills/dev-cf-domain-purchase/subroutines/prep/operator-approve.md`
- `.claude/skills/dev-cf-domain-purchase/subroutines/connectors/cf-registrar-register.md`
- `.claude/workflow/orchestrator/interaction-checkpoints.md`

Record file contract the docs must state verbatim: `legacy-purchase-approval.json` beside the `ledger_path` file; fields `_schema_version: "1.0.0"`, `network_id`, `recorded_at`, `max_network_spend`, `max_account_spend`, `sites[]` each `{site_id, domain, account_id, price, currency}`.

Details:
- workers-setup SKILL.md: remove `AskUserQuestion` from `tools:` (comma list) and `allowed-tools:` (YAML array). Rewrite Purpose's "asking the operator only for secrets, approvals, dashboard actions" to "routing secrets, approvals, and dashboard actions to the five-class readiness report; it never asks the operator." Check the Validation Checklist and Handoff Requirements for asking phrasing and fix likewise.
- domain-purchase SKILL.md: remove `AskUserQuestion` from both lists. Rewrite description's "collects one operator approval round" to the parent-records-approval mechanism ("reads a parent-recorded operator approval before each billable registration"). Step 1's "explicit operator approval boundary" stays conceptually but must read as a record, not an ask.
- per-network.md: only the legacy contract section changes (step 4 plus step 5/6 wording that says "approved domain" — it becomes "recorded-approval domain"). Renderer section untouched.
- operator-approve.md: replace "present one network-level operator approval matrix" / "Halt if the operator declines" with: shape the matrix artifact, the fork HALTs `PURCHASE_APPROVAL_MISSING` carrying it, the parent records the operator's answer as `legacy-purchase-approval.json`; the smoke-test gate paragraph keeps meaning but reads as a recorded gate.
- cf-registrar-register.md: keep the POST/poll description but reframe: the connector's registration step for legacy-contract runs is an invocation of the entry-point script; the script performs the recorded-approval check and then this POST. Never build the POST inline.
- interaction-checkpoints.md: one sentence added under "Skill workers use `AskUserQuestion` tool when:" — the protocol applies to inline skills; `context: fork` skills report or HALT (cite `halt.md`).

## 5. Do-not

- Do not edit any `.ts` file, test file, `per-site.md`, other subroutines, or `_template/SKILL.md`; exception: none.
- Do not add a word ban or new scanner rules; exception: none.
- Do not rename or restructure frontmatter keys; exception: none.
- Reason: scope per plan; return a mismatch naming the conflicting requirement and smallest correction instead of widening.

## 6. Ordered steps

1. Grep each owned file for `AskUserQuestion`, `ask`, `approval` to locate every line to fix.
2. Edit both SKILL.mds frontmatter and prose.
3. Edit the three domain-purchase subroutines.
4. Edit `interaction-checkpoints.md`.
5. Run `bun .claude/hooks/tests/scan-skill-shape.test.ts` — on your worktree the planted cases fail (scanner check is sibling unit 1's, not present here); record exact output. Confirm with a `git grep` that no owned file still lists `AskUserQuestion` in frontmatter or tells the fork to ask.
6. Commit the six files in one commit.

Advisory size: 6 files, under 20 turns.

## 7. Commands

- `git grep -n "AskUserQuestion" .claude/skills/dev-cf-workers-setup .claude/skills/dev-cf-domain-purchase` (expect only data/*.json fixture hits after your edits, and zero in SKILL.mds)
- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` (record; live-tree case may still be red here since sibling unit 1's scanner change is not on this worktree)

Keep outputs through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Both SKILL.mds clean of `AskUserQuestion`; all asking prose is report/HALT/parent-record; the six files committed; report the commit id.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
