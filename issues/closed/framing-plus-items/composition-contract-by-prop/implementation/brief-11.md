## 1. Goal

Fix review B F2 (D7, criterion 3): the real local-business blueprint binds a marker-rooted `/.spec/.../page-plan.yaml` and both CLI chains must read that stamped plan.

## 2. Numbered acceptance criteria

1. The existing relative plan case still passes. The precommitted real blueprint marker case passes both `derive-page-data.ts` and `build-entry.ts`, producing writer headings and projected town items. Native/relative paths retain their existing meaning.
2. All seven website callers describe forwarding the flag when bound and no longer imply a marker is a native OS path. Flag stays optional where no plan is bound; no schema or projection changes.

## 3. Read-first list

Read repository instructions and `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`. Locate `--page-plan` read in `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` and follow existing flag forwarding in derive-page-data.ts and build-entry.ts. Use `resolveRepoPathField` from `.claude/skills/_shared/libraries/repo-paths/index.ts` and the marker rule in `.claude/workflow/orchestrator/handoff-schema.md`. Read the marker/relative test at the end of `.claude/hooks/tests/page-data-build-entry.test.ts`.

## 4. Change list and needed interfaces

Repair wave 1. Own extract-template-family.ts and the seven flag-bearing dev-build-astro subroutines (prep/derive-page-data; phases/content-extraction, whole-skill-default, build-verify, post-build-gate; targeted/apply-change, apply-site-annotations). Normalize a bound `/.spec/` plan path with the shared resolver once at the actual plan read. Keep other native or relative paths, the build entry's child cwd handling, parsing/refusal, and flag chain unchanged. Update the instructions to say the flag accepts the marker path and the extractor resolves it. Tests run in their own scratch, no shared live consumer.

## 5. Do-not, reasons and exceptions

Do not edit tests, batch lane, blueprints, other flags, shared resolver, recordings, or invoke any live/paid operation. Existing relative case must not be weakened, and the marker test is owned by A. Report a mismatch with evidence if an interface differs. Never use git stash; if WIP is necessary, commit it, then soft-reset to the creation commit before making the single returned commit.

## 6. Ordered steps

Trace marker from blueprint through both CLI chains; normalize it exactly where read. Align the seven input declarations/invocation instructions. Run target proof and check diff; commit independently of F1.

## 7. Commands

After configured frozen install with the common lock, run `akrogon run-check --name ccp-fix-f2-worker -- bun test ./.claude/hooks/tests/page-data-build-entry.test.ts --test-name-pattern 'forwarded page plan'` and `akrogon run-check --name ccp-fix-f2-docs-worker -- bun test ./.claude/hooks/tests/page-plan-flag-docs.test.ts`. No full verify or phase command.

## 8. Done-when, evidence and report

Return commit ID, changed files and reasons, tests and log paths, limitations, and unverified criteria. Cite exit and command. Worker worktree clean.

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/composition-contract-by-prop-u11`. Creation commit: `d24303cfd68f113927f47f1e055e70f477df023a`.
