# Leaf review brief, slot C, 2026-10-10

Review every draft as the implementer who must build it. Drafts (scratch, read-only for you):
- /home/ivan/.claude/jobs/006b0531/tmp/drafts/akrogon/worktree-isolation/ (ISSUE.md, worktree-store, check-env, leaf-env-file, worktree-reconciler, base-run)
- /home/ivan/.claude/jobs/006b0531/tmp/drafts/framework/worktree-isolation/ (ISSUE.md, copyfile-install, root-influence, check-scratch, recording-consumers)

Check against: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/CHART.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/*.md Taken sections, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/proofs.md, /home/ivan/.claude/skills/chart-issues/assets/shapes.md (Leaf files, readiness.yaml, Preflight and validation audit rules), /home/ivan/.claude/skills/chart-issues/assets/standing-design.md, and the live source in akrogon and framework.

Look for: a done-criterion that cannot be met within the leaf's ownership or dependencies; a binding decision missing, changed or placed in the wrong leaf; a cross-leaf promise with no owner; an external command with no proof row; a criterion naming a test file, assertion, count or merge_checks command; a leaf touching issues/ paths; wrong owned surfaces.

Drafter open points to rule on:
1. worktree-store and check-env both edit withSetup (config.ts:256-267) in parallel, with a fixed composed order in both designs.
2. leaf-env-file refuses dispatch when a declared env: name is missing from the root .env (not in outside-inputs 2a).
3. check-scratch: the path-security.ts:98-108 guidance change also applies to consumer-project skill outputs.
4. base-run: the skill paragraph change is assigned to the red-base-wait chart.
5. check-scratch leaves the fixed-name writer list to the implementer, found by running under the sensor.

Return disagreements only, each with evidence and the exact fix. Short. Read-only.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/leaves-review-C.md
