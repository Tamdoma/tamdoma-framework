# Plan: snapshot-updater

Direct synthesis. `debate: no` in state.yaml, no positions or rebuttals. Source is brief.md plus design.md plus live tree at 5234db466.

Scope is locked. This plan resolves implementation shape only.

## Decisions

- D1: Rewrite `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` in place as the only runner. Imports only `node:` builtins. All git through one `execFileSync("git", ...)` helper with cwd = `process.cwd()`. No imports from deleted modules, no spec-path reference anywhere in the file.
- D2: Arg parsing accepts `--check`, `--overwrite`, one positional `<ref>` defaulting to `tamdomasource/release`. Legacy names accepted by exact arity and ignored: `--confirm-unbumped <v>`, `--confirm-minor <v>`, `--major-decisions <v>`, `--origin <v>`, `--resume-paused-merge` (bare). Any other `--*` token is exit 1. `--check` and `--overwrite` together is exit 1.
- D3: Step order is fixed and sequential: remote check, fetch, resolve SHA, incoming-tree validation, unfinished-op check with abort exception, marker read, HEAD record, index check, dirty-owned check, collision check, local-edit comparison, checkout, install, marker write and stage, HEAD-unchanged check, commit. No step is skipped or reordered. `--check` runs through local-edit comparison only.
- D4: Owned set = `git ls-tree --name-only <installed>` union `git ls-tree --name-only <incoming>`, minus names absent from both HEAD and incoming. First adoption (no marker): installed = incoming for every comparison, nothing retired is removed. Marker path `.claude/installed-release` is excluded from every comparison with `:(exclude).claude/installed-release`.
- D5: Refusal checks use exact commands: index via `git diff --cached --quiet`; dirty-owned via `git status --porcelain=v1 -z --untracked-files=no -- <owned>`; collisions via `git status --porcelain=v1 -z --ignored --untracked-files=all -- <owned>` against `git ls-tree -r -z --name-only <incoming>` with equal-path or ancestor/descendant-prefix match; local edits via `git diff -z --name-only <installed> HEAD -- <owned> ':(exclude).claude/installed-release'`. Unfinished-op check refuses `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REBASE_HEAD`, `REBASE_MERGE`, `REBASE_APPLY` except the D6 case.
- D6: Abort exception applies only when `MERGE_HEAD` content equals the fetched SHA and no rebase or cherry-pick state exists. Then `git merge --abort`; abort failure is exit 1 with git output. `--check` never aborts; it reports the paused merge.
- D7: Mutation sequence: `git checkout --no-overlay <sha> -- <owned>`, then `bun install --frozen-lockfile --ignore-scripts` when `git diff --quiet HEAD <incoming> -- bun.lock` fails or `node_modules` is absent, then write `<sha>\n` marker plus `git add` marker and owned paths, then verify `git rev-parse HEAD` equals recorded HEAD, then commit `framework: update to release <sha> (<n> files)` with overwritten-edit list in body under `--overwrite`. No-op (marker equals SHA and edit list empty) exits 0 with zero commits. Install failure prints `git restore --source=HEAD --staged --worktree -- <owned>` recovery and exits 1 before marker write.
- D8: Fixtures are synthetic git repos in `os.tmpdir()`. Each builds a scratch consumer without `node_modules` (dependency-freedom proof), a local framework dir as fetch target, and per-case overlays. One shared inventory helper snapshots sha256 plus mode and symlink target, tracked plus untracked plus ignored enumerated separately with `-z`. Success cases assert inventory unchanged outside owned, `git diff --quiet <release> -- <owned> ':(exclude).claude/installed-release'`, and expected commit count. Refusal cases assert zero tree change. `run-fixtures.ts` globs `*.fixtures.ts` and appends a log to `<os.tmpdir()>/factory-update-tests/<timestamp>.log`.
- D9: Transition fixtures check out old framework revisions (5234db466 single-skill, fe45d4f07 five-skill) into temp dirs and start the old process from that checkout. They never import `RUNNER_PATH` from fixture-harness for the old-process spawn; the new script path is resolved separately. The five-skill case ends with a `run-delta-scan.ts` invocation that exits non-zero and leaves the tree unchanged.
- D10: Delete `risk-scan.ts`, `root-artifact-merge.ts`, `reconcile.ts`, `delta-scan.ts`, `run-delta-scan.ts`, every `test/*.fixtures.ts` for the old stages, and report plus reconcile-log writers (they live inside the old runner and go with the rewrite). Keep `schema-version-check.ts`, `analyze-schema-versions.ts`, `schema-producer-gate.ts`. Never create `test/replay-consumer.ts` (reserved to update-replay-harness). Update `skills:typecheck` to the surviving runner, the three schema files, the new `run-fixtures.ts`, and the two existing non-factory entries.
- D11: `run-root-artifact-merge.ts` keeps spawning the runner and on exit 0 prints `Framework update complete. Every remaining step of this legacy skill is superseded; stop here.` The two schema/apply SKILL.md files become one-line superseded notices. Docs describe one command only. No consumer repo is touched.

