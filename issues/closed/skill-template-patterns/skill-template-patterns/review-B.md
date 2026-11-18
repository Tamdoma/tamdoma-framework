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

## Merge attempt 3092ede7-0d7c-4f0e-a3bf-65d5e2776126 (2026-11-18)

The command applied the rebase onto `56b27e4d374ad28092e91a10647b7547f9c791b1`; worktree HEAD is the supplied top `2657d069cc7b52fb4671009c42ad670de279993b`, clean. Range-diff from the reviewed range to the rebased range shows all three commits unchanged. No fetch or rebase performed by B.

Initial merge verify run `3bfdd4f6-c040-47d8-91bf-57d8a5a3987f` ran `bun run framework:verify` and exited 1. Read its kept log with akrogon log: `implementation/check-verify-1795016040061-1649040.log`. The only recorded failing title is `capture enforces its settle bound while a load handler blocks page tasks` in dev-cf-workers-deploy/test/deploy-core.test.ts:10605. Its elapsed-time assertion expected less than 1800 ms and observed 2242 ms. The runner completed with 624 pass, 1 fail for that suite.

The leaf changes only four authoring templates and two lesson records. The failing case serves its own blocking-load HTML and calls captureSite with a 500 ms settle bound; neither it nor its capture implementation consumes these templates. No touched file or plausible causal path connects this timing failure to the leaf. Apply the lifecycle unchanged-head retry: `akrogon verify --attempt 3092ede7-0d7c-4f0e-a3bf-65d5e2776126` on the same top, before considering any repair.

Rechecked the applied template sections and lesson diff. The retired active lesson line remains absent after rebase. Both live skill pointers, deliverable_dir teaching, context_loading target mappings, and the required dispatch example remain intact. The initial merge log on this top includes passing lane tests for arch-create-wireframe and design-create-mockup and a successful skills scan. Gathered the completion owner's ISSUE.md and sole leaf brief for the completion update. No test-file changes or new trailers are involved.

The unchanged-head retry completed green: merge verify run `351db64d-2962-4d5f-a423-1e6815049e1f`, `verify verify: 0 implementation/check-verify-1795016786388-1991644.log`, `verify merge 2657d069cc7b52fb4671009c42ad670de279993b: green`. Read the kept log with akrogon log. The previously failing capture test passed in 541.44 ms. Disposition: **inconsistent**, with the original red and retry green logs recorded above. No code repair or known-red cover was needed. Proceed to merged --check on the tested top.

`akrogon phase skill-template-patterns merged --slot B --check --attempt 3092ede7-0d7c-4f0e-a3bf-65d5e2776126` returned `ok` on the tested top. No gate or trailer refusal. Completion owner has one leaf, whose brief was read above.

The merged call returned `rerun tested=2657d069cc7b52fb4671009c42ad670de279993b pushed=1e182f02d26193f653485106a29599e809a1c9fb`: remote main advanced and the command rebased the holder. No completion occurred. Run the required verify, gate and merged sequence again under the same attempt on the command-applied new head.

The new base is `2a6a529b8b92ab052522f4061699b29c8bdcf6e6`. Range-diff `56b27e4d374ad28092e91a10647b7547f9c791b1..2657d069cc7b52fb4671009c42ad670de279993b` against `2a6a529b8b92ab052522f4061699b29c8bdcf6e6..1e182f02d26193f653485106a29599e809a1c9fb` again shows all three leaf commits unchanged. No repair or manual rebase by B. Completion-notice dependency setup passed: `check broadcast-setup: 0 implementation/check-broadcast-setup-1795016929619-2431118.log`, read with akrogon log. It installed no changes and made no external delivery.

New-top verify run `73dcf6be-49ab-4ef0-b9c7-44459eb3c8fb` passed: `verify verify: 0 implementation/check-verify-1795017499388-2322290.log`, `verify merge 1e182f02d26193f653485106a29599e809a1c9fb: green`. Read the kept log with akrogon log. Both required lane cases and skills scan pass; the earlier timing case passes in 556.92 ms. Proceed with the same-attempt gate and merged call using the gathered sole-leaf completion brief.
