# Implementation report: systemic-problem-offer

Base: `417f5e86017b984ca177cccfbcf949271a524a5a` (`origin/main`, `AKROGON_BASE` from `akrogon config`)
Committed head: `94b651808c6f2c849c41c331e5a9a0d02872064b`
Mode: `implement: inline` in `akrogon config`; A implemented directly, no workers, no sub-briefs. No paid launches, no grants used.

## Refreshes (Shared context)

- Before first unit: `git fetch origin` exit 0. Prior base `417f5e86017b984ca177cccfbcf949271a524a5a`, new base `417f5e86017b984ca177cccfbcf949271a524a5a`. Prior head `417f5e86017b984ca177cccfbcf949271a524a5a`, new head same. No move, no rebase.
- After commit, before proofs: `git fetch origin` exit 0. Prior base `417f5e86017b984ca177cccfbcf949271a524a5a`, new base same. Prior head `94b651808c6f2c849c41c331e5a9a0d02872064b`, new head same (already on `origin/main`). No move, no rebase, no stash.

## Changed files

- `.claude/workflow/orchestrator.md`: added `## Framework Problems` directly after `## Core Responsibilities` (criterion 1), verbatim from design: framework-cause and operator-caught triggers, three systemic questions, systemic verdict, offer in next message after repair rounds with no run stop and one offer per problem, `/seed-issue` only on yes, no answer is no, no offer for other problems.
- `.claude/workflow/orchestrator/parallel.md`: `Exits by cause` checker-mismatch sentence now offers the report and files only on yes, exits through framework fix and rerun; sanction tail kept (criterion 2).
- `CLAUDE.md`: `On session start:` becomes `On session start and after the conversation is compacted:`, inside framework markers, LF kept (criterion 3).

Artifact only (not on branch): `plan.md` gained `## Implementation notes` recording the model-choice reading for criteria 1 to 3 (2026-12-11). No docs beyond the three criterion files edited per plan; `.claude/workflow/AREA.md` claim "read on session start" stays true. No test files changed, so no `Test-Change:` trailer applies.

## Proofs

F1. Criterion 1. Proof form: reviewing-seat reading on final head `94b651808c`. Evidence: `.claude/workflow/orchestrator.md` `## Framework Problems` section holds trigger, three questions, verdict, non-stopping offer, yes-only `/seed-issue`. No test pins the words (design and plan bar it).

F2. Criterion 2. Proof form: reviewing-seat reading on final head `94b651808c`. Evidence: `.claude/workflow/orchestrator/parallel.md` `Exits by cause` paragraph offers a proven checker mismatch, files only on yes, keeps fix, rerun and sanction rule.

F3. Criterion 3. Proof form: reviewing-seat reading on final head `94b651808c`. Evidence: `CLAUDE.md` line reads `On session start and after the conversation is compacted:` inside markers, version line unchanged.

F4. Criterion 4. Command: `akrogon run-check --name criteria-cheap -- bun run framework:verify:cheap`, preceded by config setup `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (exit 0, 0s).
Run on commit `94b651808c6f2c849c41c331e5a9a0d02872064b`, wall time 8s, exit 0.
Kept line: `check criteria-cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-problem-reports/systemic-problem-offer/implementation/check-criteria-cheap-1797006890871-1706199.log`
Decisive excerpt: `contracts:verify | contracts: ok`, `skills:typecheck Done`, `hooks:typecheck Done`, no failing lane; run id `b9e5847b-8e63-4c0e-95c3-309444e2aef3`.

F5. `akrogon verify` on committed head `94b651808c6f2c849c41c331e5a9a0d02872064b`, wall time 12s, exit 0. Ran config `setup` and `checks.cheap`; no `merge_checks` run by this seat.
Kept lines:
- `verify setup: 0 .../implementation/check-setup-1797006896553-1707143.log`
- `verify cheap: 0 .../implementation/check-cheap-1797006905119-1707143.log`
- `verify leaf 94b651808c6f2c849c41c331e5a9a0d02872064b: green`

## Known limitations and unverified criteria

- Unproven by this leaf (per plan): that an agent makes the offer at the right moment in a real run, and that it rereads `orchestrator.md` after a real compaction. Criteria 1 to 3 await the reviewing seat's reading on the final head; A does not self-prove them.
- No other limitations. Worktree clean at handoff; branch holds only the three files above.
