## 1. Goal

Fix review B F1 (D7, criterion 3): the local-business Lens annotation repair must rebuild projected page data using the site's stamped IA plan.

## 2. Numbered acceptance criteria

1. The `site-client-review` blueprint phase binds the same `page_plan_path` as development-build-verify. The real batch-lane repair emits that value on its site_annotations unit.
2. The precommitted boundary test runs a real annotation rebuild and checks both the copy edit and the office-towns list in derived JSON and rendered HTML. Existing closure assertions stay green.

## 3. Read-first list

Read the repository instructions, `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`, the `site-client-review` phase and stage description in `.claude/workspaces/website/blueprints/local-business-website.md`, `SITE_ANNOTATION_INPUT_KEYS` in `.claude/skills/_shared/scripts/batch-lane.ts`, and `.claude/hooks/tests/page-data-annotations-dispatch.test.ts`. Copy the existing meta_mapping_path producer-input pattern.

## 4. Change list and needed interfaces

Repair wave 1. Own only the local-business blueprint and batch-lane.ts. Add the existing IA plan binding to the gate and forward it through the existing site_annotations allowlist, preserving envelope-authored override semantics. Unit test runs the real existing scratch fixture and resolves the plan to a native path for rebuild so it is independent of the F2 worker. No shared live consumer.

## 5. Do-not, reasons and exceptions

Do not edit tests, any other blueprints, extraction code, recordings, unrelated producer fields, or invoke any live/paid operation. The precommitted test belongs to A. Return a mismatch with evidence if the contract does not fit. Never use git stash; if WIP is necessary, commit it, then soft-reset to the creation commit before making the single returned commit.

## 6. Ordered steps

Trace checkpoint binding -> gate handoff -> existing allowlist -> repair unit. Bind/forward the one missing key. Run the target test, inspect diff and commit exactly the two scoped edits.

## 7. Commands

Use `akrogon run-check --name ccp-fix-f1-worker -- bun test ./.claude/hooks/tests/page-data-annotations-dispatch.test.ts` after the configured frozen install with the common lock. No full verify, no phase commands.

## 8. Done-when, evidence and report

Return commit ID, changes and reasons, tests and log paths, limitations, and unverified criteria. Cite exit and command. Worker worktree clean.

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/composition-contract-by-prop-u10`. Creation commit: `d24303cfd68f113927f47f1e055e70f477df023a`.
