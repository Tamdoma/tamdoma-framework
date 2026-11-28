## 1. Goal
U3, wave 2. Implement D4: replace copied field shapes and two inline hash recipes with the injected contract and one committed command.

## 2. Numbered acceptance criteria
1. C2: No hand-copied draft field list or inline `bun -e` hash block in the three owned docs. Page writers use the injected `## Evidence draft fields` section, hash their body from the committed submode and use its output to complete the draft before assembly. B reads the final docs to verify.
2. Existing instructions for draft vs swap, topic fact attribution, exact route copying and choice/chrome/display-only work still apply. The existing focused doc/context tests remain green. A reruns the C1/C4 proofs after integration.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`, the three owned docs, the `hash-final-body` branch in `.claude/skills/write-satellite-content/scripts/assemble-page.ts` and the evidence section/description source under the writer skill. Use the existing `## Log facts` reference in the worker as the pattern for pointing to injected context. `planning-prototype.patch` is optional; take only owned paths and correct the draft versus swap instructions instead of applying verbatim. Read the focused doc tests in section 7.

## 4. Change list and needed interfaces
Prerequisites U1 and U2 (renderer and hash command) must be picked first. No shared test resource. Detached worktree `/home/ivan/.akrogon/worktrees/framework/render-evidence-contract-u3` at `1d3d70174e9b98bb1858798b077f9e372904823d`. Own only:
- `.claude/skills/write-satellite-batch/SKILL.md` Work: call `bun .claude/skills/write-satellite-content/scripts/assemble-page.ts hash-final-body <spec_path> <body_path> <evidence_path>` from repo root, then use its `{final_body, hash}` for the draft judged links and hash. Explain the actual draft body path as distinct from any published `path`. Seed/update the draft (especially revised anchor or a refusal) before hashing; don't require a placeholder judgment hash. Do not tell a swap worker to insert a sentinel. Recompute when a body edit or link input changes before retrying assembly. Remove stamped field enumeration, retain do-not-edit after `ASSEMBLY_OK`. Keep the topic binding re-judgment instruction and non-page lanes.
- `.claude/skills/write-satellite-content/kit/quickref.md`: replace the field list and passage shape with a reference to the contract. Keep the topic publisher guidance and the assembly/verify flow, not a redundant anchor field list.
- `.claude/skills/write-satellite-content/subroutines/shared/repair-page-procedure.md`: scope text to page repair only, not `dilutor_choice`, keep exact route-copy rule and update/swap scoping (`dilutor_refresh`, `outcome.slugs`) and distinguish draft conversion vs already-published swap. Point to batch Work for the common hash/assembly loop and contract for shape and meanings. Remove refusal enumeration including the duplicate target rule; retain workflow when genuinely unfixable and the verification outcome.

## 5. Do-not, reasons and exceptions
Do not edit tests, TypeScript, schema or other docs. Do not change scratch behavior (#880) or unrelated workflow. On a wrong test or interface mismatch, report evidence rather than changing scope unless A revises the brief. Never `git stash`: repository stashes are shared. Use a second worktree for base comparison. If settling WIP commits, `git reset --soft` to creation commit and squash only your chunk into one commit. Do not remove your worktree.

## 6. Ordered steps
1. Update Work's common loop and command (C2).
2. Remove redundant shapes/recipes from the quickref and repair procedure while preserving their device-independent rules (C2).
3. Read all three final texts and run focused neighboring doc fixtures. Commit only owned files. About 3 files and 14 turns (advisory).

## 7. Commands
From worker cwd, `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` before testing. Run `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/evidence-fields-rendered/render-evidence-contract --name impl-u3-docs -- bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts ./.claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts ./.claude/skills/write-satellite-content/test/finding-records.test.ts`. A runs criterion proof and akrogon verify. Do not run merge checks.

## 8. Done-when, evidence and report
Commit C2 changes, report full hash. Keep command output through run-check as above and read via `akrogon log` before citing the receipt. B still reads the committed docs. Fill in below before returning:

Changed files and reasons (commit `8eda6d7a7bcf5fff84debbbd653453c753353830`):
- `.claude/skills/write-satellite-batch/SKILL.md`: Replaced the two inline hash recipes with the shared `hash-final-body` command and documented the draft, judgment, and assembly retry loop.
- `.claude/skills/write-satellite-content/kit/quickref.md`: Replaced copied field shapes with the injected contract reference, preserving publisher attribution and the assembly and verify flow.
- `.claude/skills/write-satellite-content/subroutines/shared/repair-page-procedure.md`: Reused the common loop and contract, keeping exact route copying, swap scope, draft conversion, and refusal handling for page repairs.

Tests run: The prescribed locked `bun install --frozen-lockfile --backend=copyfile` succeeded. `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/evidence-fields-rendered/render-evidence-contract --name impl-u3-docs -- bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts ./.claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts ./.claude/skills/write-satellite-content/test/finding-records.test.ts` passed 21 tests with 0 failures. Read receipt `check-impl-u3-docs-1795641528188-1157295.log` via `akrogon log`. `git diff --check` passed.

Known limitations: None known in the doc changes. The fixtures emitted non-fatal AJV warnings about ignored `date` and `uri` formats.

Unverified criteria: B's independent C2 read of the committed docs is pending. A will rerun C1 and C4 and run `akrogon verify` after integration.
