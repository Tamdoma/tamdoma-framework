# Implementation report: step-commits

Base: `ead88a1771f93144035299920451266ebdd3d63d`
Head: `737ecaa7b` (branch `step-commits`, tree clean)
Mode: delegated, 5 units in 4 waves (U1; U2; U3; U4+U5), then B-direct finale.

## Changed files and reasons

New:
- `.claude/hooks/infrastructure/step-commit.ts` — the only commit entry:
  `commitStepOutputs`, `resolveStepOutputs`, `buildStepCommitSubject`,
  6-pattern blocklist, status/add/`commit --only` scoping, 3x `index.lock`
  retry, never throws.
- `.claude/hooks/tests/step-commit.test.ts` — 13 real-git cases (AC1-AC8).

Rewritten/shrunk:
- `git-ops.ts` — keeps `gitStatusPorcelain`, `gitStageFiles`, `gitCommitOnly`,
  `sanitizeCommitMessage` (+2s timeouts, `exitCode`); branch/merge/scan fns gone.
- `git-config.ts` — `{ enabled }` only.
- `git-ops.test.ts` — keepers only, 11 tests.

Wired:
- `skill-completion.ts` — commit in `processDirectSkillCompletion` and
  `processVerifiedSkillCompletion` (reuses the one snapshot read), verified
  path only, manual/user/system skip, fail-open.
- `advance-phase.ts` — commit on `advanced` with manifest/gate outputs.
- `hook-state-checkpoint.ts` — commit on cleared gate from latest completed
  record, else no-op.
- `posttool-core.ts`, `posttool-skill.ts` — emitters and drain block deleted.

Deleted:
- `workflow/scripts/git-executor.ts`, `posttool-git-executor.ts`,
  `git-signals.ts`, `git-messages.ts`, `git-executor/signals/messages.test.ts`,
  `hooks:git-drain` script, `git_state`/`git_queue` fields.

Docs/checksums:
- `validation.md` (fail-open step-commit sentence),
  `workflow/AREA.md` (dropped git-drain line), `checksums.json` (surgical:
  6 removed, 21 rehashed).

Tests migrated: `dispatch-outcome`, `effort-evidence-reconcile`,
`effort-failures`, `posttool-progression`, `posttool-skill`,
`subagent-stop-completion`, `hook-state`, `hook-runtime-overhead`,
`hook-syntax`, `verification-gates` (2 pins).

## Commands run with results

- `bun run hooks:selftest` → 1840 pass, 0 fail, 120 files (final head).
- `bun run hooks:parity` → 17 pass, 0 fail (after every pick + final).
- `bun run contracts:verify` → `contracts: ok` (pre-existing
  test-audit-backlink-portfolio warnings only; after every pick + final).
- `bun run hooks:typecheck` → clean.
- `bun test --isolate step-commit.test.ts git-ops.test.ts` → 24 pass
  (index.lock case ~306ms, files <0.5s).
- `bun test --isolate` on 9 U5 files → 183 pass.
- Lane `git status` clean after suite (no phantom commits; fixtures use
  blocked paths or non-git temp roots).

## Replay proof (temp repo, kept path)

`/tmp/step-commits-replay-yj1DFE`: two sibling `work.items` handoffs sharing
`out/` committed exactly `out/a.txt` then `out/b.txt` with subject
`site-rewrite: phase-a done (2/5)`; duplicate key skipped; pre-staged
`outsider.txt` stayed staged and out of HEAD; `Co-Authored-By` count 0.
Planted `.git/index.lock` printed `git add -- <1 files> failed exit 128` +
stderr in 0.36s and left `out/c.txt` uncommitted.

## Known limitations

- Batches in one phase share one subject (locked format has no batch id).
- Concurrent same-repo commits retry the lock visibly instead of queuing.
- `.spec/`/`.temp/`-rooted handoffs commit nothing by design (blocklist wins).
- U5 premise deviation: temp-root fixtures rebind the spec root past the
  sandbox-disabled config, so verified completions there assert
  `step_commits` growth rather than `[]`; intent preserved, nothing weakened.
- B repair: U2's second `readEffectivePhaseSnapshot()` violated the
  one-snapshot guard (phase-actor test caught it, confirmed failing on lane
  and passing at base `ead88a177`); relocated the commit into the two
  progression functions reusing the existing read, and updated the
  source-shape pins in `hook-runtime-overhead` + `verification-gates` tests.
  Full suite re-greened after.

## Unverified criteria

None. AC1-AC10 all covered: AC1-AC8 by `step-commit.test.ts` + replay,
AC9 by deletions + grep, AC10 by parity/contracts above.

## Repair round 1 (check.fix)

Reviewed head: `737ecaa7b` → repaired head: `2f58ed482`
Commits: worker `a27f2851e` (cherry-picked), B-direct `2f58ed482`.

- F1 fixed: both completion paths skip the commit when disposition is
  `blocked` (direct evaluates first); regression file
  `step-commit-disposition.test.ts` (blocked + passing controls, direct and
  blueprint-mismatch). No existing assert flipped.
- F2 fixed: `blueprint-call.md:44-45` now states the synchronous step
  commit; repo-wide "git signal" prose gone.
- B-N1/B-N3 done: `UNCOMMITTED` frozen, `:(literal)` pathspecs +
  bracket-filename case. A-N1 refuted by experiment (see plan notes);
  A-N2/A-N3 left as-is (one key per completion event; no cap needed).
- B-direct: `blueprintCommitPosition` moved back inside the fail-open
  try (worker had it outside); checksums rehashed for 4 files.

Verification: selftest 1845/0 (121 files), parity 17/0, contracts ok,
typecheck clean, lane clean after suite.
