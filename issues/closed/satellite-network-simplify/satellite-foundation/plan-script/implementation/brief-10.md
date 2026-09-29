# Brief 10: Skill doc and instruction rewrites

## 1. Goal

Implement plan checklist item 19 and every plan-named doc update. Acceptance A12, plus closing
brief-2's instruction grep test. Depends on briefs 1-9 only for accurate command/file references;
no code changes except docs.

## 2. Numbered acceptance criteria

1. `.claude/skills/arch-plan-satellite-network/SKILL.md` documents the `init` and `plan` routes, pins
   `claude-opus-5-5`/`low`, states the no-concurrent-plans limitation once, and passes `skills:scan`
   and `contracts:verify`.
2. `arch-discover-page-schema/entity-intake.md`, `process.md`, and `kit/quickref.md` state the
   null-intake preimage rule and renderer-contract-only re-derivation; grep proves no stale
   re-derivation claim remains in those three files.
3. `dev-cf-domain-purchase/subroutines/phases/per-network.md` step 4 and
   `prep/adopt-existing-zone.md` cite `effectiveSiteDomain` instead of restating the merge; the
   adopt subroutine performs ledger writes via `satellite-ledger-cli.ts`.
4. `validation/post-purchase.md` confirmation follows the CLI-written ledger state.
5. `admin-satellite-network-decommission/subroutines/finalize/update-ledger.md` writes go through the
   CLI `write-teardown` command.
6. `design-bootstrap-image-slots` docs: grep every claim describing slot derivation and update each
   stale page to name the slot-plan file; report files changed or none.
7. Brief-2's instruction grep test passes: no SKILL.md or subroutine under `.claude/skills` instructs
   Write or Edit to a ledger path. Every additional file the grep catches is rewritten to call the
   CLI and listed in the report.
8. Workspace README version line updated from 0.3.0-only to 0.3.0/0.4.0.
9. `bun run skills:scan` and `bun run contracts:verify` pass.

## 3. Read-first list

- `plan.md` checklist item 19 and the Agent/Human docs lists (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` (frontmatter pattern to copy)
- The doc files named in criteria 2-6 and 8
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts` (command references)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: the new SKILL.md plus the docs named above. Grep for skill-name enumerations that must include
the new skill (precedent: `test-satellite-network-blueprint.ts` satellite enumerations) and update
only if the new skill belongs; report the grep and the decision.

## 5. Do-not, reasons and exceptions

- Do not change code or schemas. Reason: docs-only unit. Exception: none (return a mismatch if a doc
  cannot be written truthfully against the code).
- Do not restate merge/hash/lock rules in prose; cite the owning function. Reason: citations do not
  drift. Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: code stays frozen because this unit is docs; prose cites owners because copies drift;
  `issues/` stays untouched because the lifecycle rejects it; scope changes come back as mismatches
  unless B revises this brief.

## 6. Ordered steps

1. SKILL.md with scan/verify passing (criteria 1, 9).
2. Page-schema doc updates with stale-claim grep (criterion 2).
3. Purchase and decommission instruction rewrites (criteria 3-5).
4. Image-slot doc grep and updates (criterion 6); README line (criterion 8).
5. Instruction grep test green with full rewritten-file list (criterion 7); enumeration grep decision;
   run section 7.

Advisory size: about 10 small files, under 24 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun run skills:scan
bun test ./<brief-2 instruction grep test>
```

Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-9 hold with pasted outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
