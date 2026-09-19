# Brief 4: composed.fixtures.ts — end-to-end + old-chain replay

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/single-skill-factory-update`

Prerequisite: briefs 1–3 landed — runner complete, `fixture-harness.ts`, `release-publisher.ts`, per-stage fixtures green.

## 1. Goal

Write `composed.fixtures.ts` covering the remaining criterion-3 end-to-end cases, all of criterion 4 (old-chain replay), and criterion 5 (spec-tree byte comparison + `committed-report-failed` rerun). Plan D9, notes N2/N3.

## 2. Numbered acceptance criteria

1. Clean-update composed case: consumer behind release → one run → `done`, exactly one merge commit, one report at `/.spec/administration/logs/admin-factory-update/<date>-<pre12>-<upstream12>.md`, one `-reconcile-` log, protected roots preserve consumer fields, `bun.lock` regenerated once.
2. Already-current repeat: second run → `noop`, no new commit, no new report.
3. Consumer that inherited `issues/` from an earlier main merge keeps that tree byte-identical and gets no upstream `issues/` additions.
4. Schema-decline case: unbumped-schema halt answered with decline (rerun without the flag still halts) → no commit, no runtime write, merge paused with `git merge --abort` printed as recovery; after abort, tree clean.
5. Live-workspace case: live workspace + stale ref → `reconcile-blocked`, no commit, no runtime write; spec tree bytes identical before/after (criterion 5's byte comparison applies to every halting case in this file — snapshot `.spec/` recursively before each run and diff after).
6. Criterion-4 replay A (happy path): consumer holding the pre-consolidation skill tree (old five skills with their old script files — fixture-authored minimal old tree) runs the old chain's exact command sequence, embedded verbatim in the fixture (N3):
   a. old `admin-factory-update` SKILL.md steps: capture `pre_merge_sha`, invoke fetchmerge (the old fetchmerge steps below stand in for the skill invocation), then `bun .claude/skills/admin-factory-update/scripts/run-delta-scan.ts "$pre" "$post"` — note the old chain ran this AFTER the old commit; replay it verbatim even though the new delta-scan CLI still exists as a forward.
   b. old `admin-fetchmerge` steps 2.1–2.7 verbatim: `pre_merge_sha=$(git rev-parse HEAD)`; `git fetch tamdomasource`; `upstream_sha=$(git rev-parse tamdomasource/release)`; ancestor check; `current_sha` recheck; `git merge "$upstream_sha" --allow-unrelated-histories -X theirs --no-commit --no-ff`; partition `git diff --name-only --diff-filter=U` (`.spec/**`+`issues/**` → `--ours`, five protected roots → skip, rest → `--theirs`, stage resolved non-protected); `bun .claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts "$pre_merge_sha" "$upstream_sha"` — halt on non-zero exit; stage all resolved + five protected; verify no unmerged; `git commit --no-edit`.
   c. old `admin-schema-sync` and `admin-apply-framework-update` invocations: the merged SKILL.md forwards — assert each file's frontmatter carries `forward_to: admin-factory-update` and the step is a no-op print (the replay performs the skill-invocation step by asserting the forward contract, since a bash fixture cannot invoke a Skill).
   Result: one commit at the new identity, one report, consumer fully updated.
7. Criterion-4 replay B (schema decline): same replay, but the forward exits non-zero (unbumped-schema halt inside compat mode) → replay halts before the old chain's commit; merge paused; no runtime write.
8. Criterion-4 replay C (live workspace): same → forward exits non-zero (`reconcile-blocked`) → halt before old commit; no runtime write.
9. `committed-report-failed` rerun: after a successful commit with failed report write, rerun writes only the missing report — assert exactly one merge commit exists and the report appears.
10. `bun .claude/skills/admin-factory-update/test/composed.fixtures.ts` exits 0; `run-fixtures.ts` picks it up; `bun run hooks:parity && bun run contracts:verify` pass with `AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811`.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` + `release-publisher.ts` + one per-stage fixture — reuse, don't rebuild.
- `.claude/skills/admin-fetchmerge/SKILL.md` steps 2.1–2.7 — the exact old commands to embed verbatim (read it now; it is deleted in this branch — the copy in `git show HEAD~` or the registered checkout's `issues/` design quote is authoritative; simplest: `git show <base>:.claude/skills/admin-fetchmerge/SKILL.md` once during development and paste the commands into the fixture as literals).
- `.claude/skills/admin-factory-update/SKILL.md` (old version, same recovery) — old wrapper steps.
- Brief criterion 4 text in `issues/open/.../brief.md` — the binding replay contract.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- New: `.claude/skills/admin-factory-update/test/composed.fixtures.ts` only.
- Needs from harness: `makeConsumer` with `skillTree: "old"` support (pre-consolidation five-skill tree: `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync`, `admin-apply-framework-update`, `admin-factory-update` each with SKILL.md + old script paths), `makeFrameworkMain` with `skillTree: "new"`, `publishRelease`, `runRunner`, `git`, plus a `snapshotTree(dir)`/`diffTrees(a,b)` byte-comparison helper — add to `fixture-harness.ts` if absent.

## 5. Do-not, reasons and exceptions

- Do not modify the runner, modules, or harness beyond additive helpers — defects are mismatch returns to B.
- Do not read old SKILL.md content from git history at fixture runtime — embed the command strings as literals (N3); the fixture must be self-contained.
- Do not invoke Skill-tool steps — the replay covers executable commands; forward SKILL.md steps are asserted via frontmatter contract.
- Every git mutation in `os.tmpdir()` only.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Extend `fixture-harness.ts` if needed: `skillTree: "old"` consumer seeding + `snapshotTree`/`diffTrees`. (criteria 3, 5)
2. Composed cases 1–5 (clean, repeat, inherited issues, schema decline, live workspace) with spec-tree byte snapshots. (criteria 1–5)
3. Replay A: embed old commands verbatim, run sequence, assert one commit + one report + forward frontmatter. (criterion 6)
4. Replays B and C: non-zero forward exit → halt before old commit, paused merge, no runtime write. (criteria 7, 8)
5. `committed-report-failed` rerun case. (criterion 9)
6. Run file green, then `run-fixtures.ts`, then `test_changed`. (criterion 10)

Advisory size: 1–2 files, under 60 turns.

## 7. Commands

```bash
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/run-fixtures.ts
```

## 8. Done-when, evidence and report

`composed.fixtures.ts` green via `run-fixtures.ts`; all three replays behave per criterion 4; `test_changed` green; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
