# Review B: skill-template-patterns

Date: 2026-11-18. Phase: check.review, initial blind review.
Base: `72abc1ff8d5b30cdae4d7e102cf7adc85553251a`.
Reviewed head: `bba32976599cf98c54086a780ffd102b08ea8492`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and contract review

Read the brief, design, plan, implementation report, standing design and check-issue references. Reviewed all six changed files against the three done-criteria and D1–D7. No code or test changes, skipped tests, runner changes, or changes outside the owned scope.

The three authoring sections replace their entire unit_execution examples with instructions to copy the appropriate live skill. Both named skills exist at `.claude/skills/<name>/SKILL.md`: arch-create-wireframe declares the workspace-context/unit-specs lane, and design-create-mockup declares the output-local lane. The existing lane test discovers both skills and validates their patterns through decideSpecPath. The removed stale subroutine_path example is gone. The context_loading.targets.subroutines mappings and partitioned dispatch example remain.

All four files now teach deliverable_dir, including single-file output. Read the unchanged `.claude/guides/creating-skills.md`, `.claude/skills/meta-create-skill/SKILL.md`, and `.claude/workflow/orchestrator/handoff-schema.md` Outputs section. The corrected teaching agrees with the documented contract and `.claude/hooks/validation/validate-handoff-schema.ts`, which rejects deliverable_path and requires deliverable_dir for artifact skills. Followed docs/reference-index.md and the skills area entry. No AREA.md changed and no affected index pointer needs updating.

The lesson diff removes only the targeted active line and appends the Applied entry referencing `7e7c1333e9`, the commit removing the copied blocks. A search of the template and meta-create-skill authoring directories finds no remaining spec_path_pattern, manifest_path_pattern or batch_assignments_pattern keys. This removes the lesson's copied-pattern mechanism from the owned authoring surfaces. The history remains available.

## Verification evidence

Read the following kept logs with `akrogon log`, and checked their successful check_end records in issues/timings.jsonl:

- `check grep-absent: 0 implementation/check-grep-absent-1795006123143-1549374.log`: empty output for the four forbidden names across all four files. The wrapper treats grep's no-match exit as the expected outcome.
- `check grep-pointers: 0 implementation/check-grep-pointers-1795006126826-1550086.log`: both live skill references appear in every required section. Read each changed section directly.
- `check lanes-head: 0 implementation/check-lanes-head-1795006130069-1550561.log`: 7 pass, 0 fail, including both pointed-at skills.
- `check scan-head: 0 implementation/check-scan-head-1795006131718-1550694.log`: 98 compliant, 0 failures.
- `check learnings-diff: 0 implementation/check-learnings-diff-1795006134007-1550958.log`: required removal and Applied entry present.
- `check cheap: 0 implementation/check-cheap-1795006159400-1551436.log`: configured cheap checks complete. Verify receipt `fbeafc3c-7071-42e8-86f5-a94346a1b7fa` in issues/verify-runs.jsonl records setup 0 and cheap exit 0 on the exact reviewed head.

All head proofs ran after the final commit at 12:48:39 UTC. Their commands match the plan's intended scope and outcomes. No proof-command correction, changed test expectation, or stale proof requires follow-up. Existing evidence is sufficient, so no checks were repeated. No paid/live operations or grant counts apply.

## Test-Change trailers

`git log 72abc1ff8d5b30cdae4d7e102cf7adc85553251a..HEAD --format='%H%n%B'` contains no Test-Change trailers. None is required: no changed path matches src/test-files.ts, and the locked design calls for existing checks plus review rather than new prose assertions.
