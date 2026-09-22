# Implementation report: snapshot-updater

Base: 5234db4668636cd438d31e14199d17a2cd65e601
Head: 382fd324aafcfab07553ec09e888695aee4ac766
Branch: snapshot-updater (worktree clean at handoff)

Execution: brief 1 ran on a worker (Gandalf); worker spawns then failed
persistently (`Cannot use subagent worker settings:
model=devin/swe-2-max effort=max check=unsupported-effort`), so briefs 2-6
were implemented inline by B in checklist order with the same acceptance
criteria. No phase change; recorded here.

## Changed files and reasons

Runner:
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`: full
  rewrite (928 to ~440 lines). Dependency-free snapshot updater per D1-D7
  plus N1. Imports only `node:` builtins.

Harness and suite:
- `test/fixture-harness.ts`: rewritten for synthetic git pairs in tmpdir,
  canonical-URL remote with local insteadOf redirect, git-based inventory
  (sha256 plus mode plus symlink target across tracked, untracked, ignored),
  owned-set helpers, state assertions. Marker `old` is the old *release* SHA
  (issues-stripped); using a main SHA would wrongly pull `issues/` into the
  owned union (found by smoke test, fixed in-harness).
- `test/run-fixtures.ts`: same glob behavior plus timestamped log under
  `<tmpdir>/factory-update-tests/`.
- 12 fixture files: lifecycle-clean, lifecycle-noop, lifecycle-retired (3
  cases), lifecycle-edits, lifecycle-first-adoption (2 cases), refusals (9
  cases), collisions (5 cases), install (3 cases), check-mode (2 cases),
  untouched, transition-single, transition-five. No `test/replay-consumer.ts`.
- Deleted: risk-scan.ts, root-artifact-merge.ts, reconcile.ts, delta-scan.ts,
  run-delta-scan.ts, and the 14 old `*.fixtures.ts` files.
- Kept untouched: schema-version-check.ts, analyze-schema-versions.ts,
  schema-producer-gate.ts, release-publisher.ts.

Entries and docs:
- `admin-fetchmerge/scripts/run-root-artifact-merge.ts`: spawns the new
  runner, prints the completion line on exit 0 only.
- `admin-schema-sync/SKILL.md`, `admin-apply-framework-update/SKILL.md`:
  one-line superseded notices. `admin-factory-update/SKILL.md`: thin
  `lane: script` entry.
- `package.json`: added `framework:update`; `skills:typecheck` retargeted to
  the surviving runner, three schema files, run-fixtures, and the three
  existing non-factory entries.
- `.claude/docs/commands.md`, `getting-started.md`, `architecture.md`: one
  command, flags, exit codes, seed-issue rule, last-old-run note; protected
  roots replaced by the one-line never-edit rule.
- Consequential (diff-made-stale, outside plan surfaces):
  `.claude/docs/llm-context.md` factory line plus transition paragraph;
  `.claude/workflow/orchestrator.md` transition paragraph;
  `.claude/hooks/tests/validate-handoff-schema.test.ts` 7 stale
  reconcile.ts allowlist entries removed (deletion orphans them and the
  test fails on stale entries);
  `.claude/hooks/tests/write-lane-reachability.test.ts` merge-wording
  assertions re-pinned to the snapshot recovery contract
  (`bun run framework:update`, `/seed-issue`) with the lane assertions
  untouched and the test renamed (old wording pinned the deleted merge
  mechanism; the merge property is gone by locked design Q1, not by
  accident).

Between-brief B fixes (in the committed runner, verified):
- N1 (plan Implementation notes, 2026-09-21): local-edit comparison runs
  over the full installed-plus-incoming union; checkout and status steps use
  the filtered owned set. Without this, retired-already-deleted is silently
  skipped instead of stop-listed as the brief fixture requires. Temp-repo
  proof: `retired/gone.md` plus seed line, exit 2.
- Staging fix: `git add` covers only the rewritten marker. Checkout already
  stages owned changes including deletions; adding filtered owned paths
  fails on retired tops (`pathspec 'legacy' did not match`). Found by the
  retired fixture (red), fixed, green.

## Commands run with pasted results

- `bun run test:factory-update`: `all 12 fixture files passed`, exit 0.
  Artifact: /tmp/factory-update-tests/2026-09-21T21-37-32.968Z.log
- `git grep -n '\.spec' -- .claude/skills/admin-factory-update/scripts`:
  empty, exit 1 (clean).
- `ls` skill folder: SKILL.md, scripts/{run-factory-update,
  schema-version-check, analyze-schema-versions, schema-producer-gate}.ts,
  test/. Exact match for C3.
- `bun run test:schema-version-bumps`: `"confirmation_required": false`,
  exit 0.
- `bun run skills:typecheck`: exit 0. Harness additionally typechecked
  standalone: exit 0.
- `bun run hooks:verify`: exit 0 (1540 tests pass after the two
  consequential test updates above).
- `bun run contracts:verify`: `contracts: ok`, exit 0 (2 pre-existing
  backlink-portfolio warnings).
- `bun run skills:scan`: `compliant=82 failures=0`, exit 0.
- `bun run sections:scan`: `violations=0`, exit 0.
- `grep -n RUNNER_PATH transition-*.fixtures.ts`: no match (C5).
- `git diff --name-only`: no path under `.spec/` or `issues/`.
- Red proof: lifecycle-clean with `(3 files)` expectation fails with
  `unexpected subject: ... (2 files)`, exit 1; reverted.
- Forward failing-child probe: `--bogus-flag` exits 1 with no completion
  line; exit-0 path covered by transition-five (`forward-ok`).
- Worker-1 evidence (brief 1): implementation/brief1-smoke.log (17 smoke
  cases) and implementation/brief1-verify.log.

## Known limitations

- L1 (held from design): legacy five-skill steps are agent-interpreted; the
  script cannot stop an agent from attempting them. The five-skill fixture
  proves the tree survives (trailing delta-scan call fails without changes).
- First adoption of a diverged consumer stops with the full divergence list
  (comparison baseline is the incoming release per U8); the operator reviews
  and reruns with `--overwrite`. Both transition fixtures encode stop-then-
  overwrite. This is the locked mechanism, not a defect.
- In transition-five the old merge forward is attempted from the old
  checkout and exits non-zero (it imports `typescript`, unavailable in a
  scratch consumer); the old delta-scan runs exit 0 from the same checkout.
  Both spawns satisfy the old-checkout rule; the new script then completes.
- `bun run lint` cannot run in this worktree (`biome: command not found`,
  no node_modules installed); pre-existing environmental gap, no lint
  config touched. New files were hand-checked for unused imports and
  leftovers.
- `hooks:verify` rewrites `.claude/hooks/tests/context-loading-coverage.md`
  on every run (pre-existing dev-build-astro drift, unrelated); the
  regenerated hunk was reverted to keep the diff minimal.

## Unverified criteria

None. C1-C5 all verified above.