## Read-first

1. `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (current stages to replace)
2. `.claude/skills/admin-factory-update/test/fixture-harness.ts` (pair setup, canonical URLs, RUNNER_PATH lines 18 and 68)
3. `.claude/skills/admin-factory-update/test/run-fixtures.ts` (glob runner to extend with log file)
4. `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (forward to keep)
5. `package.json` keys `test:factory-update`, `test:schema-version-bumps`, `skills:typecheck`
6. `.claude/skills/AREA.md` (skill scan and typecheck commands)
7. `docs/reference-index.md` (area map)
8. `.claude/docs/commands.md`, `.claude/docs/getting-started.md`, `.claude/docs/architecture.md` (doc sections to rewrite)

## Interfaces

- Command: `bun run framework:update [--check] [--overwrite] [<ref>]`. Exit 0 done or no-op, 2 stopped with list, 1 error.
- Remote: canonical add URL `https://github.com/Tamdoma/tamdoma-framework.git`, push URL `no_push://tamdomasource`. Present at another URL is exit 1.
- Incoming validation: top-level `.spec` or `issues` in release tree is refusal.
- Stopped local-edit output: path list plus `Run /seed-issue with the diff, then rerun with --overwrite`, exit 2, nothing written beyond fetch and any D6 abort.
- `--check`: no abort, no writes beyond fetch, prints `git diff --stat HEAD <incoming> -- <owned>` plus local-edit list, exit 0.
- Marker: `.claude/installed-release`, content `<40-hex>\n`, tracked. Dirty marker fails the dirty-owned check.
- SKILL.md: `lane: script`, runs the command, halts described by exit code only.
- Credentials: none named by brief or design. No env check required.

## Acceptance criteria

- C1: `bun run test:factory-update` passes every fixture in the brief fixture list and writes `<os.tmpdir()>/factory-update-tests/<timestamp>.log`.
- C2: `git grep -n '\.spec' -- .claude/skills/admin-factory-update/scripts` returns nothing. Fixtures may create synthetic spec trees in temp repos only.
- C3: Skill folder contains exactly SKILL.md, scripts/run-factory-update.ts, scripts/schema-version-check.ts, scripts/analyze-schema-versions.ts, scripts/schema-producer-gate.ts, test/. `test:schema-version-bumps`, `skills:typecheck`, `hooks:verify`, `contracts:verify` pass. Leaf diff touches no path under `.spec/` or `issues/`.
- C4: commands.md, getting-started.md, architecture.md describe one command, `--check`, `--overwrite`, seed-issue rule, exit codes, one-time last old run.
- C5: Both transition fixtures spawn the old process from an old checkout, never via harness `RUNNER_PATH`.

## Checklist

