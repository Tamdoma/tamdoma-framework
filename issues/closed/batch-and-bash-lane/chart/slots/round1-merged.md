# batch-and-bash-lane round 1: merged (A, B, F) at e12399723

## Q1 helper-language
- (all) Port make-batch-handoffs, make-repair-handoffs and sync-manifest to TypeScript under bun. None of the three changed in the merge. Both runtime forms still block: `bash make-batch-handoffs.sh <workspace paths>` and the direct `sync-manifest.sh <manifest>` form (write-content/subroutines/finalize/sync-manifest.md:36) hit classify-spec-bash-mutation.ts:974-975 (A probe, F).
- (F) Shape: one batch-lane.ts with createHandoffs, repairHandoffs and syncManifest behind a thin CLI, one shared handoff writer and one boundary parser. This removes three nested bun subprocesses (make-batch-handoffs.sh:37-39, 48-50, 111), the awk YAML rewrite (sync-manifest.sh:29-39) and about 80 duplicated lines between the two generators.
- (F) Delete the `.batches.yaml` sidecar. make-repair-handoffs.sh:4-5 says manifest-enforcement needs it, but manifest-enforcement.ts:97-109 checks only `inputs.unit_id` handoffs and never reads batches.
- (F) Outside source: Google Shell Style Guide, "When to use Shell", https://google.github.io/styleguide/shellguide.html, read 2026-09-26. Rewrite in a structured language past 100 lines or with non-trivial control flow. The generators are 154 and 160 lines.
- (B, F) Rejected: trusting `bash <.claude script>`. It reopens the shape the guard's tests block (write-lane-reachability.test.ts:975-976, 1039-1040).
- (all) Leave make-batch-slots.sh alone. It is a framework-repo generator with no .spec argument. run-slot-scratch.ts and check-slot-scratch-run.ts are effort proof tools and not lane helpers.
- (B, F) Pitfall: three merged variant leaves call the shell generator (design-create-mockup/subroutines/prep/variant-planner.md:44,274,331). The port must keep create, repair and review-only modes, extra unit fields and inject-context.ts:208-225 create-brief injection. Port fixtures include write-batch, dev-extract-batch and the variant worker. batch-scripts.test.ts:23-26 keeps its assertions with new paths.

## Q2 completion-authority
- (all) File presence = coverage, worker log = outcome, gate = acceptance and repair selection. Gate-failed units are repaired even when their file exists.
- (all) The repairs file is the envelope make-repair-handoffs.sh:7-10 already reads: `{blueprint, output_dir, units_per_batch, repairs: [{unit_id, path, kind, items, plus the unit's input keys}]}`. `kind` must be a key of the worker's batch.repairs map.
- (A, corrects F F6) One gate already writes it: rendered-variant-review (test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md:107-135), merged since 58f525efb. test-verify and test-content-quality do not (B F7, F F6). test-content-quality already writes per-file violations (content-quality-core.ts:92,161), so its adapter maps paths to units through manifest_path (F).
- (B) Reuse skill-completion.ts:96-125 for dispatch-level outcome (log exists, HALT and residue detection). Add no second terminal-state engine.
- (F) Manifest status is informational for batches. Only the two helper points enforce file-exists-complete (make-batch-handoffs.sh:105, sync-manifest.sh:33-35), so CD4 lands inside the ported module and the gate adapters.
- Disagreement, when the gate writes the file:
  - (B) Every run, with `repairs: []` on acceptance and bound to the gate run, so an old failure cannot be reused.
  - (F) Only on FAIL, and an absent file means no repair round.
  - (A) Takes B. With F's rule, a leftover file from an earlier failed round reads as a live failure.

## Q3 git add on .spec paths
- (B, F; A moved) Keep it blocked. Nothing in the framework stages .spec: git-executor.ts:34-48 blocklists it, and git-ops.ts:197-199 stages other paths under bun. The framework .gitignore:1-3 ignores .spec, and consumers commit it by hand (docs/getting-started.md:68). The #56 `git add -f` was an operator action, not a lane step.
- (F) Allowing it needs per-subcommand git parsing, because `git add -p`, `--pathspec-from-file`, `git checkout --` and `git stash` all write .spec files. That is new policy surface for an operator action.
- (A) Earlier recommended allowing plain `git add` because it writes only the index (git-scm.com/docs/git-add, read 2026-09-26). A moved: no lifecycle step needs it, and the operator can stage from their own terminal.

## Q4 read-only git on guarded paths (new, F NQ1)
- (F, A verified) `git diff`, `git log` and `git status` on deliverables and logs paths block, because git is not in READ_ONLY_COMMANDS (:61, :974-975). A's earlier probe that passed used unguarded paths. This is #56 item 3.
- (F) Fix with a read-only git subcommand allowlist, or leave it.
- (A) Pitfall: `git diff --output=<file>` writes a file, so an allowlist must refuse output flags. Reviewers can already use Read and Grep on these paths.

## Q5 unit and partition inputs (new, B Q4-A and F NQ2)
- (B) Review-only units run even when the output exists (make-batch-handoffs.sh:104-105), and create-brief inputs are injected while runtime reads are read by the worker (inject-context.ts:208-211). Recommend one canonical unit with an explicit mode (create, repair, review), validated at admission and reused by create, repair and the checks.
- (F) The variant lane adds `_variant-assignments.yaml`, checked by verify-variant-plan.ts. Is it a second partition input for CD2, and does its parser become the shared one?

## Chart corrections (all)
- The opus-effort-tiers prerequisite is done: slots are pinned (make-batch-slots.sh:19-20) and the dispatch guard is live (pretool-skill.ts:32-33,73-76). The acceptance trace runs at the pinned tier.
- #43 is still open (:786). The lock is issues/chart/hooks-reports-import/forks/bash-scan-crash.md:17 (Taken), not :12.
- parallel.md:290 cites manifest-enforcement.ts, which exists (hooks/infrastructure/enforcement/rules/). The citation is misleading, not dead: the file never checks batches (F F14).
- inject-context line shifts: 149-153 -> 152, 155-164; 170-187 -> 178-195; 228 -> 255 (F F13).

## After B rebuttal (accepted by A)
- D1: the gate publishes a run-bound repairs result only at a valid terminal verdict, with an empty list only on acceptance, consumed only with its completed gate outcome. HALT, missing evidence or a stale file means unresolved. The same timing applies to rendered-variant-review, which today writes repairs before its summary (:107-139).
- D2: no new `mode` field. Keep the wire fields `repair` and `review_only` and normalize the existing precedence once at admission (repair, then review-only, otherwise create; check-batch-reads.ts:41-46, inject-context.ts:208-211).
- D3: B keeps Q4 unchanged in this chart. Read-only git would be a separate policy extension with option-level tests, never `git` in READ_ONLY_COMMANDS. Read and Grep do not show revision diffs.
- D4: `git add -p` and `--pathspec-from-file` only select what to stage. The Q3 reason is ownership (git-executor.ts:34-48), not worktree writes. The #56 staging was an agent-session workaround, not proven operator-typed.
- D5: the sidecar is an interface (make-repair-handoffs.sh:137-145,151-154, batch-scripts.test.ts:269-273). Keep it in a contract-preserving port, or remove input, verified-input entry and tests together.
- D6: CD4 also rewrites the orchestrator and finalize instructions that derive status from disk (parallel.md:83,96,206; write-content/subroutines/finalize/sync-manifest.md:19,39).
