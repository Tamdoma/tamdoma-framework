# Brief 5: routes, subroutines, prose branches, package script

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-u5
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (decisions D12-D14; note IN6)
Design: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/design.md (leaf architecture, interfaces)

## 1. Goal

Wire the EmDash content-fix path into skill routes, subroutines, and consumer prose, proving done-criterion 6 and the doc/package half of criterion 8. No code prerequisite; uses only plan-fixed names.

## 2. Numbered acceptance criteria

1. `dev-build-emdash/SKILL.md` declares routes `content-fix-plan` and `content-fix-apply` in the `routes:` frontmatter map and the Routes table, with new subroutines `targeted/content-fix-plan.md` and `targeted/content-fix-apply.md` (frontmatter copied from `targeted/apply-change.md`: `name`, `parent_skill: dev-build-emdash`, `version`, `description`, `inputs`/`outputs`); the post-import invariant line names the branch instead of the halt.
2. `targeted/apply-change.md` replaces the `IMPORTED_USE_UPDATE_MODE` halt with the EmDash branch: stored values go through `run-content-fix-plan.ts` and `run-content-fix-apply.ts`, never `src/data` edits; pre-import rerun-convert behavior is unchanged. The halt string remains nowhere outside history.
3. Each of these gains an additive EmDash-branch paragraph naming the gate (deploy.yaml `worker.runtime: emdash` AND L7 `import-receipt.json` at `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/import-receipt.json`), the two CLI scripts, and that stored values never touch `src/data` while code/generator fixes stay on the file path: `technical-seo-fix.md` (`review-and-plan` runs plan before its checkpoint with `owner: emdash` rows; `apply-approved-fixes` runs apply), `remediation-coverage.md` (`owner: emdash` rows proven by `verify-content-fix-receipt.ts`, not `affected_files` or build), `dev-build-astro` `targeted/{apply-change,missing-fields,apply-site-annotations}.md`, `write-content` `targeted/apply-change.md`.
4. `package.json` registers `test:emdash-content-fixes` running the four test files with `./` prefix plus the receipt self-test (D13). `kit/quickref.md` lists the new scripts with failure codes and drops `IMPORTED_USE_UPDATE_MODE`.
5. `bun run skills:scan --json`, `bun run contracts:verify`, and `bun run hooks:typecheck` pass; a grep proves every AC-3 doc names both CLI scripts and the gate.

## 3. Read-first list

- `.../dev-build-emdash/SKILL.md` and `.../subroutines/targeted/apply-change.md` (routes map, subroutine frontmatter to copy)
- `.claude/workflow/skill-shape-contract.md` (named-routes rules: every route entry must resolve to a file)
- One AC-3 target, e.g. `.../test-verify/subroutines/verify/remediation-coverage.md` (prose style to match)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Must land first: none. Uses only plan-fixed script names, route names, gate paths, and IN2 CLI flags.
- Owns: `dev-build-emdash/SKILL.md`; `dev-build-emdash/subroutines/targeted/content-fix-plan.md` (new); `dev-build-emdash/subroutines/targeted/content-fix-apply.md` (new); `dev-build-emdash/subroutines/targeted/apply-change.md`; `dev-build-emdash/kit/quickref.md`; `.claude/workspaces/website/blueprints/technical-seo-fix.md`; `test-verify/subroutines/verify/remediation-coverage.md`; `dev-build-astro/subroutines/targeted/apply-change.md`; `dev-build-astro/subroutines/targeted/missing-fields.md`; `dev-build-astro/subroutines/targeted/apply-site-annotations.md`; `write-content/subroutines/targeted/apply-change.md`; `package.json` (one script line); `dev-build-emdash/test/route-fidelity.test.ts` (IN6 comment fix, one comment only). Touch nothing else.
- New subroutine frontmatter mirrors `apply-change.md`: `name: targeted/content-fix-plan` (resp. apply), `parent_skill: dev-build-emdash`, `version: "1.0.0"`, `description`, `inputs:` (`site_url`, `entry_map_path`, plus `fixes_path` for plan / `plan_path` for apply), `outputs:` (plan path / receipt path).
- Package script (D13): `bun test ./.claude/skills/dev-build-emdash/test/content-update.test.ts ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts && bun ./.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts --self-test`.
- New-script failure codes for quickref: plan `FIX_PLAN_FAILED`/`ENTRY_MAP_INVALID`/`USAGE`; apply `FIX_APPLY_FAILED`/`USAGE`; verifier `RECEIPT_*`; library `ENTRY_LOCKED` return (not a throw), `CONTENT_UPDATE_FAILED` on transport errors. Keep codes the scripts actually emit; if a script is not landed yet, use these plan-fixed names.

## 5. Do-not, reasons and exceptions

- Do not edit any script, test, or other code; units 1-4 own them. Exception: the single IN6 comment.
- Do not rewrite the owned docs; append one branch paragraph (or a few lines) per doc, file path stays default. Exception: `apply-change.md`, where the halt paragraph is replaced, and SKILL.md routes/invariant lines.
- Do not invent new gates, flags, or paths beyond section-4; units 2 and 4 implement exactly these. Exception: none.
- Do not run the full `framework:verify`; it is A's long pole. Exception: none.
- On any conflict between this brief and the plan or live docs, return a mismatch with evidence instead of changing scope or an interface; only a revised brief from A authorizes that change.
- Restated: docs plus one script line plus one comment, additive branches only, exact plan-fixed names, no full verify, mismatch back to A on conflict.

## 6. Ordered steps

0. `bun install` in the worktree, then read the section-3 files. Advisory size: ~14 small files, under 12 turns.
1. Write the two new subroutine docs and the SKILL.md route/invariant edits (AC 1).
2. Rewrite `apply-change.md`'s halt paragraph (AC 2); fix the IN6 comment; update `quickref.md` (AC 4).
3. Add the five branch paragraphs (AC 3) and the `package.json` script line (AC 4).
4. Run the grep proof plus the section-7 commands; paste results. Commit only the owned paths.

## 7. Commands

```bash
grep -rn "run-content-fix-plan\|run-content-fix-apply" ./.claude/skills/dev-build-emdash/SKILL.md ./.claude/skills/dev-build-emdash/subroutines/targeted/ ./.claude/workspaces/website/blueprints/technical-seo-fix.md ./.claude/skills/test-verify/subroutines/verify/remediation-coverage.md ./.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md ./.claude/skills/dev-build-astro/subroutines/targeted/missing-fields.md ./.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md ./.claude/skills/write-content/subroutines/targeted/apply-change.md
grep -rn "IMPORTED_USE_UPDATE_MODE" ./.claude/ | grep -v history || true
bun run skills:scan --json
export AKROGON_BASE=27827b928e2781cbdd8afd4a8c354464123a72a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run hooks:typecheck
```

Run only these; A runs the full suite. All take seconds to minutes.

## 8. Done-when, evidence and report

Done when AC 1-5 hold, the section-7 commands pass, and only the owned paths are committed. Report the commit ID, paste command results, link each AC to its evidence, and fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