1. Rewrite `scripts/run-factory-update.ts` per D1-D7, zero `.spec` references. Covers C2 and the runner half of C1.
2. Rewrite `test/fixture-harness.ts` helpers for synthetic repos, inventory snapshot, scratch consumer without node_modules, per D8. Covers C1 setup.
3. Write new `test/*.fixtures.ts` for clean replace, no-op, retired-path removed, retired-path already deleted, nested-file removal, marker rewrite, dirty marker, stop-then-overwrite, first adoption, every refusal, nested and prefix collisions, unrelated unstaged edit, both install triggers, install failure, both `--check` cases. Covers C1.
4. Write the two transition fixtures per D9 (5234db466 halted merge completed via abort exception; fe45d4f07 forward completed plus failing run-delta-scan). Covers C1 and C5.
5. Update `test/run-fixtures.ts` to keep glob behavior and write the timestamped tmpdir log. Covers C1.
6. Delete files per D10, keep the three schema files, verify folder listing matches C3. Covers C3.
7. Edit `admin-fetchmerge/scripts/run-root-artifact-merge.ts` to spawn the new runner path and print the completion line on exit 0. Covers brief B:U2.
8. Replace `admin-schema-sync/SKILL.md` with the superseded notice. Agent doc: schema-sync entry is a one-line pointer, no steps.
9. Replace `admin-apply-framework-update/SKILL.md` with the superseded notice. Agent doc: apply entry is a one-line pointer, no steps.
10. Rewrite `admin-factory-update/SKILL.md` as thin `lane: script` running `bun run framework:update`. Agent doc: single command plus exit-code halts, no prompts.
11. Edit `package.json` to add `framework:update`, keep `test:factory-update` and `test:schema-version-bumps`, retarget `skills:typecheck` per D10. Covers C3.
12. Rewrite the `/admin-factory-update` section of `.claude/docs/commands.md`. Human doc: one command, flags, exit codes, last-old-run note.
13. Rewrite the update section of `.claude/docs/getting-started.md`. Human doc: install repair, update, check, seed-issue rule.
14. Replace the protected-root section of `.claude/docs/architecture.md` with the one-line never-edit plus seed-issue rule. Human doc: ownership rule only. Covers C4 with steps 12-13.
15. Run full verification per section below and confirm diff contains no `.spec/` or `issues/` path. Covers C3.

## Verification

- `bun run test:factory-update` green and log exists under tmpdir factory-update-tests.
- `git grep -n '\.spec' -- .claude/skills/admin-factory-update/scripts` empty.
- `ls .claude/skills/admin-factory-update .claude/skills/admin-factory-update/scripts` matches C3 exactly.
- `bun run test:schema-version-bumps`, `bun run skills:typecheck`, `bun run hooks:verify`, `bun run contracts:verify` green.
- `git status --porcelain` and `git diff --name-only` show no `.spec/` or `issues/` path in the leaf diff.
- Grep transition fixtures for `RUNNER_PATH` to confirm the old-process spawn does not reuse it.

## Open limitation

- L1: Legacy five-skill steps are agent-interpreted instructions. The script cannot stop an agent from attempting them after the forward prints. Accepted bound: the fixture proves the tree survives those attempts. Held from design B:U2.

## Dependencies

None. release-producer runs in parallel; the retired-path case uses a synthetic retired file, not its output.

## Implementation notes (2026-09-21)

- N1 refines D4 and D5. The local-edit comparison runs over the full installed-plus-incoming top-level union, while checkout, status checks, install recovery, and staging use the filtered owned set (union minus names absent from both HEAD and incoming). Reason: the minus filter exists so `git checkout -- <paths>` never names a path in neither HEAD nor incoming; `git diff <installed> HEAD -- <paths>` handles such paths and correctly reports a consumer-deleted retired path as a local edit. This keeps one locked U8 outcome whole: retired-already-deleted is skipped by checkout and listed in the stop output, per the brief fixture list. No locked decision changed; flagged in the implementation report for review.
