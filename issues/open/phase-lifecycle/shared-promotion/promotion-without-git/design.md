# Design: promotion-without-git

## Binding decisions, verbatim
From [promotion-ignored-state](/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/promotion-ignored-state.md), Taken, operator 2026-10-12: "1a 2a 3a" (after asking where files move and which files; answer: the existing move from `.spec/workspaces/<ws>/deliverables/<category>/<name>/` to `.spec/shared/deliverables/<category>/<name>/`, unchanged).
1. 1a: promotion is filesystem-only. Remove `git add` and the `git mv` branch (`shared-promotion.ts:273-285`). `.gitignore` is unchanged. Versioning promoted results in git (deliverables-only un-ignore plus a commit owner and size check) is a separate future chart if wanted. Binding: the leaf test runs under the shipped `.spec/` ignore rule and shows the git index unchanged.
2. 2a: write `promotion.yaml` with `original_path` into the local root before one atomic rename, then the marker. On retry, a destination whose record matches this local root is finished: required artifacts are checked, and a missing, empty or partial marker or local root is repaired. A destination that does not match is refused with paths. An interrupted promotion is reconciled before deliverable verification runs, or verification finds artifacts through the validated record, so retry is never circular. Existing `consumers` entries are never rewritten. A bare destination folder is never proof.
3. 3a: a legacy promotion with artifacts, metadata and marker present (the #217 state) is accepted after its artifacts are checked, and the step completes on its next completion run. A partial legacy state stops with paths. No bulk migration. Manual advance is not the recovery path.

(A,B) Leaf review, operator 2026-10-12: "1a | 2a" (question 1a). No completion re-entry exists after a failed or cut-off promotion. "Retry" and "next completion run" above mean a recheck command for one step: it reruns that step's completion checks and promotion repair through the shared completer, progresses the phase on success, and never starts the worker. The failure notice names it. Manual advance and a full step rerun remain foreclosed as recovery.

(A,B) Interpretation of 2a with 3a, from the leaf review: the old writer recorded `original_path` before its marker (`shared-promotion.ts:236-255,282-283`), so an old cut-off state and a new one can be identical on disk. One rule decides both: a shared record naming this local root plus present required artifacts is repaired and accepted; a missing or different record, or a missing artifact, stops with paths. "Partial legacy state" means that refused case. No version marker is added to tell old from new.

Operator alternative considered, verbatim: "1 - it's fine to remove that folder from .gitignore if it poses a problem, the only reason why I had it was because sometimes big videos and images are in there, and I don't know if Github will accept them. Consult with slot B". Settled as 1a after B's measurement (`.spec/` holds hook state, handoffs, logs and client media; GitHub blocks files above 100 MiB).

Foreclosed: `git add -f`, un-ignoring `.spec/` or `.spec/shared/`, staging only when not ignored, swallowing the staging error, treating any existing destination as done, manual advance as recovery, (A,B) rerunning the worker as recovery, a recheck that calls promotion directly and skips the shared completer.

Excluded binding decisions: step-commit-ownership (owned by step-commit-baseline), checkpoint-skip (owned by skip-advances-phase). Backlink curated-pack layout and run-root decisions belong to the backlink-audit-run chart.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, read as: all criteria are hook behavior proven at the real completion boundary (posttool completion through verification and promotion, and the recheck command through the same completer) in a temporary git repository carrying the shipped ignore block, using the existing test runner and helpers. Criterion 1 is a bug fix red on base and green on head; criteria 2-6 are new behavior, each shown by one deliberate break. Criterion 2 is proven by the real sequence: a completion that fails or is cut off, then the recheck. The existing fixture repo in `shared-promotion.test.ts` (~:140-145,279) is stageable and never tests the ignore rule; expectations relying on staging are deleted with that reason. No live run, no outside call. Proof runs in the blocking `selftest` check.

"Required artifacts" means the producer's declared obligations as resolved by deliverable verification (route `outputs_written`, work-item outputs, log-facts outputs and inventory), one rule shared by verifier and promotion (Taken 2a of systemic structure), not a second list.

## Leaf architecture
Owned surfaces:
- `.claude/hooks/infrastructure/shared-promotion.ts`: remove git calls, write the record before the rename, marker after, record-match repair, legacy acceptance, refusal with paths, consumer-entry preservation.
- `.claude/hooks/posttool/posttool-core.ts` (~:207-237) ordering, and `.claude/hooks/infrastructure/deliverable-verification.ts` only where it must resolve obligations through a validated promotion record so retry is not circular.
- (A,B) The recheck command, a script under `.claude/hooks/scripts/` beside `effort-evidence-reconcile.ts`, plus the bounded re-entry it needs in `.claude/hooks/posttool/skill-completion.ts` (a dispatch whose completion failed or was cut off can be completed again by the recheck only) and the claim state in `.claude/hooks/infrastructure/hook-state-tracking.ts` (~:415-435). It runs under the same lease and progression locks as completion. Current-phase blueprint dispatch records are already kept past their TTL (`hook-state-tracking.ts:192-204`).
- (A,B) The `shared-promotion-failed` notice text naming the recheck for that step.
- `.claude/hooks/infrastructure/paths.ts` marker reader only if the marker format changes (it should not).
- Tests under `.claude/hooks/tests/` (`shared-promotion.test.ts` and a completion-boundary test).
- Documentation stating that promotion stages files, if any, and the recheck's use where failure recovery is described.

Interfaces: `promotionResult` keeps its shape; `alreadyPromoted` is true only after record match and artifact check. `promotion.yaml` keeps its fields (`promoted_at`, `promoted_by`, `artifact_kind`, `original_path`, `consumers`).

(A,B) Cross-leaf note: step-commit-baseline also edits `skill-completion.ts` (its commit caller ~:342). The recheck reaches the step commit only through the shared completer and does not edit commit selection, so the leaves stay parallel. Whichever lands second rebases onto the other.

Exclusions: no `.gitignore` change, no step-commit change, no change to which deliverables are shared or to root derivation (`shared-promotion.ts:165-197`), no bulk migration of consumers.
