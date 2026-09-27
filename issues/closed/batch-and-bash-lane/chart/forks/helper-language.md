# Helper language

## Question

### Q17 · Should make-batch-handoffs, make-repair-handoffs and sync-manifest be ported from .sh to TypeScript run by bun, with YAML parsed structurally and the old files deleted, instead of adding a narrow trust rule for the shell helpers?

### Carries
- CLAUDE.md: "Source is TypeScript ... Always edit .ts files".
- classify-spec-bash-mutation.ts:62-63 TRUSTED_RUNNERS: bun and node under .claude/.
- Operator Q6 verbatim (CHART.md Constraints).

## Findings
Round 1 at e12399723: slots/round1-A.md, round1-B.md, round1-fable.md, round1-merged.md, round1-rebuttal-B.md.
- (all) Port. None of the three helpers changed in the merge. `bash make-batch-handoffs.sh <workspace paths>` and the direct `sync-manifest.sh <manifest>` form (write-content/subroutines/finalize/sync-manifest.md:36) still block at classify-spec-bash-mutation.ts:974-975 (A probe, F).
- (F) One batch-lane.ts with createHandoffs, repairHandoffs and syncManifest behind a thin CLI, sharing one handoff writer and one boundary parser. It removes three nested bun subprocesses (make-batch-handoffs.sh:37-39,48-50,111), the awk YAML rewrite (sync-manifest.sh:29-39), warn-only unassigned units (:87-89, becomes an error) and about 80 duplicated lines.
- (F) Outside source: Google Shell Style Guide, "When to use Shell", https://google.github.io/styleguide/shellguide.html, read 2026-09-26. Rewrite in a structured language past 100 lines or with non-trivial control flow. The generators are 154 and 160 lines.
- (B, F) Rejected: trusting `bash <.claude script>`. It reopens a shape the guard's tests block (write-lane-reachability.test.ts:975-976,1039-1040). A TS wrapper around the same shell keeps its defects.
- (B D5, A) Keep the `.batches.yaml` sidecar in the port. It is an interface (make-repair-handoffs.sh:137-145,151-154, batch-scripts.test.ts:269-273), even though its stated manifest-enforcement reason is wrong (F). Removing it is a separate change to input, verified-input entry and tests together.
- (B, F) Pitfall: three merged variant leaves call the generator (variant-planner.md:44,274,331). Keep create, repair and review-only behaviour, extra unit fields and inject-context.ts:208-225 create-brief injection. Port fixtures cover write-batch, dev-extract-batch and design-variant-batch. batch-scripts.test.ts:23-26 keeps its assertions with new paths.

## Taken
Operator 2026-09-26: "17a". Taken: port the three helpers to one TypeScript module under bun, contract kept, sidecar kept in the port, fixtures cover write-batch, dev-extract-batch and design-variant-batch.
